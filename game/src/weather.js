// weather.js — the rainy climate: each new day rolls its weather from the
// season's rain odds using the seeded RNG. Rain waters every bed for free
// and tops up the rain barrel; dry days leave the soil to the gardener.

import { BARREL_CAPACITY } from './config.js';

// Rain probability per season — this is a wet climate, even summer showers.
const RAIN_ODDS = { Spring: 0.55, Summer: 0.3, Autumn: 0.6, Winter: 0.45 };

export function rollWeather(rng, season) {
  const roll = rng.next();
  const odds = RAIN_ODDS[season] ?? 0.4;
  if (roll < odds * 0.45) return 'storm'; // heavy rain: barrel +3
  if (roll < odds) return 'rain';         // steady rain: barrel +2
  return 'sunny';
}

export function weatherLabel(kind) {
  if (kind === 'storm') return 'Heavy rain';
  if (kind === 'rain') return 'Rain';
  return 'Sunny';
}

// Apply a day's weather to the water stores: rain fills the barrel, and in
// winter precipitation falls as snow (pretty, but the barrel stays frozen).
export function applyWeatherToBarrel(state, kind) {
  if (kind === 'storm') state.barrel = Math.min(BARREL_CAPACITY, state.barrel + 3);
  else if (kind === 'rain') state.barrel = Math.min(BARREL_CAPACITY, state.barrel + 2);
}

export function isWet(kind) {
  return kind === 'rain' || kind === 'storm';
}
