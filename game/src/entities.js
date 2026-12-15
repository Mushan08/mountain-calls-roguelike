// entities.js — the adventurer and the beasts of the pass, with their telegraphed intents.
// Every enemy announces its next attack one turn ahead: the choice is yours.

export const ENEMY_TYPES = {
  wolf: {
    glyph: 'w', color: '#adb5bd', name: 'Pass Wolf', hp: 6, dmg: 3,
    intent: 'lunges at your tile next turn',
    tip: 'Step aside, brace (B), or strike first. Lamplight draws wolves from farther.',
  },
  ram: {
    glyph: 'R', color: '#ffa94d', name: 'Crag Ram', hp: 9, dmg: 5,
    intent: 'charges in a straight line next turn',
    tip: 'Leave the lit line, brace behind a boulder, or hit it before it runs.',
  },
  wisp: {
    glyph: '!', color: '#e599f7', name: 'Curse Wisp', hp: 4, dmg: 4,
    intent: 'hurls a curse bolt along its line next turn',
    tip: 'Break line of sight, brace, or let ward-salt shrug the bolt off. Dark hides wisps — a lantern reveals them.',
  },
  beast: {
    glyph: 'B', color: '#ff6b6b', name: 'The Old Beast', hp: 16, dmg: 6,
    intent: 'charges in a straight line next turn',
    tip: 'It charges like a ram but harder. Boulders stop charges — bait it into rock.',
  },
};

export function makePlayer() {
  return {
    x: 2, y: 13, hp: 24, maxHp: 24, stam: 6, maxStam: 6,
    gear: { rope: false, crampons: false, lantern: false, salt: false },
    lanternOn: false, braced: false, alive: true,
  };
}

export function makeEnemy(type, x, y) {
  const t = ENEMY_TYPES[type];
  return {
    type, x, y, hp: t.hp, maxHp: t.hp, dmg: t.dmg,
    state: 'hunt', // hunt -> telegraph (intent shown) -> strike -> recover
    dir: { x: 0, y: 0 }, intentTiles: [], intentText: '', alive: true,
  };
}
