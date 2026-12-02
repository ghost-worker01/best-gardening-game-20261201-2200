// shots.js — the four screenshot scenes behind ?shot=spring|summer|autumn|winter.
// Each scene plays the real rules forward from a fresh world for a fixed number of
// days, steered by a simple autopilot (harvest what's ripe, clear weeds, plant the
// season's best seeds, water every dry bed, buy seeds when rich), so the frame is
// what a real game looks like after that many days — and the same seed always
// gives the same frame. The last day is left un-harvested on purpose so ripe crops
// glow READY in the shot, and the watering can is left in hand over a bed.
import { GARDEN, plotRect, seasonOf } from './config.js';
import { CROPS, cropById } from './crops.js';
import {
  createWorld, resetWorld, endDay, plantSeed, waterPlot, harvestPlot, hoePlot,
  buySeed, refillCan, selectSeed, selectTool, isReady, counts,
} from './world.js';

const SHOT_DAYS = { spring: 3, summer: 10, autumn: 17, winter: 24 };

/** The day's work, in the order a careful gardener does it. */
function workOneDay(world) {
  // 1. Harvest everything ripe (basket).
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world, i)) harvestPlot(world, i);
  }
  // 2. Pull weeds.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].weed) hoePlot(world, i);
  }
  // 3. Plant the season's favourites in empty beds.
  const s = seasonOf(world.day);
  const favourites = CROPS.filter((c) => c.season === s);
  const others = CROPS.filter((c) => c.season !== s);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop || plot.weed) continue;
    const pick = favourites.find((c) => (world.seeds[c.id] ?? 0) > 0)
      ?? others.find((c) => (world.seeds[c.id] ?? 0) > 0);
    if (!pick) break;
    selectSeed(world, pick.id);
    plantSeed(world, i);
  }
  // 4. Buy seeds when the purse allows, favouring this season's crops.
  for (const crop of [...favourites, ...others]) {
    while (world.coins >= crop.seedPrice + 10 && (world.seeds[crop.id] ?? 0) < 4) {
      if (!buySeed(world, crop.id)) break;
    }
  }
  // 5. Water every bed that needs it.
  refillCan(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop) continue;
    if (plot.moisture < 60) {
      if (world.canWater < 20) refillCan(world);
      waterPlot(world, i);
    }
  }
}

/** Play `days` of garden work, then present the garden for its portrait:
 * fresh seeds in a few beds (so every growth stage shows), ripe crops left
 * glowing, the can in hand over a bed with water in it. */
function stageSeason(world, days) {
  resetWorld(world);
  for (let d = 1; d <= days; d += 1) {
    workOneDay(world);
    endDay(world);
    if (world.over) break;
  }
  // Presentation pass: a few fresh seeds so stage 0 shows beside older crops.
  const s = seasonOf(world.day);
  const fresh = CROPS.filter((c) => c.season === s);
  let planted = 0;
  for (let i = 0; i < world.plots.length && planted < 3; i += 1) {
    const plot = world.plots[i];
    if (plot.crop || plot.weed) continue;
    const crop = fresh[planted % fresh.length];
    if ((world.seeds[crop.id] ?? 0) <= 0) buySeed(world, crop.id);
    selectSeed(world, crop.id);
    if (plantSeed(world, i)) planted += 1;
  }
  // Water the fresh seeds and any dry bed, then hold the can over a ripe bed.
  refillCan(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && plot.moisture < 60) {
      if (world.canWater < 20) break;
      waterPlot(world, i);
    }
  }
  selectTool(world, 'can');
  world.canWater = 60;
  return world;
}

/**
 * Set `world` to the named scene and return the mouse position the shot wants:
 * the watering can hovering over a ripe bed, droplets falling.
 */
export function stageShot(name, world, ui) {
  const days = SHOT_DAYS[name] ?? SHOT_DAYS.spring;
  stageSeason(world, days);
  // Point the can at a ripe bed if there is one, else at a growing one.
  const c = counts(world);
  let target = -1;
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world, i)) { target = i; break; }
  }
  if (target < 0) {
    for (let i = 0; i < world.plots.length; i += 1) {
      if (world.plots[i].crop) { target = i; break; }
    }
  }
  if (target < 0) target = 0;
  const row = Math.floor(target / GARDEN.cols);
  const col = target % GARDEN.cols;
  const r = plotRect(col, row);
  ui.mouse.x = r.x + r.w / 2;
  ui.mouse.y = r.y + r.h / 2;
  ui.mouse.inside = true;
  const crop = world.plots[target].crop ? cropById(world.plots[target].crop) : null;
  world.message = crop
    ? `${crop.name} is ripe — harvest it with the basket (E), or water a thirsty bed!`
    : 'A fresh bed, ready for seeds. Pick a seed, then click a bed to plant.';
  world.messageKind = 'good';
  void c;
  return { screen: 'play', days, ready: c.ready, planted: c.planted };
}

export { createWorld };
