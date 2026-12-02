// main.js — bootstrap and input for Rainbarrel Cottage. Builds the game
// state, wires mouse + keyboard, runs the day loop (End Day: rain waters
// the beds and fills the barrel, moist beds grow overnight, the well
// refills, the calendar advances), and repaints after every change.

import { START_COINS, START_SEEDS, WELL_PER_DAY, CROP_KEYS } from './config.js';
import { makeRng, rngTools } from './random.js';
import { makeGarden, growOvernight } from './garden.js';
import { makeCalendar, advanceDay, seasonName } from './calendar.js';
import { rollWeather, applyWeatherToBarrel, isWet } from './weather.js';
import { clickBed, buySelectedSeed, sellAllProduce, TOOL_ORDER } from './tools.js';
import { render, bedRect, toolRects, seedChipRects, buyRect, sellRect, endDayRect, inRect } from './render.js';
import { playSound } from './sound.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

// One seeded RNG drives the weather for the whole run (seed fixed so a
// fresh game always opens on the same gentle Spring rain).
const rng = rngTools(makeRng(20261201));

const state = {
  garden: makeGarden(),
  calendar: makeCalendar(),
  weather: 'rain',
  coins: START_COINS,
  seeds: { ...START_SEEDS },
  produce: { cabbage: 0, pea: 0, potato: 0, berry: 0 },
  barrel: 4,
  well: WELL_PER_DAY,
  tool: 'can',
  selectedSeed: 'cabbage',
  gardener: { x: 700, y: 486 },
  hoverBed: -1,
  pouring: 0,
  frame: 0,
  shot: 0,
  message: 'Welcome to Rainbarrel Cottage. It is raining — plant something and let the sky water it.',
  messageBad: false,
};

// Screenshot mode: ?shot=1..4 arranges a fixed scene and freezes input.
const shotParam = new URLSearchParams(location.search).get('shot');
const isShot = shotParam !== null && applyShot(state, Number(shotParam));

function say(result) {
  state.message = result.msg;
  state.messageBad = !result.ok;
  if (result.sound) playSound(result.sound);
  else if (!result.ok) playSound('error');
}

function endDay() {
  // Overnight: rain (if tomorrow brings it, rolled now) first wets the soil,
  // then moist beds grow. Barrel fills from the new day's weather.
  const seasonBefore = seasonName(state.calendar);
  const changed = advanceDay(state.calendar);
  state.weather = rollWeather(rng, seasonName(state.calendar));
  if (isWet(state.weather)) {
    for (const bed of state.garden.beds) bed.moisture = 1;
    applyWeatherToBarrel(state, state.weather);
  }
  growOvernight(state.garden);
  state.well = WELL_PER_DAY;
  playSound('day');
  if (changed) {
    state.message = `A new season begins: ${seasonName(state.calendar)} of Year ${Math.floor((state.calendar.totalDay - 1) / 28) + 1}. ${isWet(state.weather) ? 'Rain waters every bed and fills the barrel.' : 'A dry start — water by hand.'}`;
  } else {
    state.message = `${seasonName(state.calendar)}, day ${((state.calendar.totalDay - 1) % 7) + 1}. ${isWet(state.weather) ? 'Rain overnight: all beds watered, barrel topped up.' : 'No rain — beds drank their moisture as they grew.'}`;
  }
  state.messageBad = false;
  void seasonBefore;
  draw();
}

function draw() {
  render(ctx, state);
}

function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (canvas.width / r.width),
    y: (evt.clientY - r.top) * (canvas.height / r.height),
  };
}

if (!isShot) {
  canvas.addEventListener('mousemove', (evt) => {
    const p = canvasPos(evt);
    state.hoverBed = -1;
    for (let i = 0; i < state.garden.beds.length; i++) {
      if (inRect(p.x, p.y, bedRect(i))) { state.hoverBed = i; break; }
    }
    draw();
  });

  canvas.addEventListener('click', (evt) => {
    const p = canvasPos(evt);
    // Tool buttons (top bar).
    for (let i = 0; i < TOOL_ORDER.length; i++) {
      if (inRect(p.x, p.y, toolRects[i])) { state.tool = TOOL_ORDER[i]; state.messageBad = false; state.message = `Tool: ${state.tool}. Click a bed to use it.`; draw(); return; }
    }
    // Seed chips select the seed to plant / buy.
    for (let i = 0; i < CROP_KEYS.length; i++) {
      if (inRect(p.x, p.y, seedChipRects[i])) { state.selectedSeed = CROP_KEYS[i]; state.message = `Selected ${state.selectedSeed} seed.`; state.messageBad = false; draw(); return; }
    }
    if (inRect(p.x, p.y, buyRect)) { say(buySelectedSeed(state)); draw(); return; }
    if (inRect(p.x, p.y, sellRect)) { say(sellAllProduce(state)); draw(); return; }
    if (inRect(p.x, p.y, endDayRect)) { endDay(); return; }
    // Beds: move the gardener beside the bed, then apply the current tool.
    for (let i = 0; i < state.garden.beds.length; i++) {
      const r = bedRect(i);
      if (inRect(p.x, p.y, r)) {
        state.gardener = { x: Math.min(r.x + r.w / 2, 1210), y: 486 };
        if (state.tool === 'can') state.pouring = 18;
        say(clickBed(state, i, seasonName(state.calendar)));
        draw();
        return;
      }
    }
  });

  window.addEventListener('keydown', (evt) => {
    const n = Number(evt.key);
    if (n >= 1 && n <= 4) { state.tool = TOOL_ORDER[n - 1]; state.message = `Tool: ${state.tool}.`; state.messageBad = false; draw(); }
    else if (evt.key === 'e' || evt.key === 'E' || evt.key === 'Enter') endDay();
  });
}

// Light animation loop: rain/snow drift, chimney smoke, pour droplets.
// In shot mode a few frames settle the scene, then painting stops so the
// captured frame is perfectly still and deterministic.
function tick() {
  state.frame += 1;
  if (state.pouring > 0) state.pouring -= 1;
  draw();
  if (!isShot || state.frame < 6) requestAnimationFrame(tick);
}
draw();
requestAnimationFrame(tick);
