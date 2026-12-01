// Sunnyplot Garden — mouse and keyboard input.
// One clear job: turn clicks and keys into world actions, and track the pointer.
import {
  BEDS, CROPS, END_DAY_RECT, MUTE_RECT, PLOTS_PER_BED, SELL_RECT,
  TOOL_LABELS, TOOLS, plotRect, seedBuyRect, seedRowRect, toolRect,
} from './config.js';
import { applyTool, buySeed, sellAll, endDay } from './world.js';
import { sounds, toggleMute } from './audio.js';

function inside(point, rect) {
  return point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h;
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function plotAt(point) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const rect = plotRect(bed, col);
      if (inside(point, rect)) return { bed, col };
    }
  }
  return null;
}

export function createInput(world, canvas, hooks) {
  const input = { mouse: { x: -1, y: -1 }, hoverPlot: null };

  function click(point) {
    if (hooks.isPlaying && !hooks.isPlaying()) return;
    if (inside(point, MUTE_RECT)) {
      toggleMute();
      world.message = 'Sound off. Click the speaker again to turn it back on.';
      return;
    }
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(point, toolRect(i))) {
        world.tool = TOOLS[i];
        sounds.click();
        world.message = `${TOOL_LABELS[TOOLS[i]]} tool ready — click a garden bed.`;
        return;
      }
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(point, seedBuyRect(i))) {
        if (buySeed(world, CROPS[i].id)) sounds.coin();
        else sounds.error();
        return;
      }
      if (inside(point, seedRowRect(i))) {
        world.selectedCrop = CROPS[i].id;
        world.tool = 'plant';
        sounds.click();
        world.message = `${CROPS[i].name} seeds selected — click an empty plot to plant.`;
        return;
      }
    }
    if (inside(point, SELL_RECT)) {
      if (sellAll(world)) sounds.coin();
      else sounds.error();
      return;
    }
    if (inside(point, END_DAY_RECT)) {
      endDay(world);
      sounds.day();
      if (hooks.onEndDay) hooks.onEndDay();
      return;
    }
    const at = plotAt(point);
    if (at) {
      const plot = world.plots[at.bed * PLOTS_PER_BED + at.col];
      const before = world.message;
      if (applyTool(world, plot)) {
        if (world.tool === 'plant') sounds.plant();
        else if (world.tool === 'water') sounds.water();
        else if (world.tool === 'harvest') sounds.harvest();
        else sounds.click();
      } else if (world.message === before) {
        sounds.error();
      } else {
        sounds.error();
      }
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    input.mouse = canvasPoint(event, canvas);
    input.hoverPlot = plotAt(input.mouse);
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouse = { x: -1, y: -1 };
    input.hoverPlot = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    click(canvasPoint(event, canvas));
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (hooks.isPlaying && !hooks.isPlaying()) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= String(CROPS.length)) {
      const crop = CROPS[Number(key) - 1];
      world.selectedCrop = crop.id;
      world.tool = 'plant';
      world.message = `${crop.name} seeds selected — click an empty plot to plant.`;
      sounds.click();
    } else if (key === 'q') { world.tool = 'plant'; sounds.click(); }
    else if (key === 'w') { world.tool = 'water'; sounds.click(); }
    else if (key === 'e') { world.tool = 'harvest'; sounds.click(); }
    else if (key === 'r') { world.tool = 'clear'; sounds.click(); }
    else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      endDay(world);
      sounds.day();
      if (hooks.onEndDay) hooks.onEndDay();
    } else if (key === 'm') {
      toggleMute();
    } else if (key === 'h') {
      if (hooks.onHelp) hooks.onHelp();
    } else if (key === 'escape') {
      if (hooks.onEscape) hooks.onEscape();
    }
  });

  return input;
}
