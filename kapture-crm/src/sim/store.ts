import { create } from 'zustand';
import { ACTIONS, LEVEL_LABELS, METRIC_MODEL } from '../config/constants';
import { MAIN, buildTimeline } from './engine';
import { defaultDial, isLocked, needsHuman, type Dial } from './autonomy';
import type { ActionId, AppliedMeta, BranchId, Level, SimEvent } from './types';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'warn';
}

type Blocked = { kind: 'task'; event: SimEvent } | { kind: 'gate'; event: SimEvent; reason: string } | null;

export type Overlay = 'commission' | 'handoff' | null;

interface SimState {
  branch: BranchId;
  overlay: Overlay;
  setOverlay: (o: Overlay) => void;
  setBranch: (b: BranchId) => void;
  events: SimEvent[];
  cursor: number;
  meta: Record<string, AppliedMeta>;
  dial: Dial;
  prevDial: Dial | null;
  overrides: Record<string, boolean[]>;
  playing: boolean;
  speed: 1 | 2 | 4;
  waitMinutes: number;
  handoffOwnerRemoved: boolean;
  toasts: Toast[];

  blocked: () => Blocked;
  play: () => void;
  pause: () => void;
  step: () => boolean;
  back: () => void;
  reset: () => void;
  setSpeed: (s: 1 | 2 | 4) => void;
  resolve: (option: string) => void;
  runTo: (eventId: string) => void;
  setLevel: (a: ActionId, l: Level) => void;
  killSwitch: () => void;
  simulateBadSend: (a: ActionId) => void;
  setHandoffOwnerRemoved: (v: boolean) => void;
  tickWait: () => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
}

const seedOverrides = () =>
  Object.fromEntries(ACTIONS.map((a) => [a.id, Array(METRIC_MODEL.errorBudget.window).fill(false)]));

let toastId = 1;

/** Opens an overlay when the journey reaches a beat that has one (next pending event or the event just applied). */
function overlayFor(applied: SimEvent | undefined, next: SimEvent | undefined): Overlay {
  if (next?.overlay === 'commission') return 'commission';
  if (applied?.overlay === 'handoff') return 'handoff';
  return null;
}

