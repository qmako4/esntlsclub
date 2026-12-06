import type { WaterProfile } from '../types';

/**
 * INDICATIVE regional estimates keyed by postcode area, not lab results.
 * Hardness is total hardness in mg/l CaCO3 (ppm). `traceScore` is the 2026
 * city dataset supplied for Trace and should be sourced before publishing.
 * Always point users to their own supplier's postcode checker for exact figures.
 */
const p = (area: string, place: string, region: string, hardnessPpm: number, chlorine: WaterProfile['chlorine'], traceScore?: number): WaterProfile =>
  ({ area, place, region, hardnessPpm, chlorine, traceScore });

export const WATER_PROFILES: WaterProfile[] = [
  // Scoreboard cities (supplied dataset)
  p('TS', 'Middlesbrough', 'North East', 120, 'Low', 9.7),
  p('PR', 'Preston', 'North West', 35, 'Low', 9.6),
  p('SA', 'Swansea', 'Wales', 45, 'Low', 9.6),
  p('BD', 'Bradford', 'Yorkshire', 55, 'Low', 9.6),
  p('PL', 'Plymouth', 'South West', 40, 'Low', 9.6),
  p('RG', 'Reading', 'South East', 270, 'Moderate', 8.7),
  p('BS', 'Bristol', 'South West', 290, 'Moderate', 8.7),
  p('BA', 'Bath', 'South West', 300, 'Moderate', 8.9),
  p('CV', 'Coventry', 'West Midlands', 240, 'Moderate', 8.9),
  p('E', 'London (East)', 'London', 270, 'Moderate', 9.0),
  p('EC', 'London (City)', 'London', 270, 'Moderate', 9.0),
  p('N', 'London (North)', 'London', 270, 'Moderate', 9.0),
  p('NW', 'London (North West)', 'London', 270, 'Moderate', 9.0),
  p('SE', 'London (South East)', 'London', 270, 'Moderate', 9.0),
  p('SW', 'London (South West)', 'London', 270, 'Moderate', 9.0),
  p('W', 'London (West)', 'London', 270, 'Moderate', 9.0),
  p('WC', 'London (Central)', 'London', 270, 'Moderate', 9.0),
  // North
  p('M', 'Manchester', 'North West', 40, 'Low'),
  p('L', 'Liverpool', 'North West', 45, 'Low'),
  p('LS', 'Leeds', 'Yorkshire', 70, 'Low'),
  p('S', 'Sheffield', 'Yorkshire', 65, 'Low'),
  p('NE', 'Newcastle', 'North East', 90, 'Low'),
  p('HU', 'Hull', 'Yorkshire', 220, 'Moderate'),
  p('YO', 'York', 'Yorkshire', 250, 'Moderate'),
  // Midlands
  p('B', 'Birmingham', 'West Midlands', 90, 'Low'),
  p('NG', 'Nottingham', 'East Midlands', 250, 'Moderate'),
  p('LE', 'Leicester', 'East Midlands', 240, 'Moderate'),
  p('DE', 'Derby', 'East Midlands', 200, 'Moderate'),
  // East & South
  p('NR', 'Norwich', 'East of England', 270, 'Moderate'),
  p('CB', 'Cambridge', 'East of England', 290, 'Moderate'),
  p('OX', 'Oxford', 'South East', 300, 'Moderate'),
  p('BN', 'Brighton', 'South East', 280, 'Moderate'),
  p('SO', 'Southampton', 'South East', 270, 'Moderate'),
  p('PO', 'Portsmouth', 'South East', 260, 'Moderate'),
  p('GU', 'Guildford', 'South East', 270, 'Moderate'),
  p('MK', 'Milton Keynes', 'South East', 270, 'Moderate'),
  p('EX', 'Exeter', 'South West', 60, 'Low'),
  // Wales & Scotland
  p('CF', 'Cardiff', 'Wales', 85, 'Low'),
  p('G', 'Glasgow', 'Scotland', 25, 'Low'),
  p('EH', 'Edinburgh', 'Scotland', 50, 'Low'),
  p('AB', 'Aberdeen', 'Scotland', 25, 'Low'),
];

export function hardnessBand(ppm: number): { label: string; limescale: 'Low' | 'Moderate' | 'High' | 'Very high' } {
  if (ppm < 50) return { label: 'Soft', limescale: 'Low' };
  if (ppm < 100) return { label: 'Moderately soft', limescale: 'Low' };
  if (ppm < 150) return { label: 'Slightly hard', limescale: 'Moderate' };
  if (ppm < 200) return { label: 'Moderately hard', limescale: 'Moderate' };
  if (ppm < 300) return { label: 'Hard', limescale: 'High' };
  return { label: 'Very hard', limescale: 'Very high' };
}

/** "RG1 1AA", "rg11aa", "RG1" or "reading" → matching profiles. */
export function searchWater(query: string): { profiles: WaterProfile[]; kind: 'postcode' | 'name' | 'empty' } {
  const q = query.trim();
  if (!q) return { profiles: [], kind: 'empty' };
  const pc = q.toUpperCase().replace(/\s+/g, '');
  const m = pc.match(/^([A-Z]{1,2})\d/);
  if (m) {
    const hit = WATER_PROFILES.filter((w) => w.area === m[1]);
    return { profiles: hit, kind: 'postcode' };
  }
  const lower = q.toLowerCase();
  return { profiles: WATER_PROFILES.filter((w) => w.place.toLowerCase().includes(lower) || w.region.toLowerCase().includes(lower)), kind: 'name' };
}

export function filterAdvice(ppm: number): { title: string; body: string }[] {
  const hard = ppm >= 150;
  return [
    hard
      ? { title: 'Reverse osmosis (NSF/ANSI 58)', body: 'Removes most dissolved minerals, so it is the strongest option for hard-water areas. Look for NSF/ANSI 58 certification, and add a remineralisation stage if you dislike flat-tasting water.' }
      : { title: 'Activated carbon block (NSF/ANSI 42 and 53)', body: 'Soft-water areas rarely need reverse osmosis. A certified carbon block improves taste and cuts chlorine and many contaminants while keeping the minerals.' },
    { title: 'PFAS claims', body: 'Only trust filters with NSF/ANSI P473 or NSF/ANSI 53 PFOA/PFOS reduction claims listed on the NSF database, not a generic "removes PFAS" line on the box.' },
    hard
      ? { title: 'Limescale', body: 'A carbon block alone will not stop scale. Use reverse osmosis, a scale inhibitor cartridge, or descale kettles regularly.' }
      : { title: 'Limescale', body: 'Low limescale risk in your area. Standard kettle care is enough.' },
  ];
}

/** Supplied 2026 city dataset (scores out of 10). Source this before publishing. */
export const BEST_CITIES = [
  { city: 'Middlesbrough', score: 9.7 },
  { city: 'Preston', score: 9.6 },
  { city: 'Swansea', score: 9.6 },
  { city: 'Bradford', score: 9.6 },
  { city: 'Plymouth', score: 9.6 },
];
export const LOWEST_CITIES = [
  { city: 'Reading', score: 8.7 },
  { city: 'Bristol', score: 8.7 },
  { city: 'Bath', score: 8.9 },
  { city: 'Coventry', score: 8.9 },
  { city: 'London', score: 9.0 },
];
