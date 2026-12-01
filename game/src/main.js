// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// title, play, paused and day-summary screens.
//
// ?seed=N fixes the weather and weed pattern. ?shot=cover|water|harvest|season
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, STEP, TOOLS, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_SEASON } from './world.js';
import { ACTION_CLOSE, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_TOOL_CYCLE, ACTION_USE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const CURSOR_MOVE_DELAY = 0.16;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** Which plot, if any, sits under canvas point (x, y). */
function plotAtPoint(x, y) {
  const { GARDEN_X, GARDEN_Y, PLOT, PLOT_GAP, BED_GAP } = window.__plotLayout;
  for (let bed = 0; bed < 4; bed += 1) {
    for (let plot = 0; plot < 6; plot += 1) {
      const px = GARDEN_X + plot * (PLOT + PLOT_GAP);
      const py = GARDEN_Y + bed * (PLOT + BED_GAP);
      if (x >= px && x < px + PLOT && y >= py && y < py + PLOT) return { bed, plot };
    }
  }
  return null;
}

function runShot(name) {
  const scene = stageShot(name, world);
  const view = {
    tool: 'can',
    seed: 'sunberry',
    cursor: scene.cursor,
    watering: scene.watering,
    goal: world.seasonGoal(),
    best: 0,
  };
  let painted = 0;
  function paint() {
    // Fresh droplets on every paint, so the watering frame shows the can at work.
    if (scene.watering) {
      renderer.splash(268 + scene.cursor.plot * 110, 118 + scene.cursor.bed * 122);
    }
    renderer.draw(world.state, scene.screen, view, STEP);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let tool = 'can';
  let seed = 'sunberry';
  let cursor = { bed: 1, plot: 2 };
  let watering = false;
  let moveTimer = 0;
  let view = { tool, seed, cursor, watering, goal: world.seasonGoal(), best, endDayButton: null, toolButtons: [], seedButtons: [] };
  // A read-only hook for automated play-tests (and curious players in devtools).
  window.__sunpatch = { state: world.state, screen: () => screen, tool: () => tool, seed: () => seed };

  function announce(message) {
    status.textContent = message;
  }

  function refreshView() {
    view = { ...view, tool, seed, cursor, watering, goal: world.seasonGoal(), best };
  }

  function useTool() {
    const cell = world.plotAt(cursor.bed, cursor.plot);
    if (!cell) return;
    if (tool === 'can') {
      if (world.water(cursor.bed, cursor.plot)) {
        audio.water();
        watering = true;
        window.setTimeout(() => { watering = false; }, 350);
        const pos = { x: 268 + cursor.plot * 110, y: 118 + cursor.bed * 122 };
        renderer.splash(pos.x, pos.y);
      } else audio.error();
    } else if (tool === 'seeds') {
      if (world.plant(cursor.bed, cursor.plot, seed)) audio.plant();
      else audio.error();
    } else if (tool === 'harvest') {
      const earned = world.harvest(cursor.bed, cursor.plot);
      if (earned > 0) { audio.harvest(); audio.coin(); if (world.state.earned > best) { best = world.state.earned; saveBest(best); } }
      else audio.error();
    } else if (tool === 'shovel') {
      if (world.clearWeed(cursor.bed, cursor.plot)) audio.weed();
      else audio.error();
    }
  }

  function endDay() {
    const events = world.endDay();
    audio.day();
    if (events & EVENT_SEASON) announce(`${world.seasonName()} begins.`);
    if (events & EVENT_GOAL) announce('Season goal reached! A star for your garden.');
    screen = SCREEN_SUMMARY;
  }

  function startGame() {
    audio.unlock();
    audio.startMusic();
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest ripe crops.');
  }

  function handleClick(point) {
    if (!point) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_SUMMARY) {
      if (screen === SCREEN_TITLE) startGame();
      else screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    if (view.endDayButton && point.x >= view.endDayButton.x && point.x < view.endDayButton.x + view.endDayButton.w
      && point.y >= view.endDayButton.y && point.y < view.endDayButton.y + view.endDayButton.h) {
      endDay();
      return;
    }
    for (const button of view.toolButtons) {
      if (point.x >= button.x && point.x < button.x + button.w && point.y >= button.y && point.y < button.y + button.h) {
        tool = button.id;
        return;
      }
    }
    for (const button of view.seedButtons) {
      if (point.x >= button.x && point.x < button.x + button.w && point.y >= button.y && point.y < button.y + button.h) {
        seed = button.id;
        tool = 'seeds';
        return;
      }
    }
    const plot = plotAtPoint(point.x, point.y);
    if (plot) {
      cursor = plot;
      useTool();
    }
  }

  function handleKey(key) {
    if (!key) return;
    const crop = CROPS.find((c) => c.key === key);
    if (crop) {
      seed = crop.id;
      tool = 'seeds';
      return;
    }
    const toolByKey = TOOLS.find((t) => t.key.toLowerCase() === key);
    if (toolByKey) {
      tool = toolByKey.id;
      return;
    }
    if (key === 'b') world.buySeed(seed);
    // Space is handled through ACTION_END_DAY above, never here, so one press
    // ends exactly one day instead of ending it and dismissing the summary.
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
    }
    if (actions & ACTION_TOOL_CYCLE && screen === SCREEN_PLAY) {
      const index = TOOLS.findIndex((t) => t.id === tool);
      tool = TOOLS[(index + 1) % TOOLS.length].id;
    }
    if (actions & ACTION_END_DAY) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_SUMMARY || screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) endDay();
    }
    if (actions & ACTION_USE && screen === SCREEN_PLAY) useTool();
    if (actions & ACTION_CLOSE && screen === SCREEN_SUMMARY) screen = SCREEN_PLAY;
    handleKey(input.takeKey());
    handleClick(input.takeClick());
  }

  function moveCursor(dt) {
    const { dx, dy } = input.direction();
    if (dx === 0 && dy === 0) {
      moveTimer = 0;
      return;
    }
    moveTimer -= dt;
    if (moveTimer > 0) return;
    moveTimer = CURSOR_MOVE_DELAY;
    cursor = {
      bed: Math.min(3, Math.max(0, cursor.bed + dy)),
      plot: Math.min(5, Math.max(0, cursor.plot + dx)),
    };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const mouse = input.mouse();
    if (mouse.inside) {
      const plot = plotAtPoint(mouse.x, mouse.y);
      if (plot) cursor = plot;
    }
    if (screen === SCREEN_PLAY) moveCursor(STEP);
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    refreshView();
    renderer.draw(world.state, screen, view, STEP);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// The renderer's plot geometry, shared with the click handler above.
window.__plotLayout = { GARDEN_X: 268, GARDEN_Y: 118, PLOT: 96, PLOT_GAP: 14, BED_GAP: 26 };

if (shot) runShot(shot);
else runGame();
