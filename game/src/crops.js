// crops.js — the six original crops of Kebun Empat Musim.
// Each crop has its own look, grow time, price and favourite season. Crops planted in
// their favourite season grow faster and sell for more, so the player must choose
// between planting now and waiting for the season that rewards a crop.
export const STAGE_COUNT = 5; // 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready to harvest
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready'];

export const CROPS = [
  {
    id: 'carrot', name: 'Carrot', nameId: 'Wortel', growDays: 2, seedPrice: 4, sell: 6,
    season: 0, // Spring
    leaf: '#3f9e4d', fruit: '#e8641b', fruitDark: '#c24e10', body: '#f08a24',
    blurb: 'Quick and hardy. Loves Spring.',
  },
  {
    id: 'strawberry', name: 'Strawberry', nameId: 'Stroberi', growDays: 3, seedPrice: 7, sell: 10,
    season: 0, // Spring
    leaf: '#2f8f3a', fruit: '#e83e5f', fruitDark: '#b92a46', body: '#ff5c7a',
    blurb: 'Sweet berries, best in Spring.',
  },
  {
    id: 'tomato', name: 'Tomato', nameId: 'Tomat', growDays: 4, seedPrice: 9, sell: 14,
    season: 1, // Summer
    leaf: '#2e7d32', fruit: '#d93829', fruitDark: '#a82318', body: '#ef5350',
    blurb: 'Sun-lover. Pays best in Summer.',
  },
  {
    id: 'corn', name: 'Corn', nameId: 'Jagung', growDays: 5, seedPrice: 11, sell: 18,
    season: 1, // Summer
    leaf: '#4c9a2a', fruit: '#f2c230', fruitDark: '#d9a41c', body: '#ffd54f',
    blurb: 'Tall golden stalks for Summer.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', nameId: 'Labu', growDays: 6, seedPrice: 14, sell: 26,
    season: 2, // Autumn
    leaf: '#3d7a2e', fruit: '#e67e22', fruitDark: '#b95c10', body: '#f39c12',
    blurb: 'Slow giant, worth most in Autumn.',
  },
  {
    id: 'cabbage', name: 'Cabbage', nameId: 'Kubis', growDays: 4, seedPrice: 9, sell: 16,
    season: 3, // Winter
    leaf: '#6fae4e', fruit: '#8fbf6f', fruitDark: '#5e8f43', body: '#a5d6a7',
    blurb: 'Frost-hardy heads for Winter.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

// Growth per day as a fraction of the whole grow time. A crop in its favourite
// season grows half as fast again; out of season it grows slower.
export function growthPerDay(crop, season) {
  const base = 1 / crop.growDays;
  return crop.season === season ? base * 1.5 : base * 0.8;
}

// Selling price: 1.5x when harvested in the crop's favourite season.
export function sellPrice(crop, season) {
  return crop.season === season ? Math.round(crop.sell * 1.5) : crop.sell;
}

export function stageOf(growth) {
  if (growth >= 1) return 4;
  return Math.min(3, Math.floor(growth * STAGE_COUNT));
}
