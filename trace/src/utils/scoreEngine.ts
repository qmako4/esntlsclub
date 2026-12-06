import type { DietFilters, OffProduct, ScoreItem, ScoreResult } from '../types';

/**
 * Trace score: a deterministic 1–10 rating. Starts at 10 and applies the
 * transparent rules below. Every rule that fires is returned as a ScoreItem
 * so the UI can show exactly where points went.
 */

export const NOVA_PENALTY: Record<number, number> = { 1: 0, 2: 0.5, 3: 1.5, 4: 3.5 };

/** Additive tag → category + deduction (0.75 to 1.5 each). */
interface RiskyAdditive {
  category: 'emulsifier' | 'sweetener' | 'nitrite' | 'dye' | 'preservative';
  name: string;
  deduction: number;
}

const r = (category: RiskyAdditive['category'], name: string, deduction: number): RiskyAdditive => ({ category, name, deduction });

export const RISKY_ADDITIVES: Record<string, RiskyAdditive> = {
  // Emulsifiers / texturisers
  'en:e407': r('emulsifier', 'Carrageenan (E407)', 0.75),
  'en:e407a': r('emulsifier', 'Processed eucheuma seaweed (E407a)', 0.75),
  'en:e432': r('emulsifier', 'Polysorbate 20 (E432)', 1.0),
  'en:e433': r('emulsifier', 'Polysorbate 80 (E433)', 1.0),
  'en:e434': r('emulsifier', 'Polysorbate 40 (E434)', 1.0),
  'en:e435': r('emulsifier', 'Polysorbate 60 (E435)', 1.0),
  'en:e436': r('emulsifier', 'Polysorbate 65 (E436)', 1.0),
  'en:e466': r('emulsifier', 'Carboxymethylcellulose (E466)', 1.0),
  'en:e471': r('emulsifier', 'Mono- and diglycerides (E471)', 0.75),
  'en:e472a': r('emulsifier', 'Acetic acid esters of mono-/diglycerides (E472a)', 0.75),
  'en:e472b': r('emulsifier', 'Lactic acid esters of mono-/diglycerides (E472b)', 0.75),
  'en:e472c': r('emulsifier', 'Citric acid esters of mono-/diglycerides (E472c)', 0.75),
  'en:e472e': r('emulsifier', 'DATEM (E472e)', 0.75),
  'en:e476': r('emulsifier', 'Polyglycerol polyricinoleate (E476)', 0.75),
  'en:e481': r('emulsifier', 'Sodium stearoyl lactylate (E481)', 0.75),
  'en:e482': r('emulsifier', 'Calcium stearoyl lactylate (E482)', 0.75),
  // Artificial sweeteners
  'en:e950': r('sweetener', 'Acesulfame K (E950)', 1.0),
  'en:e951': r('sweetener', 'Aspartame (E951)', 1.0),
  'en:e952': r('sweetener', 'Cyclamate (E952)', 1.0),
  'en:e954': r('sweetener', 'Saccharin (E954)', 1.0),
  'en:e955': r('sweetener', 'Sucralose (E955)', 1.0),
  'en:e959': r('sweetener', 'Neohesperidine DC (E959)', 0.75),
  'en:e961': r('sweetener', 'Neotame (E961)', 1.0),
  'en:e962': r('sweetener', 'Aspartame-acesulfame salt (E962)', 1.0),
  // Nitrites and nitrates (cured meats)
  'en:e249': r('nitrite', 'Potassium nitrite (E249)', 1.5),
  'en:e250': r('nitrite', 'Sodium nitrite (E250)', 1.5),
  'en:e251': r('nitrite', 'Sodium nitrate (E251)', 1.25),
  'en:e252': r('nitrite', 'Potassium nitrate (E252)', 1.25),
  // Synthetic dyes
  'en:e102': r('dye', 'Tartrazine (E102)', 1.0),
  'en:e104': r('dye', 'Quinoline yellow (E104)', 1.0),
  'en:e110': r('dye', 'Sunset yellow (E110)', 1.0),
  'en:e122': r('dye', 'Carmoisine (E122)', 1.0),
  'en:e124': r('dye', 'Ponceau 4R (E124)', 1.0),
  'en:e129': r('dye', 'Allura red (E129)', 1.0),
  'en:e131': r('dye', 'Patent blue V (E131)', 0.75),
  'en:e132': r('dye', 'Indigo carmine (E132)', 0.75),
  'en:e133': r('dye', 'Brilliant blue (E133)', 0.75),
  'en:e142': r('dye', 'Green S (E142)', 0.75),
  'en:e150c': r('dye', 'Ammonia caramel (E150c)', 0.75),
  'en:e150d': r('dye', 'Sulphite ammonia caramel (E150d)', 0.75),
  'en:e171': r('dye', 'Titanium dioxide (E171)', 1.25),
  // Synthetic antioxidants
  'en:e320': r('preservative', 'BHA (E320)', 1.0),
  'en:e321': r('preservative', 'BHT (E321)', 1.0),
};

