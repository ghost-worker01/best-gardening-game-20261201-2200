// world.js — the garden's state and rules. No DOM, no drawing: pure logic so the
// screenshot autopilot, the tests and the live game all play the same rules.
//
// A plot holds one crop (or nothing), a growth fraction, soil moisture and a weed flag.
// Moisture carries between days: a crop only grows while its soil is damp, so watering
// yesterday still matters tomorrow. Rain waters everything for free.
import {
  CAN_MAX, CAN_USE, WATER_GAIN, GROW_MOISTURE_MIN, START_COINS, TOTAL_DAYS,
  GARDEN, seasonOf,
} from './config.js';
import { CROPS, cropById, growthPerDay, sellPrice, stageOf } from './crops.js';
import { Rng } from './random.js';

export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;
export const START_SEEDS = { carrot: 4, strawberry: 2, tomato: 2, corn: 1, pumpkin: 1, cabbage: 2 };

export function createWorld(seed = 20261201) {
  const rng = new Rng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, growth: 0, moisture: 55, weed: false });
  }
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    totalEarned: 0,
    harvestedTotal: 0,
    canWater: CAN_MAX,
    tool: 'can',
    selectedSeed: 'carrot',
    plots,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    earnedByCrop: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    weather: 'sunny',
    weatherStreak: 0,
    message: 'Welcome to your garden! Plant seeds, water them, harvest, and earn coins.',
    messageKind: 'info',
    over: false,
    rating: '',
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0, daysPlayed: 0 },
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function setMessage(world, text, kind = 'info') {
  world.message = text;
  world.messageKind = kind;
}

export function season(world) {
  return seasonOf(world.day);
}

export function plotCrop(world, index) {
  const plot = world.plots[index];
  return plot.crop ? cropById(plot.crop) : null;
}

export function plotStage(world, index) {
  const plot = world.plots[index];
  if (!plot.crop) return -1;
  return stageOf(plot.growth);
}

export function isReady(world, index) {
  const plot = world.plots[index];
  return !!plot.crop && plot.growth >= 1;
}

/** Plant the selected seed in an empty, weed-free plot. */
export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (plot.crop) { setMessage(world, 'That bed already has a crop growing.', 'warn'); return false; }
  if (plot.weed) { setMessage(world, 'Clear the weeds with the hoe (Q) first.', 'warn'); return false; }
  const id = world.selectedSeed;
  if ((world.seeds[id] ?? 0) <= 0) {
    setMessage(world, `No ${cropById(id).name} seeds left — buy more in the shop (click +).`, 'warn');
    return false;
  }
  world.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  world.stats.planted += 1;
  const crop = cropById(id);
  setMessage(world, `Planted ${crop.name} (${crop.nameId}). Keep its soil damp so it grows!`, 'good');
  return true;
}

/** Water a plot: +50 moisture, costs 20 from the can. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (world.canWater < CAN_USE) {
    setMessage(world, 'The can is empty — refill it at the pond (P).', 'warn');
    return false;
  }
  world.canWater -= CAN_USE;
  plot.moisture = Math.min(100, plot.moisture + WATER_GAIN);
  world.stats.watered += 1;
  setMessage(world, 'Splish! Soil watered. Damp soil grows crops overnight.', 'good');
  return true;
}

/** Harvest a ready crop: coins in, harvest counted, bed freed. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (!isReady(world, index)) {
    if (!plot.crop) { setMessage(world, 'Nothing to harvest here — plant a seed first.', 'warn'); return false; }
    setMessage(world, `${cropById(plot.crop).name} is not ripe yet. Water it and wait a day.`, 'warn');
    return false;
  }
  const crop = cropById(plot.crop);
  const price = sellPrice(crop, season(world));
  const bonus = crop.season === season(world) ? ' (in-season bonus!)' : '';
  world.coins += price;
  world.totalEarned += price;
  world.harvest[crop.id] += 1;
  world.earnedByCrop[crop.id] += price;
  world.harvestedTotal += 1;
  world.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  setMessage(world, `Harvested ${crop.name} for ${price} coins${bonus}`, 'good');
  return true;
}

/** Hoe a plot: pulls the weeds out. */
export function hoePlot(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (!plot.weed) { setMessage(world, 'No weeds here. The hoe is for weedy beds.', 'info'); return false; }
  plot.weed = false;
  world.stats.weeded += 1;
  setMessage(world, 'Weeds pulled. This bed can grow again.', 'good');
  return true;
}

