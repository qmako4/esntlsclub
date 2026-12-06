import { useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import { Info, MapPin } from 'lucide-react';
import { FARMS, FSA_LABEL, STOCK_LABEL } from '../data/farms';
import type { Farm, FarmKind, StockStatus } from '../types';
import Segmented from './Segmented';

const STOCK_COLOUR: Record<StockStatus, string> = { 'in-stock': '#1B3B2B', low: '#A9690B', out: '#B4442F' };

export default function FarmFinder() {
  const [view, setView] = useState<'map' | 'list'>('map');
  const [kind, setKind] = useState<'all' | FarmKind>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [testedOnly, setTestedOnly] = useState(false);
  const [q, setQ] = useState('');

  const farms = useMemo(() => FARMS.filter((f) =>
    (kind === 'all' || f.kind === kind) &&
    (!inStockOnly || f.stock === 'in-stock') &&
    (!testedOnly || f.fsaBadge === 'tested-30d') &&
    (!q.trim() || f.county.toLowerCase().includes(q.trim().toLowerCase()) || f.name.toLowerCase().includes(q.trim().toLowerCase())),
  ), [kind, inStockOnly, testedOnly, q]);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 rounded-2xl border border-line bg-white p-4 text-[13px] leading-snug text-slate2" role="note">
        <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
        <p><strong className="text-ink">Demo listings.</strong> These farms are placeholders, and the FSA and stock fields aren't live yet. Connect a verified source before launch.</p>
      </div>

      <input className="input" placeholder="Search by county or name" aria-label="Search farms" value={q} onChange={(e) => setQ(e.target.value)} />

      <Segmented label="Type" value={kind} onChange={(v) => setKind(v as typeof kind)} options={[{ value: 'all', label: 'All' }, { value: 'raw-milk', label: 'Raw milk' }, { value: 'regenerative', label: 'Regenerative' }]} />

      <div className="flex flex-wrap gap-4 text-[14px]">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#1B3B2B]" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} /> In stock only</label>
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#1B3B2B]" checked={testedOnly} onChange={(e) => setTestedOnly(e.target.checked)} /> Tested in last 30 days</label>
      </div>

      <Segmented label="View" value={view} onChange={(v) => setView(v as typeof view)} options={[{ value: 'map', label: 'Map' }, { value: 'list', label: `List (${farms.length})` }]} />

      {view === 'map' && (
        <div className="h-[380px] overflow-hidden rounded-3xl border border-line shadow-lift">
          <MapContainer center={[54.2, -2.6]} zoom={5} scrollWheelZoom={false} className="h-full w-full">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {farms.map((f) => (
              <CircleMarker key={f.id} center={[f.lat, f.lng]} radius={f.kind === 'raw-milk' ? 10 : 8} pathOptions={{ color: '#fff', weight: 2, fillColor: STOCK_COLOUR[f.stock], fillOpacity: 0.95 }}>
                <Popup><div className="text-[13px]"><strong>{f.name}</strong><br />{f.county} · {STOCK_LABEL[f.stock]}<br />{FSA_LABEL[f.fsaBadge]}</div></Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}
      {view === 'map' && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate2">{(Object.keys(STOCK_LABEL) as StockStatus[]).map((s) => <span key={s} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STOCK_COLOUR[s] }} />{STOCK_LABEL[s]}</span>)}</p>
      )}

      {view === 'list' && (
        <ul className="space-y-3">
          {farms.map((f) => <FarmRow key={f.id} f={f} />)}
          {farms.length === 0 && <li className="card p-5 text-[14px] text-slate2">No listings match those filters.</li>}
        </ul>
      )}
    </div>
  );
}

function FarmRow({ f }: { f: Farm }) {
  return (
    <li className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="font-serif text-[19px] leading-tight">{f.name}</h3><p className="mt-0.5 flex items-center gap-1 text-[13px] text-slate2"><MapPin size={12} aria-hidden /> {f.county} · {f.kind === 'raw-milk' ? 'Raw milk' : 'Regenerative farm'}</p></div>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: STOCK_COLOUR[f.stock] }}>{STOCK_LABEL[f.stock]}</span>
      </div>
      <p className="mt-2 text-[13px] text-slate2">{f.note}</p>
      <p className="mt-2 inline-block rounded-full border border-line bg-alabaster px-2.5 py-1 text-[11px] font-semibold">{FSA_LABEL[f.fsaBadge]}</p>
    </li>
  );
}
