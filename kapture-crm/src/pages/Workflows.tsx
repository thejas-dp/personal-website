import { memo, useEffect, useMemo, useState } from 'react';
import {
  Background, Controls, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow, useViewport,
  type Edge, type Node, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Check, Crosshair, X } from 'lucide-react';
import { ACTOR_META, STAGES } from '../config/constants';
import { EXCEPTION_NODES, FLOW_NODES, LANE_LABEL, LANE_Y, type FlowNodeDef, type Lane } from '../data/workflow';
import { LIFECYCLE } from '../data/lifecycle';
import { useSim } from '../sim/store';
import { useBlocked } from '../sim/hooks';
import { ActorTag, Callout } from '../components/ui';

type Status = 'done' | 'current' | 'todo' | 'skipped' | 'active-exception';
type StepData = { def: FlowNodeDef; status: Status; selected: boolean; waiting: boolean; exception: boolean };

const W = 180;

const StepNode = memo(function StepNode({ data }: NodeProps<Node<StepData>>) {
  const { def, status, selected, waiting, exception } = data;
  const m = ACTOR_META[def.actor];
  const dim = status === 'done' || status === 'skipped';
  return (
    <div
      className={`rounded-lg bg-white text-left px-3 py-2 shadow-sm transition-all ${status === 'current' ? 'pulse' : ''} ${selected ? 'ring-2 ring-ink' : ''}`}
      style={{
        width: W,
        border: `${status === 'current' || status === 'active-exception' ? 2 : 1}px ${exception || status === 'skipped' ? 'dashed' : 'solid'} ${
          status === 'active-exception' ? '#B91C1C' : status === 'current' ? m.fg : exception ? '#E5A9A9' : '#E5E5E1'
        }`,
        opacity: dim ? 0.55 : 1,
        background: status === 'active-exception' ? '#FEF2F2' : 'white',
      }}
    >
      <Handle type="target" position={exception ? Position.Top : Position.Left} className="!opacity-0" />
      <div className="flex items-center gap-1.5">
        <span className="chip" style={{ color: m.fg, background: m.bg, fontSize: 10, padding: '0 6px', lineHeight: '16px' }}>{m.label}</span>
        {status === 'done' && <Check size={13} className="text-ok ml-auto" aria-label="Done" />}
        {status === 'current' && <span className="ml-auto text-[10px] font-medium" style={{ color: waiting ? '#B45309' : m.fg }}>{waiting ? 'Waiting' : 'Running'}</span>}
        {status === 'skipped' && <span className="ml-auto text-[10px] text-muted">Not on this path</span>}
        {status === 'active-exception' && <span className="ml-auto text-[10px] font-medium text-bad">Triggered</span>}
      </div>
      <div className="text-[12px] font-medium leading-snug mt-1">{def.label}</div>
      <Handle type="source" position={Position.Right} id="r" className="!opacity-0" />
      <Handle type="source" position={Position.Bottom} id="b" className="!opacity-0" />
    </div>
  );
});

function LaneNode({ data }: NodeProps<Node<{ lane: Lane }>>) {
  return (
    <div className="h-full w-full rounded-xl border border-line" style={{ background: data.lane === 'exception' ? '#FEF7F7' : '#FBFBFA' }}>
    </div>
  );
}

/** Lane names pinned to the left edge so they stay readable while the view follows the current step. */
function LaneLabels() {
  const { y, zoom } = useViewport();
  return (
    <div className="absolute left-0 top-0 bottom-0 w-24 pointer-events-none z-10 bg-gradient-to-r from-bg via-bg/90 to-transparent">
      {(Object.keys(LANE_Y) as Lane[]).map((lane) => (
        <span key={lane} className="absolute left-3 label" style={{ top: (LANE_Y[lane] + 22) * zoom + y, fontSize: 11, color: lane === 'exception' ? '#B91C1C' : undefined }}>
          {LANE_LABEL[lane]}
        </span>
      ))}
    </div>
  );
}

function StageNode({ data }: NodeProps<Node<{ label: string; current: boolean }>>) {
  return (
    <div className={`h-full border-l-2 pl-2 text-[12px] font-semibold ${data.current ? 'border-accent text-accent' : 'border-line text-muted'}`}>{data.label}</div>
  );
}

const nodeTypes = { step: StepNode, lane: LaneNode, stage: StageNode };

