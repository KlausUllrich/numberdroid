# Numberdroid and SceneFoundry · playable preview

This is a local preview alongside the existing campaign. The game builds without installing SceneFoundry. The preview changes no campaign deck or saved profile.

## Start with the game

Use Node.js 24 and run `npm ci` at the Numberdroid root.

1. Run `npm run dev`, follow the printed URL and choose **Prolog ausprobieren** in the title menu. The direct route is `?prologue=1`.
2. Take PICO from the Transfer Room to the family table. Use the card at PRIMUS, choose a pair of numbers and send the signal.
3. At the assignment console, try both paths. Follow the family recording through the locked gate. Check the different responses from Kayo.
4. Work through the short number chains, break off the test and take control of a scout. Reach the locator. This ends the preview.
5. The chapter picker is available from the introduction or the ship plan. It creates a new in-memory starting point. Selecting chapter 3 directly assumes PICO left the post immediately.

The desktop controls use WASD or the arrow keys. On touch screens use landscape orientation, hold in the direction of travel and tap the interaction button. A calculation only gets feedback after submission.

For offline play, run `npm run build:offline` and keep the contents of `dist/offline` together. The standard build command replaces that directory. The regular game is still in `Numberdroid.html`. Use `Prolog.html` for the preview and `Raumtest.html` to test an export.

## Who owns what

| Location | Responsibility |
| --- | --- |
| Numberdroid | Original artwork, art recipes, game design, runtime assets, levels, rules, characters and game-specific integration |
| SceneFoundry | Generic editing, cutting, asset versions, room layout, preview and portable room export |
| Separate working project | Private editable data for this game, including a database and imported image copies. Keep a verified backup separately from both checkouts. |
| Downloaded `.sfroom` | Disposable movement and collision snapshot of one saved room |

The game repository keeps the existing Studio implementation for compatibility while its tests, historical tools and compiler-facing integration still use it. Do not copy Numberdroid art into the editor repository. Both sides currently support the same room file. Once the independent editor is established, move further authoring work there, keep the game's adapter in Numberdroid and retire the old tree only after verifying a backup restored as a copy, independent builds and asset parity. The active production project is outside this preview.

## Test the handoff

For a standalone editor checkout at `../SceneFoundry` use the following commands at the game root.

```sh
npm --prefix ../SceneFoundry ci
npm run playtest:room -- --studio-root ../SceneFoundry
```

As a fallback the embedded tool uses `npm --prefix tools/numberdroid-studio ci` and `npm run playtest:room`. Add `--check` after the argument separator for a non-interactive check. Both variants use a new temporary directory. They read the approved floor source and table recipe directly from the game. The example creates ten draft assets and 55 placements. The draft warnings are expected for this disposable fixture.

1. Open the printed editor URL, select **Familienquartier** and open **Studio preview**. Choose **Download playtest**.
2. Open `?floor=studio-room` or `Raumtest.html` in Numberdroid. Drop in the file, choose a free start and drive with PICO. The table occupies a 3 × 2 footprint.
3. In the editor, return to **Editor** and select the table. Move it one cell to the right, then **Save changes**. Export again from **Studio preview**. The second version should let PICO drive over the freed column and stop one tile farther right.
4. Stop the example with `q` and Enter. This discards the temporary project. A fresh standalone editor also provides its own cargo bay via `npm start -- --example` without any game checkout.

The viewer loads a flattened PNG with a collision grid. It does not import editable objects, goals, scripts, body classes, door access, height or enemy encounters. This is separate from the compiler and production level format.

The **Auftrag spielen** option adds a game-owned delivery mission on the imported grid. Drive to the battery, complete its charge to ten and return to the start. The initial target is one of the farthest reachable cells in the starting component. The dotted path follows orthogonal walkable cells and can be turned off. Free driving remains available when the chosen start is isolated. The numeric task, route and endpoints live in memory in Numberdroid. SceneFoundry contains none of those rules.

## Next priorities

1. Play the three chapters once without adult navigation help. Watch whether the table, radio, gate, number chains and body switch are understood. Adjust the first confusing interaction before adding scope.
2. Design a short escape to the transmitter using the same body, gate and chain rules. Include a clear consequence and a fair retry. Bridge to the existing campaign only after checking how it fits the story.
3. Use the delivery mission as the starting point for an authored story room. Put named spawns, exits, interactions and script hooks in a Numberdroid overlay and validate reachability against the exported grid. Keep the editor independent of the runtime.
4. Verify a copy of the owner's real project, then formalize the authoring migration. Defer more general engine adapters and 2.5D features until the first mission uses this route end to end.
