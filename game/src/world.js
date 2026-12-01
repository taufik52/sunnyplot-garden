// Sunnyplot Garden — the garden's rules: planting, watering, growth, harvest,
// seasons, weather, coins and days. No drawing, no input: pure state in, state out.
import {
  BEDS, CROPS, MAX_ENERGY, PLOTS_PER_BED, SEASONS, SEASON_DAYS,
  START_COINS, START_SEEDS, WEATHERS,
} from './config.js';
import { makeRandom } from './random.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  return SEASONS[Math.floor(((day - 1) % (SEASON_DAYS * 4)) / SEASON_DAYS)];
}

export function seasonDayOf(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Growth multiplier for a crop on a given day: favourite season thrives, winter slows all but moonberry. */
export function growthFactor(crop, day) {
  const season = seasonOf(day);
  if (season === 'Winter') return crop.id === 'moonberry' ? 1 : 0.5;
  if (crop.season === season) return 1.5;
  return 1;
}

export function stageOf(plot) {
  if (!plot.crop) return 'empty';
  if (plot.progress >= 1) return 'ready';
  if (plot.progress >= 0.75) return 'mature';
  if (plot.progress >= 0.45) return 'growing';
  if (plot.progress >= 0.2) return 'sprout';
  return 'seed';
}

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const plots = [];
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      plots.push({ bed, col, crop: null, progress: 0, watered: false });
    }
  }
  return {
    seed,
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    energy: MAX_ENERGY,
    score: 0,
    earned: 0,
    harvested: 0,
    sold: 0,
    seeds: { ...START_SEEDS },
    basket: { carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0, moonberry: 0 },
    plots,
    selectedCrop: 'carrot',
    tool: 'water',
    message: 'Welcome to Sunnyplot! Plant a seed, water it, and watch it grow.',
    festivalToday: false,
    random,
  };
}

function spendEnergy(world, amount) {
  if (world.energy < amount) {
    world.message = 'Out of energy — end the day to rest.';
    return false;
  }
  world.energy -= amount;
  return true;
}

export function plantPlot(world, plot) {
  const crop = cropById(world.selectedCrop);
  if (!crop) return false;
  if (plot.crop) {
    world.message = 'That plot is already planted.';
    return false;
  }
  if ((world.seeds[crop.id] ?? 0) < 1) {
    world.message = `No ${crop.name} seeds left — buy more below.`;
    return false;
  }
  if (!spendEnergy(world, 1)) return false;
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.watered = false;
  world.message = `Planted ${crop.name}. Water it so it grows!`;
  return true;
}

export function waterPlot(world, plot) {
  if (!plot.crop) {
    world.message = 'Nothing planted here to water.';
    return false;
  }
  if (plot.watered) {
    world.message = 'Already watered today.';
    return false;
  }
  if (!spendEnergy(world, 1)) return false;
  plot.watered = true;
  world.message = 'Splish! The soil is dark and happy.';
  return true;
}

export function harvestPlot(world, plot) {
  if (!plot.crop) {
    world.message = 'Nothing to harvest here.';
    return false;
  }
  if (plot.progress < 1) {
    world.message = `${cropById(plot.crop).name} is not ripe yet — let it grow.`;
    return false;
  }
  if (!spendEnergy(world, 1)) return false;
  const crop = cropById(plot.crop);
  world.basket[crop.id] += crop.yield;
  world.harvested += crop.yield;
  world.score += 2 * crop.yield;
  plot.crop = null;
  plot.progress = 0;
  plot.watered = false;
  world.message = `Harvested ${crop.yield} ${crop.name}${crop.yield > 1 ? 's' : ''}! Sell them in the basket.`;
  return true;
}

export function clearPlot(world, plot) {
  if (!plot.crop) {
    world.message = 'This plot is already empty.';
    return false;
  }
  if (!spendEnergy(world, 1)) return false;
  const name = cropById(plot.crop).name;
  plot.crop = null;
  plot.progress = 0;
  plot.watered = false;
  world.message = `Cleared the ${name}.`;
  return true;
}

export function applyTool(world, plot) {
  if (world.tool === 'plant') return plantPlot(world, plot);
  if (world.tool === 'water') return waterPlot(world, plot);
  if (world.tool === 'harvest') return harvestPlot(world, plot);
  if (world.tool === 'clear') return clearPlot(world, plot);
  return false;
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (world.coins < crop.seed) {
    world.message = `Not enough coins for ${crop.name} seeds (${crop.seed}c).`;
    return false;
  }
  world.coins -= crop.seed;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  world.selectedCrop = cropId;
  world.tool = 'plant';
  world.message = `Bought 1 ${crop.name} seed for ${crop.seed} coins.`;
  return true;
}

export function basketValue(world) {
  return CROPS.reduce((sum, c) => sum + (world.basket[c.id] ?? 0) * c.sell, 0);
}

export function sellAll(world) {
  const value = basketValue(world);
  if (value <= 0) {
    world.message = 'The basket is empty — harvest something first.';
    return false;
  }
  const count = CROPS.reduce((sum, c) => sum + (world.basket[c.id] ?? 0), 0);
  world.coins += value;
  world.earned += value;
  world.score += value;
  world.sold += count;
  for (const c of CROPS) world.basket[c.id] = 0;
  world.message = `Sold ${count} crops for ${value} coins!`;
  return true;
}

function rollWeather(world) {
  const r = world.random();
  world.weather = r < 0.6 ? 'sunny' : r < 0.85 ? 'cloudy' : 'rainy';
  if (world.weather === 'rainy') {
    for (const plot of world.plots) if (plot.crop) plot.watered = true;
  }
}

/** Advance one day: crops grow, rain waters, energy returns, festival every 28 days. */
export function endDay(world) {
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    const gain = (plot.watered ? 1 : 0.25) * growthFactor(crop, world.day);
    plot.progress = Math.min(1, plot.progress + gain / crop.days);
    plot.watered = false;
  }
  world.day += 1;
  world.energy = MAX_ENERGY;
  rollWeather(world);
  world.festivalToday = world.day % 28 === 1 && world.day > 1;
  if (world.festivalToday) {
    const bonus = 10 + Math.floor(world.random() * 10);
    world.coins += bonus;
    world.earned += bonus;
    world.score += bonus;
    world.message = `Harvest Festival! The village gifts you ${bonus} coins.`;
  } else if (world.weather === 'rainy') {
    world.message = `Day ${world.day} — rain waters every bed for free!`;
  } else {
    world.message = `Day ${world.day} — ${seasonOf(world.day)}, ${world.weather}. A fresh morning in the garden.`;
  }
  return world;
}

export function readyCount(world) {
  return world.plots.filter((p) => p.crop && p.progress >= 1).length;
}

export function plantedCount(world) {
  return world.plots.filter((p) => p.crop).length;
}
