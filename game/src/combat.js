// combat.js — one keyboard turn at a time. Enemies telegraph, the ground matters,
// gear changes the answer, and every choice is written into the log.

import { makeRng } from './rng.js';
import { generateWorld, applyStorm, tileAt, walkable, W, H } from './world.js';
import { makePlayer, makeEnemy, ENEMY_TYPES } from './entities.js';
import { questForSeed } from './quest.js';
import { GEAR } from './gear.js';

export function log(state, text, cls) {
  state.log.push({ text, cls: cls || '' });
  if (state.log.length > 40) state.log.shift();
}

export function newGame(seedText) {
  const quest = questForSeed(seedText);
  const world = generateWorld(seedText, quest.type);
  const state = {
    seed: seedText, quest, world, regionIdx: 0,
    player: makePlayer(), turn: 0, log: [],
    questDone: false, over: false, outcome: null, deathCause: '',
    rng: makeRng('play:' + seedText),
    enemies: world.regions.map(() => []),
    stats: { visited: new Set([0]), kills: 0, choices: [], gearUsed: new Set() },
  };
  const start = world.regions[0];
  state.player.x = 2; state.player.y = start.home.y;
  world.regions.forEach((r, i) => spawnRegion(state, i, r.spawns));
  if (quest.type === 'beast') {
    const s = world.regions[8].shrine;
    state.enemies[8].push(makeEnemy('beast', s.x, s.y));
  }
  log(state, `The mountain calls. Quest: ${quest.title}. Cross 9 regions east (+), settle it, and come home.`, 'good');
  log(state, 'Enemies telegraph with ! and lit tiles — step aside, brace (B), strike first, or use the ground.', 'warn');
  return state;
}

function freeSpot(state, rIdx) {
  const rng = state.rng;
  for (let tries = 0; tries < 300; tries++) {
    const x = rng.int(3, W - 4), y = rng.int(2, H - 3);
    const t = tileAt(state.world, rIdx, x, y);
    if (t === '.' || t === ',') return { x, y };
  }
  return { x: W - 3, y: 3 };
}

export function spawnRegion(state, rIdx, spawns) {
  if (!spawns) return;
  for (const s of spawns) for (let i = 0; i < s.n; i++) {
    const p = freeSpot(state, rIdx);
    state.enemies[rIdx].push(makeEnemy(s.type, p.x, p.y));
  }
}

function enemyAt(state, x, y) {
  return state.enemies[state.regionIdx].find((e) => e.alive && e.x === x && e.y === y);
}

function dist(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }

function losClear(state, x0, y0, x1, y1) {
  let x = x0, y = y0;
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  let guard = 0;
  while ((x !== x1 || y !== y1) && guard++ < 60) {
    x += dx; y += dy;
    if (x === x1 && y === y1) return true;
    const t = tileAt(state.world, state.regionIdx, x, y);
    if (t === '#' || t === 'o' || t === 'T' || t === 'I') return false;
  }
  return true;
}

function hurtPlayer(state, amount, cause) {
  const p = state.player;
  let dmg = amount;
  if (p.braced) { dmg = Math.ceil(dmg / 2); log(state, `You brace — the blow lands soft (${dmg} instead of ${amount}).`, 'good'); p.braced = false; }
  p.hp -= dmg;
  if (p.hp <= 0) {
    p.hp = 0; p.alive = false; state.over = true; state.outcome = 'death'; state.deathCause = cause;
    log(state, `You fall: ${cause}. The run ends — death is final.`, 'bad');
  }
}

function hurtEnemy(state, e, amount, how) {
  e.hp -= amount;
  if (e.hp <= 0) {
    e.alive = false; state.stats.kills++;
    log(state, `The ${ENEMY_TYPES[e.type].name} falls (${how}).`, 'good');
    if (e.type === 'beast' && state.quest.type === 'beast' && !state.questDone) completeQuest(state);
  }
}

export function completeQuest(state) {
  if (state.questDone) return;
  state.questDone = true;
  applyStorm(state.world);
  state.world.regions.forEach((r, i) => spawnRegion(state, i, r.stormSpawns));
  log(state, `QUEST COMPLETE: you ${state.quest.verb}. Then the storm rises — the pass behind you has changed.`, 'good');
  log(state, 'Floods drown low trails, ice creeps, rockfall seals a gallery, storm wolves descend, wind shoves you east. Get home (>).', 'warn');
}

