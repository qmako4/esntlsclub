import { Suspense, lazy, useState } from 'react';
import Segmented from './Segmented';
import WaterExplorer from './WaterExplorer';
const FarmFinder = lazy(() => import('./FarmFinder'));

export default function WaterFarmsScreen() {
  const [sub, setSub] = useState<'water' | 'farms'>('water');
  return (
    <div className="space-y-5">
      <header><p className="eyebrow">Water &amp; Farms</p><h1 className="mt-1 text-[34px] leading-[1.05]">{sub === 'water' ? 'Your water, by postcode' : 'Raw milk & regenerative farms'}</h1></header>
      <Segmented label="Section" value={sub} onChange={(v) => setSub(v as typeof sub)} options={[{ value: 'water', label: 'Tap water' }, { value: 'farms', label: 'Raw milk & farms' }]} />
      {sub === 'water' ? <WaterExplorer /> : <Suspense fallback={<p className="py-10 text-center text-[14px] text-slate2">Loading map…</p>}><FarmFinder /></Suspense>}
    </div>
  );
}
