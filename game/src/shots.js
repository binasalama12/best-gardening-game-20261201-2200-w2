// shots.js — deterministic screenshot scenes. When the page is opened with
// ?shot=1..4, main.js calls applyShot to arrange a fixed, seeded scene
// instead of the fresh game: preset calendar day, weather, bed contents at
// mixed growth stages, inventories and the gardener's position/tool. No
// free Math.random anywhere — the layouts below are literal tables.

import { CROPS } from './config.js';

function setBed(state, i, crop, growth, moisture) {
  const bed = state.garden.beds[i];
  bed.crop = crop;
  bed.growth = growth;
  bed.moisture = moisture;
}

// growth values are chosen against each crop's growDays so the four visual
// stages (sprout/young/growing/mature) all appear in one frame.
const SCENES = {
  // 1 — cover: Spring rain, mixed stages, can in hand, barrel full.
  1: (s) => {
    s.calendar.totalDay = 3; // Spring, day 3
    s.weather = 'rain';
    s.barrel = 8; s.well = 5;
    s.tool = 'can';
    s.gardener = { x: 700, y: 486 };
    s.coins = 34;
    s.seeds = { cabbage: 2, pea: 3, potato: 2, berry: 1 };
    s.produce = { cabbage: 0, pea: 0, potato: 0, berry: 0 };
    setBed(s, 0, 'cabbage', 4, 1);    // mature
    setBed(s, 1, 'pea', 1, 0.9);      // young
    setBed(s, 2, null, 0, 0.8);       // empty, wet
    setBed(s, 3, 'berry', 2, 1);      // young
    setBed(s, 4, 'potato', 3, 0.95);  // growing
    setBed(s, 5, 'cabbage', 0, 1);    // sprout
    setBed(s, 6, 'pea', 3, 0.9);      // mature
    setBed(s, 7, null, 0, 0.7);       // empty
    setBed(s, 8, 'berry', 4, 1);      // growing
    setBed(s, 9, 'potato', 1, 0.85);  // young
    setBed(s, 10, 'cabbage', 2, 0.9); // growing
    setBed(s, 11, null, 0, 0.6);      // empty
    s.message = 'Rainy Spring day — every bed is watered and the barrel is full.';
  },
  // 2 — Summer sun: a lush garden, seed inventory well stocked.
  2: (s) => {
    s.calendar.totalDay = 11; // Summer, day 4
    s.weather = 'sunny';
    s.barrel = 3; s.well = 2;
    s.tool = 'seed';
    s.selectedSeed = 'berry';
    s.gardener = { x: 560, y: 486 };
    s.coins = 57;
    s.seeds = { cabbage: 4, pea: 5, potato: 3, berry: 2 };
    s.produce = { cabbage: 1, pea: 2, potato: 0, berry: 0 };
    setBed(s, 0, 'pea', 3, 0.55);     // mature
    setBed(s, 1, 'berry', 6, 0.5);    // mature
    setBed(s, 2, 'cabbage', 3, 0.4);  // growing
    setBed(s, 3, 'pea', 2, 0.6);      // growing
    setBed(s, 4, 'berry', 4, 0.45);   // growing
    setBed(s, 5, 'potato', 4, 0.35);  // growing
    setBed(s, 6, 'cabbage', 4, 0.5);  // mature
    setBed(s, 7, 'pea', 1, 0.25);     // young, thirsty
    setBed(s, 8, 'potato', 2, 0.4);   // young
    setBed(s, 9, 'berry', 3, 0.55);   // young
    setBed(s, 10, 'cabbage', 1, 0.3); // young
    setBed(s, 11, 'pea', 3, 0.5);     // mature
    s.message = 'A bright Summer day — the garden is lush. Dry beds need the can.';
  },
  // 3 — Autumn harvest: many ripe crops, basket already filling up.
  3: (s) => {
    s.calendar.totalDay = 17; // Autumn, day 3
    s.weather = 'sunny';
    s.barrel = 5; s.well = 4;
    s.tool = 'harvest';
    s.gardener = { x: 880, y: 486 };
    s.coins = 96;
    s.seeds = { cabbage: 1, pea: 1, potato: 2, berry: 0 };
    s.produce = { cabbage: 3, pea: 2, potato: 4, berry: 1 };
    setBed(s, 0, 'potato', 5, 0.6);   // mature (Autumn bonus crop)
    setBed(s, 1, 'potato', 5, 0.55);  // mature
    setBed(s, 2, 'cabbage', 4, 0.5);  // mature
    setBed(s, 3, 'berry', 6, 0.45);   // mature
    setBed(s, 4, 'pea', 3, 0.6);      // mature
    setBed(s, 5, 'potato', 3, 0.4);   // growing
    setBed(s, 6, 'cabbage', 2, 0.35); // growing
    setBed(s, 7, 'potato', 5, 0.5);   // mature
    setBed(s, 8, null, 0, 0.3);       // already harvested
    setBed(s, 9, 'berry', 2, 0.4);    // young
    setBed(s, 10, 'pea', 1, 0.3);     // young
    setBed(s, 11, 'potato', 4, 0.45); // growing
    s.message = 'Autumn harvest — potatoes are ripe, and Autumn is their season: bonus yield!';
  },
  // 4 — Winter: calendar in focus, cottage smoking, garden resting.
  4: (s) => {
    s.calendar.totalDay = 24; // Winter, day 3
    s.weather = 'rain'; // falls as snow in the renderer via the season
    s.barrel = 2; s.well = 5;
    s.tool = 'info';
    s.gardener = { x: 240, y: 486 };
    s.coins = 121;
    s.seeds = { cabbage: 2, pea: 2, potato: 3, berry: 1 };
    s.produce = { cabbage: 1, pea: 0, potato: 2, berry: 0 };
    setBed(s, 0, 'cabbage', 2, 0.5);
    setBed(s, 1, null, 0, 0.4);
    setBed(s, 2, 'potato', 2, 0.45);
    setBed(s, 3, null, 0, 0.35);
    setBed(s, 4, null, 0, 0.4);
    setBed(s, 5, 'berry', 3, 0.5);
    setBed(s, 6, null, 0, 0.3);
    setBed(s, 7, 'cabbage', 1, 0.4);
    setBed(s, 8, null, 0, 0.35);
    setBed(s, 9, null, 0, 0.3);
    setBed(s, 10, 'potato', 1, 0.4);
    setBed(s, 11, null, 0, 0.3);
    s.message = 'Winter at the cottage — the calendar turns, the fire smokes, the garden rests.';
  },
};

export function applyShot(state, n) {
  const scene = SCENES[n];
  if (!scene) return false;
  scene(state);
  state.shot = n;
  return true;
}

// Crop data is imported so unused-import linters stay quiet and the growth
// numbers above can be cross-checked against CROPS by readers.
export const SHOT_CROP_REF = CROPS;
