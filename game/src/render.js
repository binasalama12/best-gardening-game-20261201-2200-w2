// render.js — all drawing. Everything is painted with canvas primitives:
// the cottage, the rain barrel, the well, the twelve beds, the gardener
// (with the watering can in hand whenever the can tool is selected), and
// the HUD: season calendar across the top, seed + produce inventories and
// the End Day button in the bottom panel. Layout fits 1280x720 exactly.
// The hit-rectangles used by main.js are exported from here so drawing and
// clicking can never drift apart.

import {
  VIEW_W, VIEW_H, BED_COLS, BED_ROWS, BED_X, BED_Y, BED_W, BED_H,
  BED_GAP_X, BED_GAP_Y, CROPS, CROP_KEYS, SEASONS, SEASON_EMBLEM,
  DAYS_PER_SEASON, BARREL_CAPACITY, INK,
} from './config.js';
import { stageOf, isMature } from './garden.js';
import { seasonName, dayOfSeason, yearOf } from './calendar.js';
import { weatherLabel, isWet } from './weather.js';
import { TOOL_ORDER, TOOL_LABEL } from './tools.js';

// ---- clickable regions (single source of truth) ----
export function bedRect(i) {
  const col = i % BED_COLS;
  const row = Math.floor(i / BED_COLS);
  return { x: BED_X + col * (BED_W + BED_GAP_X), y: BED_Y + row * (BED_H + BED_GAP_Y), w: BED_W, h: BED_H };
}
export const toolRects = TOOL_ORDER.map((_, i) => ({ x: 838 + i * 106, y: 12, w: 98, h: 40 }));
export const seedChipRects = CROP_KEYS.map((_, i) => ({ x: 16 + i * 104, y: 622, w: 98, h: 36 }));
export const produceChipRects = CROP_KEYS.map((_, i) => ({ x: 452 + i * 104, y: 622, w: 98, h: 36 }));
export const buyRect = { x: 16, y: 666, w: 196, h: 38 };
export const sellRect = { x: 452, y: 666, w: 196, h: 38 };
export const endDayRect = { x: 1072, y: 622, w: 192, h: 82 };
export const PANEL_Y = 592;

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// ---- small helpers ----
function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
}
function box(ctx, x, y, w, h, fill, line) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke(); }
}
function txt(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function soilColor(m) {
  // Dry soil is pale tan, soaked soil is dark brown: interpolate.
  const dry = [138, 111, 82], wet = [93, 70, 48];
  const c = dry.map((d, i) => Math.round(d + (wet[i] - d) * m));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---- crops: four growth stages, drawn differently per crop ----
function drawCrop(ctx, bed, cx, cy) {
  const stage = stageOf(bed);
  if (stage < 0) return;
  const c = CROPS[bed.crop];
  if (stage === 0) { // sprout: two small leaves, same for every crop
    ctx.strokeStyle = c.tint; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy + 2); ctx.stroke();
    ctx.fillStyle = c.head;
    ctx.beginPath(); ctx.ellipse(cx - 7, cy, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7, cy, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const h = stage === 1 ? 26 : stage === 2 ? 44 : 56; // young / growing / mature heights
  if (bed.crop === 'pea') {
    // Peas climb a little tripod of sticks.
    ctx.strokeStyle = '#7a5c3e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 20); ctx.lineTo(cx, cy + 20 - h - 14);
    ctx.moveTo(cx + 20, cy + 20); ctx.lineTo(cx, cy + 20 - h - 14);
    ctx.stroke();
    ctx.strokeStyle = c.tint; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 12, cy + 20); ctx.quadraticCurveTo(cx, cy - h / 2, cx + 4, cy + 16 - h); ctx.stroke();
    ctx.fillStyle = c.tint;
    for (const [dx, dy] of [[-14, 6], [10, -4], [-4, -14], [14, 12]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy - h / 3, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 3) { // hanging pods
      ctx.fillStyle = c.head;
      for (const dx of [-16, 0, 16]) { rr(ctx, cx + dx - 4, cy - 6, 8, 20, 4); ctx.fill(); }
    }
    return;
  }
  if (bed.crop === 'potato') {
    // Leafy mound; tubers only peek out when mature.
    ctx.fillStyle = c.tint;
    for (const [dx, s] of [[-18, 1], [0, 1.25], [18, 1]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 16 - h * 0.32 * s, 17 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8e4f2';
    if (stage >= 2) for (const dx of [-12, 8]) { ctx.beginPath(); ctx.arc(cx + dx, cy - h * 0.45, 3.5, 0, Math.PI * 2); ctx.fill(); }
    if (stage === 3) {
      ctx.fillStyle = c.head;
      for (const dx of [-14, 2, 16]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + 20, 8, 6, 0.3, 0, Math.PI * 2); ctx.fill(); }
    }
    return;
  }
  if (bed.crop === 'berry') {
    // A rounded bush; red berries appear at stage 2 and ripen at 3.
    ctx.fillStyle = c.tint;
    ctx.beginPath(); ctx.ellipse(cx, cy + 14 - h * 0.4, 26 + stage * 4, h * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d9a5f';
    ctx.beginPath(); ctx.ellipse(cx - 14, cy + 6 - h * 0.3, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    if (stage >= 2) {
      ctx.fillStyle = stage === 3 ? c.head : '#d98aa5';
      for (const [dx, dy] of [[-16, -6], [4, -16], [16, 0], [-4, 4], [10, -24]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy - h * 0.25, stage === 3 ? 5 : 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    return;
  }
  // Cabbage: layered leaves wrapping into a pale head when mature.
  ctx.fillStyle = c.tint;
  for (const [dx, dy, r] of [[-16, 10, 15], [16, 10, 15], [0, 2, 17]]) {
    ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy + 8 - stage * 3, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 2) {
    ctx.fillStyle = c.head;
    ctx.beginPath(); ctx.arc(cx, cy + 8 - stage * 3, stage === 3 ? 17 : 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c.tint; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy + 8 - stage * 3, stage === 3 ? 11 : 7, 0.4, 2.4); ctx.stroke();
  }
}

// ---- scene pieces ----
function drawCottage(ctx, state, season) {
  const x = 36, y = 168;
  // Lamp glow behind the cottage on dark rainy days.
  if (isWet(state.weather) || season === 'Winter') {
    ctx.fillStyle = INK.lampGlow;
    ctx.beginPath(); ctx.arc(x + 62, y + 118, 44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = INK.cottageWall; ctx.fillRect(x + 20, y + 70, 300, 168);
  ctx.strokeStyle = INK.stoneDark; ctx.lineWidth = 3; ctx.strokeRect(x + 20, y + 70, 300, 168);
  // Roof and chimney.
  ctx.fillStyle = INK.cottageRoof;
  ctx.beginPath(); ctx.moveTo(x, y + 78); ctx.lineTo(x + 170, y - 6); ctx.lineTo(x + 340, y + 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK.stone; ctx.fillRect(x + 248, y - 2, 34, 52);
  // Chimney smoke: gentle puffs, bigger in winter (shot 4 leans on this).
  ctx.fillStyle = 'rgba(238,240,244,0.75)';
  const puffs = season === 'Winter' ? 5 : 3;
  for (let i = 0; i < puffs; i++) {
    const px = x + 265 + i * 13 + Math.sin(state.frame * 0.02 + i) * 3;
    const py = y - 18 - i * 17;
    ctx.beginPath(); ctx.arc(px, py, 9 + i * 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (season === 'Winter') { // snow cap
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath(); ctx.moveTo(x + 4, y + 74); ctx.lineTo(x + 170, y - 2); ctx.lineTo(x + 336, y + 74); ctx.lineTo(x + 318, y + 74); ctx.lineTo(x + 170, y + 12); ctx.lineTo(x + 22, y + 74); ctx.closePath(); ctx.fill();
  }
  // Door, window with a lit lamp, stone step.
  ctx.fillStyle = INK.cottageDoor; rr(ctx, x + 196, y + 138, 62, 100, 6); ctx.fill();
  ctx.fillStyle = INK.lamp; ctx.beginPath(); ctx.arc(x + 244, y + 190, 4, 0, Math.PI * 2); ctx.fill();
  box(ctx, x + 44, y + 104, 74, 62, '#3d4a55', INK.stoneDark);
  ctx.fillStyle = INK.lamp; ctx.fillRect(x + 52, y + 112, 58, 46);
  ctx.strokeStyle = INK.stoneDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 81, y + 112); ctx.lineTo(x + 81, y + 158); ctx.moveTo(x + 52, y + 135); ctx.lineTo(x + 110, y + 135); ctx.stroke();
  ctx.fillStyle = INK.stone; ctx.fillRect(x + 188, y + 238, 78, 10);
  txt(ctx, 'Rainbarrel Cottage', x + 170, y + 268, 17, '#3c463c', 'center', true);
}

function drawBarrel(ctx, state) {
  const x = 356, y = 486, w = 72, h = 92;
  // Gutter pipe from the cottage roof into the barrel.
  ctx.strokeStyle = INK.stoneDark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 58, y - 128); ctx.lineTo(x + 58, y + 4); ctx.stroke();
  ctx.fillStyle = INK.barrelWood; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = INK.barrelBand; ctx.lineWidth = 5;
  for (const yy of [y + 18, y + 48, y + 76]) { ctx.beginPath(); ctx.moveTo(x + 2, yy); ctx.lineTo(x + w - 2, yy); ctx.stroke(); }
  // Water level inside the barrel.
  const frac = state.barrel / BARREL_CAPACITY;
  ctx.fillStyle = INK.rainBlue;
  const wh = Math.max(0, (h - 16) * frac);
  if (wh > 0) { rr(ctx, x + 6, y + h - 8 - wh, w - 12, wh, 6); ctx.fill(); }
  txt(ctx, `Rain barrel ${state.barrel}/${BARREL_CAPACITY}`, x + w / 2, y + h + 20, 14, '#33402f', 'center', true);
}

function drawWell(ctx, state) {
  const x = 52, y = 492;
  ctx.fillStyle = INK.stone; rr(ctx, x, y + 26, 92, 52, 8); ctx.fill();
  ctx.strokeStyle = INK.stoneDark; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#33424e'; ctx.fillRect(x + 10, y + 34, 72, 14);
  ctx.fillStyle = INK.cottageRoof;
  ctx.beginPath(); ctx.moveTo(x - 6, y + 28); ctx.lineTo(x + 46, y - 8); ctx.lineTo(x + 98, y + 28); ctx.closePath(); ctx.fill();
  txt(ctx, `Well: ${state.well} water today`, x + 46, y + 100, 14, '#33402f', 'center', true);
}

function drawGardener(ctx, state) {
  const { x, y } = state.gardener;
  // Boots, coat (rain-blue), body, head, moss-green hat.
  ctx.fillStyle = '#3a3f3a';
  ctx.fillRect(x - 13, y + 44, 10, 10); ctx.fillRect(x + 3, y + 44, 10, 10);
  ctx.fillStyle = '#4e6d8a'; rr(ctx, x - 16, y - 6, 32, 52, 9); ctx.fill();
  ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(x, y - 22, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c7350';
  ctx.beginPath(); ctx.ellipse(x, y - 33, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 9, y - 44, 18, 9);
  // Arm reaching toward the held tool.
  ctx.strokeStyle = '#4e6d8a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 10, y + 6); ctx.lineTo(x + 30, y + 20); ctx.stroke();
  if (state.tool === 'can') {
    // The watering can, drawn IN the gardener's hand: body, spout, rose head.
    ctx.fillStyle = '#7d8a91';
    rr(ctx, x + 28, y + 12, 30, 24, 5); ctx.fill();
    ctx.strokeStyle = '#7d8a91'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 30, y + 20); ctx.lineTo(x + 12, y + 34); ctx.stroke();
    ctx.fillStyle = '#5f6d74'; ctx.beginPath(); ctx.arc(x + 10, y + 37, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5f6d74'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 52, y + 12); ctx.quadraticCurveTo(x + 64, y + 2, x + 58, y + 16); ctx.stroke();
    if (state.pouring > 0) { // water droplets while a pour animation runs
      ctx.fillStyle = INK.rainBlue;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + 2 + i * 4, y + 48 + (i % 2) * 7, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (state.tool === 'seed') {
    ctx.fillStyle = '#a9805a'; rr(ctx, x + 24, y + 14, 20, 15, 4); ctx.fill(); // seed pouch
    ctx.fillStyle = '#e7d8a8'; ctx.beginPath(); ctx.arc(x + 34, y + 12, 3, 0, Math.PI * 2); ctx.fill();
  } else if (state.tool === 'harvest') {
    ctx.strokeStyle = '#8a6f52'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 26, y + 30); ctx.lineTo(x + 46, y + 30); ctx.stroke(); // basket rim
    ctx.fillStyle = '#a9805a'; ctx.fillRect(x + 28, y + 30, 17, 12);
  } else {
    ctx.fillStyle = '#eef0e4'; rr(ctx, x + 26, y + 10, 15, 20, 2); ctx.fill(); // notebook
    ctx.strokeStyle = INK.stoneDark; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawBed(ctx, state, i) {
  const r = bedRect(i);
  const bed = state.garden.beds[i];
  box(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, '#6e5136', '#543d27'); // wooden frame
  ctx.fillStyle = soilColor(bed.moisture);
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(r.x, r.y + (r.h / 4) * k); ctx.lineTo(r.x + r.w, r.y + (r.h / 4) * k); ctx.stroke(); }
  if (bed.crop) drawCrop(ctx, bed, r.x + r.w / 2, r.y + r.h / 2 - 8);
  else txt(ctx, 'empty', r.x + r.w / 2, r.y + r.h / 2 + 5, 14, 'rgba(240,238,225,0.65)', 'center');
  // Moisture bar along the bed's foot: blue = wet, pale = thirsty.
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(r.x, r.y + r.h - 10, r.w, 6);
  ctx.fillStyle = bed.moisture >= 0.3 ? INK.rainBlue : INK.bad;
  ctx.fillRect(r.x, r.y + r.h - 10, r.w * bed.moisture, 6);
  if (isMature(bed)) {
    box(ctx, r.x + r.w - 62, r.y + 6, 56, 20, INK.lamp, '#a87f24');
    txt(ctx, 'RIPE!', r.x + r.w - 34, r.y + 21, 13, '#4a3808', 'center', true);
  }
  if (state.hoverBed === i) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 8); ctx.stroke(); }
}

// ---- HUD ----
function drawTopBar(ctx, state) {
  ctx.fillStyle = INK.panelBg; ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = INK.panelLine; ctx.fillRect(0, 64, VIEW_W, 2);
  const season = seasonName(state.calendar);
  // Season calendar block: emblem, season + year, day pips, day counter.
  txt(ctx, `${SEASON_EMBLEM[season]} ${season} · Year ${yearOf(state.calendar)}`, 16, 28, 21, INK.paper, 'left', true);
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    ctx.beginPath();
    ctx.arc(24 + d * 20, 48, 6, 0, Math.PI * 2);
    ctx.fillStyle = d < dayOfSeason(state.calendar) ? INK.lamp : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  txt(ctx, `Day ${dayOfSeason(state.calendar)} of ${DAYS_PER_SEASON} · Day ${state.calendar.totalDay} overall`, 176, 53, 14, '#c9d2bd');
  // Weather + coins in the middle.
  const wIcon = state.weather === 'sunny' ? '☀' : state.weather === 'storm' ? '⛈' : '☂';
  txt(ctx, `${wIcon} ${weatherLabel(state.weather)}${isWet(state.weather) ? ' — beds watered, barrel filling' : ''}`, 330, 40, 16, INK.paper);
  txt(ctx, `● ${state.coins} coins`, 700, 40, 19, INK.coinGold, 'left', true);
  // Tool buttons on the right of the bar.
  TOOL_ORDER.forEach((tool, i) => {
    const r = toolRects[i];
    box(ctx, r.x, r.y, r.w, r.h, state.tool === tool ? '#5c7350' : 'rgba(255,255,255,0.12)', state.tool === tool ? INK.lamp : 'rgba(255,255,255,0.35)');
    txt(ctx, `${i + 1} ${TOOL_LABEL[tool]}`, r.x + r.w / 2, r.y + 26, 13.5, INK.paper, 'center', true);
  });
}

function drawPanel(ctx, state) {
  ctx.fillStyle = INK.panelBg; ctx.fillRect(0, PANEL_Y, VIEW_W, VIEW_H - PANEL_Y);
  ctx.fillStyle = INK.panelLine; ctx.fillRect(0, PANEL_Y, VIEW_W, 2);
  txt(ctx, 'SEED INVENTORY (click a seed to select it)', 16, 616, 13, '#c9d2bd', 'left', true);
  CROP_KEYS.forEach((key, i) => {
    const r = seedChipRects[i];
    const c = CROPS[key];
    box(ctx, r.x, r.y, r.w, r.h, state.selectedSeed === key ? '#5c7350' : 'rgba(255,255,255,0.10)', state.selectedSeed === key ? INK.lamp : 'rgba(255,255,255,0.3)');
    ctx.fillStyle = c.head; ctx.beginPath(); ctx.arc(r.x + 15, r.y + 18, 7, 0, Math.PI * 2); ctx.fill();
    txt(ctx, `${c.label} ×${state.seeds[key] ?? 0}`, r.x + 27, r.y + 23, 13.5, INK.paper);
  });
  box(ctx, buyRect.x, buyRect.y, buyRect.w, buyRect.h, '#54687c', 'rgba(255,255,255,0.35)');
  txt(ctx, `Buy seed (${CROPS[state.selectedSeed].seedPrice}c)`, buyRect.x + buyRect.w / 2, buyRect.y + 25, 14, INK.paper, 'center', true);
  txt(ctx, `sells ${CROPS[state.selectedSeed].sellPrice}c · ${CROPS[state.selectedSeed].growDays} days · best ${CROPS[state.selectedSeed].bestSeason}`, 224, 691, 13, '#c9d2bd');

  txt(ctx, 'HARVEST BASKET (produce to sell)', 452, 616, 13, '#c9d2bd', 'left', true);
  CROP_KEYS.forEach((key, i) => {
    const r = produceChipRects[i];
    const c = CROPS[key];
    box(ctx, r.x, r.y, r.w, r.h, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.3)');
    ctx.fillStyle = c.head; ctx.beginPath(); ctx.arc(r.x + 15, r.y + 18, 7, 0, Math.PI * 2); ctx.fill();
    txt(ctx, `${c.label} ×${state.produce[key] ?? 0}`, r.x + 27, r.y + 23, 13.5, INK.paper);
  });
  box(ctx, sellRect.x, sellRect.y, sellRect.w, sellRect.h, '#54687c', 'rgba(255,255,255,0.35)');
  txt(ctx, 'Sell all produce', sellRect.x + sellRect.w / 2, sellRect.y + 25, 14, INK.paper, 'center', true);

  // Water stores summary next to the End Day button.
  txt(ctx, `Barrel ${state.barrel}/${BARREL_CAPACITY} · Well ${state.well}`, 892, 640, 15, INK.paper, 'center', true);
  txt(ctx, state.tool === 'can' ? 'Can: barrel water is used first' : `Tool: ${TOOL_LABEL[state.tool]}`, 892, 664, 13, '#c9d2bd', 'center');
  box(ctx, endDayRect.x, endDayRect.y, endDayRect.w, endDayRect.h, '#7a5c2e', INK.lamp);
  txt(ctx, 'END DAY ▸', endDayRect.x + endDayRect.w / 2, endDayRect.y + 50, 21, '#fff6da', 'center', true);

  // Message line along the very bottom of the panel.
  txt(ctx, state.message, 16, 716 - 4, 15, state.messageBad ? INK.bad : INK.good);
}

function drawRain(ctx, state) {
  if (!isWet(state.weather)) return;
  const drops = state.weather === 'storm' ? 130 : 70;
  ctx.strokeStyle = 'rgba(160,195,230,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < drops; i++) {
    const x = (i * 173 + state.frame * 9) % (VIEW_W + 40) - 20;
    const y = (i * 97 + state.frame * 22) % (PANEL_Y - 30);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 15);
  }
  ctx.stroke();
}

function drawSnow(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 211 + Math.sin(state.frame * 0.01 + i) * 14 + VIEW_W) % VIEW_W;
    const y = (i * 89 + state.frame * 1.2) % (PANEL_Y - 20);
    ctx.beginPath(); ctx.arc(x, y + 66, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

export function render(ctx, state) {
  const season = seasonName(state.calendar);
  ctx.fillStyle = INK['sky' + season];
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = INK['grass' + season];
  ctx.fillRect(0, 300, VIEW_W, PANEL_Y - 300);
  if (season === 'Winter') { ctx.fillStyle = 'rgba(240,245,248,0.55)'; ctx.fillRect(0, 330, VIEW_W, PANEL_Y - 330); }
  // Stone path from the cottage to the beds.
  ctx.fillStyle = INK.path;
  ctx.beginPath();
  ctx.moveTo(330, 470); ctx.lineTo(1240, 470); ctx.lineTo(1240, 520); ctx.lineTo(330, 520);
  ctx.closePath(); ctx.fill();
  drawCottage(ctx, state, season);
  drawWell(ctx, state);
  drawBarrel(ctx, state);
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) drawBed(ctx, state, i);
  drawGardener(ctx, state);
  if (season === 'Winter') drawSnow(ctx, state);
  drawRain(ctx, state);
  drawTopBar(ctx, state);
  drawPanel(ctx, state);
  // Title ribbon under the top bar, left of the beds.
  txt(ctx, 'Rainbarrel Cottage', 36, 108, 27, '#33402f', 'left', true);
  txt(ctx, 'A cottage garden in a rainy climate — catch the rain, spend it wisely.', 36, 134, 15, '#46543f');
}
