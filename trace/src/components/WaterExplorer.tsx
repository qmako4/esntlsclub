import { useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, Filter, Lock, Search } from 'lucide-react';
import { BEST_CITIES, LOWEST_CITIES, filterAdvice, hardnessBand, searchWater } from '../data/water';
import { usePlus } from '../context/PlusContext';
import type { WaterProfile } from '../types';

const MAX_PPM = 400;

function ProfileCard({ w }: { w: WaterProfile }) {
  const { isPlus, openPaywall } = usePlus();
  const band = hardnessBand(w.hardnessPpm);
  const pct = Math.min(100, (w.hardnessPpm / MAX_PPM) * 100);
  return (
    <article className="card space-y-5 p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{w.region} · {w.area}</p>
          <h2 className="mt-1 text-[26px] leading-tight">{w.place}</h2>
        </div>
        {w.traceScore !== undefined && (
          <div className="text-right"><p className="tnum font-serif text-[34px] leading-none">{w.traceScore.toFixed(1)}</p><p className="eyebrow mt-1">Water score</p></div>
        )}
      </header>

      <div>
        <div className="flex items-baseline justify-between"><span className="text-[14px] font-semibold">Hardness · {band.label}</span><span className="tnum text-[14px] text-slate2">~{w.hardnessPpm} ppm</span></div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`Hardness about ${w.hardnessPpm} parts per million, ${band.label}`}>
          <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
        </div>
        <div className="tnum mt-1 flex justify-between text-[11px] text-slate2"><span>0</span><span>200</span><span>400+</span></div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-[14px]">
        <div className="rounded-2xl bg-alabaster p-3"><dt className="eyebrow">Limescale risk</dt><dd className="mt-1 font-semibold">{band.limescale}</dd></div>
        <div className="rounded-2xl bg-alabaster p-3"><dt className="eyebrow">Chlorine</dt><dd className="mt-1 font-semibold">{w.chlorine} (typical)</dd></div>
        <div className="col-span-2 rounded-2xl bg-alabaster p-3"><dt className="eyebrow">PFAS</dt><dd className="mt-1 font-semibold">Not confirmed for this area</dd><dd className="mt-0.5 text-[12px] text-slate2">PFAS monitoring varies by supplier. Check your supplier's latest water quality report.</dd></div>
      </dl>

      {/* Trace+ full lab breakdown */}
      <div className="relative overflow-hidden rounded-2xl border border-line">
        <div className="space-y-2 p-4" aria-hidden={!isPlus}>
          {['Nitrate', 'Lead', 'Trihalomethanes', 'Fluoride'].map((k) => (
            <div key={k} className="flex items-center justify-between text-[14px]"><span>{k}</span><span className={`tnum text-slate2 ${isPlus ? '' : 'select-none blur-sm'}`}>{isPlus ? 'Supplier data not connected yet' : '0.00 mg/l'}</span></div>
          ))}
        </div>
        {!isPlus && (
          <button className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/70 backdrop-blur-[2px]" onClick={() => openPaywall('The full postcode water lab breakdown is part of Trace+.')}>
            <Lock size={18} aria-hidden /><span className="text-[14px] font-semibold">Full lab breakdown</span><span className="text-[12px] font-bold text-forest">Unlock with Trace+</span>
          </button>
        )}
      </div>

      <section>
        <h3 className="flex items-center gap-2 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-forest"><Filter size={14} aria-hidden /> Filter guide for this water</h3>
        <ul className="mt-3 space-y-3">
          {filterAdvice(w.hardnessPpm).map((f) => <li key={f.title}><p className="text-[14px] font-semibold">{f.title}</p><p className="text-[13px] leading-snug text-slate2">{f.body}</p></li>)}
        </ul>
      </section>
    </article>
  );
}

export default function WaterExplorer() {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<WaterProfile | null>(null);
  const { profiles, kind } = useMemo(() => searchWater(q), [q]);
  const showSingle = selected ?? (kind === 'postcode' && profiles.length === 1 ? profiles[0] : null);

  return (
    <div className="space-y-5">
      <div className="card flex items-center gap-2 p-2 pl-4">
        <Search size={18} className="text-slate2" aria-hidden />
        <label className="sr-only" htmlFor="water-q">UK postcode or city</label>
        <input id="water-q" className="min-h-[44px] flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate2/70" placeholder="Postcode or city, e.g. RG1 1AA" value={q} onChange={(e) => { setQ(e.target.value); setSelected(null); }} autoComplete="postal-code" />
      </div>

      {q.trim() && kind === 'postcode' && profiles.length === 0 && (
        <div className="flex gap-3 rounded-2xl border border-line bg-white p-4 text-[14px]" role="status"><AlertCircle size={18} className="mt-0.5 shrink-0 text-slate2" aria-hidden /><p className="text-slate2">This postcode area isn't in Trace's regional dataset yet. Use your water supplier's postcode checker for exact figures.</p></div>
      )}

      {showSingle && <ProfileCard w={showSingle} />}

      {!showSingle && kind === 'name' && profiles.length > 0 && (
        <ul className="card divide-y divide-line overflow-hidden">
          {profiles.map((w) => <li key={w.area}><button className="flex min-h-[52px] w-full items-center justify-between px-4 py-2 text-left" onClick={() => setSelected(w)}><span className="text-[15px] font-medium">{w.place}</span><span className="tnum text-[13px] text-slate2">{w.area} · ~{w.hardnessPpm} ppm</span></button></li>)}
        </ul>
      )}

      {!q.trim() && (
        <>
          <section>
            <h2 className="text-[24px]">UK tap water: best vs worst</h2>
            <p className="mt-1 text-[13px] text-slate2">City scores out of 10 from the 2026 dataset supplied to Trace.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {([['Cleanest 5', BEST_CITIES, 'text-forest'], ['Lowest-scoring major cities', LOWEST_CITIES, 'text-flag']] as const).map(([title, list, colour]) => (
                <div key={title} className="card p-4">
                  <h3 className="eyebrow font-sans">{title}</h3>
                  <ol className="mt-2 space-y-2">
                    {list.map((c) => <li key={c.city} className="flex items-baseline justify-between gap-2 text-[14px]"><span className="truncate">{c.city}</span><span className={`tnum font-serif text-[20px] ${colour}`}>{c.score.toFixed(1)}</span></li>)}
                  </ol>
                </div>
              ))}
            </div>
          </section>
          <p className="text-[12px] leading-snug text-slate2">Hardness and chlorine figures are indicative regional estimates, not lab results for your tap. UK tap water must meet legal safety standards. See the <a className="inline-flex items-center gap-0.5 underline underline-offset-2" href="https://www.dwi.gov.uk" target="_blank" rel="noreferrer">Drinking Water Inspectorate<ExternalLink size={11} aria-hidden /></a> and your supplier for official data.</p>
        </>
      )}
    </div>
  );
}
