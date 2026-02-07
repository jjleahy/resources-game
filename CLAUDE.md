# Resources Game

A minimal top-down tile-based survival/building browser game prototype.

## Tech Stack
- Plain HTML + ES module JavaScript, no dependencies, no build step
- HTML5 Canvas rendering
- Serve locally with `npx serve .` (ES modules require HTTP)

## Project Structure
```
index.html          — Entry point, fullscreen canvas
js/
  constants.js      — Tile/item enums, biome table, all tuning values
  input.js          — Keyboard state tracking, hold-to-repeat for movement
  world.js          — Seeded chunk generation (Mulberry32 PRNG), tile/item storage,
                      building detection, item decay
  player.js         — Grid movement, hunger/energy, inventory, chopping/building
  renderer.js       — Canvas drawing: tiles, items, player, HUD (camera with y-flip)
  main.js           — Game loop (fixed-timestep), init, game over screen
```

## Key Concepts
- **World**: Infinite procedurally generated map. y=0 is south (beach), +y goes north (colder, scarcer). Negative y is ocean. Chunks are 16x16 tiles.
- **Tiles**: OCEAN, DIRT, TREE, ROUGH, ROAD (player-built), WALL (player-built), GREENHOUSE (tree planted on road in building)
- **Items**: Apple (food), Wood (building material), Seed (plant trees)
- **Two meters**: Hunger (constant drain, restored by apples) and Energy (base drain + latitude scaling; restored in shelters; also expended when moving off non-road tiles or taking actions)
- **Buildings**: Buildings fully negate biome/y-axis energy scaling — only base energy drain and regen apply inside them, as if at y=0
- **Building detection**: A ROAD or GREENHOUSE tile is a "building" tile if scanning in all 4 cardinal directions each hits a WALL before any non-interior (ROAD/GREENHOUSE) tile. Natural TREE tiles do not count as interior.
- **Greenhouses**: Planting a seed on a ROAD tile inside a building creates a GREENHOUSE tile. GREENHOUSE tiles render as road + building glow + tree. Chopping restores to ROAD and drops items as if at y=0.
- **Tree drops**: Randomized — expected item count decreases with latitude (2.8 at y=0, 2.0 at y=50, 1.2 at y=100+). Each item is independently 1/3 chance of apple, wood, or seed
- **Item decay**: Items on non-building tiles decay after 120 seconds

## Controls
- WASD/Arrows: Move (grid-aligned, hold to repeat)
- Shift+Arrows: Turn in place without moving
- Space: Interact with faced tile (chop tree, clear rough, break wall/road)
- E: Eat apple (or drop apple in front if hunger > 90 and tile is clear)
- X: Plant seed  |  R: Build road (1 wood)  |  F: Build wall (2 wood)
- Enter: Restart after game over

## Important Patterns
- Y-axis is flipped for rendering: world y+ is north (up), canvas y+ is down. Isolated in `worldToScreen()` in renderer.js.
- Negative x modulo: `((wx % 16) + 16) % 16` used in world.js for correct chunk-local coords.
- Player is grid-aligned (integer positions) — no fractional movement.
- S key conflicts with move-down (WASD), so plant is mapped to X.
