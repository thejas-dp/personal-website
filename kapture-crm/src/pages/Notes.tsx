import { useState } from 'react';
import { scenario } from '../config/scenario';
import { AI_VS_RULE, ASSUMPTIONS, EVIDENCE, EVIDENCE_PROVENANCE, FIVE_WHYS, HYPOTHESES, NEXT_STEPS, NOT_CONFIRMED } from '../data/notes';
import { Callout, Card } from '../components/ui';

const TABS = ['Overview', 'AI vs rules', 'Evidence and assumptions', 'What I’d do next'] as const;

export default function Notes() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  return (
    <div className="px-8 py-7 max-w-5xl mx-auto space-y-4">
      <div>
        <h1 className="text-[20px] font-semibold">Product notes</h1>
        <p className="text-[13px] text-muted">Written to be read without a presenter.</p>
      </div>
      <div className="flex gap-1 border-b border-line" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-3 py-2 text-[13px] font-medium -mb-px border-b-2 ${tab === t ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="space-y-4">
          <Card title="Thesis"><p className="text-[16px] font-medium">{scenario.thesis}</p></Card>
          <Card title="Five whys">
            <ol className="space-y-2 text-[14px]">
              {FIVE_WHYS.map((w, i) => (
                <li key={i} className="flex gap-3"><span className="tnum text-muted w-5">{i + 1}.</span><span className={i === 4 ? 'font-medium' : ''}>{w}</span></li>
              ))}
            </ol>
          </Card>
          <Callout>{scenario.verticalNote}</Callout>
        </div>
      )}

      {tab === 'AI vs rules' && (
        <Card>
          <table className="w-full text-[13px]">
            <thead><tr className="text-left text-xs text-muted"><th className="py-3 font-medium">Action</th><th className="py-3 font-medium">Class</th><th className="py-3 font-medium">Why</th><th className="py-3 font-medium">If wrong</th></tr></thead>
            <tbody>
              {AI_VS_RULE.map((r) => (
                <tr key={r.action} className="border-t border-line align-top">
                  <td className="py-2 pr-3 font-medium">{r.action}</td>
                  <td className="py-2 pr-3">{r.cls}</td>
                  <td className="py-2 pr-3 text-muted">{r.why}</td>
                  <td className="py-2 text-muted">{r.ifWrong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'Evidence and assumptions' && (
        <div className="space-y-4">
          <Callout tone="warn">{EVIDENCE_PROVENANCE}</Callout>
          <Card title="Verified (cited with caveats)">
            <table className="w-full text-[13px]">
              <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium w-[32%]">Claim</th><th className="py-2 font-medium">Source and sample</th><th className="py-2 font-medium">Status</th><th className="py-2 font-medium">Used for</th></tr></thead>
              <tbody>
                {EVIDENCE.map((e) => (
                  <tr key={e.claim} className="border-t border-line align-top">
                    <td className="py-2 pr-3 font-medium">{e.claim}</td>
                    <td className="py-2 pr-3 text-muted">{e.source} <a href={e.url} target="_blank" rel="noreferrer" className="text-accent underline break-all">Source</a></td>
                    <td className="py-2 pr-3">{e.status}</td>
                    <td className="py-2 text-muted">{e.usedFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Checked, could not confirm (not used in the product story)">
            <ul className="list-disc pl-5 text-[13px] space-y-1">{NOT_CONFIRMED.map((n) => <li key={n}>{n}</li>)}</ul>
          </Card>
          <Card title="Assumptions in the prototype">
            <table className="w-full text-[13px]">
              <tbody>
                {ASSUMPTIONS.map((a) => (
                  <tr key={a.item} className="border-t border-line first:border-0">
                    <td className="py-2 pr-3"><span className="chip bg-[#FEF3C7] text-human mr-2">Assumption</span>{a.item}</td>
                    <td className="py-2 text-muted">How I’d validate: {a.validate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Hypotheses to validate">
            <ul className="list-disc pl-5 text-[13px] space-y-1">{HYPOTHESES.map((h) => <li key={h}>{h}</li>)}</ul>
          </Card>
        </div>
      )}

      {tab === 'What I’d do next' && (
        <Card title="Next steps">
          <ol className="list-decimal pl-5 text-[14px] space-y-2">{NEXT_STEPS.map((n) => <li key={n}>{n}</li>)}</ol>
        </Card>
      )}
    </div>
  );
}
