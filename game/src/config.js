// Sunnyplot Garden — shared constants: crops, seasons, layout geometry.
// One clear job: every number the world, input and renderer agree on lives here.
export const VIEW = { width: 1280, height: 480 };

export const TOPBAR_H = 56;

// The garden: 3 beds, 8 plots each.
export const BEDS = 3;
export const PLOTS_PER_BED = 8;
export const PLOT = { w: 100, h: 92, gapX: 8, gapY: 14 };
export const GARDEN = { x: 16, y: 72 };

export function plotRect(bed, col) {
  return {
    x: GARDEN.x + col * (PLOT.w + PLOT.gapX),
    y: GARDEN.y + bed * (PLOT.h + PLOT.gapY),
    w: PLOT.w,
    h: PLOT.h,
  };
}

export const GARDEN_W = PLOTS_PER_BED * PLOT.w + (PLOTS_PER_BED - 1) * PLOT.gapX; // 856
export const GARDEN_H = BEDS * PLOT.h + (BEDS - 1) * PLOT.gapY; // 304

// Right sidebar.
export const SIDEBAR = { x: 888, y: 72, w: 376, h: 392 };
export const TOOLS = ['plant', 'water', 'harvest', 'clear'];
export const TOOL_LABELS = { plant: 'Plant', water: 'Water', harvest: 'Harvest', clear: 'Clear' };

export function toolRect(i) {
  const w = (SIDEBAR.w - 16 - 3 * 8) / 4;
  return { x: SIDEBAR.x + 8 + i * (w + 8), y: SIDEBAR.y + 30, w, h: 44 };
}

export function seedRowRect(i) {
  return { x: SIDEBAR.x + 8, y: SIDEBAR.y + 98 + i * 30, w: SIDEBAR.w - 16, h: 28 };
}

export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 34, y: r.y + 3, w: 28, h: 24 };
}

export const SELL_RECT = { x: SIDEBAR.x + 8, y: SIDEBAR.y + 300, w: 170, h: 34 };
export const END_DAY_RECT = { x: SIDEBAR.x + 186, y: SIDEBAR.y + 300, w: 182, h: 34 };
export const MUTE_RECT = { x: VIEW.width - 40, y: 10, w: 28, h: 28 };

// Five original crops. days = growth points a watered crop gains 1 of per day.
export const CROPS = [
  { id: 'carrot', name: 'Carrot', color: '#e8712a', leaf: '#3f9e4d', seed: 3, sell: 8, days: 2, season: 'Spring', yield: 1 },
  { id: 'tomato', name: 'Tomato', color: '#d9392b', leaf: '#2f7d3a', seed: 6, sell: 16, days: 3, season: 'Summer', yield: 1 },
  { id: 'sunflower', name: 'Sunflower', color: '#f2b705', leaf: '#3f8f3a', seed: 7, sell: 18, days: 3, season: 'Summer', yield: 1 },
  { id: 'pumpkin', name: 'Pumpkin', color: '#e07b00', leaf: '#2e7d32', seed: 9, sell: 26, days: 4, season: 'Autumn', yield: 1 },
  { id: 'moonberry', name: 'Moonberry', color: '#7b4fd0', leaf: '#4a7d5a', seed: 12, sell: 34, days: 4, season: 'Autumn', yield: 2 },
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 7; // 28-day year, 7 days per season
export const SEASON_COLORS = {
  Spring: '#8fce6e',
  Summer: '#f2c14e',
  Autumn: '#e08a4c',
  Winter: '#9cc3e5',
};

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

export const START_COINS = 30;
export const START_SEEDS = { carrot: 3, tomato: 2, sunflower: 1, pumpkin: 0, moonberry: 0 };
export const MAX_ENERGY = 36;
export const FESTIVAL_EVERY_DAYS = 28;