function Graph({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const { events, cursor, branch, handoffOwnerRemoved } = useSim();
  const blocked = useBlocked();
  const rf = useReactFlow();

  const { nodes, edges, currentDef } = useMemo(() => {
    const index = new Map(events.map((e, i) => [e.id, i]));
    const status = (def: FlowNodeDef): Status => {
      const idx = def.events.map((id) => index.get(id)).filter((i): i is number => i !== undefined);
      if (!idx.length) return 'skipped';
      if (idx.includes(cursor)) return 'current';
      if (idx.some((i) => i < cursor)) return 'done';
      return 'todo';
    };
    const currentEvent = events[cursor];
    const exActive = (def: FlowNodeDef) =>
      (def.activeWhen === 'owner_removed' && handoffOwnerRemoved) ||
      (def.activeWhen !== undefined && def.activeWhen === branch) ||
      (def.activeWhen === 'concession' && currentEvent?.autonomyAction === 'approve_concession');

    const maxX = Math.max(...FLOW_NODES.map((n) => n.x)) + W + 40;
    const lanes: Node[] = (Object.keys(LANE_Y) as Lane[]).map((lane) => ({
      id: `lane-${lane}`, type: 'lane', position: { x: -60, y: LANE_Y[lane] - 30 }, data: { lane },
      style: { width: maxX + 60, height: lane === 'exception' ? 130 : 120 }, draggable: false, selectable: false, zIndex: -1,
    }));
    const stageNodes: Node[] = STAGES.map((s) => {
      const xs = FLOW_NODES.filter((n) => n.stage === s.id).map((n) => n.x);
      return {
        id: `stage-${s.id}`, type: 'stage', position: { x: Math.min(...xs) - 10, y: -40 },
        data: { label: s.label, current: currentEvent?.stage === s.id },
        style: { width: Math.max(...xs) - Math.min(...xs) + W }, draggable: false, selectable: false,
      };
    });
    const mk = (def: FlowNodeDef, exception: boolean): Node<StepData> => {
      let st = status(def);
      if (exception) st = exActive(def) || st === 'current' ? 'active-exception' : st === 'done' ? 'done' : 'todo';
      return {
        id: def.id, type: 'step', position: { x: def.x, y: LANE_Y[def.lane] }, draggable: false,
        data: { def, status: st, selected: selected === def.id, waiting: st === 'current' && !!blocked, exception },
      };
    };
    const steps = FLOW_NODES.map((d) => mk(d, false));
    const exNodes = EXCEPTION_NODES.map((d) => mk(d, true));

    const flowEdges: Edge[] = FLOW_NODES.slice(1).map((n, i) => {
      const src = steps[i];
      const live = src.data.status === 'done' && (steps[i + 1].data.status === 'current' || steps[i + 1].data.status === 'done');
      return {
        id: `f-${n.id}`, source: FLOW_NODES[i].id, sourceHandle: 'r', target: n.id, type: 'smoothstep',
        animated: steps[i + 1].data.status === 'current',
        style: { stroke: live ? '#0F766E' : '#C9C9C3', strokeWidth: live ? 2 : 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: live ? '#0F766E' : '#C9C9C3' },
      };
    });
    const exEdges: Edge[] = EXCEPTION_NODES.map((x, i) => {
      const on = exNodes[i].data.status === 'active-exception';
      return {
        id: `x-${x.id}`, source: x.from, sourceHandle: 'b', target: x.id, type: 'smoothstep', animated: on,
        style: { stroke: on ? '#B91C1C' : '#E5A9A9', strokeDasharray: '6 4', strokeWidth: on ? 2 : 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: on ? '#B91C1C' : '#E5A9A9' },
      };
    });
    const current = [...steps, ...exNodes].find((n) => n.data.status === 'current' || (n.data.exception && n.data.status === 'active-exception'));
    return { nodes: [...lanes, ...stageNodes, ...steps, ...exNodes], edges: [...flowEdges, ...exEdges], currentDef: current?.data.def };
  }, [events, cursor, branch, handoffOwnerRemoved, blocked, selected]);

  // Follow the executing node.
  const followKey = currentDef?.id ?? 'end';
  useEffect(() => {
    const def = currentDef ?? FLOW_NODES[FLOW_NODES.length - 1];
    rf.setCenter(def.x + W / 2, 300, { zoom: 0.75, duration: 500 });
  }, [followKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodeClick={(_, n) => n.type === 'step' && onSelect(n.id)}
      onPaneClick={() => onSelect(null)}
      defaultViewport={{ x: 80, y: 60, zoom: 0.85 }}
      minZoom={0.25}
      maxZoom={1.4}
      nodesDraggable={false}
      nodesConnectable={false}
      proOptions={{ hideAttribution: true }}
    >
      <Background gap={24} color="#E5E5E1" />
      <LaneLabels />
      <Controls showInteractive={false} position="bottom-right" />
      <div className="absolute top-3 left-28 z-20">
        <button className="btn !py-1 shadow-sm" onClick={() => { const d = currentDef ?? FLOW_NODES[0]; rf.setCenter(d.x + W / 2, 300, { zoom: 0.75, duration: 400 }); }}>
          <Crosshair size={14} />Follow current step
        </button>
      </div>
    </ReactFlow>
  );
}

function NodePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const def = [...FLOW_NODES, ...EXCEPTION_NODES].find((n) => n.id === id)!;
  const life = LIFECYCLE.find((l) => l.stage === def.stage)!;
  const events = useSim((s) => s.events);
  const evs = events.filter((e) => def.events.includes(e.id));
  return (
    <aside className="w-[360px] shrink-0 border-l border-line bg-surface overflow-y-auto">
      <header className="flex items-center justify-between px-4 h-12 border-b border-line">
        <span className="label">{STAGES.find((s) => s.id === def.stage)?.label}</span>
        <button className="btn !px-2 !py-1" aria-label="Close panel" onClick={onClose}><X size={14} /></button>
      </header>
      <div className="p-4 space-y-4 text-[13px]">
        <div>
          <ActorTag actor={def.actor} />
          <h2 className="text-[16px] font-semibold mt-2">{def.label}</h2>
        </div>
        <div>
          <div className="label mb-1">Why {def.actor === 'agent' ? 'an agent' : def.actor === 'rule' ? 'a rule' : 'a human'}</div>
          <p>{def.why}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><div className="label mb-1">Stage entry</div><p>{life.entry}</p></div>
          <div><div className="label mb-1">Stage exit</div><p>{life.exit}</p></div>
        </div>
        <div>
          <div className="label mb-1">Exceptions in this stage</div>
          <ul className="space-y-1.5">
            {life.exceptions.map((x) => (
              <li key={x.text} className="flex items-start gap-2"><ActorTag actor={x.handledBy} size="sm" /><span>{x.text}</span></li>
            ))}
          </ul>
        </div>
        {evs.length > 0 && (
          <div>
            <div className="label mb-1">Timeline events</div>
            <ul className="space-y-1">{evs.map((e) => <li key={e.id} className="text-muted">Day {e.day} · {e.title}</li>)}</ul>
          </div>
        )}
      </div>
    </aside>
  );
}

export default function Workflows() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="h-full flex flex-col">
      <div className="px-5 py-3 border-b border-line bg-surface flex items-center gap-4">
        <div className="flex-1">
          <h1 className="text-[16px] font-semibold">Workflow</h1>
          <p className="text-xs text-muted">The whole lifecycle, including where it breaks. Lanes show who acts; dashed red edges are exception paths. Click any step.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          {(['agent', 'rule', 'human'] as const).map((a) => <ActorTag key={a} actor={a} size="sm" />)}
          <span className="inline-flex items-center gap-1.5"><span className="w-6 border-t-2 border-dashed border-bad" />Exception</span>
        </div>
      </div>
      <div className="flex-1 flex min-h-0">
        <div className="flex-1 relative min-w-0">
          <ReactFlowProvider>
            <Graph selected={selected} onSelect={setSelected} />
          </ReactFlowProvider>
        </div>
        {selected ? (
          <NodePanel id={selected} onClose={() => setSelected(null)} />
        ) : (
          <aside className="w-[300px] shrink-0 border-l border-line bg-surface p-4 space-y-3">
            <Callout>Press Play: the running step pulses and the view follows it. Completed steps dim with a tick.</Callout>
            <Callout tone="warn">Use Break it on Lead 360 to light up an exception path here.</Callout>
          </aside>
        )}
      </div>
    </div>
  );
}
