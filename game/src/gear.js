// gear.js — the four tools that gate the pass. Each one changes a decision, not just a number.

export const GEAR = {
  rope: {
    id: 'rope', glyph: 'r', color: '#e8b26a', name: 'Rope',
    effect: 'cross chasms (c)',
    home: 1,
  },
  crampons: {
    id: 'crampons', glyph: 'k', color: '#a5d8ff', name: 'Crampons',
    effect: 'ice (i) holds you',
    home: 2,
  },
  lantern: {
    id: 'lantern', glyph: 'L', color: '#ffd43b', name: 'Lantern',
    effect: 'lights the dark',
    home: 3,
  },
  salt: {
    id: 'salt', glyph: 's', color: '#f1f3f5', name: 'Ward-salt',
    effect: 'curse-proof',
    home: 4,
  },
};

export const GEAR_IDS = Object.keys(GEAR);

export function gearLine(id, have) {
  const g = GEAR[id];
  return { glyph: g.glyph, color: g.color, name: g.name, effect: g.effect, have: !!have };
}
