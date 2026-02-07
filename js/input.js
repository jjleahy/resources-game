import { MOVE_INITIAL_DELAY, MOVE_REPEAT_RATE } from './constants.js';

const keysDown = new Set();
const keysJustPressed = new Set();
const keysProcessed = new Set();

// Hold-to-repeat state per key
const holdTimers = new Map();

export function init() {
  window.addEventListener('keydown', (e) => {
    // Prevent default for game keys to avoid scrolling etc.
    if (isGameKey(e.code)) e.preventDefault();

    keysDown.add(e.code);
    if (!keysProcessed.has(e.code)) {
      keysJustPressed.add(e.code);
      keysProcessed.add(e.code);
      holdTimers.set(e.code, { elapsed: 0, fired: false });
    }
  });

  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.code);
    keysProcessed.delete(e.code);
    holdTimers.delete(e.code);
  });
}

function isGameKey(code) {
  return [
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'Space', 'KeyE', 'KeyR', 'KeyF', 'KeyQ', 'KeyX', 'Enter',
    'ShiftLeft', 'ShiftRight',
  ].includes(code);
}

export function isDown(code) {
  return keysDown.has(code);
}

export function justPressed(code) {
  return keysJustPressed.has(code);
}

// Returns true on initial press and on hold-repeat intervals
export function movePress(code, dt) {
  if (keysJustPressed.has(code)) return true;

  const timer = holdTimers.get(code);
  if (!timer || !keysDown.has(code)) return false;

  timer.elapsed += dt;
  if (!timer.fired && timer.elapsed >= MOVE_INITIAL_DELAY) {
    timer.fired = true;
    timer.elapsed = 0;
    return true;
  }
  if (timer.fired && timer.elapsed >= MOVE_REPEAT_RATE) {
    timer.elapsed -= MOVE_REPEAT_RATE;
    return true;
  }
  return false;
}

export function endFrame() {
  keysJustPressed.clear();
}
