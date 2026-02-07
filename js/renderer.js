import {
  TILE, ITEM, TILE_PX, CHUNK_SIZE,
  TILE_COLORS, BIOME_GROUND_COLORS,
  MAX_HUNGER, MAX_ENERGY, ITEM_NAMES, MAX_STACK,
} from './constants.js';
import { getBiome, getBiomeIndex, forEachTileInRect, isBuildingTile } from './world.js';

let canvas, ctx;

export function init(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// Convert world tile coords to screen pixel coords
function worldToScreen(wx, wy, camX, camY) {
  const sx = (wx - camX) * TILE_PX + canvas.width / 2;
  const sy = (camY - wy) * TILE_PX + canvas.height / 2;
  return { sx, sy };
}

function groundColor(wx, wy, tileType) {
  if (tileType === TILE.OCEAN) return TILE_COLORS[TILE.OCEAN];
  if (tileType === TILE.ROAD) return TILE_COLORS[TILE.ROAD];
  if (tileType === TILE.WALL) return TILE_COLORS[TILE.WALL];
  if (tileType === TILE.GREENHOUSE) return TILE_COLORS[TILE.GREENHOUSE];
  // For DIRT, TREE, ROUGH - use biome-specific ground color
  const bi = getBiomeIndex(wy);
  return BIOME_GROUND_COLORS[bi];
}

export function render(player, gameTime) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const camX = player.x;
  const camY = player.y;

  // Visible tile range
  const halfW = Math.ceil(canvas.width / 2 / TILE_PX) + 1;
  const halfH = Math.ceil(canvas.height / 2 / TILE_PX) + 1;
  const x0 = camX - halfW;
  const x1 = camX + halfW;
  const y0 = camY - halfH;
  const y1 = camY + halfH;

  // Draw tiles
  forEachTileInRect(x0, y0, x1, y1, (wx, wy, tileType, health, item) => {
    const { sx, sy } = worldToScreen(wx, wy, camX, camY);

    // Ground color
    ctx.fillStyle = groundColor(wx, wy, tileType);
    ctx.fillRect(sx, sy, TILE_PX, TILE_PX);

    // Subtle grid line
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(sx, sy, TILE_PX, TILE_PX);

    // Tile overlays
    if (tileType === TILE.TREE) {
      drawTree(sx, sy, health);
    } else if (tileType === TILE.ROUGH) {
      drawRough(sx, sy, health);
    } else if (tileType === TILE.WALL) {
      drawWall(sx, sy);
    } else if (tileType === TILE.ROAD) {
      drawRoad(sx, sy, wx, wy);
    } else if (tileType === TILE.GREENHOUSE) {
      // Road glow + tree on top
      ctx.fillStyle = 'rgba(255, 220, 100, 0.15)';
      ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
      drawTree(sx, sy, health);
    }

    // Ground items
    if (item) {
      drawGroundItem(sx, sy, item);
    }
  });

  // Draw player
  drawPlayer(camX, camY, player);

  // Draw HUD
  drawHUD(player, gameTime);
}

function drawTree(sx, sy, health) {
  const cx = sx + TILE_PX / 2;
  const cy = sy + TILE_PX / 2;

  // Trunk
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(cx - 3, cy - 2, 6, 10);

  // Canopy
  ctx.fillStyle = health >= 3 ? '#2d8a2d' : health >= 2 ? '#4a9a2d' : '#6aaa3d';
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawRough(sx, sy, health) {
  // Rocky/rough terrain - draw some irregular shapes
  ctx.fillStyle = '#5a4a35';
  const cx = sx + TILE_PX / 2;
  const cy = sy + TILE_PX / 2;

  // Draw small rocks proportional to health
  const count = Math.min(health, 5);
  for (let i = 0; i < count; i++) {
    const ox = (i * 7 - 10) % 12;
    const oy = (i * 5 - 8) % 10;
    ctx.fillRect(cx + ox - 3, cy + oy - 3, 6, 5);
  }

  // Health number
  ctx.fillStyle = '#fff';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(health.toString(), cx, cy + 12);
}

function drawWall(sx, sy) {
  // Brick pattern
  ctx.fillStyle = '#666';
  ctx.fillRect(sx + 1, sy + 1, TILE_PX - 2, TILE_PX - 2);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 3, sy + 3, TILE_PX - 6, TILE_PX - 6);
}

