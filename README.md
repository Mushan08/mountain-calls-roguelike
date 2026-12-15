# mountain-calls-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mushan08/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mushan08/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original browser ASCII roguelike for make.fun's bounty of the same name. One `@` adventurer crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a curse, or drive out a beast — with a true clue pointing east. Gear found en route (rope, crampons, lantern, ward-salt) gates the chasms, ice, dark and cursed ground. Finish the quest and the storm re-shapes the pass behind you: floods, creeping ice, rockfall, storm wolves and wind force a different road home. Death ends the run.

Ordinary encounters are the heart of it: every enemy telegraphs its next attack (`!` + lit tiles), so each fight is a choice — step off the line, brace, strike first to break the telegraph, bait a charge into a boulder, break a wisp's line of sight, or trust your ward-salt and lantern.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` statically). Arrows/WASD move and bump-attack, Space waits, B braces, G grabs/uses, L toggles the lantern, R restarts. Type any seed for a new mountain; the same seed always builds the same pass.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Credits: all glyphs drawn in original ASCII/CSS by the maker — no borrowed art. Original code, no libraries. MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