/** Text patterns used when only an ingredients list is available (no tags). */
const TEXT_ADDITIVE_NAMES: Array<[RegExp, string]> = [
  [/\bcarrageenan\b/i, 'en:e407'],
  [/\bpolysorbate\s*(20|80|40|60|65)\b/i, 'en:e433'],
  [/\bcarboxymethyl\s?cellulose\b|\bcellulose gum\b/i, 'en:e466'],
  [/\bmono-?\s?(and|&)?\s?di-?glycerides\b/i, 'en:e471'],
  [/\bdatem\b/i, 'en:e472e'],
  [/\bstearoyl lactylate\b/i, 'en:e481'],
  [/\bacesulfame\b/i, 'en:e950'],
  [/\baspartame\b/i, 'en:e951'],
  [/\bcyclamate\b/i, 'en:e952'],
  [/\bsaccharin\b/i, 'en:e954'],
  [/\bsucralose\b/i, 'en:e955'],
  [/\bsodium nitrite\b/i, 'en:e250'],
  [/\bpotassium nitrite\b/i, 'en:e249'],
  [/\bsodium nitrate\b/i, 'en:e251'],
  [/\btartrazine\b/i, 'en:e102'],
  [/\bsunset yellow\b/i, 'en:e110'],
  [/\bcarmoisine\b/i, 'en:e122'],
  [/\bponceau 4r\b/i, 'en:e124'],
  [/\ballura red\b/i, 'en:e129'],
  [/\bbrilliant blue\b/i, 'en:e133'],
  [/\btitanium dioxide\b/i, 'en:e171'],
  [/\bbha\b|\bbutylated hydroxyanisole\b/i, 'en:e320'],
  [/\bbht\b|\bbutylated hydroxytoluene\b/i, 'en:e321'],
];

