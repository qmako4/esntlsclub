import type { OffProduct } from '../types';

const API_BASE = 'https://world.openfoodfacts.org/api/v3/product/';
const FIELDS = [
  'product_name', 'brands', 'ingredients_text', 'additives_tags', 'nova_group',
  'nutriscore_grade', 'nutriments', 'image_front_url', 'labels_tags',
  // Extra fields beyond the base spec: used for swap suggestions and the microplastics filter.
  'categories_tags', 'packaging_tags',
].join(',');

const CACHE_PREFIX = 'trace:product:';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const HISTORY_KEY = 'trace:history';

interface CacheEntry { at: number; product: OffProduct }

export class LookupError extends Error {
  constructor(public kind: 'invalid' | 'not-found' | 'network', message: string) {
    super(message);
  }
}

/** Accepts EAN-8, UPC-A (12), EAN-13 and ITF-14 style numeric codes. */
export function normaliseBarcode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '');
  return /^\d{8,14}$/.test(digits) ? digits : null;
}

function readCache(code: string): OffProduct | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + code);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    return Date.now() - entry.at < CACHE_TTL_MS ? entry.product : null;
  } catch {
    return null;
  }
}

function writeCache(product: OffProduct) {
  try {
    const entry: CacheEntry = { at: Date.now(), product };
    localStorage.setItem(CACHE_PREFIX + product.code, JSON.stringify(entry));
  } catch {
    /* storage full or unavailable: caching is best-effort */
  }
}

export function getCachedProduct(code: string): OffProduct | null {
  return readCache(code);
}

async function fetchProduct(url: string): Promise<Response> {
  try {
    // Open Food Facts asks apps to identify themselves. Some browsers refuse to
    // send a custom User-Agent (or fail the CORS preflight), so fall back to a plain request.
    return await fetch(url, { headers: { 'User-Agent': 'TraceUK/1.0' } });
  } catch {
    return await fetch(url);
  }
}

export async function lookupBarcode(input: string): Promise<{ product: OffProduct; fromCache: boolean }> {
  const code = normaliseBarcode(input);
  if (!code) throw new LookupError('invalid', 'Enter a barcode with 8 to 14 digits.');

  const cached = readCache(code);
  if (cached) return { product: cached, fromCache: true };

  let res: Response;
  try {
    res = await fetchProduct(`${API_BASE}${code}.json?fields=${FIELDS}`);
  } catch {
    throw new LookupError('network', 'Could not reach Open Food Facts. Check your connection and try again.');
  }
  if (res.status === 404) throw new LookupError('not-found', 'This barcode is not in the Open Food Facts database yet.');
  if (!res.ok) throw new LookupError('network', `Open Food Facts returned an error (${res.status}). Try again shortly.`);

  const body = (await res.json()) as { status?: string | number; product?: Omit<OffProduct, 'code'> };
  const found = body.status === 'success' || body.status === 1;
  if (!found || !body.product) throw new LookupError('not-found', 'This barcode is not in the Open Food Facts database yet.');

  const product: OffProduct = { ...body.product, code };
  writeCache(product);
  return { product, fromCache: false };
}

/* ---------- scan history & daily free-tier counter ---------- */

export interface HistoryEntry { code: string; name: string; brand?: string; at: number; score: number }

export function readHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as HistoryEntry[];
  } catch {
    return [];
  }
}

export function pushHistory(entry: HistoryEntry) {
  const next = [entry, ...readHistory().filter((h) => h.code !== entry.code)].slice(0, 20);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* ignore */ }
}

export const FREE_SCANS_PER_DAY = 10;
const todayKey = () => new Date().toISOString().slice(0, 10);

export function scansUsedToday(): number {
  try {
    const v = JSON.parse(localStorage.getItem('trace:scan-count') ?? 'null') as { day: string; codes: string[] } | null;
    return v && v.day === todayKey() ? v.codes.length : 0;
  } catch {
    return 0;
  }
}

/** Records a distinct barcode for today. Re-scanning the same item doesn't use another free scan. */
export function recordScan(code: string) {
  try {
    const v = JSON.parse(localStorage.getItem('trace:scan-count') ?? 'null') as { day: string; codes: string[] } | null;
    const codes = v && v.day === todayKey() ? v.codes : [];
    if (!codes.includes(code)) codes.push(code);
    localStorage.setItem('trace:scan-count', JSON.stringify({ day: todayKey(), codes }));
  } catch { /* ignore */ }
}

export function hasScannedToday(code: string): boolean {
  try {
    const v = JSON.parse(localStorage.getItem('trace:scan-count') ?? 'null') as { day: string; codes: string[] } | null;
    return !!v && v.day === todayKey() && v.codes.includes(code);
  } catch {
    return false;
  }
}