/** Use the current tool (or the selected seed) on a plot. */
export function useOnPlot(world, index) {
  if (world.tool === 'can') return waterPlot(world, index);
  if (world.tool === 'hoe') return hoePlot(world, index);
  if (world.tool === 'basket') return harvestPlot(world, index);
  return plantSeed(world, index); // tool is a seed id
}

/** Refill the watering can at the pond. Free, instant, always available. */
export function refillCan(world) {
  if (world.over) return false;
  if (world.canWater >= CAN_MAX) { setMessage(world, 'The can is already full.', 'info'); return false; }
  world.canWater = CAN_MAX;
  setMessage(world, 'Can refilled at the pond. Five good waterings in it.', 'good');
  return true;
}

/** Buy one seed of a crop with coins. */
export function buySeed(world, id) {
  const crop = cropById(id);
  if (world.over) return false;
  if (world.coins < crop.seedPrice) {
    setMessage(world, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}). Harvest something first!`, 'warn');
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[id] += 1;
  setMessage(world, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`, 'good');
  return true;
}

export function selectTool(world, tool) {
  world.tool = tool;
  if (tool === 'can') setMessage(world, 'Watering can in hand. Click a bed to water it.', 'info');
  else if (tool === 'hoe') setMessage(world, 'Hoe in hand. Click a weedy bed to clear it.', 'info');
  else if (tool === 'basket') setMessage(world, 'Harvest basket in hand. Click a ripe crop to pick it.', 'info');
}

export function selectSeed(world, id) {
  world.selectedSeed = id;
  world.tool = id;
  const crop = cropById(id);
  setMessage(world, `${crop.name} seeds in hand. Click an empty bed to plant.`, 'info');
}

function rollWeather(world) {
  const r = world.rng.float();
  const next = r < 0.25 ? 'rainy' : r < 0.6 ? 'cloudy' : 'sunny';
  if (next === world.weather) world.weatherStreak += 1;
  else world.weatherStreak = 1;
  world.weather = next;
  return next;
}

function rateYear(world) {
  const e = world.totalEarned;
  if (e >= 600) return 'MASTER GARDENER';
  if (e >= 400) return 'GREEN THUMB';
  if (e >= 200) return 'SPROUT KEEPER';
  return 'SEEDLING';
}

/** End the day: crops grow on damp, weed-free soil, moisture dries, weeds may
 * sprout, weather rolls. Rain waters every bed for free. */
export function endDay(world) {
  if (world.over) return false;
  const s = season(world);
  for (const plot of world.plots) {
    if (plot.crop && !plot.weed && plot.moisture >= GROW_MOISTURE_MIN) {
      plot.growth = Math.min(1, plot.growth + growthPerDay(cropById(plot.crop), s));
    }
    if (world.weather === 'rainy') plot.moisture = 100;
    else plot.moisture = Math.max(0, plot.moisture - (world.weather === 'cloudy' ? 20 : 30));
  }
  // Weeds sprout on a random bed now and then.
  if (world.rng.chance(0.55)) {
    const index = world.rng.int(PLOT_COUNT);
    const plot = world.plots[index];
    if (!plot.crop && !plot.weed) plot.weed = true;
    else if (plot.crop && !plot.weed && world.rng.chance(0.4)) plot.weed = true;
  }
  world.stats.daysPlayed += 1;
  if (world.day >= TOTAL_DAYS) {
    world.over = true;
    world.rating = rateYear(world);
    setMessage(world, `Year complete! You earned ${world.totalEarned} coins — ${world.rating}. Press R to play again.`, 'good');
    return true;
  }
  world.day += 1;
  const weather = rollWeather(world);
  const names = { sunny: 'A sunny day ahead', cloudy: 'Clouds drift over the garden', rainy: 'Rain! Every bed is watered for free' };
  setMessage(world, `Day ${world.day} — ${names[weather]}.`, weather === 'rainy' ? 'good' : 'info');
  return true;
}

export function counts(world) {
  let planted = 0;
  let ready = 0;
  let weedy = 0;
  let dry = 0;
  for (const plot of world.plots) {
    if (plot.crop) planted += 1;
    if (plot.crop && plot.growth >= 1) ready += 1;
    if (plot.weed) weedy += 1;
    if (plot.moisture < GROW_MOISTURE_MIN) dry += 1;
  }
  return { planted, ready, weedy, dry };
}
