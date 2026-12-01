# AGENTS.md

Asteroids clone: pure HTML5 canvas, no framework, no bundler, no dependencies, no tests, no lint, no CI.

## Layout

- `index.html`: canvas (`#canvas`, 800x600) and a single `<script src="game.js">`. Only these files matter.
- `game.js`: the entire game. Plain classic script, not a module, so all top-level `const`/`let`/classes are globals shared in the page.
- `README.md`: user-facing docs in Spanish. Partly stale (see Gotchas).
- `favicon.svg`: icon only.

## Commands

- No install, build, test, or lint step exists. Do not add `package.json`, bundler, or tooling unless the user asks; the project is intentionally dependency-free.
- Run: open `index.html` in a browser, or serve the folder statically (e.g. `npx serve .`). Verify behavior manually in the browser; there is no automated check.

## Code structure in `game.js`

- Sections are marked with `// ── Name ───` comments: Input, Utils, Bullet, Asteroid, Ship, Partículas, Estado del juego, Update, Draw, Loop principal. Keep new code in the matching section.
- Frame loop: `loop(ts)` computes `dt` (clamped to 0.05s) -> `update(dt)` -> `draw()`. Entities are plain classes with `update(dt)`, `draw()`, and a `dead` flag; dead entities are removed via `filter` each frame.
- Game state is a string in `state`: `'playing' | 'dead' | 'gameover'`. `'dead'` respawns the ship after `deadTimer` (2s); `'gameover'` restarts on Space via `initGame()`.
- Level advances when `asteroids` is empty (`nextLevel()`).
- Asteroid tables `RADII`, `SPEEDS`, `POINTS` are indexed by size (1 small, 2 medium, 3 large); index 0 is unused. Keep them in sync if adding sizes.
- Space wraps toroidally via `wrap()`; all positions must go through it.
- Input: `keys[e.code]` holds held state; `pressed(code)` is one-shot (consumes the press flag). Use `pressed` for single-fire actions, `keys` for continuous.
- Canvas size is `W`/`H` in `game.js` and `width`/`height` in `index.html`; change both together.

## Conventions

- Match existing style: 2-space indent, single quotes, semicolons, `const` by default.
- UI strings and code comments are in Spanish (game text like `SCORE`, `NIVEL`, `GAME OVER`, `PUNTAJE` is mixed; keep the existing text). Write new comments in Spanish.
- Use `Math.random` via `rand`/`randInt` helpers; there is no seeded RNG.

## Gotchas

- README claims power-ups and an "estrella fugaz" asteroid type. Neither exists in `game.js`; do not assume they do. Ask before implementing them.