function tryStep(state, dx, dy) {
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = enemyAt(state, nx, ny);
  if (foe) {
    const wasTelegraph = foe.state === 'telegraph';
    // Striking a winding-up enemy hits harder: it is committed to its attack.
    const dmg = wasTelegraph ? 4 : 3;
    hurtEnemy(state, foe, dmg, 'your strike');
    if (foe.alive && wasTelegraph) {
      foe.state = 'recover'; foe.intentTiles = [];
      log(state, `You strike first for ${dmg} — the ${ENEMY_TYPES[foe.type].name}'s telegraphed attack is broken!`, 'good');
      state.stats.choices.push('struck first');
    } else if (foe.alive) log(state, `You hit the ${ENEMY_TYPES[foe.type].name} for ${dmg} (HP ${foe.hp}/${foe.maxHp}).`);
    return true;
  }
  const t = tileAt(state.world, state.regionIdx, nx, ny);
  if (!walkable(state.world, state.regionIdx, nx, ny, p.gear)) {
    if (t === 'c') log(state, 'A chasm. With rope (r) you could cross here; otherwise take the long south bridge.', 'warn');
    else if (t === 'I') log(state, 'A glacier wall. Crampons (k) would let you climb; otherwise use the wolf-guarded gap.', 'warn');
    else if (t === '~') log(state, 'Meltwater, waist-deep and fast. The high northern ribbon stays dry.', 'warn');
    return false;
  }
  p.x = nx; p.y = ny;
  if (t === 'c') { state.stats.gearUsed.add('rope'); log(state, 'Your rope holds — you cross the chasm the short way.', 'good'); }
  if (t === 'I') { state.stats.gearUsed.add('crampons'); log(state, 'Crampons bite — you climb the glacier wall.', 'good'); }
  if (t === '%') {
    if (p.gear.salt) { state.stats.gearUsed.add('salt'); }
    else { log(state, 'Cursed ground bites your ankles (-2 HP). Ward-salt would keep you safe.', 'bad'); hurtPlayer(state, 2, 'cursed ground'); }
  }
  // Ice slide: no crampons, no brakes.
  if (t === 'i' && !p.gear.crampons) {
    let slid = 0;
    while (tileAt(state.world, state.regionIdx, p.x, p.y) === 'i' && slid < 8) {
      const sx = p.x + dx, sy = p.y + dy;
      if (!walkable(state.world, state.regionIdx, sx, sy, p.gear) || enemyAt(state, sx, sy)) break;
      p.x = sx; p.y = sy; slid++;
    }
    if (slid > 0) log(state, `Ice! Without crampons you slide ${slid} extra tile${slid > 1 ? 's' : ''}.`, 'warn');
  } else if (t === 'i' && p.gear.crampons) state.stats.gearUsed.add('crampons');
  // Region gates.
  const here = tileAt(state.world, state.regionIdx, p.x, p.y);
  if (here === '+' && p.x === W - 1 && state.regionIdx < 8) {
    state.regionIdx++; state.stats.visited.add(state.regionIdx);
    const r = state.world.regions[state.regionIdx];
    p.x = 1; p.y = r.west.y;
    log(state, `Region ${state.regionIdx + 1}/9: ${r.name}.`, 'good');
  } else if (here === '+' && p.x === 0 && state.regionIdx > 0) {
    state.regionIdx--; state.stats.visited.add(state.regionIdx);
    const r = state.world.regions[state.regionIdx];
    p.x = W - 2; p.y = r.east.y;
    log(state, `Back into region ${state.regionIdx + 1}/9: ${r.name}${state.world.storm ? ' — changed by the storm' : ''}.`, 'good');
  } else if (here === '>' && p.x === 0) {
    if (state.questDone) {
      state.over = true; state.outcome = 'victory';
      log(state, 'You step through the home gate, quest settled. The mountain lets you go.', 'good');
    } else log(state, 'The home gate. The mountain still calls — your quest is unfinished.', 'warn');
  }
  if (here === '*' && state.quest.type === 'relic' && !state.questDone) {
    state.world.regions[8].grid[p.y][p.x] = '^';
    log(state, 'You lift the Sun Relic from its shrine.', 'good');
    completeQuest(state);
  }
  const item = state.world.regions[state.regionIdx].items.find((i) => !i.taken && i.x === p.x && i.y === p.y);
  if (item) log(state, `Here: ${GEAR[item.id].name} (${GEAR[item.id].glyph}). Press G to take it — ${GEAR[item.id].effect}`, 'good');
  return true;
}

