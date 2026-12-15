// world.js — builds the seeded pass: nine connected regions, their terrain, gates,
// gear placements and the quest site; and re-shapes the pass for the storm return.

import { makeRng } from './rng.js';
import { GEAR } from './gear.js';

export const W = 44, H = 28;

export const TILES = {
  '#': { name: 'rock wall', walk: false, color: '#5b6b7d', bg: '#1c2430' },
  '.': { name: 'trail', walk: true, color: '#9db2c8', bg: '#121922' },
  ',': { name: 'grass', walk: true, color: '#5f9e6e', bg: '#101a13' },
  'T': { name: 'pine', walk: false, color: '#2f9e44', bg: '#0e1a12' },
  'o': { name: 'boulder', walk: false, color: '#c9a86a', bg: '#1d1a12' },
  'i': { name: 'ice', walk: true, color: '#a5d8ff', bg: '#12222e' },
  'I': { name: 'glacier wall', walk: false, color: '#d0ebff', bg: '#1b3448' },
  'c': { name: 'chasm', walk: false, color: '#0b0e14', bg: '#05070a' },
  '=': { name: 'rope bridge', walk: true, color: '#e8b26a', bg: '#241a10' },
  '~': { name: 'meltwater', walk: false, color: '#4dabf7', bg: '#0d2036' },
  '%': { name: 'cursed ground', walk: true, color: '#b197fc', bg: '#201430' },
  '+': { name: 'pass gate', walk: true, color: '#f0c674', bg: '#2a2110' },
  '>': { name: 'home gate', walk: true, color: '#7ee787', bg: '#12261a' },
  '*': { name: 'relic', walk: true, color: '#ffd43b', bg: '#2a2110' },
  'C': { name: 'curse stone', walk: false, color: '#e599f7', bg: '#2a1030' },
  '^': { name: 'summit shrine', walk: true, color: '#ffe8a3', bg: '#26200f' },
  ' ': { name: 'void', walk: false, color: '#000', bg: '#05070a' },
};

export const REGIONS = [
  { name: 'Foothill Gate', theme: 'foothill' },
  { name: 'Pinewood Steps', theme: 'pine' },
  { name: 'Scree Shelf', theme: 'scree' },
  { name: 'The Icefield', theme: 'ice' },
  { name: 'Chasm Bridges', theme: 'chasm' },
  { name: 'Dark Galleries', theme: 'dark' },
  { name: 'Cursed Shrine Road', theme: 'curse' },
  { name: "Beast's Warren", theme: 'warren' },
  { name: 'Summit Shrine', theme: 'summit' },
];

const key = (x, y) => x + ',' + y;

function blank(fill) {
  const g = [];
  for (let y = 0; y < H; y++) g.push(new Array(W).fill(fill));
  return g;
}

function border(g) {
  for (let x = 0; x < W; x++) { g[0][x] = '#'; g[H - 1][x] = '#'; }
  for (let y = 0; y < H; y++) { g[y][0] = '#'; g[y][W - 1] = '#'; }
}

function scatter(rng, g, ch, n, avoid) {
  let placed = 0, guard = 0;
  while (placed < n && guard++ < n * 30) {
    const x = rng.int(1, W - 2), y = rng.int(1, H - 2);
    if (g[y][x] === '.' && !avoid.has(key(x, y))) { g[y][x] = ch; placed++; }
  }
}

function patch(rng, g, ch, cx, cy, r, avoid) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
    if (Math.abs(x - cx) + Math.abs(y - cy) <= r && rng.chance(0.85) && !avoid.has(key(x, y))) g[y][x] = ch;
  }
}

// A winding guaranteed trail from west gate to east gate; its tiles are protected.
function carveTrail(rng, g, y0, y1) {
  const path = new Set();
  let x = 1, y = y0;
  g[y][x] = '.'; path.add(key(x, y));
  while (x < W - 2) {
    const dy = Math.sign(y1 - y);
    if (dy !== 0 && rng.chance(0.45)) y += dy;
    else if (rng.chance(0.25)) y += rng.pick([-1, 1]);
    y = Math.max(1, Math.min(H - 2, y));
    x++;
    g[y][x] = '.'; path.add(key(x, y));
    if (rng.chance(0.3)) { g[y][x - 1] = '.'; path.add(key(x - 1, y)); }
  }
  while (y !== y1) { y += Math.sign(y1 - y); g[y][W - 2] = '.'; path.add(key(W - 2, y)); }
  return path;
}

