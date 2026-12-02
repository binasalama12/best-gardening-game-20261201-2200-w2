// config.js — static data for Rainbarrel Cottage: canvas size, the cool
// rainy palette, the four crops, and the season wheel. Nothing here changes
// at runtime; every other module reads its numbers from this file.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Layout of the 3 rows x 4 columns of beds beside the cottage. The whole
// scene — beds, cottage, barrel and the bottom panel — fits 1280x720.
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_X = 470;
export const BED_Y = 118;
export const BED_W = 168;
export const BED_H = 116;
export const BED_GAP_X = 22;
export const BED_GAP_Y = 20;

// Cool rainy-climate palette: moss green, rain blue, stone grey, and the warm
// yellow of a cottage lamp as the only hot accent.
export const INK = {
  skySpring: '#aebfd0', skySummer: '#bcd3e2', skyAutumn: '#b3b6ad', skyWinter: '#c3ccd4',
  grassSpring: '#6d8a58', grassSummer: '#77975f', grassAutumn: '#7d8a5c', grassWinter: '#9aa79b',
  path: '#8d8d84', stone: '#7c7f7a', stoneDark: '#5c5f5b',
  soilDry: '#8a6f52', soilWet: '#5d4630', soilMid: '#73573c',
  cottageWall: '#cfc8b8', cottageRoof: '#5d6d7e', cottageDoor: '#4e5d4a',
  lamp: '#f4c95d', lampGlow: 'rgba(244,201,93,0.35)',
  barrelWood: '#6e5136', barrelBand: '#4a4f52',
  rainBlue: '#7fa6c9', panelBg: 'rgba(28,34,31,0.88)', panelLine: '#9db08f',
  paper: '#eef0e4', coinGold: '#f0c94e', bad: '#d97762', good: '#a8d08a',
};

// The four crops. growDays counts watered days needed to reach maturity;
// stages are always 0 sprout, 1 young, 2 growing, 3 mature.
export const CROPS = {
  cabbage: { label: 'Cabbage', seedPrice: 4, sellPrice: 13, growDays: 4, bestSeason: 'Spring', tint: '#7fae5f', head: '#a9cc8a' },
  pea:     { label: 'Pea',     seedPrice: 3, sellPrice: 10, growDays: 3, bestSeason: 'Summer', tint: '#5f9e52', head: '#8fce6e' },
  potato:  { label: 'Potato',  seedPrice: 5, sellPrice: 16, growDays: 5, bestSeason: 'Autumn', tint: '#6d8a58', head: '#c9a86a' },
  berry:   { label: 'Berry',   seedPrice: 7, sellPrice: 24, growDays: 6, bestSeason: 'Summer', tint: '#55794f', head: '#b04a6e' },
};

export const CROP_KEYS = ['cabbage', 'pea', 'potato', 'berry'];

// Season wheel: 7 days each, then the year rolls on.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const SEASON_EMBLEM = { Spring: '✿', Summer: '☀', Autumn: '❧', Winter: '❄' };

// Water economy: the well is limited per day; the rain barrel is free water
// collected on rainy days.
export const WELL_PER_DAY = 5;
export const BARREL_CAPACITY = 8;
export const START_COINS = 30;
export const START_SEEDS = { cabbage: 3, pea: 3, potato: 2, berry: 1 };