export const SEED_OIL_PATTERN = /\b(rapeseed|canola|sunflower|soy(a|bean)?)\s+oil\b|\bvegetable oil \((rapeseed|sunflower|soy)/i;

/** Pull additive tags out of free text: E-numbers (E471, e 322) and common names. */
export function extractAdditiveTags(text: string): string[] {
  const tags = new Set<string>();
  for (const m of text.matchAll(/\bE\s?(\d{3,4}[a-z]?)\b/gi)) tags.add(`en:e${m[1].toLowerCase()}`);
  for (const [pattern, tag] of TEXT_ADDITIVE_NAMES) if (pattern.test(text)) tags.add(tag);
  return [...tags];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Linear ramp: returns `min` at `threshold`, reaching `max` at `full`. */
function ramp(value: number, threshold: number, full: number, min: number, max: number): number {
  if (value <= threshold) return 0;
  const t = clamp((value - threshold) / (full - threshold), 0, 1);
  return min + t * (max - min);
}

export const ADDITIVE_DEDUCTION_CAP = 4.0;
export const NUTRITION_DEDUCTION_CAP = 2.0;

export function scoreProduct(product: Pick<OffProduct, 'additives_tags' | 'ingredients_text' | 'nova_group' | 'nutriments' | 'labels_tags' | 'packaging_tags'>): ScoreResult {
  const items: ScoreItem[] = [];
  const redFlags: string[] = [];
  const positives: string[] = [];
  const missing: string[] = [];

  // 1. Processing (NOVA)
  const nova = product.nova_group;
  if (nova && NOVA_PENALTY[nova] !== undefined) {
    const d = NOVA_PENALTY[nova];
    if (d > 0) {
      items.push({
        kind: 'processing',
        label: `NOVA ${nova} processing`,
        detail: nova === 4 ? 'Ultra-processed food' : nova === 3 ? 'Processed food' : 'Processed culinary ingredient',
        delta: -d,
      });
      if (nova === 4) redFlags.push('Ultra-processed (NOVA 4)');
      if (nova === 3) redFlags.push('Processed (NOVA 3)');
    } else {
      positives.push('Unprocessed or minimally processed (NOVA 1)');
    }
  } else {
    missing.push('NOVA processing group');
  }

  // 2. Additives
  const text = product.ingredients_text ?? '';
  const tagSet = new Set<string>((product.additives_tags ?? []).map((t) => t.toLowerCase()));
  for (const t of extractAdditiveTags(text)) tagSet.add(t);

  let additiveTotal = 0;
  const flaggedAdditives: string[] = [];
  let hasEmulsifier = false;
  for (const tag of tagSet) {
    const a = RISKY_ADDITIVES[tag];
    if (!a) continue;
    additiveTotal += a.deduction;
    flaggedAdditives.push(a.name);
    if (a.category === 'emulsifier') hasEmulsifier = true;
    items.push({ kind: 'additive', label: a.name, detail: additiveLabel(a.category), delta: -a.deduction });
    redFlags.push(`${a.name}: ${additiveLabel(a.category).toLowerCase()}`);
  }
  if (additiveTotal > ADDITIVE_DEDUCTION_CAP) {
    // Trim the displayed items so the breakdown still sums to the capped figure.
    const excess = additiveTotal - ADDITIVE_DEDUCTION_CAP;
    items.push({ kind: 'additive', label: 'Additive cap', detail: `Additive penalties capped at −${ADDITIVE_DEDUCTION_CAP.toFixed(1)}`, delta: excess });
  }
  if (tagSet.size === 0 && (product.additives_tags || text)) positives.push('No additives of concern detected');

  // 3. Refined seed oils
  const hasSeedOil = SEED_OIL_PATTERN.test(text);
  if (hasSeedOil) {
    items.push({ kind: 'seed-oil', label: 'Refined seed oil', detail: 'Rapeseed, sunflower or soybean oil listed', delta: -0.5 });
    redFlags.push('Contains refined seed oil (rapeseed, sunflower or soybean)');
  } else if (text) {
    positives.push('No refined seed oils listed');
  }

  // 4. Nutrition per 100g
  const n = product.nutriments ?? {};
  let nutritionTotal = 0;
  const sugars = typeof n.sugars_100g === 'number' ? n.sugars_100g : undefined;
  if (sugars === undefined) missing.push('sugars per 100g');
  else if (sugars > 15) {
    const d = ramp(sugars, 15, 30, 1.0, 2.0);
    nutritionTotal += d;
    items.push({ kind: 'sugar', label: 'High sugars', detail: `${sugars.toFixed(1)}g per 100g (over 15g)`, delta: -round1(d) });
    redFlags.push(`High sugar: ${sugars.toFixed(1)}g per 100g`);
  }
  const sodiumG = typeof n.sodium_100g === 'number' ? n.sodium_100g : typeof n.salt_100g === 'number' ? n.salt_100g / 2.5 : undefined;
  if (sodiumG === undefined) missing.push('sodium per 100g');
  else if (sodiumG > 1.5) {
    const d = ramp(sodiumG, 1.5, 3, 1.0, 2.0);
    nutritionTotal += d;
    items.push({ kind: 'sodium', label: 'High sodium', detail: `${sodiumG.toFixed(2)}g per 100g (over 1.5g)`, delta: -round1(d) });
    redFlags.push(`High sodium: ${sodiumG.toFixed(2)}g per 100g`);
  }
  if (nutritionTotal > NUTRITION_DEDUCTION_CAP) {
    items.push({ kind: 'sugar', label: 'Nutrition cap', detail: `Sugar and sodium penalties capped at −${NUTRITION_DEDUCTION_CAP.toFixed(1)}`, delta: nutritionTotal - NUTRITION_DEDUCTION_CAP });
  }
  if (sugars !== undefined && sugars <= 5) positives.push(`Low sugar: ${sugars.toFixed(1)}g per 100g`);

  // 5. Bonus: organic or high fibre (+0.5, applied once)
  const organic = (product.labels_tags ?? []).some((l) => l.toLowerCase() === 'en:organic');
  const fibre = typeof n.fiber_100g === 'number' ? n.fiber_100g : undefined;
  const highFibre = fibre !== undefined && fibre > 6;
  if (organic || highFibre) {
    items.push({
      kind: 'bonus',
      label: organic && highFibre ? 'Organic and high fibre' : organic ? 'Certified organic' : 'High fibre',
      detail: organic && highFibre ? 'Organic label and over 6g fibre per 100g' : organic ? 'Carries an organic certification' : `${fibre!.toFixed(1)}g fibre per 100g`,
      delta: 0.5,
    });
    if (organic) positives.push('Certified organic');
    if (highFibre) positives.push(`High fibre: ${fibre!.toFixed(1)}g per 100g`);
  }

  const hasPlasticPackaging = (product.packaging_tags ?? []).some((p) => /plastic|pet|hdpe|pp-|polyethylene|polypropylene/i.test(p));

  const total = items.reduce((sum, i) => sum + i.delta, 0);
  return {
    score: round1(clamp(10 + total, 1, 10)),
    items,
    redFlags,
    positives,
    missing,
    flaggedAdditives,
    hasSeedOil,
    hasEmulsifier,
    hasPlasticPackaging,
  };
}

function additiveLabel(c: RiskyAdditive['category']): string {
  switch (c) {
    case 'emulsifier': return 'Emulsifier';
    case 'sweetener': return 'Artificial sweetener';
    case 'nitrite': return 'Nitrite or nitrate preservative';
    case 'dye': return 'Synthetic colour';
    case 'preservative': return 'Synthetic antioxidant preservative';
  }
}

/** Trace+ custom red-flag filters: which of the user's chosen rules does this product break? */
export function filterViolations(result: ScoreResult, filters: DietFilters): string[] {
  const out: string[] = [];
  if (filters.seedOilFree && result.hasSeedOil) out.push('Contains seed oil');
  if (filters.zeroEmulsifiers && result.hasEmulsifier) out.push('Contains an emulsifier');
  if (filters.lowMicroplastics && result.hasPlasticPackaging) out.push('Plastic packaging (microplastic risk)');
  return out;
}

export function scoreBand(score: number): { label: string; tone: 'good' | 'ok' | 'poor' } {
  if (score >= 8) return { label: 'Excellent', tone: 'good' };
  if (score >= 6) return { label: 'Decent', tone: 'ok' };
  if (score >= 4) return { label: 'Mediocre', tone: 'poor' };
  return { label: 'Poor', tone: 'poor' };
}
