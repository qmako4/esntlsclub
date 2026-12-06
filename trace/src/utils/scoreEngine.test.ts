import { describe, expect, it } from 'vitest';
import { extractAdditiveTags, scoreProduct } from './scoreEngine';

describe('scoreProduct', () => {
  it('gives an unprocessed organic whole food a perfect 10', () => {
    const r = scoreProduct({ nova_group: 1, labels_tags: ['en:organic'], nutriments: { sugars_100g: 1, sodium_100g: 0.01 }, additives_tags: [], ingredients_text: 'Oats' });
    expect(r.score).toBe(10);
  });

  it('applies NOVA penalties', () => {
    expect(scoreProduct({ nova_group: 2 }).score).toBe(9.5);
    expect(scoreProduct({ nova_group: 3 }).score).toBe(8.5);
    expect(scoreProduct({ nova_group: 4 }).score).toBe(6.5);
  });

  it('deducts for risky additives and seed oil', () => {
    const r = scoreProduct({ nova_group: 4, additives_tags: ['en:e250', 'en:e471'], ingredients_text: 'Pork, sunflower oil, salt' });
    // 10 - 3.5 (NOVA4) - 1.5 (nitrite) - 0.75 (emulsifier) - 0.5 (seed oil)
    expect(r.score).toBe(3.8);
    expect(r.hasSeedOil).toBe(true);
    expect(r.hasEmulsifier).toBe(true);
  });

  it('caps combined sugar and sodium penalty at 2.0', () => {
    const r = scoreProduct({ nova_group: 1, nutriments: { sugars_100g: 60, sodium_100g: 5 } });
    expect(r.score).toBe(8);
  });

  it('clamps to a minimum of 1.0', () => {
    const r = scoreProduct({
      nova_group: 4,
      additives_tags: ['en:e250', 'en:e951', 'en:e102', 'en:e110', 'en:e433', 'en:e955'],
      ingredients_text: 'rapeseed oil',
      nutriments: { sugars_100g: 50, sodium_100g: 4 },
    });
    expect(r.score).toBeGreaterThanOrEqual(1);
    expect(r.score).toBeLessThanOrEqual(10);
  });

  it('adds a single +0.5 for organic or high fibre', () => {
    const r = scoreProduct({ nova_group: 3, labels_tags: ['en:organic'], nutriments: { fiber_100g: 9 } });
    expect(r.score).toBe(9);
  });

  it('extracts additives from free text', () => {
    const tags = extractAdditiveTags('Water, sweetener (aspartame, E950), colour E 102, sodium nitrite');
    expect(tags).toEqual(expect.arrayContaining(['en:e951', 'en:e950', 'en:e102', 'en:e250']));
  });
});
