import * as input from './input.js';
import * as world from './world.js';
import * as player from './player.js';
import * as renderer from './renderer.js';
import { CHUNK_SIZE, TILE_PX, ITEM_DECAY_TIME } from './constants.js';

const TICK_RATE = 1 / 60;
const DECAY_CHECK_INTERVAL = 5; // check item decay every 5 seconds

let state; // 'playing' | 'gameover'
let playerState;
let gameTime;
let lastTime;
let accumulator;
let lastDecayCheck;

function init() {
  const canvas = document.getElementById('game');
  renderer.init(canvas);
  input.init();
  startGame();
  requestAnimationFrame(gameLoop);
}

function startGame() {
  world.reset();
  playerState = player.create();
  state = 'playing';
  gameTime = 0;
  lastTime = 0;
  accumulator = 0;
  lastDecayCheck = 0;

  // Ensure initial chunks are loaded and spawn area is clear
  const viewW = Math.ceil(window.innerWidth / TILE_PX);
  const viewH = Math.ceil(window.innerHeight / TILE_PX);
  world.ensureChunksLoaded(playerState.x, playerState.y, viewW, viewH);
  world.clearSpawnArea(playerState.x, playerState.y);
}

function gameLoop(timestamp) {
  if (lastTime === 0) lastTime = timestamp;
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  accumulator += Math.min(dt, 0.1);

  if (state === 'playing') {
    while (accumulator >= TICK_RATE) {
      gameTime += TICK_RATE;
      player.update(playerState, TICK_RATE, gameTime);
      input.endFrame();
      accumulator -= TICK_RATE;

      if (playerState.dead) {
        state = 'gameover';
        break;
      }
    }

    // Periodic item decay check
    if (gameTime - lastDecayCheck > DECAY_CHECK_INTERVAL) {
      world.decayItems(gameTime);
      lastDecayCheck = gameTime;
    }

    // Ensure chunks around player are loaded
    const viewW = Math.ceil(window.innerWidth / TILE_PX);
    const viewH = Math.ceil(window.innerHeight / TILE_PX);
    world.ensureChunksLoaded(playerState.x, playerState.y, viewW, viewH);

  } else if (state === 'gameover') {
    // Check for restart
    if (input.justPressed('Space')) {
      startGame();
    }
    input.endFrame();
  }

  // Render
  renderer.render(playerState, gameTime);

  if (state === 'gameover') {
    drawGameOver();
  }

  requestAnimationFrame(gameLoop);
}

function drawGameOver() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#e04040';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 40);

  const cause = playerState.hunger <= 0 ? 'Starved' : 'Froze';
  ctx.fillStyle = '#ccc';
  ctx.font = '24px monospace';
  ctx.fillText(`${cause} at latitude ${playerState.y}`, canvas.width / 2, canvas.height / 2 + 10);

  ctx.fillStyle = '#8cf';
  ctx.font = '20px monospace';
  ctx.fillText(`Furthest North: ${playerState.maxY}`, canvas.width / 2, canvas.height / 2 + 50);

  ctx.fillStyle = '#888';
  ctx.font = '16px monospace';
  ctx.fillText('Press SPACE to restart', canvas.width / 2, canvas.height / 2 + 90);
}

init();
