import {
  TILE, ITEM, CHUNK_SIZE, BIOMES, WORLD_SEED,
  TREE_HEALTH, WALL_HEALTH, BUILDING_SCAN_LIMIT,
  TREE_DROP_MAX_EXPECTED, TREE_DROP_MIN_EXPECTED, TREE_DROP_Y_RATE,
  ITEM_DECAY_TIME,
} from './constants.js';

// --- Seeded PRNG (Mulberry32) ---
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function tileRng(wx, wy) {
  const combined = (WORLD_SEED ^ (wx * 374761393) ^ (wy * 668265263)) >>> 0;
  return mulberry32(combined);
}

// --- Biome lookup ---
export function getBiome(wy) {
  for (const b of BIOMES) {
    if (wy <= b.maxY) return b;
  }
  return BIOMES[BIOMES.length - 1];
}

export function getBiomeIndex(wy) {
  for (let i = 0; i < BIOMES.length; i++) {
    if (wy <= BIOMES[i].maxY) return i;
  }
  return BIOMES.length - 1;
}

// --- Chunk storage ---
const chunks = new Map();

function chunkKey(cx, cy) {
  return `${cx},${cy}`;
}

function localIndex(lx, ly) {
  return ly * CHUNK_SIZE + lx;
}

function worldToChunk(wx, wy) {
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cy = Math.floor(wy / CHUNK_SIZE);
  const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return { cx, cy, lx, ly };
}

// --- Chunk generation ---
function generateChunk(cx, cy) {
  const size = CHUNK_SIZE * CHUNK_SIZE;
  const tiles = new Uint8Array(size);
  const health = new Uint8Array(size);
  const items = new Map();

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wy = cy * CHUNK_SIZE + ly;
      const idx = localIndex(lx, ly);

      if (wy < 0) {
        tiles[idx] = TILE.OCEAN;
        continue;
      }

      const rng = tileRng(wx, wy);
      const biome = getBiome(wy);
      const roll = rng();

      if (roll < biome.treePct) {
        tiles[idx] = TILE.TREE;
        health[idx] = TREE_HEALTH;
      } else if (roll < biome.treePct + biome.roughPct) {
        tiles[idx] = TILE.ROUGH;
        // Rough health: 1-8, skewed higher for higher latitudes
        const roughRoll = rng();
        health[idx] = Math.max(1, Math.min(8, Math.ceil(roughRoll * (1 + wy * 0.05))));
      } else {
        tiles[idx] = TILE.DIRT;
      }
    }
  }

  return { cx, cy, tiles, health, items };
}

function getOrCreateChunk(cx, cy) {
  const key = chunkKey(cx, cy);
  let chunk = chunks.get(key);
  if (!chunk) {
    chunk = generateChunk(cx, cy);
    chunks.set(key, chunk);
  }
  return chunk;
}

// --- Public API ---

export function getTile(wx, wy) {
  if (wy < 0) return TILE.OCEAN;
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  return chunk.tiles[localIndex(lx, ly)];
}

export function setTile(wx, wy, type, hp = 0) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  const idx = localIndex(lx, ly);
  chunk.tiles[idx] = type;
  chunk.health[idx] = hp;
}

export function getHealth(wx, wy) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  return chunk.health[localIndex(lx, ly)];
}

export function setHealth(wx, wy, val) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  chunk.health[localIndex(lx, ly)] = val;
}

export function getGroundItem(wx, wy) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  return chunk.items.get(localIndex(lx, ly)) || null;
}

export function setGroundItem(wx, wy, type, count, time) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  chunk.items.set(localIndex(lx, ly), { type, count, time });
}

export function removeGroundItem(wx, wy) {
  const { cx, cy, lx, ly } = worldToChunk(wx, wy);
  const chunk = getOrCreateChunk(cx, cy);
  chunk.items.delete(localIndex(lx, ly));
}

export function isPassable(wx, wy) {
  const tile = getTile(wx, wy);
  return tile === TILE.DIRT || tile === TILE.ROAD;
}

// --- Building detection ---
// A road tile is a "building" tile if scanning in all 4 cardinal directions
// each direction hits a wall before hitting any non-road tile (or scan limit).
export function isBuildingTile(wx, wy) {
  const origin = getTile(wx, wy);
  if (origin !== TILE.ROAD && origin !== TILE.GREENHOUSE) return false;

  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [dx, dy] of dirs) {
    let found = false;
    for (let i = 1; i <= BUILDING_SCAN_LIMIT; i++) {
      const tile = getTile(wx + dx * i, wy + dy * i);
      if (tile === TILE.WALL) {
        found = true;
        break;
      }
      if (tile !== TILE.ROAD && tile !== TILE.GREENHOUSE) {
        return false; // hit non-interior tile before wall
      }
    }
    if (!found) return false; // scan limit reached without wall
  }
  return true;
}