function makeRegion(rng, idx, questType) {
  const meta = REGIONS[idx];
  const g = blank('.');
  border(g);
  const westY = rng.int(6, H - 7), eastY = rng.int(6, H - 7);
  const trail = carveTrail(rng, g, westY, eastY);
  const region = {
    idx, name: meta.name, theme: meta.theme, grid: g,
    west: { x: 0, y: westY }, east: { x: W - 1, y: eastY },
    items: [], spawns: [], explored: new Set(), dark: meta.theme === 'dark',
  };
  if (idx > 0) g[westY][0] = '+';
  if (idx < 8) g[eastY][W - 1] = '+';
  if (idx === 0) g[westY][0] = '>';
  region.home = { x: 0, y: westY };

  if (meta.theme === 'foothill') {
    scatter(rng, g, ',', 60, trail); scatter(rng, g, 'T', 10, trail); scatter(rng, g, 'o', 5, trail);
  } else if (meta.theme === 'pine') {
    scatter(rng, g, 'T', 46, trail); scatter(rng, g, ',', 40, trail); scatter(rng, g, 'o', 6, trail);
    region.spawns.push({ type: 'wolf', n: 2 });
  } else if (meta.theme === 'scree') {
    scatter(rng, g, 'o', 26, trail); scatter(rng, g, '#', 18, trail);
    region.spawns.push({ type: 'ram', n: 2 });
  } else if (meta.theme === 'ice') {
    patch(rng, g, 'i', 14, 9, 6, trail); patch(rng, g, 'i', 30, 18, 7, trail); patch(rng, g, 'i', 22, 13, 5, trail);
    // Glacier wall band: crampons let you climb it; a wolf-guarded gap is the detour.
    const gapY = rng.int(4, 8);
    for (let y = 1; y < H - 1; y++) if (y !== gapY && !trail.has(key(24, y))) g[y][24] = 'I';
    g[gapY][24] = '.';
    region.spawns.push({ type: 'wolf', n: 1 }, { type: 'ram', n: 1 });
  } else if (meta.theme === 'chasm') {
    // A chasm band: rope turns c into a crossing; the south bridge is the long way.
    const bridgeY = rng.int(H - 6, H - 3);
    for (let y = 1; y < H - 1; y++) for (const x of [21, 22]) {
      if (!trail.has(key(x, y)) || y !== bridgeY) g[y][x] = 'c';
    }
    g[bridgeY][21] = '='; g[bridgeY][22] = '=';
    // Re-carve the south detour so the bridge is reachable without rope.
    for (let x = 4; x < 40; x++) { if (g[bridgeY][x] === 'c') continue; g[bridgeY][x] = g[bridgeY][x] === '=' ? '=' : '.'; }
    for (let y = Math.min(westY, bridgeY); y <= Math.max(westY, bridgeY); y++) g[y][4] = '.';
    for (let y = Math.min(eastY, bridgeY); y <= Math.max(eastY, bridgeY); y++) g[y][39] = '.';
    scatter(rng, g, 'o', 8, trail);
    region.spawns.push({ type: 'ram', n: 2 });
  } else if (meta.theme === 'dark') {
    scatter(rng, g, '#', 30, trail); scatter(rng, g, 'o', 8, trail);
    region.spawns.push({ type: 'wisp', n: 3 });
  } else if (meta.theme === 'curse') {
    patch(rng, g, '%', 15, 13, 6, trail); patch(rng, g, '%', 30, 12, 7, trail);
    // A narrow safe ribbon winds through the curse for the saltless.
    let ry = 13;
    for (let x = 2; x < W - 2; x++) { g[ry][x] = '.'; if (x % 5 === 0) ry = Math.max(3, Math.min(H - 4, ry + rng.pick([-1, 0, 1]))); }
    region.spawns.push({ type: 'wisp', n: 2 });
  } else if (meta.theme === 'warren') {
    scatter(rng, g, '#', 22, trail); scatter(rng, g, 'o', 14, trail); scatter(rng, g, 'T', 8, trail);
    region.spawns.push({ type: 'wolf', n: 2 }, { type: 'ram', n: 1 });
  } else if (meta.theme === 'summit') {
    scatter(rng, g, '#', 12, trail); scatter(rng, g, 'o', 8, trail);
    patch(rng, g, 'i', 10, 20, 4, trail);
    const sx = 36, sy = 13;
    for (let y = sy - 2; y <= sy + 2; y++) for (let x = sx - 3; x <= sx + 3; x++) g[y][x] = '^';
    region.shrine = { x: sx, y: sy };
    if (questType === 'relic') { g[sy][sx] = '*'; region.questSite = { x: sx, y: sy, kind: 'relic' }; }
    else if (questType === 'curse') { g[sy][sx] = 'C'; region.questSite = { x: sx, y: sy, kind: 'curse' }; }
    else region.questSite = { x: sx, y: sy, kind: 'beast' };
    region.spawns.push({ type: 'wolf', n: 1 }, { type: 'wisp', n: 1 });
  }
  return region;
}

