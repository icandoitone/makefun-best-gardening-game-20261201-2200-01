# Sunpatch Garden

A complete, original gardening game that plays offline in a desktop browser
from static files. Plant seeds, water them every day, harvest ripe crops and
beat the season goal through Spring, Summer, Autumn and Winter.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network request is made: every script, sound and pixel is drawn
or synthesised from the files under `game/`.

- **Plant** — pick a seed from the seed pouch (keys `1`–`5`, or click a seed
  card), choose the Plant Seeds tool (`P`), and click an empty plot.
- **Water** — hold the watering can (`C`) and click a plot. A crop only grows
  on a day its soil was wet, so water every morning. Rain waters every bed
  for free.
- **Harvest** — pick the Harvest tool (`H`) and click a ripe crop. Ripe crops
  sell for coins, half again as much in their favourite season.
- **Weeds** — a weed stops its plot growing. Clear it with the shovel (`X`).
- **End the day** — press `Space` (or click End Day) to grow the garden,
  roll tomorrow's weather and see the day summary.
- **Buy seeds** — press `B` to buy one seed of the selected kind.
- **Move** — arrow keys or WASD move the gardener's cursor; `Enter` uses the
  held tool; `Tab` cycles tools; `M` mutes; `Esc` pauses.

## The seasons

Each season lasts 7 days and sets a coin goal: Spring 60, Summer 140,
Autumn 240, Winter 360. The calendar strip at the top of the screen shows
every day of the year, with the current day lit up. Each crop has a favourite
season — Sunberry loves Summer, Moonmelon loves Spring, Starcarrot and Gold
Pumpkin love Autumn, Frostpea loves Winter — and grows a day faster there
while paying half again as much.

## Crops

| Crop | Days to ripen | Sells for | Favourite season |
| --- | --- | --- | --- |
| Sunberry | 2 | 8 | Summer |
| Moonmelon | 3 | 15 | Spring |
| Starcarrot | 2 | 10 | Autumn |
| Gold Pumpkin | 4 | 30 | Autumn |
| Frostpea | 3 | 14 | Winter |

## Files

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config.js` (crops, seasons, tuning), `world.js` (garden rules),
  `render.js` (all drawing), `input.js` (keyboard and mouse),
  `audio.js` (synthesised sounds and music), `shots.js` (screenshot scenes),
  `random.js` (seeded randomness), `main.js` (boot and game loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code, staged through
  `?shot=cover|water|harvest|season` with a fixed seed.

## License

MIT — see `LICENSE`.
