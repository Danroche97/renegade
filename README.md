# Renegade

Solo tabletop campaigns in the Star Wars galaxy under the Empire. You play the outlaw; Claude is the Dungeon Master.

It runs as a Claude artifact: the page asks Claude on the viewer's own account, saves to the artifact's private database, and speaks with Claude voices. No API key and no server. Opened anywhere else, saves fall back to the browser and the DM is unavailable.

- `js/data.js` weapons, armor, gear, classes, species, powers, enemies, star systems
- `js/rules.js` dice, derived stats, weight, rests, character building
- `js/dm.js` the DM's instructions, what it is told each turn, and how its replies change the world
- `js/combat.js`, `js/fight.js` enemy turns and the player's action list
- `js/space.js` ship-to-ship combat
- `js/maps.js`, `js/mapview.js`, `js/galaxy.js` tactical maps, tokens, galaxy map
- `js/dice.js` 3D dice drawn on a 2D canvas
- `js/store.js`, `js/audio.js` saves, voices, effects
- `test/play.mjs` a full play-through with a scripted DM; `test/fuzz.mjs` random fights for every class. Both need Playwright.

Unofficial, non-commercial fan project. Star Wars belongs to Lucasfilm. Equipment numbers come from the MIT-licensed SW5e system for Foundry; see NOTICE.
