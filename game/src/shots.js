// Sunnyplot Garden — deterministic screenshot scenes behind ?shot=.
// One clear job: each scene plays the real rules forward from a fresh world for
// a fixed number of days, steered by a simple autopilot (plant in-season seeds,
// water everything, harvest what's ripe, sell at dusk), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { CROPS } from './config.js';
import {
  buySeed, createWorld, endDay, harvestPlot, plantPlot, sellAll,
  seasonOf, waterPlot,
} from './world.js';

/** One autopilot day: harvest ripe first, then plant, then water all, sell, end day. */
function autopilotDay(world) {
  for (const plot of world.plots) {
    if (plot.crop && plot.progress >= 1 && world.energy > 0) harvestPlot(world, plot);
  }
  const season = seasonOf(world.day);
  const order = [
    ...CROPS.filter((c) => c.season === season),
    ...CROPS.filter((c) => c.season !== season),
  ];
  // Plant at most 8 plots a day, so cohorts ripen on different days and the
  // garden shows several stages of growth at once.
  let plantedToday = 0;
  for (const plot of world.plots) {
    if (plot.crop || world.energy < 1 || plantedToday >= 8) continue;
    let planted = false;
    for (const crop of order) {
      if ((world.seeds[crop.id] ?? 0) < 1) continue;
      world.selectedCrop = crop.id;
      const before = world.seeds[crop.id];
      plantPlot(world, plot);
      if (world.seeds[crop.id] < before) { planted = true; plantedToday += 1; break; }
    }
    if (!planted) {
      // No seeds: buy the cheapest in-season seed we can afford.
      for (const crop of order) {
        if (world.coins >= crop.seed && world.energy >= 1) {
          buySeed(world, crop.id);
          plantPlot(world, plot);
          plantedToday += 1;
          break;
        }
      }
    }
  }
  for (const plot of world.plots) {
    if (plot.crop && !plot.watered && world.energy > 0) waterPlot(world, plot);
  }
  sellAll(world);
  endDay(world);
}

function simulate(world, days) {
  for (let i = 0; i < days; i += 1) autopilotDay(world);
  return world;
}

/** Morning tending without ending the day: plant a fresh cohort, water all. */
function tendMorning(world) {
  const season = seasonOf(world.day);
  const order = [
    ...CROPS.filter((c) => c.season === season),
    ...CROPS.filter((c) => c.season !== season),
  ];
  let plantedToday = 0;
  for (const plot of world.plots) {
    if (plot.crop || world.energy < 1 || plantedToday >= 8) continue;
    let planted = false;
    for (const crop of order) {
      if ((world.seeds[crop.id] ?? 0) < 1) continue;
      world.selectedCrop = crop.id;
      const before = world.seeds[crop.id];
      plantPlot(world, plot);
      if (world.seeds[crop.id] < before) { planted = true; plantedToday += 1; break; }
    }
    if (!planted) {
      for (const crop of order) {
        if (world.coins >= crop.seed && world.energy >= 1) {
          buySeed(world, crop.id);
          plantPlot(world, plot);
          plantedToday += 1;
          break;
        }
      }
    }
  }
  for (const plot of world.plots) {
    if (plot.crop && !plot.watered && world.energy > 0) waterPlot(world, plot);
  }
  // Keep a couple of seeds of each crop in the pouch, so the seed inventory
  // reads as a real stock, not an empty shelf.
  for (const crop of CROPS) {
    if ((world.seeds[crop.id] ?? 0) < 2 && world.coins >= crop.seed) buySeed(world, crop.id);
    if ((world.seeds[crop.id] ?? 0) < 2 && world.coins >= crop.seed) buySeed(world, crop.id);
  }
  return world;
}

/** Harvest up to n ripe plots into the basket (no selling: the basket should show). */
function harvestSome(world, n) {
  let done = 0;
  for (const plot of world.plots) {
    if (done >= n) break;
    if (plot.crop && plot.progress >= 1 && world.energy > 0) {
      harvestPlot(world, plot);
      done += 1;
    }
  }
  return done;
}

/** Build the world a screenshot shows. kind: start | play | cover | harvest. */
export function buildShotWorld(kind, seed = 1) {
  const world = createWorld(seed);
  if (kind === 'start') {
    // Day 1, spring: a few seeds in, some watered, can in hand.
    const picks = ['carrot', 'carrot', 'tomato', 'carrot', 'sunflower', 'tomato'];
    picks.forEach((cropId, i) => {
      const plot = world.plots[i * 3];
      world.selectedCrop = cropId;
      plantPlot(world, plot);
      if (i % 2 === 0) waterPlot(world, plot);
    });
    world.tool = 'water';
    // Restock the pouch so the seed inventory reads as a real stock.
    for (const crop of ['carrot', 'tomato', 'sunflower', 'pumpkin']) {
      const c = CROPS.find((x) => x.id === crop);
      if (world.coins >= c.seed) buySeed(world, crop);
    }
    world.tool = 'water';
    world.message = 'Day 1 — Spring. Plant a seed, water it, and watch it grow.';
    return world;
  }
  if (kind === 'play') {
    simulate(world, 9); // Day 10, summer: mixed stages, some ripe.
    harvestSome(world, 2);
    tendMorning(world);
    world.tool = 'water';
    world.message = 'Day 10 — Summer. Tomatoes and sunflowers love the sun!';
    return world;
  }
  if (kind === 'cover') {
    simulate(world, 12); // Day 13, summer: lush beds, sunflowers tall.
    harvestSome(world, 2);
    tendMorning(world);
    world.tool = 'water';
    world.message = 'Day 13 — Summer. The garden is in full bloom!';
    return world;
  }
  // harvest: Day 19, autumn: pumpkins and moonberries ripe, basket full.
  simulate(world, 18);
  harvestSome(world, 6);
  tendMorning(world);
  world.tool = 'harvest';
  world.message = 'Day 19 — Autumn. Pumpkins and moonberries are ready!';
  return world;
}
