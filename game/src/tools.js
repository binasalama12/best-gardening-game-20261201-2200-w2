// tools.js — what the four tools do when a bed is clicked, plus the seed
// shop row. Tools: 'seed' plants the selected seed, 'can' waters (barrel
// water first — it is free — then the day's limited well water), 'harvest'
// picks a mature crop, 'info' just reports. Every action returns a short
// message for the message line and whether it should make a sound.

import { CROPS, CROP_KEYS } from './config.js';
import { isMature } from './garden.js';

export const TOOL_ORDER = ['seed', 'can', 'harvest', 'info'];
export const TOOL_LABEL = { seed: 'Seed', can: 'Watering Can', harvest: 'Harvest', info: 'Inspect' };

export function plantBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  const key = state.selectedSeed;
  if (bed.crop) return { msg: 'That bed is already planted.', ok: false };
  if ((state.seeds[key] ?? 0) <= 0) return { msg: `No ${CROPS[key].label} seeds left — buy more below.`, ok: false };
  state.seeds[key] -= 1;
  bed.crop = key;
  bed.growth = 0;
  return { msg: `Planted ${CROPS[key].label}. It needs ${CROPS[key].growDays} watered days.`, ok: true, sound: 'plant' };
}

export function waterBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  if (bed.moisture >= 0.95) return { msg: 'That soil is already soaked.', ok: false };
  if (state.barrel > 0) {
    state.barrel -= 1;
    bed.moisture = 1;
    return { msg: 'Watered from the rain barrel (free water).', ok: true, sound: 'water' };
  }
  if (state.well > 0) {
    state.well -= 1;
    bed.moisture = 1;
    return { msg: 'Watered from the well.', ok: true, sound: 'water' };
  }
  return { msg: 'No water left — the barrel is empty and the well is dry today.', ok: false };
}

export function harvestBed(state, bedIndex, season) {
  const bed = state.garden.beds[bedIndex];
  if (!bed.crop) return { msg: 'Nothing grows in that bed.', ok: false };
  if (!isMature(bed)) return { msg: `${CROPS[bed.crop].label} is not ripe yet.`, ok: false };
  const key = bed.crop;
  // Season bonus: a crop picked in its favourite season yields one extra.
  const bonus = CROPS[key].bestSeason === season ? 1 : 0;
  state.produce[key] = (state.produce[key] ?? 0) + 1 + bonus;
  bed.crop = null;
  bed.growth = 0;
  const note = bonus ? ` Season bonus: +1 extra ${CROPS[key].label}!` : '';
  return { msg: `Harvested ${CROPS[key].label}.${note}`, ok: true, sound: 'harvest' };
}

export function inspectBed(state, bedIndex, season) {
  const bed = state.garden.beds[bedIndex];
  if (!bed.crop) return { msg: `Empty bed — soil moisture ${Math.round(bed.moisture * 100)}%.`, ok: true };
  const c = CROPS[bed.crop];
  const ripe = isMature(bed) ? 'Ripe — harvest it!' : `Growth ${bed.growth}/${c.growDays} watered days.`;
  const fav = c.bestSeason === season ? ' In its favourite season: harvest bonus active.' : ` Favours ${c.bestSeason}.`;
  return { msg: `${c.label}: ${ripe} Moisture ${Math.round(bed.moisture * 100)}%.${fav}`, ok: true };
}

export function clickBed(state, bedIndex, season) {
  if (state.tool === 'seed') return plantBed(state, bedIndex);
  if (state.tool === 'can') return waterBed(state, bedIndex);
  if (state.tool === 'harvest') return harvestBed(state, bedIndex, season);
  return inspectBed(state, bedIndex, season);
}

// The shop row under the seed inventory: buy one seed of the selected crop.
export function buySelectedSeed(state) {
  const key = state.selectedSeed;
  const price = CROPS[key].seedPrice;
  if (state.coins < price) return { msg: `Not enough coins for ${CROPS[key].label} seed (${price}c).`, ok: false };
  state.coins -= price;
  state.seeds[key] = (state.seeds[key] ?? 0) + 1;
  return { msg: `Bought 1 ${CROPS[key].label} seed for ${price}c.`, ok: true, sound: 'coin' };
}

// Sell everything in the produce basket at once.
export function sellAllProduce(state) {
  let total = 0;
  let count = 0;
  for (const key of CROP_KEYS) {
    const n = state.produce[key] ?? 0;
    total += n * CROPS[key].sellPrice;
    count += n;
    state.produce[key] = 0;
  }
  if (count === 0) return { msg: 'The harvest basket is empty — nothing to sell.', ok: false };
  state.coins += total;
  return { msg: `Sold ${count} produce for ${total} coins.`, ok: true, sound: 'coin' };
}
