// calendar.js — the season calendar: which season it is, which day of the
// season, and the day counter for the whole run. A season lasts
// DAYS_PER_SEASON days; after Winter the year increments and Spring returns.

import { SEASONS, DAYS_PER_SEASON } from './config.js';

export function makeCalendar() {
  return { totalDay: 1, year: 1 };
}

export function seasonIndex(cal) {
  return Math.floor((cal.totalDay - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function seasonName(cal) {
  return SEASONS[seasonIndex(cal)];
}

export function dayOfSeason(cal) {
  return ((cal.totalDay - 1) % DAYS_PER_SEASON) + 1;
}

export function yearOf(cal) {
  return Math.floor((cal.totalDay - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

// Advance one day. Returns true when the season changed, so the caller can
// announce the new season.
export function advanceDay(cal) {
  const before = seasonIndex(cal);
  cal.totalDay += 1;
  return seasonIndex(cal) !== before;
}