function drawRoad(sx, sy, wx, wy) {
  // If it's a building tile, add a subtle glow/tint
  if (isBuildingTile(wx, wy)) {
    ctx.fillStyle = 'rgba(255, 220, 100, 0.15)';
    ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
  }
}

function drawGroundItem(sx, sy, item) {
  const cx = sx + TILE_PX / 2;
  const cy = sy + TILE_PX / 2;

  if (item.type === ITEM.APPLE) {
    ctx.fillStyle = '#e03030';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === ITEM.WOOD) {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(cx - 6, cy + 1, 12, 5);
    ctx.fillRect(cx - 4, cy + 6, 8, 3);
  } else if (item.type === ITEM.SEED) {
    ctx.fillStyle = '#c8b030';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stack count
  if (item.count > 1) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.count.toString(), cx, cy - 2);
  }
}

function drawPlayer(camX, camY, player) {
  const { sx, sy } = worldToScreen(player.x, player.y, camX, camY);

  // Body
  ctx.fillStyle = '#3080e0';
  ctx.fillRect(sx + 4, sy + 4, TILE_PX - 8, TILE_PX - 8);

  // Direction indicator (small triangle)
  ctx.fillStyle = '#fff';
  const cx = sx + TILE_PX / 2;
  const cy = sy + TILE_PX / 2;
  const { dx, dy } = player.dir;
  const arrowX = cx + dx * 10;
  const arrowY = cy - dy * 10; // flip y for screen

  ctx.beginPath();
  ctx.arc(arrowX, arrowY, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawHUD(player, gameTime) {
  const pad = 12;

  // --- Hunger bar (top-left) ---
  drawBar(pad, pad, 160, 18, player.hunger / MAX_HUNGER, '#e05030', '#400', 'Hunger');

  // --- Energy bar (below hunger) ---
  drawBar(pad, pad + 26, 160, 18, player.energy / MAX_ENERGY, '#30a0e0', '#024', 'Energy');

  // --- Coordinates + biome (top-right) ---
  const biome = getBiome(player.y);
  const coordText = `${biome.name}  (${player.x}, ${player.y})`;
  ctx.fillStyle = '#fff';
  ctx.font = '14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(coordText, canvas.width - pad, pad + 14);

  // --- Inventory (bottom-center) ---
  drawInventory(player);

  // --- Controls help (bottom-right) ---
  drawControlsHelp();
}

function drawBar(x, y, w, h, pct, color, bgColor, label) {
  pct = Math.max(0, Math.min(1, pct));

  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * pct, h);

  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#fff';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${label}: ${Math.ceil(pct * 100)}`, x + 4, y + 13);
}

function drawInventory(player) {
  const slotW = 60;
  const slotH = 36;
  const gap = 4;
  const totalW = 3 * slotW + 2 * gap;
  const x0 = (canvas.width - totalW) / 2;
  const y0 = canvas.height - slotH - 12;

  const items = [
    { name: 'Apple', key: 'E', count: player.apples, color: '#e03030', max: MAX_STACK },
    { name: 'Wood', key: 'R/F', count: player.wood, color: '#8B4513', max: MAX_STACK },
    { name: 'Seed', key: 'X', count: player.seeds, color: '#c8b030', max: MAX_STACK },
  ];

  items.forEach((item, i) => {
    const x = x0 + i * (slotW + gap);

    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(x, y0, slotW, slotH);
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y0, slotW, slotH);

    // Item indicator
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(x + 14, y0 + slotH / 2, 6, 0, Math.PI * 2);
    ctx.fill();

    // Count
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.count}`, x + 24, y0 + slotH / 2 + 5);

    // Key hint
    ctx.fillStyle = '#aaa';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.key, x + slotW / 2, y0 - 2);
  });
}

function drawControlsHelp() {
  const lines = [
    'WASD: Move',
    'Space: Interact',
    'E: Eat  X: Plant',
    'R: Road  F: Wall',
  ];
  const x = canvas.width - 12;
  const y = canvas.height - lines.length * 16 - 8;

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 140, y - 4, 148, lines.length * 16 + 8);

  ctx.fillStyle = '#ccc';
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  lines.forEach((line, i) => {
    ctx.fillText(line, x - 4, y + i * 16 + 12);
  });
}