// --- Tree chopping: compute drops ---
export function computeTreeDrops(wy, inBuilding = false) {
  // Buildings (greenhouses) drop as if y=0
  const effectiveY = inBuilding ? 0 : Math.max(0, wy);

  // Expected items: linear from 2.8 at y=0 to 1.2 at y=100+
  const expected = Math.max(TREE_DROP_MIN_EXPECTED,
    TREE_DROP_MAX_EXPECTED - TREE_DROP_Y_RATE * effectiveY);

  // Fractional part determines probability of rounding up vs down
  const base = Math.floor(expected);
  const frac = expected - base;
  const totalItems = Math.random() < frac ? base + 1 : base;

  // Each item is independently 1/3 apple, 1/3 wood, 1/3 seed
  let apples = 0, wood = 0, seeds = 0;
  for (let i = 0; i < totalItems; i++) {
    const roll = Math.random();
    if (roll < 1 / 3) apples++;
    else if (roll < 2 / 3) wood++;
    else seeds++;
  }

  return { apples, wood, seeds };
}

// Scatter items onto adjacent passable tiles, fallback to origin tile
export function scatterDrops(wx, wy, drops, now, excludeX = null, excludeY = null) {
  const adjacent = [
    [wx, wy - 1], [wx, wy + 1], [wx - 1, wy], [wx + 1, wy],
  ];
  // Filter to passable tiles without existing items, and exclude player position
  const available = adjacent.filter(([x, y]) =>
    isPassable(x, y) &&
    !getGroundItem(x, y) &&
    !(x === excludeX && y === excludeY)
  );

  const itemList = [];
  for (let i = 0; i < drops.apples; i++) itemList.push(ITEM.APPLE);
  for (let i = 0; i < drops.wood; i++) itemList.push(ITEM.WOOD);
  for (let i = 0; i < drops.seeds; i++) itemList.push(ITEM.SEED);

  let slotIdx = 0;
  for (const itemType of itemList) {
    if (slotIdx < available.length) {
      const [tx, ty] = available[slotIdx];
      const existing = getGroundItem(tx, ty);
      if (existing && existing.type === itemType) {
        existing.count++;
      } else {
        setGroundItem(tx, ty, itemType, 1, now);
      }
      slotIdx++;
    } else {
      // Overflow: stack on the chopped tile itself
      const existing = getGroundItem(wx, wy);
      if (existing && existing.type === itemType) {
        existing.count++;
      } else if (!existing) {
        setGroundItem(wx, wy, itemType, 1, now);
      }
      // If different type already there, just lose it (rare edge case)
    }
  }
}

// --- Item decay ---
export function decayItems(now) {
  for (const chunk of chunks.values()) {
    const toRemove = [];
    for (const [idx, item] of chunk.items) {
      // Check if this tile is a building tile
      const lx = idx % CHUNK_SIZE;
      const ly = Math.floor(idx / CHUNK_SIZE);
      const wx = chunk.cx * CHUNK_SIZE + lx;
      const wy = chunk.cy * CHUNK_SIZE + ly;
      if (!isBuildingTile(wx, wy) && (now - item.time) > ITEM_DECAY_TIME) {
        toRemove.push(idx);
      }
    }
    for (const idx of toRemove) {
      chunk.items.delete(idx);
    }
  }
}

// --- Chunk loading for viewport ---
export function ensureChunksLoaded(px, py, viewW, viewH) {
  const margin = 1;
  const halfW = Math.ceil(viewW / 2 / CHUNK_SIZE);
  const halfH = Math.ceil(viewH / 2 / CHUNK_SIZE);
  const pcx = Math.floor(px / CHUNK_SIZE);
  const pcy = Math.floor(py / CHUNK_SIZE);

  for (let cx = pcx - halfW - margin; cx <= pcx + halfW + margin; cx++) {
    for (let cy = pcy - halfH - margin; cy <= pcy + halfH + margin; cy++) {
      getOrCreateChunk(cx, cy);
    }
  }
}

// Iterate all tiles in a world-coordinate rectangle
export function forEachTileInRect(x0, y0, x1, y1, callback) {
  for (let wy = y0; wy <= y1; wy++) {
    for (let wx = x0; wx <= x1; wx++) {
      const { cx, cy, lx, ly } = worldToChunk(wx, wy);
      const chunk = getOrCreateChunk(cx, cy);
      const idx = localIndex(lx, ly);
      const item = chunk.items.get(idx) || null;
      callback(wx, wy, chunk.tiles[idx], chunk.health[idx], item);
    }
  }
}

export function reset() {
  chunks.clear();
}

// Clear a small area around a position to ensure the player can spawn
export function clearSpawnArea(wx, wy, radius = 2) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const tx = wx + dx;
      const ty = wy + dy;
      if (ty < 0) continue;
      const tile = getTile(tx, ty);
      if (tile !== TILE.DIRT && tile !== TILE.OCEAN) {
        setTile(tx, ty, TILE.DIRT);
      }
    }
  }
}
