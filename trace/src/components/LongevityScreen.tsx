import { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { FOOD_SHOP, HABITS, PURE_WATERS, SKIN_CHECKS, SKIN_ROUTINE, SUPPLEMENTS, WATER_LABEL_TIPS } from '../data/longevity';
import { dayKey, useLocalStorage, weekKey } from '../hooks/useLocalStorage';
import Segmented from './Segmented';

type Sub = 'shop' | 'supps' | 'waters' | 'skin';

function Check2({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 py-1 text-[14px]">
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${checked ? 'border-forest bg-forest text-white' : 'border-[#CFCFCF] bg-white'}`}>{checked && <Check size={14} aria-hidden />}</span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      <span className={checked ? 'text-slate2 line-through' : ''}>{children}</span>
    </label>
  );
}

function useChecks(key: string) {
  const [map, setMap] = useLocalStorage<Record<string, boolean>>(key, {});
  return [map, (id: string) => setMap((m) => ({ ...m, [id]: !m[id] })), () => setMap({})] as const;
}

function Shop() {
  const [checks, toggle, reset] = useChecks(`trace:shop:${weekKey()}`);
  const total = FOOD_SHOP.reduce((n, g) => n + g.items.length, 0);
  const done = Object.values(checks).filter(Boolean).length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="tnum text-[14px] text-slate2">{done} of {total} this week</p><button className="text-[13px] font-semibold text-forest underline underline-offset-4" onClick={reset}>Reset week</button></div>
      {FOOD_SHOP.map((g) => (
        <section key={g.id} className="card p-5">
          <h2 className="text-[22px]">{g.title}</h2>
          <p className="mt-1 text-[13px] leading-snug text-slate2">{g.why}</p>
          <div className="mt-3 divide-y divide-line">{g.items.map((it) => <Check2 key={it} checked={!!checks[`${g.id}:${it}`]} onChange={() => toggle(`${g.id}:${it}`)}>{it}</Check2>)}</div>
        </section>
      ))}
      <p className="text-[12px] text-slate2">Store-agnostic by design: buy from your local butcher, farm shop, market or any supermarket.</p>
    </div>
  );
}

function Supplements() {
  const [checks, toggle] = useChecks('trace:supp-checks');
  const [open, setOpen] = useState<string | null>('ashwagandha');
  return (
    <div className="space-y-4">
      <div className="flex gap-3 rounded-2xl border border-line bg-white p-4 text-[13px] leading-snug text-slate2" role="note"><AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><p><strong className="text-ink">Not medical advice.</strong> Ranges show what research commonly uses. Speak to a GP or pharmacist before starting a supplement, especially if you take medication, are pregnant or have a health condition.</p></div>
      {SUPPLEMENTS.map((s) => {
        const isOpen = open === s.id;
        return (
          <section key={s.id} className="card overflow-hidden">
            <button className="flex w-full items-start justify-between gap-3 p-5 text-left" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
              <span><span className="block font-serif text-[21px] leading-tight">{s.name}</span><span className="mt-1 block text-[13px] text-slate2">{s.form}</span></span>
              <span className="mt-1 text-[13px] font-semibold text-forest">{isOpen ? 'Close' : 'Label check'}</span>
            </button>
            {isOpen && (
              <div className="border-t border-line px-5 pb-5 pt-3">
                <p className="text-[13px] text-slate2">{s.studied}</p>
                <h3 className="eyebrow mt-3 font-sans">Read the label</h3>
                <div className="mt-1 divide-y divide-line">{s.checklist.map((c) => <Check2 key={c} checked={!!checks[`${s.id}:${c}`]} onChange={() => toggle(`${s.id}:${c}`)}>{c}</Check2>)}</div>
                <p className="mt-3 rounded-2xl bg-alabaster p-3 text-[13px] leading-snug"><strong>Caution:</strong> {s.caution}</p>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function PureWaters() {
  return (
    <div className="space-y-4">
      <section className="card p-5">
        <h2 className="text-[22px]">Glass-bottled, microplastic-free</h2>
        <ul className="mt-3 space-y-2 text-[14px] leading-snug">{WATER_LABEL_TIPS.map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />{t}</li>)}</ul>
      </section>
      <ul className="space-y-3">
        {PURE_WATERS.map((w) => (
          <li key={w.name} className="card p-4">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-serif text-[20px] leading-tight">{w.name}</h3><p className="text-[13px] text-slate2">{w.origin}</p></div><span className="shrink-0 rounded-full border border-line bg-alabaster px-2.5 py-1 text-[11px] font-semibold">{w.format}</span></div>
            <p className="mt-2 text-[13px] leading-snug text-slate2">{w.note}</p>
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-slate2">Packaging changes. Always confirm the bottle material and mineral analysis on the pack.</p>
    </div>
  );
}

function SkinHabits() {
  const [habits, toggle] = useChecks(`trace:habits:${dayKey()}`);
  const [skin, toggleSkin] = useChecks('trace:skin-checks');
  const done = HABITS.filter((h) => habits[h.id]).length;
  return (
    <div className="space-y-4">
      <section className="card p-5">
        <div className="flex items-baseline justify-between"><h2 className="text-[22px]">Today</h2><span className="tnum text-[14px] text-slate2">{done} of {HABITS.length}</span></div>
        <div className="mt-2 divide-y divide-line">
          {HABITS.map((h) => (
            <div key={h.id} className="py-1"><Check2 checked={!!habits[h.id]} onChange={() => toggle(h.id)}><span className="font-semibold">{h.title}</span></Check2><p className="-mt-1 pb-2 pl-9 text-[13px] leading-snug text-slate2">{h.detail}</p></div>
          ))}
        </div>
      </section>
      <section className="card p-5">
        <h2 className="text-[22px]">Skin longevity</h2>
        <div className="mt-3 space-y-4">
          {SKIN_ROUTINE.map((r) => (
            <div key={r.when}><h3 className="eyebrow font-sans">{r.when}</h3><ol className="mt-1.5 list-decimal space-y-1.5 pl-5 text-[14px] leading-snug">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
          ))}
        </div>
        <h3 className="eyebrow mt-5 font-sans">Label checks</h3>
        <div className="mt-1 divide-y divide-line">{SKIN_CHECKS.map((c) => <Check2 key={c} checked={!!skin[c]} onChange={() => toggleSkin(c)}>{c}</Check2>)}</div>
      </section>
    </div>
  );
}

export default function LongevityScreen() {
  const [sub, setSub] = useState<Sub>('shop');
  return (
    <div className="space-y-5">
      <header><p className="eyebrow">Daily longevity protocol</p><h1 className="mt-1 text-[34px] leading-[1.05]">Clean living, simply</h1></header>
      <Segmented label="Protocol section" value={sub} onChange={(v) => setSub(v as Sub)} options={[{ value: 'shop', label: 'Shop' }, { value: 'supps', label: 'Supps' }, { value: 'waters', label: 'Waters' }, { value: 'skin', label: 'Skin' }]} />
      {sub === 'shop' && <Shop />}
      {sub === 'supps' && <Supplements />}
      {sub === 'waters' && <PureWaters />}
      {sub === 'skin' && <SkinHabits />}
    </div>
  );
}
