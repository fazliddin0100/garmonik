import type { KitchenProduct } from '@/lib/kitchen/types';

export type KitchenFoodIconKey =
  | 'wheat'
  | 'beef'
  | 'drumstick'
  | 'fish'
  | 'egg'
  | 'milk'
  | 'oil'
  | 'potato'
  | 'onion'
  | 'carrot'
  | 'tomato'
  | 'cucumber'
  | 'cabbage'
  | 'greens'
  | 'bread'
  | 'pasta'
  | 'sugar'
  | 'salt'
  | 'tea'
  | 'fruit'
  | 'bean'
  | 'default';

export type KitchenFoodItem = {
  name: string;
  unit: string;
  icon: KitchenFoodIconKey;
  emoji: string;
  /** Nomni bazadagi mahsulot bilan solishtirish */
  match: string[];
};

/** Oshxona uchun odatiy oziq-ovqatlar. Aniqroq nomlar oldin turadi. */
export const KITCHEN_FOOD_CATALOG: KitchenFoodItem[] = [
  { name: "O‘simlik yog‘i", unit: 'l', icon: 'oil', emoji: '🫒', match: ['osimlik yog', 'podsolnechnoe', 'raf'] },
  { name: 'Sariyog‘', unit: 'kg', icon: 'oil', emoji: '🧈', match: ['sariyog', 'maslo sliv'] },
  { name: 'Tovuq', unit: 'kg', icon: 'drumstick', emoji: '🍗', match: ['tovuq', 'kuritsa', 'broyler'] },
  { name: 'Go‘sht', unit: 'kg', icon: 'beef', emoji: '🥩', match: ['gosht', 'mol go', 'qoy go', 'baranina'] },
  { name: 'Baliq', unit: 'kg', icon: 'fish', emoji: '🐟', match: ['baliq', 'ryba'] },
  { name: 'Tuxum', unit: 'dona', icon: 'egg', emoji: '🥚', match: ['tuxum', 'yaytso'] },
  { name: 'Sut', unit: 'l', icon: 'milk', emoji: '🥛', match: ['sut', 'moloko'] },
  { name: 'Qatiq', unit: 'l', icon: 'milk', emoji: '🥛', match: ['qatiq', 'kefir', 'yogurt'] },
  { name: 'Guruch', unit: 'kg', icon: 'wheat', emoji: '🍚', match: ['guruch', 'ris'] },
  { name: 'Un', unit: 'kg', icon: 'wheat', emoji: '🌾', match: ['^un$', 'muka'] },
  { name: 'Makaron', unit: 'kg', icon: 'pasta', emoji: '🍝', match: ['makaron', 'lapsha', 'pasta'] },
  { name: 'Non', unit: 'dona', icon: 'bread', emoji: '🍞', match: ['non', 'lepyoshka', 'xleb'] },
  { name: 'Kartoshka', unit: 'kg', icon: 'potato', emoji: '🥔', match: ['kartoshka', 'kartofel'] },
  { name: 'Piyoz', unit: 'kg', icon: 'onion', emoji: '🧅', match: ['piyoz', 'luk'] },
  { name: 'Sabzi', unit: 'kg', icon: 'carrot', emoji: '🥕', match: ['sabzi', 'morkov'] },
  { name: 'Pomidor', unit: 'kg', icon: 'tomato', emoji: '🍅', match: ['pomidor', 'tomat'] },
  { name: 'Bodring', unit: 'kg', icon: 'cucumber', emoji: '🥒', match: ['bodring', 'ogurets'] },
  { name: 'Karam', unit: 'kg', icon: 'cabbage', emoji: '🥬', match: ['karam', 'kapusta'] },
  { name: 'Ko‘kat', unit: 'bog‘', icon: 'greens', emoji: '🌿', match: ['kokat', 'ukrop', 'petrushka', 'kashnich'] },
  { name: 'No‘xat', unit: 'kg', icon: 'bean', emoji: '🫘', match: ['noxat', 'loviya', 'fasol'] },
  { name: 'Shakar', unit: 'kg', icon: 'sugar', emoji: '🍬', match: ['shakar', 'saxar'] },
  { name: 'Tuz', unit: 'kg', icon: 'salt', emoji: '🧂', match: ['tuz', 'sol'] },
  { name: 'Choy', unit: 'kg', icon: 'tea', emoji: '🍵', match: ['choy', 'chay'] },
  { name: 'Meva', unit: 'kg', icon: 'fruit', emoji: '🍎', match: ['meva', 'olma', 'banan', 'uzum'] },
];

function foldFoodName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u0027\u0060\u00B4\u2018\u2019\u201B\u02BB\u02BC\u2018]/g, '')
    .replace(/[ʻʼ]/g, '')
    .replace(/gʻ|g'|oʻ|o'/g, (m) => (m.startsWith('g') ? 'g' : 'o'))
    .replace(/\s+/g, ' ');
}

export function kitchenFoodIconKey(name: string): KitchenFoodIconKey {
  const folded = ` ${foldFoodName(name)} `;
  for (const item of KITCHEN_FOOD_CATALOG) {
    if (item.match.some((token) => tokenMatches(folded, token))) return item.icon;
  }
  return 'default';
}

export function kitchenFoodEmoji(name: string): string {
  const folded = ` ${foldFoodName(name)} `;
  for (const item of KITCHEN_FOOD_CATALOG) {
    if (item.match.some((token) => tokenMatches(folded, token))) return item.emoji;
  }
  return '🍲';
}

function tokenMatches(foldedName: string, token: string): boolean {
  const foldedToken = foldFoodName(token.replace(/^\^|\$$/g, ''));
  if (!foldedToken) return false;
  if (token.startsWith('^') && token.endsWith('$')) {
    return foldedName.trim() === foldedToken;
  }
  return foldedName.includes(foldedToken);
}

export type KitchenFoodCard = {
  key: string;
  name: string;
  unit: string;
  icon: KitchenFoodIconKey;
  emoji: string;
  remainingQty: number;
  minQty: number;
  note: string;
  product: KitchenProduct | null;
};

function productMatchesItem(product: KitchenProduct, item: KitchenFoodItem): boolean {
  const folded = ` ${foldFoodName(product.name)} `;
  if (foldFoodName(product.name) === foldFoodName(item.name)) return true;
  return item.match.some((token) => tokenMatches(folded, token));
}

/** Katalog + bazadagi qo‘shimcha mahsulotlar. Qoldiq bazadan olinadi. */
export function kitchenFoodCards(products: KitchenProduct[]): KitchenFoodCard[] {
  const used = new Set<string>();
  const cards: KitchenFoodCard[] = KITCHEN_FOOD_CATALOG.map((item) => {
    const product = products.find((row) => productMatchesItem(row, item)) ?? null;
    if (product) used.add(product.id);
    return {
      key: foldFoodName(item.name),
      name: product?.name || item.name,
      unit: product?.unit || item.unit,
      icon: item.icon,
      emoji: item.emoji,
      remainingQty: product?.remainingQty ?? 0,
      minQty: product?.minQty ?? 0,
      note: product?.note ?? '',
      product,
    };
  });

  for (const product of products) {
    if (used.has(product.id)) continue;
    cards.push({
      key: product.id,
      name: product.name,
      unit: product.unit,
      icon: kitchenFoodIconKey(product.name),
      emoji: kitchenFoodEmoji(product.name),
      remainingQty: product.remainingQty,
      minQty: product.minQty,
      note: product.note,
      product,
    });
  }

  return cards;
}
