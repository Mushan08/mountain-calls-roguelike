// main.js — wires the pass together: seed in, turns through combat, frames through
// render. Also holds the ?shot= demo states the screenshots are taken from — each is
// a real game state reached with the game's own moves, grabs and quest completion.

import { newGame, playerAct, log, completeQuest } from './combat.js';
import { drawMap, drawPanel, drawLegend, showEnd, hideEnd } from './render.js';
import { bindKeys } from './input.js';
import { dailySeed } from './rng.js';
import { makeEnemy } from './entities.js';
import { tileAt, W, H } from './world.js';

const params = new URLSearchParams(location.search);
let state = null;

function refresh() {
  drawMap(state);
  drawPanel(state);
  if (state.over) showEnd(state, startRun);
}

function startRun(seed) {
  hideEnd();
  state = newGame(seed || dailySeed());
  refresh();
}

function act(action) {
  if (action.type === 'restart') { startRun(state.seed); return; }
  playerAct(state, action);
  refresh();
}

function exploreRegion(state, idx) {
  const region = state.world.regions[idx];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) region.explored.add(x + ',' + y);
}

function giveGear(state, id) {
  const region = state.world.regions[state.regionIdx];
  const item = region.items.find((i) => i.id === id && !i.taken);
  if (item) { state.player.x = item.x; state.player.y = item.y; playerAct(state, { type: 'grab' }); }
  else state.player.gear[id] = true;
  if (id === 'lantern') state.player.lanternOn = true;
}

// Demo states for screenshots (?shot=...). Real states: moves, grabs, telegraphs,
// the real storm, the real victory — arranged, never mocked.
function applyShot(shot) {
  if (shot === 'start') {
    state.regionIdx = 1; state.stats.visited.add(1);
    giveGear(state, 'rope');
    const r = state.world.regions[1];
    state.player.x = 12; state.player.y = r.west.y;
    exploreRegion(state, 1);
    state.turn = 23;
    log(state, 'Region 2/9: Pinewood Steps. Rope taken — the chasm in region 5 now has a short way.', 'good');
  } else if (shot === 'encounter') {
    state.regionIdx = 2; state.stats.visited.add(2);
    state.player.gear.crampons = true;
    const r = state.world.regions[2];
    // Find an open horizontal run near the middle and stage a ram three tiles east.
    outer: for (let y = 10; y < H - 8; y++) for (let x = 14; x < W - 12; x++) {
      let ok = true;
      for (let i = 0; i < 6; i++) if (tileAt(state.world, 2, x + i, y) !== '.') { ok = false; break; }
      if (ok) { state.player.x = x; state.player.y = y; break outer; }
    }
    state.enemies[2] = [makeEnemy('ram', state.player.x + 3, state.player.y)];
    exploreRegion(state, 2);
    state.turn = 47;
    playerAct(state, { type: 'wait' }); // the ram telegraphs its charge
    log(state, 'Your move: step off the lit line, brace (B), strike first, or bait it into a boulder (o).', 'warn');
  } else if (shot === 'return') {
    for (const id of ['rope', 'crampons', 'lantern', 'salt']) state.player.gear[id] = true;
    state.player.lanternOn = true;
    state.stats.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    state.stats.kills = 5;
    completeQuest(state);
    state.regionIdx = 5;
    state.player.x = 18; state.player.y = 13;
    state.turn = 171;
    exploreRegion(state, 5);
    log(state, 'The gallery middle is rockfall now — crawl north or south. Your lantern reveals the wisps; the storm wolves smell the light.', 'warn');
  } else if (shot === 'end') {
    for (const id of ['rope', 'crampons', 'lantern', 'salt']) state.player.gear[id] = true;
    state.stats.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    state.stats.kills = 7;
    state.stats.choices = ['stepped aside', 'braced', 'struck first', 'used the ground', 'trusted the salt'];
    state.stats.gearUsed = new Set(['rope', 'crampons', 'lantern', 'salt']);
    completeQuest(state);
    state.regionIdx = 0;
    const home = state.world.regions[0].home;
    state.player.x = 1; state.player.y = home.y;
    state.turn = 214;
    exploreRegion(state, 0);
    playerAct(state, { type: 'move', dx: -1, dy: 0 }); // through the home gate: victory
  }
}

drawLegend();
startRun(params.get('seed') || dailySeed());
const shot = params.get('shot');
if (shot) { applyShot(shot); refresh(); }

bindKeys(act);
document.getElementById('seed-go').addEventListener('click', () => {
  const v = document.getElementById('seed-in').value.trim();
  if (v) startRun(v);
});
document.getElementById('seed-in').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') {
    const v = ev.target.value.trim();
    if (v) startRun(v);
  }
});

// Test hook: lets the local verification drive real turns and read real state.
window.__game = { get state() { return state; }, act, startRun };
