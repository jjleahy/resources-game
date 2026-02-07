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
- **Tiles**: OCEAN, DIRT, TREE, ROUGH, ROAD (player-built), WALL (player-built)
- **Items**: Apple (food), Wood (building material), Seed (plant trees)
- **Two meters**: Hunger (constant drain, restored by apples) and Energy (drain scales with latitude, restored in shelters)
- **Building detection**: A ROAD tile is a "building" tile if scanning in all 4 cardinal directions each hits a WALL before any non-ROAD tile
- **Item decay**: Items on non-building tiles decay after 120 seconds

## Controls
- WASD/Arrows: Move (grid-aligned, hold to repeat)
- Space: Interact with faced tile (chop tree, clear rough, break wall/road)
- E: Eat apple  |  X: Plant seed  |  R: Build road (2 wood)  |  F: Build wall (3 wood)

## Important Patterns
- Y-axis is flipped for rendering: world y+ is north (up), canvas y+ is down. Isolated in `worldToScreen()` in renderer.js.
- Negative x modulo: `((wx % 16) + 16) % 16` used in world.js for correct chunk-local coords.
- Player is grid-aligned (integer positions) — no fractional movement.
- S key conflicts with move-down (WASD), so plant is mapped to X.
