# Numberdroid

Cooperative math game for 1–4 children with a Paradroid-inspired robot takeover metagame.

## Repository orientation

Agents must start with:

1. `AGENTS.md`
2. `REPOSITORY_STRUCTURE.md`
3. `docs/agents/ROLE_ENTRYPOINTS.md`
4. `docs/agents/REPOSITORY_WORKFLOW.md`
5. `docs/agents/CHANGE_RISK_AND_VERIFICATION.md`
6. `docs/README.md`

After that universal bootstrap, select the relevant role bundle. Numberdroid
Studio work starts at `tools/numberdroid-studio/README.md`; historical handoffs
are read only when a current plan or prompt names one explicitly.

The repository deliberately separates production code, runtime assets, reproducible art sources, current documentation and historical context.

## Runtime

- `src/` — current React/TypeScript production implementation.
- `public/` — runtime/deploy assets loaded by the game.
- `zahlenkern-prototyp-meta-v7.html` — frozen self-contained prototype reference; do not refactor it into production code.

## Documentation

- `docs/architecture/` — software/map/runtime contracts.
- `docs/game-design/` — gameplay and progression design.
- `docs/story/` — world and narrative foundations.
- `docs/art/` — current art direction and production/category contracts.
- `docs/art-production-methods/` — art method-selection handbook.
- `docs/history/` — old handoffs/experiments; context only, not current authority.

See `docs/README.md` for the current index.

## Art source

`art-source/recipes/` is the preferred reproducible source contract for production art. Runtime PNG/WebP files in `public/` are outputs, not automatically the authoring source of truth.

## Development

```bash
npm ci
npm run dev
```

Choose **Prolog ausprobieren** from the title menu to try the optional Transfer Ship story. Chapters run in memory without a player profile. The existing campaign and normal profile flow remain available.

- `?prologue=1` opens the story directly.
- `?floor=studio-room` imports a local SceneFoundry room for movement tests.
- `npm run build:offline` creates a self-contained folder in `dist/offline`. Open `Prolog.html`, `Raumtest.html` or `Numberdroid.html` with that folder intact. Run this after the production build, which replaces `dist`.

See the [playtest and authoring guide](docs/planning/SCENEFOUNDRY_PLAYTEST.md) for the temporary family room, project boundaries and next priorities.

Validation:

```bash
npm test
npm run build
```

Art-related work may require additional scripts from `package.json`, such as seam validation or compositor rendering.

## Numberdroid Studio

From any Numberdroid worktree root, launch one or several checked-out Studio
versions with fresh isolated test data:

```bash
npm run studio
```

The compatibility alias `npm run dev:worktrees` opens the same interactive
multi-worktree launcher. Its dynamic menu puts the current folder first and
shows every actual branch name, the final five commit characters, local-file
state, and matching GitHub-branch status. Broken worktrees are hidden. Type `d`
only when full paths, commits, source fingerprints, and technical comparison
details are needed. The launcher never switches, pulls, fetches, stashes, or
otherwise changes a worktree. When testing is finished, type `q` and press Enter
to stop every Studio instance cleanly.
See `tools/numberdroid-studio/README.md` for fixture profiles and non-interactive
options.

## Public Transfer Hall preview

`https://klausullrich.github.io/numberdroid/?floor=transfer-hall`
