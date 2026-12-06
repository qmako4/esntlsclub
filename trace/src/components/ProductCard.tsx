import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Database, Lightbulb, ShieldAlert } from 'lucide-react';
import type { OffProduct, ScoreResult } from '../types';
import { suggestSwaps } from '../data/swaps';
import ScoreRing from './ScoreRing';

interface Props {
  product: OffProduct;
  result: ScoreResult;
  fromCache?: boolean;
  violations?: string[];
}

const NUTRI_COLOUR: Record<string, string> = { a: '#1B7A47', b: '#6BA43A', c: '#D9A400', d: '#D9701A', e: '#C0392B' };

export default function ProductCard({ product, result, fromCache, violations = [] }: Props) {
  const [open, setOpen] = useState(false);
  const swap = result.score < 8 ? suggestSwaps(product.categories_tags) : null;
  const nutri = product.nutriscore_grade?.toLowerCase();
  const name = product.product_name || 'Unnamed product';

  return (
    <article className="overflow-hidden rounded-3xl border border-line shadow-lift" aria-label={`Result for ${name}`}>
      {/* Light: identity and score */}
      <div className="bg-white p-5">
        <div className="flex items-start gap-4">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-line bg-alabaster">
            {product.image_front_url ? (
              <img src={product.image_front_url} alt={name} className="h-full w-full object-contain" loading="lazy" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[11px] text-slate2">No image</div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            {product.brands && <p className="eyebrow truncate">{product.brands}</p>}
            <h2 className="mt-1 text-[22px] leading-tight text-ink">{name}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {nutri && NUTRI_COLOUR[nutri] && (
                <span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: NUTRI_COLOUR[nutri] }}>Nutri-Score {nutri.toUpperCase()}</span>
              )}
              {product.nova_group ? <span className="tnum rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-slate2">NOVA {product.nova_group}</span> : null}
              {fromCache && <span className="flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-slate2"><Database size={11} aria-hidden /> Saved on device</span>}
            </div>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <ScoreRing score={result.score} size={132} />
          <p className="max-w-[11rem] text-[13px] leading-snug text-slate2">
            Trace score out of 10. Starts at 10 and loses points for processing, risky additives, seed oils, sugar and salt.
          </p>
        </div>
      </div>

      {/* Dark: flags vs positives */}
      <div className="space-y-5 bg-ink p-5 text-white">
        {violations.length > 0 && (
          <div className="flex gap-3 rounded-2xl border border-[#F08A74]/40 bg-[#F08A74]/10 p-3" role="alert">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[#F08A74]" aria-hidden />
            <div>
              <p className="text-[13px] font-semibold">Breaks your filters</p>
              <p className="text-[13px] text-white/75">{violations.join(' · ')}</p>
            </div>
          </div>
        )}
        <section aria-label="Red flags">
          <h3 className="flex items-center gap-2 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#F08A74]"><AlertTriangle size={14} aria-hidden /> Red flags</h3>
          {result.redFlags.length ? (
            <ul className="mt-2 space-y-2 text-[14px] leading-snug text-white/90">
              {result.redFlags.map((f) => <li key={f} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#F08A74]" />{f}</li>)}
            </ul>
          ) : <p className="mt-2 text-[14px] text-white/70">Nothing flagged from the data we have.</p>}
        </section>
        <section aria-label="Positives">
          <h3 className="flex items-center gap-2 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7FD1A4]"><CheckCircle2 size={14} aria-hidden /> Positives</h3>
          {result.positives.length ? (
            <ul className="mt-2 space-y-2 text-[14px] leading-snug text-white/90">
              {result.positives.map((f) => <li key={f} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FD1A4]" />{f}</li>)}
            </ul>
          ) : <p className="mt-2 text-[14px] text-white/70">No standout positives found.</p>}
        </section>
        {result.missing.length > 0 && (
          <p className="text-[12px] leading-snug text-white/55">Missing data: {result.missing.join(', ')}. The score may be higher or lower with full information.</p>
        )}
      </div>

      {/* Light: breakdown and swaps */}
      <div className="bg-white p-5">
        <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="eyebrow">How this score was built</span>
          <ChevronDown size={18} className={`text-slate2 transition ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        {open && (
          <ul className="mt-3 divide-y divide-line text-[14px]">
            <li className="flex justify-between py-2"><span>Starting score</span><span className="tnum font-semibold">10.0</span></li>
            {result.items.map((i, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3 py-2">
                <span><span className="font-medium">{i.label}</span><span className="block text-[12px] text-slate2">{i.detail}</span></span>
                <span className={`tnum shrink-0 font-semibold ${i.delta < 0 ? 'text-flag' : 'text-forest'}`}>{i.delta > 0 ? '+' : '−'}{Math.abs(i.delta).toFixed(2)}</span>
              </li>
            ))}
            <li className="flex justify-between py-2 font-semibold"><span>Final (clamped 1 to 10)</span><span className="tnum">{result.score.toFixed(1)}</span></li>
          </ul>
        )}
        {swap && (
          <div className="mt-5 rounded-2xl bg-forest-100 p-4">
            <h3 className="flex items-center gap-2 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-forest"><Lightbulb size={14} aria-hidden /> Cleaner swaps: {swap.title}</h3>
            <ul className="mt-2 space-y-1.5 text-[14px] leading-snug text-ink">
              {swap.ideas.map((s) => <li key={s}>· {s}</li>)}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}
