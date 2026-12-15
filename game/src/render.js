// render.js — draws the ASCII pass on canvas and keeps the side panel honest:
// seed, region, quest, clue, intents, gear — everything the run turns on, at a glance.

import { W, H, TILES, tileAt } from './world.js';
import { ENEMY_TYPES } from './entities.js';
import { GEAR, GEAR_IDS } from './gear.js';
import { clueFor } from './quest.js';
import { activeIntents } from './combat.js';

const CELL = 20;

export function visibleRadius(state) {
  const region = state.world.regions[state.regionIdx];
  if (region.dark) return state.player.lanternOn ? 9 : 3.5;
  return 11;
}

export function computeVisible(state) {
  const p = state.player;
  const r = visibleRadius(state);
  const vis = new Set();
  const region = state.world.regions[state.regionIdx];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d <= r) { vis.add(x + ',' + y); region.explored.add(x + ',' + y); }
  }
  return vis;
}

export function drawMap(state) {
  const canvas = document.getElementById('map');
  const ctx = canvas.getContext('2d');
  const region = state.world.regions[state.regionIdx];
  const vis = computeVisible(state);
  const intents = activeIntents(state);
  const litTiles = new Set();
  for (const e of intents) for (const s of e.intentTiles) litTiles.add(s.x + ',' + s.y);
  ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = x + ',' + y;
    const seen = vis.has(k), known = region.explored.has(k);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    if (!known) continue;
    const t = tileAt(state.world, state.regionIdx, x, y);
    const def = TILES[t] || TILES['.'];
    ctx.fillStyle = litTiles.has(k) && seen ? '#7a2d12' : def.bg;
    ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    ctx.fillStyle = seen ? def.color : '#3d4a5c';
    ctx.fillText(t === '.' ? '·' : t, x * CELL + CELL / 2, y * CELL + CELL / 2 + 1);
    if (litTiles.has(k) && seen) {
      ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 2;
      ctx.strokeRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    }
  }
  // Gear on the ground.
  for (const item of region.items) {
    if (item.taken || !vis.has(item.x + ',' + item.y)) continue;
    const g = GEAR[item.id];
    ctx.fillStyle = '#2a2110'; ctx.fillRect(item.x * CELL, item.y * CELL, CELL, CELL);
    ctx.fillStyle = g.color;
    ctx.fillText(g.glyph, item.x * CELL + CELL / 2, item.y * CELL + CELL / 2 + 1);
  }
  // Enemies. In the dark, unlit wisps are invisible until they are close.
  const p = state.player;
  for (const e of state.enemies[state.regionIdx]) {
    if (!e.alive || !vis.has(e.x + ',' + e.y)) continue;
    if (region.dark && e.type === 'wisp' && !p.lanternOn && Math.hypot(e.x - p.x, e.y - p.y) > 2.5) continue;
    const def = ENEMY_TYPES[e.type];
    ctx.fillStyle = e.state === 'telegraph' ? '#7a2d12' : '#141a24';
    ctx.fillRect(e.x * CELL, e.y * CELL, CELL, CELL);
    ctx.fillStyle = def.color;
    ctx.fillText(def.glyph, e.x * CELL + CELL / 2, e.y * CELL + CELL / 2 + 1);
    if (e.state === 'telegraph') {
      ctx.fillStyle = '#ffb454';
      ctx.fillText('!', e.x * CELL + CELL / 2, e.y * CELL - 2);
    }
    // Tiny HP pips under wounded enemies.
    if (e.hp < e.maxHp) {
      ctx.fillStyle = '#ff7b72';
      ctx.fillRect(e.x * CELL + 2, e.y * CELL + CELL - 3, (CELL - 4) * (e.hp / e.maxHp), 2);
    }
  }
  // The adventurer.
  ctx.fillStyle = '#f0c674';
  ctx.fillRect(p.x * CELL, p.y * CELL, CELL, CELL);
  ctx.fillStyle = '#14100a';
  ctx.fillText('@', p.x * CELL + CELL / 2, p.y * CELL + CELL / 2 + 1);
  if (p.braced) {
    ctx.strokeStyle = '#7ee787'; ctx.lineWidth = 2;
    ctx.strokeRect(p.x * CELL + 1, p.y * CELL + 1, CELL - 2, CELL - 2);
  }
}

