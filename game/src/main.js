// Sunnyplot Garden — boot, game loop and screens.
// One clear job: own the canvas, the frame loop, the title/help screens, and
// the ?shot= scenes the screenshots are taken from.
import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const shotSeed = Number(params.get('seed') || '1') || 1;

let world;
let screen = 'title';
if (shotKind) {
  world = buildShotWorld(shotKind, shotSeed);
  screen = 'play';
} else {
  world = createWorld(1);
}

const input = createInput(world, canvas, {
  isPlaying() { return screen === 'play'; },
  onHelp() {
    screen = screen === 'help' ? 'play' : 'help';
  },
  onEscape() {
    screen = screen === 'help' ? 'play' : screen;
  },
  onEndDay() {
    // A new day begins: the message already says so.
  },
});

function startGame() {
  if (screen === 'title') {
    screen = 'play';
    statusEl.textContent = 'Sunnyplot Garden: plant seeds, water them, harvest and sell.';
  }
}

canvas.addEventListener('pointerdown', () => {
  if (screen === 'title') startGame();
});
window.addEventListener('keydown', (event) => {
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    startGame();
  }
});

function frame(time) {
  draw(ctx, world, input, screen, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The playtest hook: the live game, for automated checks.
window.Sunnyplot = {
  world() {
    return {
      day: world.day,
      coins: world.coins,
      energy: world.energy,
      score: world.score,
      screen,
      planted: world.plots.filter((p) => p.crop).length,
      ready: world.plots.filter((p) => p.crop && p.progress >= 1).length,
      basket: { ...world.basket },
      seeds: { ...world.seeds },
    };
  },
  start: startGame,
};

if (shotKind) {
  // Screenshots wait on this flag; the scene is fully drawn by the first frame.
  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
}
