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

Next phases: Break-it branches and commission/handoff overlays → workflow graph → Guided mode → full Notes, modules, QA.
