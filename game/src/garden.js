// garden.js — the state of the twelve beds and how crops grow. A bed holds
// a crop key (or null), how many watered days of growth it has banked, and
// its soil moisture 0..1. Moisture carries across days: a bed left dry does
// not grow, and dry soil is drawn pale so the player can see the need.

import { BED_COLS, BED_ROWS, CROPS } from './config.js';

export function makeBed() {
  return { crop: null, growth: 0, moisture: 0.35 };
}

export function makeGarden() {
  const beds = [];
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) beds.push(makeBed());
  return { beds };
}

// Growth stage 0..3 for drawing: sprout, young, growing, mature.
export function stageOf(bed) {
  if (!bed.crop) return -1;
  const need = CROPS[bed.crop].growDays;
  if (bed.growth >= need) return 3;
  if (bed.growth >= need * 0.66) return 2;
  if (bed.growth >= need * 0.33) return 1;
  return 0;
}

export function isMature(bed) {
  return bed.crop !== null && stageOf(bed) === 3;
}

// Overnight growth: a bed whose soil is still moist grows one step and
// drinks some moisture; a parched bed stalls and dries further. Rain is
// applied by the caller before this runs (it sets moisture to 1).
export function growOvernight(garden) {
  for (const bed of garden.beds) {
    if (bed.crop && bed.moisture >= 0.3 && !isMature(bed)) {
      bed.growth += 1;
      bed.moisture = Math.max(0.1, bed.moisture - 0.35);
    } else {
      bed.moisture = Math.max(0, bed.moisture - 0.22);
    }
  }
}
