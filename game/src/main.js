// main.js — boot and game loop for The Ember Drift.
// Fixed-step simulation (1/60 s) so the game plays the same on every
// machine, and screenshot staging is deterministic.
// URL params: ?seed=N (map seed), ?shot=start|play|harvest|end
// (staged autopilot scenes for screenshots — see src/shots.js).
// Screenshot staging can also inject window.__SEED__ / window.__SHOT__.

import { VIEW } from './config.js';
import { createWorld, update, startGame } from './world.js';
import { createInput, attachInput } from './input.js';
import { render } from './render.js';
import { initAudio, toggleMute, sfx } from './audio.js';
import { autopilotStep, shotCondition } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(window.__SEED__ ?? params.get('seed') ?? 7) || 7;
const shotKind = window.__SHOT__ ?? params.get('shot') ?? null;
const staging = !!shotKind;

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

let world = createWorld(seed);
const input = createInput();
attachInput(canvas, () => world, input);

let paused = false;
let frozen = false; // screenshot staging froze the frame
let lastTime = performance.now();
let acc = 0;
const STEP = 1 / 60;
let simTime = 0;
let stagingRestarts = 0;

// Sound cues: watch for transitions in the world state.
let prevScans = 0, prevHull = world.hull, prevWarned = false;
let prevScreen = world.screen, prevScan = null;
function cueSounds() {
  if (world.stats.scans > prevScans) sfx.scanDone();
  if (world.hull < prevHull) sfx.thud();
  if (world.flare.warned && !prevWarned) sfx.flareWarn();
  if (world.scan && !prevScan) sfx.scanStart();
  if (world.screen === 'victory' && prevScreen !== 'victory') sfx.jump();
  if (world.screen === 'gameover' && prevScreen !== 'gameover') sfx.gameOver();
  prevScans = world.stats.scans;
  prevHull = world.hull;
  prevWarned = world.flare.warned;
  prevScan = world.scan;
  prevScreen = world.screen;
}

function resetWorld() {
  world = createWorld(seed);
  prevScans = 0; prevHull = world.hull; prevWarned = false;
  prevScreen = world.screen; prevScan = null;
  simTime = 0;
}

// Dev hook: window.__debug() reports the live state (handy for tests).
window.__debug = () => ({
  screen: world.screen,
  time: Math.round(world.time * 10) / 10,
  cells: world.cells,
  scans: world.stats.scans,
  fuel: Math.round(world.fuel),
  hull: Math.round(world.hull),
  shield: world.shield,
  route: world.route,
  scan: world.scan ? Math.round(world.scan.progress * 100) / 100 : null,
  ship: { x: Math.round(world.ship.x), y: Math.round(world.ship.y) },
  log: world.log.slice(-2).map((e) => e.text),
});

if (staging && (shotKind === 'play' || shotKind === 'harvest' || shotKind === 'end')) {
  startGame(world);
}

window.addEventListener('pointerdown', initAudio, { once: true });
window.addEventListener('keydown', initAudio, { once: true });

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  // Pause / mute / restart keys.
  if (input.pausePressed) {
    input.pausePressed = false;
    if (world.screen === 'playing') paused = !paused;
  }
  if (input.mutePressed) {
    input.mutePressed = false;
    toggleMute();
  }
  if (input.startPressed) {
    input.startPressed = false;
    if (world.screen === 'title') {
      initAudio();
      startGame(world);
    } else if (world.screen === 'victory' || world.screen === 'gameover') {
      resetWorld();
      startGame(world);
    }
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (world.screen === 'victory' || world.screen === 'gameover') {
      resetWorld();
      startGame(world);
    }
  }

  if (!frozen && !paused) {
    acc += elapsed;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      if (staging && world.screen === 'playing') autopilotStep(world, input);
      update(world, input, STEP);
      simTime += STEP;
      acc -= STEP;
      steps++;
      cueSounds();
      // Staging: freeze the moment the scene is ready.
      if (staging && shotCondition(shotKind, world)) {
        frozen = true;
        window.__shotReady = true;
        break;
      }
      // Staging safety: a failed autopilot run restarts once or twice,
      // then settles for whatever the scene is.
      if (staging && world.screen === 'gameover' && stagingRestarts < 2) {
        stagingRestarts++;
        resetWorld();
        startGame(world);
        break;
      }
      if (staging && simTime > 620) {
        frozen = true;
        window.__shotReady = true;
        window.__shotTimeout = true;
        break;
      }
    }
    if (steps === 5) acc = 0;
  }

  const thrusting = input.keys.size > 0 || !!world.route;
  render(ctx, world, { time: now / 1000, thrusting, paused, input });

  if (staging && shotKind === 'start' && !window.__shotReady) {
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);
