export type Tab = 'home' | 'scan' | 'water' | 'longevity';

export interface Nutriments {
  sugars_100g?: number;
  sodium_100g?: number;
  salt_100g?: number;
  fiber_100g?: number;
  [key: string]: number | string | undefined;
}

/** Subset of the Open Food Facts product fields Trace consumes. */
export interface OffProduct {
  code: string;
  product_name?: string;
  brands?: string;
  ingredients_text?: string;
  additives_tags?: string[];
  nova_group?: number;
  nutriscore_grade?: string;
  nutriments?: Nutriments;
  image_front_url?: string;
  labels_tags?: string[];
  categories_tags?: string[];
  packaging_tags?: string[];
}

export type DeductionKind = 'processing' | 'additive' | 'seed-oil' | 'sugar' | 'sodium' | 'bonus';

export interface ScoreItem {
  kind: DeductionKind;
  label: string;
  detail: string;
  /** Negative for penalties, positive for bonuses. */
  delta: number;
}

export interface ScoreResult {
  score: number;
  items: ScoreItem[];
  redFlags: string[];
  positives: string[];
  /** Which inputs were missing, so the UI can say how confident the score is. */
  missing: string[];
  flaggedAdditives: string[];
  hasSeedOil: boolean;
  hasEmulsifier: boolean;
  hasPlasticPackaging: boolean;
}

export interface DietFilters {
  seedOilFree: boolean;
  zeroEmulsifiers: boolean;
  lowMicroplastics: boolean;
}

export interface WaterProfile {
  area: string; // postcode area, e.g. "RG"
  place: string;
  region: string;
  hardnessPpm: number; // mg/l CaCO3, indicative
  chlorine: 'Low' | 'Moderate' | 'Noticeable';
  traceScore?: number; // from the supplied 2026 city dataset
}

export type FarmKind = 'raw-milk' | 'regenerative';
export type StockStatus = 'in-stock' | 'low' | 'out';

export interface Farm {
  id: string;
  name: string;
  kind: FarmKind;
  county: string;
  lat: number;
  lng: number;
  fsaBadge: 'tested-30d' | 'registered' | 'pending';
  stock: StockStatus;
  note: string;
}