function placeGear(rng, regions) {
  for (const id of Object.keys(GEAR)) {
    const region = regions[GEAR[id].home];
    let spot = null, guard = 0;
    while (!spot && guard++ < 500) {
      const x = rng.int(3, W - 4), y = rng.int(2, H - 3);
      if (region.grid[y][x] === '.' || region.grid[y][x] === ',') spot = { x, y };
    }
    if (spot) region.items.push({ id, x: spot.x, y: spot.y, taken: false });
  }
}

export function generateWorld(seedText, questType) {
  const rng = makeRng('world:' + seedText);
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(makeRegion(rng, i, questType));
  placeGear(rng, regions);
  return { seed: seedText, regions, storm: false };
}

export function tileAt(world, rIdx, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return world.regions[rIdx].grid[y][x];
}

export function walkable(world, rIdx, x, y, gear) {
  const t = tileAt(world, rIdx, x, y);
  if (t === 'c') return !!gear.rope;
  if (t === 'I') return !!gear.crampons;
  return TILES[t] ? TILES[t].walk : false;
}

// The storm return: the same pass, re-shaped. Floods drown the low trail, ice creeps,
// rockfall seals a gallery mouth, and storm wolves come down. Alternate routes remain.
export function applyStorm(world) {
  const rng = makeRng('storm:' + world.seed);
  world.storm = true;
  const flood = (rIdx, n) => {
    const g = world.regions[rIdx].grid;
    let done = 0, guard = 0;
    while (done < n && guard++ < 400) {
      const x = rng.int(4, W - 5), y = rng.int(H - 9, H - 2);
      if (g[y][x] === '.') { g[y][x] = '~'; done++; }
    }
    // Keep a high northern ribbon open so the flood forces a route, not a wall.
    for (let x = 1; x < W - 1; x++) if (g[3][x] !== '#') g[3][x] = '.';
  };
  flood(1, 16); flood(2, 12);
  const creep = (rIdx, n) => {
    const g = world.regions[rIdx].grid;
    let done = 0, guard = 0;
    while (done < n && guard++ < 400) {
      const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
      if (g[y][x] === '.') { g[y][x] = 'i'; done++; }
    }
  };
  creep(2, 14); creep(3, 18); creep(7, 10);
  // Rockfall in the Dark Galleries: seal the middle, leave north and south crawls.
  const g5 = world.regions[5].grid;
  for (let y = 9; y < H - 9; y++) g5[y][22] = '#';
  g5[3][22] = '.'; g5[H - 4][22] = '.';
  for (let x = 1; x < W - 1; x++) { if (g5[3][x] !== '#') g5[3][x] = '.'; if (g5[H - 4][x] !== '#') g5[H - 4][x] = '.'; }
  world.regions[5].stormSpawns = [{ type: 'wolf', n: 2 }];
  world.regions[3].stormSpawns = [{ type: 'wolf', n: 1 }];
  world.regions[1].stormSpawns = [{ type: 'ram', n: 1 }];
  world.windRegions = [3, 7, 8];
}
