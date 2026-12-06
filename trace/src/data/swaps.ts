/** Store-agnostic swap ideas keyed by Open Food Facts category fragments. */
export interface Swap { match: string[]; title: string; ideas: string[] }

export const SWAPS: Swap[] = [
  { match: ['en:sodas', 'en:carbonated-drinks', 'en:sweetened-beverages', 'en:soft-drinks'], title: 'Fizzy and sweet drinks', ideas: ['Sparkling mineral water with a squeeze of citrus', 'Unsweetened kombucha or kefir water', 'Cold herbal tea over ice'] },
  { match: ['en:chips-and-fries', 'en:crisps', 'en:salty-snacks', 'en:appetizers'], title: 'Crisps and salty snacks', ideas: ['Plain nuts or seeds with no added oils', 'Olives or roasted chickpeas in olive oil', 'Crisps cooked only in olive oil, avocado oil or beef tallow'] },
  { match: ['en:breakfast-cereals', 'en:cereals-and-their-products'], title: 'Breakfast cereals', ideas: ['Rolled or steel-cut oats with fruit', 'Plain full-fat yoghurt with nuts and berries', 'Eggs with sourdough'] },
  { match: ['en:breads', 'en:sliced-breads'], title: 'Bread', ideas: ['Bakery sourdough with flour, water and salt only', 'Rye or seeded loaf with a short ingredients list'] },
  { match: ['en:spreads', 'en:chocolate-spreads', 'en:sweet-spreads'], title: 'Sweet spreads', ideas: ['Nut butter listing only nuts and salt', 'Raw honey on toast', 'Mashed banana or fruit compote'] },
  { match: ['en:sauces', 'en:condiments', 'en:ketchup'], title: 'Sauces and condiments', ideas: ['Sauces with a short list and no sweeteners', 'Homemade tomato sauce, olive oil and herbs', 'Mustard, hot sauce or vinegar-based dressings'] },
  { match: ['en:biscuits-and-cakes', 'en:biscuits', 'en:cakes', 'en:snacks'], title: 'Biscuits and sweet snacks', ideas: ['Dark chocolate (70% plus) with a short list', 'Dates with nut butter', 'Fresh fruit and a handful of nuts'] },
  { match: ['en:meals', 'en:ready-meals', 'en:frozen-ready-meals'], title: 'Ready meals', ideas: ['Batch-cook and freeze simple meals', 'Fresh soups with whole-food ingredients', 'Cook once, eat twice with roast veg and protein'] },
  { match: ['en:processed-meats', 'en:cured-meats', 'en:sausages', 'en:bacon', 'en:hams'], title: 'Processed and cured meats', ideas: ['Fresh cuts of meat cooked at home', 'Nitrite-free cured meats where available', 'Eggs, tinned fish or leftover roast'] },
  { match: ['en:fruit-juices', 'en:juices-and-nectars'], title: 'Juices', ideas: ['Whole fruit instead of juice', 'Water with a splash of cold-pressed juice'] },
  { match: ['en:plant-based-milk-alternatives', 'en:milk-substitutes', 'en:plant-milks'], title: 'Plant milks', ideas: ['Unsweetened versions with oats or nuts and salt only', 'Pasture-fed dairy milk if you tolerate it'] },
  { match: ['en:yogurts', 'en:dairy-desserts', 'en:fermented-milk-products'], title: 'Yoghurts and dairy desserts', ideas: ['Plain full-fat or Greek yoghurt plus fruit', 'Kefir with live cultures'] },
];

export const GENERIC_SWAP: Swap = {
  match: [],
  title: 'Cleaner choices in any aisle',
  ideas: ['Pick the version with the shortest ingredients list', 'Look for NOVA 1 or 2 foods you can cook with', 'Avoid emulsifiers, sweeteners and seed oils when a plainer option exists'],
};

export function suggestSwaps(categoryTags: string[] | undefined): Swap {
  const tags = (categoryTags ?? []).map((t) => t.toLowerCase());
  return SWAPS.find((s) => s.match.some((m) => tags.includes(m))) ?? GENERIC_SWAP;
}