export function drawPanel(state) {
  const p = state.player;
  const region = state.world.regions[state.regionIdx];
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  set('p-seed', state.seed);
  set('p-region', `${state.regionIdx + 1} / 9 — ${region.name}`);
  set('p-turn', String(state.turn));
  set('p-hp', `${p.hp} / ${p.maxHp}`);
  document.getElementById('hpfill').style.width = `${(p.hp / p.maxHp) * 100}%`;
  document.getElementById('hpfill').style.background = p.hp <= 6 ? '#f85149' : '#3fb950';
  set('p-stam', `${p.stam} / ${p.maxStam}${p.braced ? ' · BRACED' : ''}`);
  set('p-state', state.over ? (state.outcome === 'victory' ? 'home safe' : 'dead — run over')
    : state.questDone ? 'RETURNING through the storm' : 'climbing east');
  set('p-quest-t', state.quest.title + (state.questDone ? ' — DONE, now get home' : ''));
  set('p-quest', state.quest.goal);
  set('p-clue', clueFor(state));
  const stormEl = document.getElementById('p-storm');
  stormEl.innerHTML = state.world.storm
    ? '<h2>THE PASS HAS CHANGED</h2><div class="storm"><span class="st">STORM RETURN:</span> floods drown low trails (take the high north ribbon), ice has crept, rockfall seals the gallery middle, storm wolves hunt, wind shoves you east. Objective: home gate (&gt;) in region 1.</div>'
    : '';
  const intents = activeIntents(state);
  const intentEl = document.getElementById('p-intent');
  if (intents.length) {
    intentEl.innerHTML = intents.map((e) => {
      const t = ENEMY_TYPES[e.type];
      return `<div class="intent"><span class="it">! ${e.intentText}</span><br>${t.tip}<br>` +
        `<b>Your choice:</b> move off the lit tiles · <b>B</b> brace · bump it to strike first · hide behind rock.</div>`;
    }).join('');
  } else {
    intentEl.innerHTML = '<span style="color:#8b98a9">No enemy winding up — watch for ! telegraphs.</span>';
  }
  document.getElementById('p-gear').innerHTML = GEAR_IDS.map((id) => {
    const g = GEAR[id];
    const have = p.gear[id];
    const extra = id === 'lantern' && have ? (p.lanternOn ? ' · LIT' : ' · doused') : '';
    return `<div class="gearitem"><span><span style="color:${g.color}">${g.glyph}</span> <b>${g.name}</b>${extra} — ${g.effect}</span>` +
      `<span class="${have ? 'have' : 'miss'}">${have ? 'CARRIED' : 'not yet'}</span></div>`;
  }).join('');
  const logEl = document.getElementById('log');
  logEl.innerHTML = state.log.slice(-5).map((l) => `<div class="${l.cls}">${l.text}</div>`).join('');
}

export function drawLegend() {
  const rows = [
    ['@', '#f0c674', 'you'], ['+', '#f0c674', 'gate'], ['>', '#7ee787', 'home'],
    ['w', '#adb5bd', 'wolf lunges'], ['R', '#ffa94d', 'ram charges'], ['!', '#e599f7', 'wisp bolt'],
    ['B', '#ff6b6b', 'Old Beast'], ['i', '#a5d8ff', 'ice slides'], ['I', '#d0ebff', 'glacier wall'],
    ['c', '#8b98a9', 'chasm'], ['=', '#e8b26a', 'bridge'], ['%', '#b197fc', 'cursed'],
    ['~', '#4dabf7', 'flood'], ['o', '#c9a86a', 'boulder stops charges'], ['*', '#ffd43b', 'relic'], ['C', '#e599f7', 'curse stone'],
  ];
  document.getElementById('p-legend').innerHTML = rows.map(([g, c, n]) =>
    `<span style="color:${c}">${g}</span> ${n}`).join(' &middot; ');
}

export function outcomeStats(state) {
  const gear = GEAR_IDS.filter((id) => state.player.gear[id]).map((id) => GEAR[id].name).join(', ') || 'none';
  const choices = [...new Set(state.stats.choices)].join(', ') || 'none recorded';
  return [
    ['Seed', state.seed],
    ['Quest', state.quest.title],
    ['Outcome', state.outcome === 'victory' ? 'VICTORY — quest settled, home safe' : `DEATH — ${state.deathCause}`],
    ['Turns', String(state.turn)],
    ['Regions crossed', `${state.stats.visited.size} of 9`],
    ['Gear carried', gear],
    ['Gear that mattered', [...state.stats.gearUsed].map((id) => GEAR[id].name).join(', ') || 'none'],
    ['Enemies felled', String(state.stats.kills)],
    ['Tactical choices made', choices],
  ];
}

export function showEnd(state, onRestart) {
  const overlay = document.getElementById('overlay');
  const card = document.getElementById('overlay-card');
  const win = state.outcome === 'victory';
  const stats = outcomeStats(state).map(([k, v]) => `<div><span style="color:#8b98a9">${k}:</span> <b>${v}</b></div>`).join('');
  card.innerHTML =
    `<h2>${win ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU'}</h2>` +
    `<div>${win ? 'Quest settled and home through the changed pass. Death was final — you avoided it.' : 'Death ends the run. The pass resets; a new seed sets a new quest.'}</div>` +
    `<div class="stats">${stats}</div>` +
    `<div><input id="end-seed" value="${state.seed}" aria-label="seed for the next run">` +
    `<button id="end-go">New run (R)</button></div>` +
    `<div class="credits">Art: all glyphs drawn in original ASCII/CSS by the maker — no borrowed art. Original code, no libraries.</div>`;
  overlay.style.display = 'flex';
  document.getElementById('end-go').addEventListener('click', () => {
    onRestart(document.getElementById('end-seed').value.trim() || state.seed);
  });
}

export function hideEnd() {
  document.getElementById('overlay').style.display = 'none';
}
