import {
  TILE, ITEM,
  MAX_HUNGER, MAX_ENERGY, MAX_STACK,
  HUNGER_DRAIN, ENERGY_BASE_DRAIN, ENERGY_Y_FACTOR,
  APPLE_HUNGER_RESTORE, SHELTER_ENERGY_REGEN,
  TREE_HEALTH, WALL_HEALTH,
  ROAD_COST, WALL_COST,
} from './constants.js';
import * as world from './world.js';
import * as input from './input.js';

export function create() {
  return {
    x: 0,
    y: 2,
    dir: { dx: 0, dy: 1 }, // facing north
    hunger: MAX_HUNGER,
    energy: MAX_ENERGY,
    apples: 0,
    wood: 0,
    seeds: 0,
    chopTarget: null, // { tx, ty, hits }
    maxY: 2, // furthest north reached
    dead: false,
  };
}

export function update(player, dt, gameTime) {
  if (player.dead) return;

  // --- Movement ---
  let dx = 0, dy = 0;
  if (input.movePress('KeyW', dt) || input.movePress('ArrowUp', dt)) dy = 1;
  if (input.movePress('KeyS', dt) || input.movePress('ArrowDown', dt)) dy = -1;
  if (input.movePress('KeyA', dt) || input.movePress('ArrowLeft', dt)) dx = -1;
  if (input.movePress('KeyD', dt) || input.movePress('ArrowRight', dt)) dx = 1;

  // Only allow one axis at a time for grid movement
  if (dx !== 0 && dy !== 0) {
    // Prefer the most recently pressed direction, but for simplicity just pick one
    dy = 0;
  }

  if (dx !== 0 || dy !== 0) {
    player.dir = { dx, dy };
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (world.isPassable(nx, ny)) {
      player.x = nx;
      player.y = ny;

      // Auto-pickup items on the tile we moved onto
      tryPickup(player, nx, ny);
    }
  }

  // Track max Y
  if (player.y > player.maxY) player.maxY = player.y;

  // --- Hunger drain (constant) ---
  player.hunger -= HUNGER_DRAIN * dt;

  // --- Energy drain (increases with latitude) ---
  const biome = world.getBiome(player.y);
  const energyDrain = ENERGY_BASE_DRAIN + Math.max(0, player.y) * biome.energyCoeff * ENERGY_Y_FACTOR;
  player.energy -= energyDrain * dt;

  // --- Shelter regen ---
  if (world.isBuildingTile(player.x, player.y)) {
    player.energy += SHELTER_ENERGY_REGEN * dt;
  }

  // Clamp
  player.hunger = Math.max(0, Math.min(MAX_HUNGER, player.hunger));
  player.energy = Math.max(0, Math.min(MAX_ENERGY, player.energy));

  // --- Death check ---
  if (player.hunger <= 0 || player.energy <= 0) {
    player.dead = true;
    return;
  }

  // --- Actions ---
  const tx = player.x + player.dir.dx;
  const ty = player.y + player.dir.dy;

  // Spacebar: interact with faced tile
  if (input.justPressed('Space')) {
    interact(player, tx, ty, gameTime);
  }

  // E: eat apple
  if (input.justPressed('KeyE')) {
    if (player.apples > 0) {
      player.apples--;
      player.hunger = Math.min(MAX_HUNGER, player.hunger + APPLE_HUNGER_RESTORE);
    }
  }

  // X: plant seed on faced dirt tile (S conflicts with move-down)
  if (input.justPressed('KeyX')) {
    const facedTile = world.getTile(tx, ty);
    if (player.seeds > 0 && facedTile === TILE.DIRT) {
      player.seeds--;
      world.setTile(tx, ty, TILE.TREE, TREE_HEALTH);
    }
  }

  // R: build road
  if (input.justPressed('KeyR')) {
    const facedTile = world.getTile(tx, ty);
    if (player.wood >= ROAD_COST && facedTile === TILE.DIRT) {
      player.wood -= ROAD_COST;
      world.setTile(tx, ty, TILE.ROAD);
    }
  }

  // F: build wall
  if (input.justPressed('KeyF')) {
    const facedTile = world.getTile(tx, ty);
    if (player.wood >= WALL_COST && (facedTile === TILE.DIRT || facedTile === TILE.ROAD)) {
      player.wood -= WALL_COST;
      world.setTile(tx, ty, TILE.WALL, WALL_HEALTH);
    }
  }
}

function interact(player, tx, ty, gameTime) {
  const tile = world.getTile(tx, ty);

  if (tile === TILE.TREE) {
    // Chop tree
    if (!player.chopTarget || player.chopTarget.tx !== tx || player.chopTarget.ty !== ty) {
      player.chopTarget = { tx, ty, hits: 1 };
    } else {
      player.chopTarget.hits++;
    }

    if (player.chopTarget.hits >= TREE_HEALTH) {
      // Tree falls - drop items
      world.setTile(tx, ty, TILE.DIRT);
      const drops = world.computeTreeDrops(ty);
      world.scatterDrops(tx, ty, drops, gameTime);
      player.chopTarget = null;
    }
  } else if (tile === TILE.ROUGH) {
    // Clear rough terrain
    const hp = world.getHealth(tx, ty);
    if (hp <= 1) {
      world.setTile(tx, ty, TILE.DIRT);
    } else {
      world.setHealth(tx, ty, hp - 1);
    }
  } else if (tile === TILE.WALL) {
    // Deconstruct wall
    const hp = world.getHealth(tx, ty);
    if (hp <= 1) {
      world.setTile(tx, ty, TILE.ROAD);
    } else {
      world.setHealth(tx, ty, hp - 1);
    }
  } else if (tile === TILE.ROAD) {
    // Deconstruct road -> dirt + 1 wood
    world.setTile(tx, ty, TILE.DIRT);
    if (player.wood < MAX_STACK) {
      player.wood++;
    }
  }
}

function tryPickup(player, wx, wy) {
  const item = world.getGroundItem(wx, wy);
  if (!item) return;

  let count;
  switch (item.type) {
    case ITEM.APPLE:
      count = Math.min(item.count, MAX_STACK - player.apples);
      if (count > 0) {
        player.apples += count;
        item.count -= count;
      }
      break;
    case ITEM.WOOD:
      count = Math.min(item.count, MAX_STACK - player.wood);
      if (count > 0) {
        player.wood += count;
        item.count -= count;
      }
      break;
    case ITEM.SEED:
      count = Math.min(item.count, MAX_STACK - player.seeds);
      if (count > 0) {
        player.seeds += count;
        item.count -= count;
      }
      break;
  }

  if (item.count <= 0) {
    world.removeGroundItem(wx, wy);
  }
}

export function reset(player) {
  Object.assign(player, create());
}
