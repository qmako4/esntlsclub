import { ArrowRight, Droplets, ScanLine, Sprout } from 'lucide-react';
import type { Tab } from '../types';
import { readHistory } from '../services/productLookup';
import { usePlus } from '../context/PlusContext';
import Hero3D from './Hero3D';

const RULES = [
  ['Processing (NOVA)', 'NOVA 2: −0.5 · NOVA 3: −1.5 · NOVA 4: −3.5'],
  ['Risky additives', 'Emulsifiers, sweeteners, nitrites, synthetic dyes: −0.75 to −1.5 each'],
  ['Refined seed oils', 'Rapeseed, sunflower or soybean oil: −0.5'],
  ['Sugar or sodium', 'Over 15g sugars or 1.5g sodium per 100g: up to −2.0'],
  ['Organic or high fibre', '+0.5'],
];

export default function HomeScreen({ go }: { go: (t: Tab) => void }) {
  const { isPlus, openPaywall } = usePlus();
  const history = readHistory().slice(0, 3);
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-3 pt-1">
        <img src="/trace-logo.png" alt="" className="h-10 w-10 rounded-xl" width={40} height={40} />
        <span className="font-serif text-[26px] leading-none">Trace</span>
        <button className="ml-auto rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-bold text-forest" onClick={() => openPaywall()}>{isPlus ? 'Trace+ preview' : 'Get Trace+'}</button>
      </header>

      <section>
        <p className="eyebrow">UK health transparency</p>
        <h1 className="mt-2 text-[44px] leading-[1.02]">Know what's<br />in it.</h1>
        <p className="mt-3 max-w-sm text-[16px] leading-snug text-slate2">Scan food, check your tap water, find raw milk and farms, and build a simple daily longevity routine.</p>
      </section>

      <Hero3D />

      <div className="flex gap-3">
        <button className="btn-primary flex-1 whitespace-nowrap" onClick={() => go('scan')}><ScanLine size={18} aria-hidden /> Scan food</button>
        <button className="btn-ghost flex-1 whitespace-nowrap" onClick={() => go('water')}><Droplets size={18} aria-hidden /> Check water</button>
      </div>

      <section className="grid grid-cols-1 gap-3">
        {([
          ['scan', ScanLine, 'Scored 1 to 10', 'Every score shows exactly where points were lost or gained.'],
          ['water', Droplets, 'Water by postcode', 'Hardness, limescale risk and the right kind of filter.'],
          ['longevity', Sprout, 'Daily protocol', 'Food shop, supplements, pure waters, skin and habits.'],
        ] as const).map(([tab, Icon, title, body]) => (
          <button key={tab} onClick={() => go(tab)} className="card flex items-center gap-4 p-4 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest-100 text-forest"><Icon size={20} aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{title}</span><span className="block text-[13px] leading-snug text-slate2">{body}</span></span>
            <ArrowRight size={18} className="text-slate2" aria-hidden />
          </button>
        ))}
      </section>

      {history.length > 0 && (
        <section>
          <h2 className="eyebrow mb-2 font-sans">Recently scanned</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {history.map((h) => <li key={h.code} className="flex items-center justify-between gap-3 px-4 py-3"><span className="truncate text-[14px] font-medium">{h.name}</span><span className="tnum font-serif text-[22px]">{h.score.toFixed(1)}</span></li>)}
          </ul>
        </section>
      )}

      <section className="rounded-3xl bg-ink p-5 text-white">
        <h2 className="text-[24px]">How the score works</h2>
        <p className="mt-1 text-[13px] text-white/65">Start at 10. These rules are fixed and visible on every result.</p>
        <dl className="mt-4 divide-y divide-white/10 text-[14px]">
          {RULES.map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 py-2.5"><dt className="font-semibold">{k}</dt><dd className="text-white/70">{v}</dd></div>)}
        </dl>
        <p className="mt-3 text-[12px] text-white/50">Product data comes from Open Food Facts. Final score is clamped between 1.0 and 10.0.</p>
      </section>
    </div>
  );
}
