export interface FoodGroup { id: string; title: string; why: string; items: string[] }

export const FOOD_SHOP: FoodGroup[] = [
  { id: 'dairy', title: 'Pasture dairy and eggs', why: 'Nutrient-dense protein, B12, choline and fat-soluble vitamins from animals on grass.', items: ['Pasture-raised eggs (dozen)', 'Full-fat Greek or natural yoghurt', 'Kefir', 'Grass-fed butter or ghee', 'Aged hard cheese'] },
  { id: 'fish', title: 'Wild and sustainable fish', why: 'Long-chain omega-3s (EPA, DHA), iodine and selenium.', items: ['Wild salmon or mackerel (2 portions)', 'Sardines or anchovies in olive oil', 'Smoked mackerel', 'White fish for a lighter meal'] },
  { id: 'oils', title: 'Cold-pressed oils and fats', why: 'Stable, minimally processed fats instead of refined seed oils.', items: ['Extra virgin olive oil', 'Cold-pressed rapeseed oil (optional)', 'Avocado oil for high heat', 'Beef tallow or ghee for frying'] },
  { id: 'produce', title: 'Polyphenol-rich produce', why: 'Fibre and plant compounds that feed the gut microbiome.', items: ['Berries (fresh or frozen)', 'Leafy greens and rocket', 'Cruciferous veg (broccoli, cabbage)', 'Garlic and onions', 'Extra-dark chocolate (70% plus)', 'Pomegranate or red grapes'] },
  { id: 'staples', title: 'Whole-food staples', why: 'Fibre, minerals and slow-release energy with short ingredients lists.', items: ['Rolled oats', 'Lentils and chickpeas', 'Nuts and seeds', 'Sourdough or rye bread', 'Fermented veg (sauerkraut, kimchi)'] },
];

export interface Supplement {
  id: string;
  name: string;
  form: string;
  studied: string;
  checklist: string[];
  caution: string;
}

export const SUPPLEMENTS: Supplement[] = [
  { id: 'ashwagandha', name: 'Ashwagandha (KSM-66)', form: 'Root extract', studied: 'Often studied at 300 to 600mg a day', checklist: ['Says KSM-66 or a root-only standardised extract', 'States withanolide percentage', 'Third-party tested (e.g. Informed Choice)', 'No proprietary blend hiding the dose'], caution: 'Avoid in pregnancy, and speak to a clinician first if you have thyroid, liver or autoimmune conditions.' },
  { id: 'coq10', name: 'CoQ10 (Ubiquinol)', form: 'Ubiquinol, softgel with oil', studied: 'Often studied at 100 to 200mg a day', checklist: ['Names ubiquinol (active form) or ubiquinone clearly', 'Taken with a fat-containing meal', 'Amount per capsule matches the label serving', 'Oil-based softgel, not dry powder'], caution: 'Can interact with blood thinners such as warfarin and may affect blood pressure medicines.' },
  { id: 'd3k2', name: 'Vitamin D3 + K2', form: 'D3 (cholecalciferol) with MK-7', studied: 'UK guidance is 10mcg (400 IU) a day; higher doses should be guided by a blood test', checklist: ['D3, not D2', 'K2 as MK-7 listed with mcg amount', 'Oil-based drops or softgel', 'Dose in both mcg and IU is clear'], caution: 'Vitamin K interacts with warfarin. Do not take high-dose vitamin D without medical advice.' },
  { id: 'magnesium', name: 'Magnesium Glycinate', form: 'Bisglycinate chelate', studied: 'Often studied at 200 to 400mg elemental magnesium', checklist: ['Label shows elemental magnesium, not just compound weight', 'Glycinate or bisglycinate, not oxide', 'Few fillers or flow agents', 'Gentle on the stomach (split the dose)'], caution: 'Check with a clinician if you have kidney disease or take certain antibiotics or bisphosphonates.' },
  { id: 'creatine', name: 'Creatine Monohydrate', form: 'Powder', studied: 'Often studied at 3 to 5g a day', checklist: ['Creatine monohydrate only (Creapure is a common quality mark)', 'No added sugars, flavours or blends', 'Third-party tested', 'Drink enough water through the day'], caution: 'Speak to a clinician first if you have kidney problems.' },
];

export interface WaterGuideEntry { name: string; origin: string; format: string; note: string }

export const PURE_WATERS: WaterGuideEntry[] = [
  { name: 'Hildon', origin: 'Hampshire, England', format: 'Glass bottles', note: 'Still and sparkling spring water. Check the label for mineral content.' },
  { name: 'Harrogate Spring', origin: 'North Yorkshire, England', format: 'Glass range available', note: 'Choose the glass bottles over plastic. Verify the format on the pack.' },
  { name: 'Highland Spring', origin: 'Perthshire, Scotland', format: 'Mostly plastic', note: 'Look for its glass range where stocked, and verify the format on the pack.' },
  { name: 'Gerolsteiner', origin: 'Eifel, Germany', format: 'Glass bottles', note: 'High-mineral sparkling water. Check the mineral figures if you watch sodium.' },
];

export const WATER_LABEL_TIPS = [
  'Choose glass over plastic to avoid microplastic shedding, especially if bottles sit warm.',
  'Read the mineral analysis on the label: total dissolved solids (TDS), calcium, magnesium and sodium.',
  '"Natural mineral water" and "spring water" are legally defined in the UK, unlike plain "bottled water".',
  'Store bottles cool and out of direct sunlight.',
];

export const SKIN_ROUTINE = [
  { when: 'Morning', steps: ['Rinse with lukewarm water or use a gentle, fragrance-free cleanser', 'Barrier moisturiser with ceramides', 'Mineral SPF 30 or higher (zinc oxide or titanium dioxide) with a UVA star rating'] },
  { when: 'Evening', steps: ['Cleanse to remove SPF', 'Optional active a few nights a week (retinoid or azelaic acid), introduced slowly', 'Barrier moisturiser'] },
];

export const SKIN_CHECKS = [
  'Ingredient list is short and fragrance-free',
  'SPF lists zinc oxide or titanium dioxide, with UVA protection shown',
  'Reapply SPF every two hours outside',
  'Patch test any new active for 24 hours',
];

export interface Habit { id: string; title: string; detail: string }

export const HABITS: Habit[] = [
  { id: 'sunlight', title: 'Morning sunlight', detail: '10 minutes outdoors within an hour of waking, no sunglasses.' },
  { id: 'zone2', title: 'Zone 2 cardio', detail: '30 to 45 minutes at a pace where you can still hold a conversation.' },
  { id: 'walk', title: 'Post-meal walk', detail: '10 to 15 minutes after your biggest meal.' },
  { id: 'water', title: 'Hydrate', detail: 'Water or mineral water through the day, with your meals.' },
  { id: 'sleep', title: 'Wind-down', detail: 'Screens off 30 minutes before bed and a cool, dark room.' },
];