function grabOrUse(state) {
  const p = state.player;
  const region = state.world.regions[state.regionIdx];
  const item = region.items.find((i) => !i.taken && i.x === p.x && i.y === p.y);
  if (item) {
    item.taken = true; p.gear[item.id] = true;
    if (item.id === 'lantern') p.lanternOn = true;
    log(state, `Taken: ${GEAR[item.id].name}. ${GEAR[item.id].effect}`, 'good');
    return;
  }
  if (state.quest.type === 'curse' && !state.questDone && region.questSite) {
    const s = region.questSite;
    if (Math.abs(p.x - s.x) + Math.abs(p.y - s.y) <= 1) {
      if (p.gear.salt) {
        region.grid[s.y][s.x] = '^';
        log(state, 'You pour ward-salt over the Curse Stone. It cracks, sighs, and goes quiet.', 'good');
        state.stats.gearUsed.add('salt');
        completeQuest(state);
      } else log(state, 'The Curse Stone hums. Only ward-salt (s) can break it — it waits back by the chasm.', 'warn');
      return;
    }
  }
  log(state, 'Nothing to take or use here.', 'dim');
}

export function playerAct(state, action) {
  if (state.over) return;
  const p = state.player;
  let acted = false;
  if (action.type === 'move') acted = tryStep(state, action.dx, action.dy);
  else if (action.type === 'wait') { acted = true; log(state, 'You wait, watching.', 'dim'); }
  else if (action.type === 'brace') {
    if (p.stam >= 2) { p.stam -= 2; p.braced = true; acted = true; log(state, 'You brace: the next blow lands at half strength.', 'good'); state.stats.choices.push('braced'); }
    else log(state, 'Too winded to brace (needs 2 stamina).', 'warn');
  } else if (action.type === 'grab') { grabOrUse(state); acted = true; }
  else if (action.type === 'lantern') {
    if (!p.gear.lantern) { log(state, 'You have no lantern yet — one waits on the ice (region 4).', 'warn'); return; }
    p.lanternOn = !p.lanternOn; acted = true;
    if (p.lanternOn) state.stats.gearUsed.add('lantern');
    log(state, p.lanternOn ? 'Lantern lit: the dark opens up — and wolves can see you farther.' : 'Lantern doused: harder to see, harder to be seen.', 'warn');
  }
  if (!acted || state.over) { renderTurnEnd(state); return; }
  state.turn++;
  enemyTurn(state);
  if (!state.over && state.world.storm && state.world.windRegions && state.world.windRegions.includes(state.regionIdx) && state.turn % 3 === 0) {
    if (walkable(state.world, state.regionIdx, p.x + 1, p.y, p.gear) && !enemyAt(state, p.x + 1, p.y)) {
      p.x++; log(state, 'Storm wind shoves you one tile east.', 'warn');
    }
  }
  if (p.stam < p.maxStam) p.stam++;
  renderTurnEnd(state);
}

function renderTurnEnd(state) { /* main.js re-renders after every action; hook kept for clarity */ }

function startTelegraph(state, e) {
  const p = state.player;
  const t = ENEMY_TYPES[e.type];
  e.state = 'telegraph';
  e.intentTiles = [];
  if (e.type === 'wolf') {
    e.intentTiles = [{ x: p.x, y: p.y }];
    e.intentText = `${t.name} ${t.intent} (${e.dmg} dmg)`;
  } else if (e.type === 'ram' || e.type === 'beast') {
    e.dir = { x: Math.sign(p.x - e.x), y: Math.sign(p.y - e.y) };
    if (e.dir.x !== 0) e.dir.y = 0;
    let x = e.x, y = e.y;
    for (let i = 0; i < 7; i++) {
      x += e.dir.x; y += e.dir.y;
      e.intentTiles.push({ x, y });
      const tt = tileAt(state.world, state.regionIdx, x, y);
      if (tt === '#' || tt === 'o' || tt === 'T') break;
    }
    e.intentText = `${t.name} ${t.intent} (${e.dmg} dmg)`;
  } else if (e.type === 'wisp') {
    e.dir = { x: Math.sign(p.x - e.x), y: Math.sign(p.y - e.y) };
    if (Math.abs(p.x - e.x) >= Math.abs(p.y - e.y)) e.dir.y = 0; else e.dir.x = 0;
    let x = e.x, y = e.y;
    for (let i = 0; i < 7; i++) {
      x += e.dir.x; y += e.dir.y;
      e.intentTiles.push({ x, y });
      const tt = tileAt(state.world, state.regionIdx, x, y);
      if (tt === '#' || tt === 'o') break;
    }
    e.intentText = `${t.name} ${t.intent} (${e.dmg} dmg)`;
  }
  log(state, `! ${e.intentText}. ${t.tip}`, 'warn');
}

