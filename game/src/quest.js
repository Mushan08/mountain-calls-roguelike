// quest.js — each seed sets exactly one quest, and the true clue that points to it.

import { hashSeed } from './rng.js';
import { REGIONS } from './world.js';

export const QUESTS = {
  relic: {
    type: 'relic', title: 'Recover the Relic',
    goal: 'Take the Sun Relic (*) at the Summit Shrine (region 9/9), then return alive to the home gate (>) in region 1.',
    verb: 'recovered',
  },
  curse: {
    type: 'curse', title: 'Break the Curse',
    goal: 'Press G beside the Curse Stone (C) at the Summit Shrine (region 9/9) with ward-salt in hand, then return alive to the home gate (>) in region 1.',
    verb: 'broke the curse',
  },
  beast: {
    type: 'beast', title: 'Drive Out the Beast',
    goal: 'Defeat the Old Beast (B) at the Summit Shrine (region 9/9), then return alive to the home gate (>) in region 1.',
    verb: 'drove out the beast',
  },
};

export function questForSeed(seedText) {
  const types = ['relic', 'curse', 'beast'];
  return QUESTS[types[hashSeed('quest:' + seedText) % 3]];
}

const GEAR_HINTS = [
  'The trail east is open. Gear in the early regions opens the hard ones — search each region before its gate.',
  'Pines hide a rope (r) for the region-5 chasm.',
  'Crampons (k) lie on the scree. The Icefield (region 4) slides the unshod; its glacier wall needs them.',
  'A lantern (L) waits on the ice. The Dark Galleries (region 6) blind the unlit — but wolves hunt lamplight.',
  'Ward-salt (s) rests by the chasm. Cursed ground (region 7) bites the unsalted; salt also breaks curses.',
  'The Dark Galleries: wisps telegraph their bolts (!). Break line of sight, brace, or let lamplight reveal them.',
  'The Cursed Shrine Road: salt keeps you safe; without it, hug the pale safe ribbon through the curse.',
  "The Beast's Warren: rams paw the ground before they charge. Step off the lit line, brace, or strike first.",
  'The Summit Shrine. Your quest waits here — finish it, then face the changed pass on the way home.',
];

export function clueFor(state) {
  if (state.questDone) {
    return 'Quest done — but the storm has changed the pass: floods, creeping ice, rockfall, storm wolves, and wind. Reach the home gate (>) in region 1.';
  }
  const r = state.regionIdx;
  const target = state.quest.type === 'relic' ? 'the Sun Relic (*)'
    : state.quest.type === 'curse' ? 'the Curse Stone (C)' : 'the Old Beast (B)';
  return `True clue: ${target} waits in ${REGIONS[8].name} (region 9 of 9), east through every gate (+). ` + GEAR_HINTS[r];
}