export const useSim = create<SimState>((set, get) => ({
  branch: 'main',
  overlay: null,
  setOverlay: (overlay) => set({ overlay }),
  setBranch: (branch) => {
    const s = get();
    // Rewind to the divergence point of whichever timeline differs, then switch.
    const target = buildTimeline(branch);
    const current = buildTimeline(s.branch);
    const join = Math.min(target.joinIndex, current.joinIndex);
    const cursor = Math.min(s.cursor, join);
    const keep = new Set(target.events.slice(0, cursor).map((e) => e.id));
    const meta = Object.fromEntries(Object.entries(s.meta).filter(([id]) => keep.has(id)));
    set({ branch, events: target.events, cursor, meta, waitMinutes: 0, overlay: null, handoffOwnerRemoved: false });
  },
  events: MAIN,
  cursor: 0,
  meta: {},
  dial: defaultDial(),
  prevDial: null,
  overrides: seedOverrides(),
  playing: false,
  speed: 1,
  waitMinutes: 0,
  handoffOwnerRemoved: false,
  toasts: [],

  blocked: () => {
    const { events, cursor, dial, handoffOwnerRemoved } = get();
    const e = events[cursor];
    if (!e) return null;
    if (e.gate === 'handoff_complete' && handoffOwnerRemoved)
      return { kind: 'gate', event: e, reason: 'Commitment C2 has no owner. The handoff cannot proceed until it does.' };
    if (needsHuman(e, dial)) return { kind: 'task', event: e };
    return null;
  },

  play: () => {
    if (get().cursor >= get().events.length) return;
    set({ playing: true });
  },
  pause: () => set({ playing: false }),

  step: () => {
    const s = get();
    const e = s.events[s.cursor];
    if (!e) {
      set({ playing: false });
      return false;
    }
    if (s.blocked()) return false;
    const auto = !!e.autonomyAction && !isLocked(e.autonomyAction);
    set({
      cursor: s.cursor + 1,
      meta: { ...s.meta, [e.id]: { auto, dialLevel: e.autonomyAction ? s.dial[e.autonomyAction] : undefined } },
      waitMinutes: 0,
      playing: s.cursor + 1 < s.events.length ? s.playing : false,
    });
    const o = overlayFor(e, s.events[s.cursor + 1]);
    if (o) set({ overlay: o });
    return true;
  },

  back: () => {
    const { cursor, events, meta } = get();
    if (cursor === 0) return;
    const m = { ...meta };
    delete m[events[cursor - 1].id];
    set({ cursor: cursor - 1, meta: m, playing: false, waitMinutes: 0 });
  },

  reset: () =>
    set({ branch: 'main', events: MAIN, cursor: 0, meta: {}, playing: false, waitMinutes: 0, handoffOwnerRemoved: false, overlay: null }),

  setSpeed: (speed) => set({ speed }),

  resolve: (option) => {
    const s = get();
    const b = s.blocked();
    if (!b || b.kind !== 'task') return;
    const e = b.event;
    const primary = e.inboxTask?.options[0] ?? option;
    const override = option !== primary && /reject|edit|dispute/i.test(option);
    if (/reject|dispute|hold|reassign/i.test(option)) {
      get().toast(
        `“${option}” logged. In this scripted path the owner revises and the journey continues; the decision is kept in the audit log.`,
      );
    }
    const overrides = { ...s.overrides };
    if (e.autonomyAction && override) {
      overrides[e.autonomyAction] = [...overrides[e.autonomyAction], true].slice(-METRIC_MODEL.errorBudget.window);
    }
    set({
      cursor: s.cursor + 1,
      meta: {
        ...s.meta,
        [e.id]: { auto: false, resolution: option, override, waitedMinutes: s.waitMinutes, dialLevel: e.autonomyAction ? s.dial[e.autonomyAction] : undefined },
      },
      overrides,
      waitMinutes: 0,
    });
    const o = overlayFor(e, s.events[s.cursor + 1]);
    if (o) set({ overlay: o });
  },

  runTo: (eventId) => {
    const target = get().events.findIndex((e) => e.id === eventId);
    if (target < 0) return;
    if (get().cursor > target) get().reset();
    while (get().cursor < target) {
      if (!get().step()) {
        const b = get().blocked();
        if (b?.kind === 'task') get().resolve(b.event.inboxTask?.options[0] ?? 'Approve');
        else break;
      }
    }
    set({ overlay: null });
  },

  setLevel: (a, l) => {
    if (isLocked(a)) return;
    set({ dial: { ...get().dial, [a]: l } });
  },

  killSwitch: () => {
    const { prevDial, dial } = get();
    if (prevDial) {
      set({ dial: prevDial, prevDial: null });
      get().toast('Autonomy restored to the previous settings.');
    } else {
      const all = Object.fromEntries(Object.keys(dial).map((k) => [k, 0])) as Dial;
      set({ dial: all, prevDial: dial });
      get().toast('Kill switch: every action is back to Suggest. Agents draft nothing and send nothing.', 'warn');
    }
  },

  simulateBadSend: (a) => {
    const s = get();
    const win = [...s.overrides[a], true].slice(-METRIC_MODEL.errorBudget.window);
    const count = win.filter(Boolean).length;
    const label = ACTIONS.find((x) => x.id === a)?.label ?? a;
    const { maxOverrides, window } = METRIC_MODEL.errorBudget;
    if (count >= maxOverrides && s.dial[a] > 0) {
      const next = (s.dial[a] - 1) as Level;
      set({
        overrides: { ...s.overrides, [a]: Array(window).fill(false) },
        dial: { ...s.dial, [a]: next },
      });
      get().toast(
        `People overruled the AI on “${label}” ${count} times in the last ${window} tries, so it now only does: ${LEVEL_LABELS[next].toLowerCase()}. The AI earns freedom and can lose it.`,
        'warn',
      );
    } else {
      set({ overrides: { ...s.overrides, [a]: win } });
      get().toast(
        `Bad send logged as an override (${count} of last ${window}). ${count + 1 >= maxOverrides ? 'One more demotes this action.' : ''}`,
      );
    }
  },

  setHandoffOwnerRemoved: (v) => set({ handoffOwnerRemoved: v }),

  tickWait: () => set({ waitMinutes: get().waitMinutes + 1 }),

  toast: (text, tone = 'info') => {
    const id = toastId++;
    set({ toasts: [...get().toasts, { id, text, tone }] });
    setTimeout(() => get().dismissToast(id), 6000);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

if (import.meta.env.DEV) (window as unknown as { __sim: typeof useSim }).__sim = useSim;
