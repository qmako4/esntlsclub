import type { Farm } from '../types';

/**
 * DEMO DATA. These listings are illustrative placeholders so the finder can be
 * built and tested. They are not real businesses and the FSA and stock fields
 * are not live. Replace with a verified source (e.g. the FSA's register of
 * raw drinking milk producers plus producer-submitted stock) before launch.
 */
export const FARMS: Farm[] = [
  { id: 'd1', name: 'Chalkdown Vending (demo)', kind: 'raw-milk', county: 'Wiltshire', lat: 51.35, lng: -1.99, fsaBadge: 'tested-30d', stock: 'in-stock', note: 'Self-serve vending machine, bring your own glass bottle.' },
  { id: 'd2', name: 'Meadowbank Dairy (demo)', kind: 'raw-milk', county: 'Cumbria', lat: 54.6, lng: -2.9, fsaBadge: 'registered', stock: 'low', note: 'Farm gate vending, restocked each morning.' },
  { id: 'd3', name: 'Hollin Hill Farm (demo)', kind: 'regenerative', county: 'North Yorkshire', lat: 54.2, lng: -1.1, fsaBadge: 'registered', stock: 'in-stock', note: 'Pasture-fed beef and eggs, holistic grazing.' },
  { id: 'd4', name: 'Marsh Lane Raw (demo)', kind: 'raw-milk', county: 'Norfolk', lat: 52.75, lng: 1.2, fsaBadge: 'tested-30d', stock: 'out', note: 'Vending machine, usually sells out by midday.' },
  { id: 'd5', name: 'Brook Valley Farm (demo)', kind: 'regenerative', county: 'Devon', lat: 50.75, lng: -3.7, fsaBadge: 'pending', stock: 'in-stock', note: 'Regenerative veg box and pastured pork.' },
  { id: 'd6', name: 'Upland Springs Dairy (demo)', kind: 'raw-milk', county: 'Powys', lat: 52.4, lng: -3.4, fsaBadge: 'tested-30d', stock: 'in-stock', note: 'Jersey herd, farm shop collection.' },
  { id: 'd7', name: 'Heatherfield Farm (demo)', kind: 'regenerative', county: 'Perthshire', lat: 56.5, lng: -3.6, fsaBadge: 'registered', stock: 'low', note: 'Silvopasture lamb and heritage grains.' },
  { id: 'd8', name: 'Orchard End Raw Milk (demo)', kind: 'raw-milk', county: 'Kent', lat: 51.2, lng: 0.7, fsaBadge: 'registered', stock: 'in-stock', note: 'Vending machine plus eggs honesty box.' },
  { id: 'd9', name: 'Longfield Regen (demo)', kind: 'regenerative', county: 'Oxfordshire', lat: 51.7, lng: -1.4, fsaBadge: 'registered', stock: 'in-stock', note: 'No-till arable and pastured poultry.' },
  { id: 'd10', name: 'Tarn Beck Dairy (demo)', kind: 'raw-milk', county: 'Lancashire', lat: 53.9, lng: -2.6, fsaBadge: 'pending', stock: 'low', note: 'Awaiting latest test certificate.' },
];

export const FSA_LABEL: Record<Farm['fsaBadge'], string> = {
  'tested-30d': 'FSA registered · tested in last 30 days',
  registered: 'FSA registered',
  pending: 'Test result pending',
};

export const STOCK_LABEL: Record<Farm['stock'], string> = { 'in-stock': 'In stock', low: 'Low stock', out: 'Sold out' };
