# Lead-to-Onboarding CRM: simulated prototype (v0)

A frontend-only, scripted, clickable prototype of an AI-assisted sales CRM. It follows one fictional lead
(Menon Agro Traders, ₹15,00,000 working-capital loan) from capture to onboarding handoff.
There is no backend, no live AI and no network call: everything plays from `src/data/events.main.json`.

## Run
```
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + static build into dist/
```
`dist/` is static and uses relative paths and a hash router, so it works on Vercel, Netlify or any sub-folder.

End-to-end check (plays all 24 events through the UI, resolves Inbox tasks, fails on console errors):
```
npm run build && npx vite preview --port 4173 &
npm run check
```

## What is real code vs simulated
- **Real logic you can interrogate:** the event engine (play/step/back/reset), autonomy gating (dial level vs. each event's
  minimum level, locked human-only actions), the approval matrix, the cost-of-waiting rule, and error-budget demotion.
- **Scripted:** every agent output (marked “Illustrative”), all people, companies and messages (fictional).
- **Simulated:** all metrics, the forecast numbers, SLA clocks (1 s = 1 min at 1×), and the pipeline leads on Home.
- **Assumptions** (in `src/config/constants.ts`): stage probabilities, 4% revenue yield, 3% idle decay per day, approval thresholds, metric model.

## v0 scope
Home brief · Lead 360 (timeline, why-this-actor, evidence, record, commitments, exceptions, cost of waiting) ·
HITL Inbox (trigger taxonomy, SLA, concession approval matrix) · Autonomy dial (metrics, kill switch, bad-send demotion) ·
Product Notes (overview, AI vs rules, evidence, next steps).

## v1: intelligence layer
Seven modules under “Intelligence” in the nav. All read one shared pipeline (`src/data/org.ts`: 4 zones, 8 reps, 25 fictional deals)
plus the live demo lead, so playing the simulation changes every module.
- **Forecast:** actual vs human-committed vs AI-predicted, kept separate, by zone; per-deal drivers; commits the model doubts.
- **Territory & Performance:** zone attainment, pipeline, win rate, blockers; zone × stage heatmap; rep capacity and first response.
- **SalesComp:** rules-engine statement per rep (base, accelerator, concession adjustment), agent explanation (template, illustrative),
  team table, concession what-if. The demo lead pays ₹6,750, pending until the manager approves it in the Inbox.
- **Deal Blocker Centre:** blocked deals by type, ranked by ₹ at risk per idle day, with the actor that unblocks.
- **Onboarding Queue:** won deals, completeness gate, owner acceptance.
- **Coaching:** rule-detected signals per rep and an agent-drafted talking point for the manager.
- **Mobile companion:** the rep's next action, deals by cost of waiting and earnings in a phone frame.

The “AI-predicted” forecast is a simulated model: stage probability adjusted by stated drivers (idle days, blockers, concession size).

## v2: break it, commission and handoff
- **Break it** (Lead 360, top right): *Customer asks for 12%* jumps to the concession beat; *Consent withdrawn* (rules halt every
  channel, close Lost), *Low-confidence enrichment* (confidence 0.54 forces a person to verify, whatever the dial says) and
  *No reply for 6 days* (cadence, channel switch, nurture) splice branches from `src/data/branches/`. *Back to main path* rewinds to the split.
- **Commission panel** opens at Closed-Won: rules-engine table, agent explanation (illustrative), manager approve/dispute.
- **Handoff packet** opens when the packet is compiled: commitments, concession terms, documents, risks, the support-context stub,
  and the completeness gate. Tick “remove the owner of commitment C2” and the gate blocks the journey.

## v3: workflow graph
**Workflows** in the nav: the lifecycle as a React Flow graph with Agent / Rule / Human lanes and an Exceptions lane joined by
dashed red edges. The running step pulses and the view follows it; completed steps dim with a tick; steps not on the current
branch show “Not on this path”; exceptions light up when Break it triggers them. Click a step for entry/exit conditions,
exceptions and why that actor type. Data: `src/data/workflow.ts`, `src/data/lifecycle.ts`.

Next phases: full Notes and QA → Guided mode (last).
