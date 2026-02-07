// Tile type IDs
export const TILE = {
  OCEAN: 0,
  DIRT: 1,
  TREE: 2,
  ROUGH: 3,
  ROAD: 4,
  WALL: 5,
  GREENHOUSE: 6,
};

// Item type IDs
export const ITEM = {
  APPLE: 0,
  WOOD: 1,
  SEED: 2,
};

export const ITEM_NAMES = ['Apple', 'Wood', 'Seed'];

// Chunk / rendering
export const CHUNK_SIZE = 16;
export const TILE_PX = 32;

// Player
export const MAX_HUNGER = 100;
export const MAX_ENERGY = 100;
export const MAX_STACK = 10;

// Hunger: constant drain everywhere
export const HUNGER_DRAIN = 0.4; // per second

// Energy: base drain + y-scaled drain
export const ENERGY_BASE_DRAIN = 0.1; // per second (reduced to 1/3 for slower time-based drain)
export const ENERGY_Y_FACTOR = 0.01;  // multiplied by y and biome coeff

// Effort costs
export const MOVE_OFF_NONROAD_COST = 1.0; // energy cost for moving off non-road tile
export const ACTION_EFFORT_COST = 2.0;    // energy cost for spacebar actions

// Restoration
export const APPLE_HUNGER_RESTORE = 15;
export const SHELTER_ENERGY_REGEN = 6.0; // per second (increased for faster regen)

// Interaction
export const TREE_HEALTH = 3;
export const WALL_HEALTH = 3;

// Building costs (wood)
export const ROAD_COST = 1;
export const WALL_COST = 2;

// Tree drops: expected items = max(MIN_EXPECTED, MAX_EXPECTED - Y_RATE * y)
// Each item is independently 1/3 chance of apple, wood, or seed
export const TREE_DROP_MAX_EXPECTED = 2.8;   // average items at y=0
export const TREE_DROP_MIN_EXPECTED = 1.2;   // average items at y=100+
export const TREE_DROP_Y_RATE = 0.016;       // decrease per y unit

// Item decay (seconds) for items outside buildings
export const ITEM_DECAY_TIME = 120;

// Building detection scan limit
export const BUILDING_SCAN_LIMIT = 16;

// Movement repeat rate
export const MOVE_INITIAL_DELAY = 0.18; // seconds before hold-repeat starts
export const MOVE_REPEAT_RATE = 0.1;    // seconds between repeats

// Biomes: {maxY, treePct, roughPct, energyCoeff}
export const BIOMES = [
  { name: 'Beach',     maxY: 5,   treePct: 0.30, roughPct: 0.05, energyCoeff: 0.0 },
  { name: 'Grassland', maxY: 20,  treePct: 0.20, roughPct: 0.10, energyCoeff: 0.5 },
  { name: 'Forest',    maxY: 40,  treePct: 0.12, roughPct: 0.20, energyCoeff: 1.0 },
  { name: 'Tundra',    maxY: 70,  treePct: 0.05, roughPct: 0.30, energyCoeff: 2.0 },
  { name: 'Arctic',    maxY: Infinity, treePct: 0.02, roughPct: 0.40, energyCoeff: 3.0 },
];

// World seed
export const WORLD_SEED = 12345;

// Tile colors
export const TILE_COLORS = {
  [TILE.OCEAN]: '#1a6ea0',
  [TILE.DIRT]:  '#8b7355',
  [TILE.TREE]:  '#8b7355', // draw ground, then tree on top
  [TILE.ROUGH]: '#6b5b45',
  [TILE.ROAD]:  '#c4a46c',
  [TILE.WALL]:  '#777777',
  [TILE.GREENHOUSE]: '#c4a46c', // road-colored ground, tree drawn on top
};

// Biome ground color overrides (by biome index)
export const BIOME_GROUND_COLORS = [
  '#e8d68e', // Beach - sand
  '#5a7a44', // Grassland - green
  '#4a6a3a', // Forest - darker green
  '#8a9a8a', // Tundra - gray-green
  '#d8e0e0', // Arctic - near white
];