function executeTelegraph(state, e) {
  const p = state.player;
  const t = ENEMY_TYPES[e.type];
  e.state = 'recover';
  const onLine = e.intentTiles.some((s) => s.x === p.x && s.y === p.y);
  if (e.type === 'wolf') {
    if (onLine) { log(state, `The wolf lunges onto your tile (-${e.dmg} HP).`, 'bad'); hurtPlayer(state, e.dmg, 'a wolf lunge'); e.x = p.x; e.y = p.y; }
    else { const s = e.intentTiles[0]; log(state, 'The wolf lunges at empty snow — stepping aside worked.', 'good'); state.stats.choices.push('stepped aside'); if (s) { e.x = s.x; e.y = s.y; } }
  } else if (e.type === 'ram' || e.type === 'beast') {
    let x = e.x, y = e.y, hitRock = false;
    for (let i = 0; i < 7; i++) {
      const nx = x + e.dir.x, ny = y + e.dir.y;
      const tt = tileAt(state.world, state.regionIdx, nx, ny);
      if (tt === '#' || tt === 'o' || tt === 'T') { hitRock = true; break; }
      x = nx; y = ny;
      if (x === p.x && y === p.y) break;
    }
    e.x = x; e.y = y;
    if (x === p.x && y === p.y) { log(state, `The ${t.name} slams into you (-${e.dmg} HP)!`, 'bad'); hurtPlayer(state, e.dmg, `a ${t.name} charge`); }
    else if (hitRock) { log(state, `The ${t.name} charges past you and cracks into rock (-3 HP to it). The ground fought for you.`, 'good'); state.stats.choices.push('used the ground'); hurtEnemy(state, e, 3, 'its own charge into rock'); }
    else { log(state, `The ${t.name} thunders down the empty line.`, 'good'); state.stats.choices.push('stepped aside'); }
  } else if (e.type === 'wisp') {
    if (onLine) {
      if (p.gear.salt) { log(state, 'The curse bolt breaks on your ward-salt — no harm.', 'good'); state.stats.gearUsed.add('salt'); state.stats.choices.push('trusted the salt'); }
      else { log(state, `A curse bolt strikes you (-${e.dmg} HP).`, 'bad'); hurtPlayer(state, e.dmg, 'a curse bolt'); }
    } else { log(state, 'The curse bolt cracks into stone where you stood.', 'good'); state.stats.choices.push('broke line of sight'); }
  }
  e.intentTiles = [];
}

function huntStep(state, e) {
  const p = state.player;
  const options = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
    .map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy }))
    .filter((s) => walkable(state.world, state.regionIdx, s.x, s.y, { rope: true, crampons: true })
      && tileAt(state.world, state.regionIdx, s.x, s.y) !== 'c'
      && !(s.x === p.x && s.y === p.y) && !enemyAt(state, s.x, s.y))
    .sort((a, b) => dist(a, p) - dist(b, p));
  if (options.length && dist(options[0], p) < dist(e, p)) { e.x = options[0].x; e.y = options[0].y; }
}

export function enemyTurn(state) {
  const p = state.player;
  for (const e of state.enemies[state.regionIdx]) {
    if (!e.alive || state.over) continue;
    if (e.state === 'telegraph') { executeTelegraph(state, e); continue; }
    if (e.state === 'recover') { e.state = 'hunt'; continue; }
    const d = dist(e, p);
    let aggro = e.type === 'wolf' ? 7 : e.type === 'wisp' ? 8 : 6;
    if (e.type === 'wolf' && p.lanternOn) aggro += 3;
    if (d > aggro) continue;
    if (e.type === 'wolf' && d <= 1) { startTelegraph(state, e); continue; }
    if ((e.type === 'ram' || e.type === 'beast') && (e.x === p.x || e.y === p.y) && d <= 5 && losClear(state, e.x, e.y, p.x, p.y)) { startTelegraph(state, e); continue; }
    if (e.type === 'wisp' && d <= 6 && losClear(state, e.x, e.y, p.x, p.y)) { startTelegraph(state, e); continue; }
    huntStep(state, e);
  }
}

export function activeIntents(state) {
  return state.enemies[state.regionIdx].filter((e) => e.alive && e.state === 'telegraph');
}
