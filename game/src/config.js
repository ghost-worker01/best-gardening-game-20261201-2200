// config.js — every fixed number and colour of Kebun Empat Musim in one place.
// The game draws in a fixed 1280x720 logical space and scales to the window.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Layout: top bar, season calendar strip, garden beds, right panel, bottom bar.
export const TOP_H = 56;
export const CAL_Y = 56;
export const CAL_H = 44;
export const GARDEN = { x: 16, y: 112, plotW: 146, plotH: 118, gapX: 8, gapY: 10, cols: 6, rows: 4 };
export const PANEL = { x: 948, y: 112, w: 316, h: 502 };
export const BOTTOM_Y = 626;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'SPRING', nameId: 'Musim Semi', sky: '#bfe8c9', sky2: '#e8f7d9', grass: '#7cc46a', grass2: '#68b355', accent: '#ff8fb3', leaf: '#3f9e4d' },
  { id: 'summer', name: 'SUMMER', nameId: 'Musim Panas', sky: '#a8dcf5', sky2: '#e3f6ff', grass: '#5cb85c', grass2: '#4aa84a', accent: '#ffb703', leaf: '#2f8f3a' },
  { id: 'autumn', name: 'AUTUMN', nameId: 'Musim Gugur', sky: '#f5cf9e', sky2: '#fdeeda', grass: '#c99a4b', grass2: '#b3853c', accent: '#e36414', leaf: '#c96a1e' },
  { id: 'winter', name: 'WINTER', nameId: 'Musim Dingin', sky: '#c9d9ec', sky2: '#eef4fb', grass: '#9db8a4', grass2: '#8aa893', accent: '#7fb3e8', leaf: '#5e8a6a' },
];
export const SEASON_NAMES = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
export const WEATHERS = {
  sunny: { name: 'Sunny', nameId: 'Cerah', moistureLoss: 30 },
  cloudy: { name: 'Cloudy', nameId: 'Berawan', moistureLoss: 20 },
  rainy: { name: 'Rainy', nameId: 'Hujan', moistureLoss: 0 },
};

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', nameId: 'Cangkul', key: 'Q', hint: 'Clears weeds' },
  can: { id: 'can', name: 'Watering Can', nameId: 'Ember Siram', key: 'W', hint: 'Waters a bed (+50 moisture)' },
  basket: { id: 'basket', name: 'Harvest Basket', nameId: 'Keranjang Panen', key: 'E', hint: 'Harvests ready crops' },
};

export const CAN_MAX = 100;
export const CAN_USE = 20;
export const WATER_GAIN = 50;
export const GROW_MOISTURE_MIN = 25;
export const START_COINS = 40;
export const GOAL_COINS = 1500;
export const TOTAL_DAYS = 28;

export const SOIL = { dry: '#8a5a33', dryLight: '#a06b3e', wet: '#5d3a1e', wetDark: '#4a2d15', edge: '#6b4423' };
export const WOOD = '#7a5230';
export const WOOD_DARK = '#5d3d22';
export const PANEL_BG = '#fff8e7';
export const PANEL_EDGE = '#d9c49a';
export const INK = '#3a2a18';
export const INK_SOFT = '#6d5638';

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}
export function plotAt(x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * GARDEN.cols + col;
    }
  }
  return -1;
}
