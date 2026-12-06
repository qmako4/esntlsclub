import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { Barcode, Camera, FileText, Loader2, Lock, Search, SlidersHorizontal } from 'lucide-react';
import type { OffProduct, ScoreResult } from '../types';
import { FREE_SCANS_PER_DAY, LookupError, hasScannedToday, lookupBarcode, normaliseBarcode, pushHistory, readHistory, recordScan, scansUsedToday } from '../services/productLookup';
import { filterViolations, scoreProduct } from '../utils/scoreEngine';
import { usePlus } from '../context/PlusContext';
const Scanner = lazy(() => import('./Scanner'));
import ProductCard from './ProductCard';
import LabelScanner from './LabelScanner';
import Segmented from './Segmented';

type Mode = 'camera' | 'manual' | 'label';
const EXAMPLES = [{ code: '3017620422003', name: 'Hazelnut spread' }, { code: '5449000000996', name: 'Cola' }];

interface Shown { product: OffProduct; result: ScoreResult; fromCache: boolean }

export default function ScanScreen() {
  const { isPlus, openPaywall, filters, setFilters } = usePlus();
  const [mode, setMode] = useState<Mode>('camera');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ kind: string; message: string } | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [history, setHistory] = useState(readHistory);
  const [showFilters, setShowFilters] = useState(false);

  const lookup = useCallback(async (raw: string) => {
    const code = normaliseBarcode(raw);
    if (!code) { setError({ kind: 'invalid', message: 'Enter a barcode with 8 to 14 digits.' }); return; }
    if (!isPlus && !hasScannedToday(code) && scansUsedToday() >= FREE_SCANS_PER_DAY) {
      openPaywall(`You have used your ${FREE_SCANS_PER_DAY} free scans for today.`);
      return;
    }
    setLoading(true); setError(null);
    try {
      const { product, fromCache } = await lookupBarcode(code);
      const result = scoreProduct(product);
      recordScan(code);
      pushHistory({ code, name: product.product_name || 'Unnamed product', brand: product.brands, at: Date.now(), score: result.score });
      setHistory(readHistory());
      setShown({ product, result, fromCache });
      setMode('manual');
    } catch (e) {
      const err = e instanceof LookupError ? e : new LookupError('network', 'Something went wrong. Try again.');
      setError({ kind: err.kind, message: err.message });
    } finally {
      setLoading(false);
    }
  }, [isPlus, openPaywall]);

  const analyseLabel = (product: OffProduct) => {
    setError(null);
    setShown({ product, result: scoreProduct(product), fromCache: false });
  };

  const violations = useMemo(() => (shown ? filterViolations(shown.result, filters) : []), [shown, filters]);
  const used = scansUsedToday();

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Scan</p>
        <h1 className="mt-1 text-[34px] leading-[1.05]">What's really in it?</h1>
        {!isPlus && <p className="tnum mt-2 text-[13px] text-slate2">{Math.max(0, FREE_SCANS_PER_DAY - used)} of {FREE_SCANS_PER_DAY} free scans left today</p>}
      </header>

      <Segmented
        label="Scan method"
        value={mode}
        onChange={(m) => { setMode(m as Mode); setError(null); }}
        options={[
          { value: 'camera', label: 'Camera', icon: <Camera size={15} aria-hidden /> },
          { value: 'manual', label: 'Barcode', icon: <Barcode size={15} aria-hidden /> },
          { value: 'label', label: 'Label', icon: <FileText size={15} aria-hidden /> },
        ]}
      />

      {mode === 'camera' && (
        <Suspense fallback={<div className="flex h-[260px] items-center justify-center rounded-3xl border border-line bg-white text-[14px] text-slate2"><Loader2 className="mr-2 animate-spin" size={16} /> Starting camera…</div>}>
          <Scanner onDetect={(c) => void lookup(c)} />
        </Suspense>
      )}

      {mode === 'manual' && (
        <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void lookup(input); }}>
          <label className="block">
            <span className="eyebrow">Barcode number</span>
            <div className="mt-1.5 flex gap-2">
              <input className="input tnum" inputMode="numeric" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. 5449000000996" aria-describedby="barcode-help" />
              <button className="btn-primary px-4" type="submit" disabled={loading} aria-label="Look up barcode">{loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}</button>
            </div>
          </label>
          <p id="barcode-help" className="text-[12px] text-slate2">The number printed under the barcode. Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => <button key={e.code} type="button" className="rounded-full border border-line bg-alabaster px-3 py-1.5 text-[13px] font-medium" onClick={() => { setInput(e.code); void lookup(e.code); }}>{e.name}</button>)}
          </div>
        </form>
      )}

      {mode === 'camera' && loading && <p className="flex items-center justify-center gap-2 text-[14px] text-slate2"><Loader2 className="animate-spin" size={16} /> Looking up product…</p>}

      {error && (
        <div className="rounded-2xl border border-line bg-white p-4 text-[14px]" role="alert">
          <p className="font-semibold text-ink">{error.kind === 'not-found' ? 'Not in the database' : 'Could not look that up'}</p>
          <p className="mt-1 text-slate2">{error.message}</p>
          {error.kind === 'not-found' && <button className="btn-ghost mt-3 min-h-[40px] px-4 text-[14px]" onClick={() => { setMode('label'); setError(null); }}>Scan the ingredients label instead</button>}
        </div>
      )}

      {mode === 'label' && <LabelScanner onAnalyse={analyseLabel} />}

      {/* Trace+ red-flag filters */}
      <section className="card p-4">
        <button className="flex w-full items-center justify-between text-left" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
          <span className="flex items-center gap-2 text-[15px] font-semibold"><SlidersHorizontal size={16} aria-hidden /> Red-flag filters {!isPlus && <span className="flex items-center gap-1 rounded-full bg-forest-100 px-2 py-0.5 text-[11px] font-bold text-forest"><Lock size={10} aria-hidden /> Trace+</span>}</span>
          <span className="text-[13px] text-slate2">{showFilters ? 'Hide' : 'Edit'}</span>
        </button>
        {showFilters && (
          <div className="mt-3 space-y-1">
            {([['seedOilFree', 'Seed-oil free'], ['zeroEmulsifiers', 'Zero emulsifiers'], ['lowMicroplastics', 'Low microplastics (no plastic packs)']] as const).map(([key, label]) => (
              <label key={key} className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 text-[14px]">
                <span>{label}</span>
                <input type="checkbox" className="h-5 w-5 accent-[#1B3B2B]" checked={filters[key]} onChange={(e) => (isPlus ? setFilters({ ...filters, [key]: e.target.checked }) : openPaywall('Custom red-flag filters are part of Trace+.'))} />
              </label>
            ))}
          </div>
        )}
      </section>

      {shown && <ProductCard product={shown.product} result={shown.result} fromCache={shown.fromCache} violations={violations} />}

      {history.length > 0 && (
        <section aria-label="Recent scans">
          <h2 className="eyebrow mb-2 font-sans">Recent scans</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {history.slice(0, 6).map((h) => (
              <li key={h.code}>
                <button className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2 text-left" onClick={() => void lookup(h.code)}>
                  <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{h.name}</span>{h.brand && <span className="block truncate text-[12px] text-slate2">{h.brand}</span>}</span>
                  <span className="tnum font-serif text-[22px]">{h.score.toFixed(1)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
