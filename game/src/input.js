// input.js — mouse and keyboard for Kebun Empat Musim. Clicks hit-test the beds,
// the seed rows, the tool belt and the two big buttons; keys mirror every click so
// the game is fully playable from the keyboard alone.
import { plotAt, PANEL, TOOLS } from './config.js';
import { CROPS } from './crops.js';
import {
  useOnPlot, endDay, buySeed, refillCan, selectTool, selectSeed,
} from './world.js';

function inBox(x, y, b) {
  return b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
}

export function attachInput(canvas, world, ui, sounds) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  function act(ok, kind) {
    if (ok) {
      if (kind === 'plant') sounds.plant();
      else if (kind === 'water') sounds.water();
      else if (kind === 'harvest') { sounds.harvest(); sounds.coin(); }
      else sounds.click();
    } else sounds.error();
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    ui.mouse.x = p.x;
    ui.mouse.y = p.y;
    ui.mouse.inside = p.x >= 0 && p.x < 1280 && p.y >= 0 && p.y < 720;
  });
  canvas.addEventListener('mouseleave', () => { ui.mouse.inside = false; });

  canvas.addEventListener('click', (event) => {
    sounds.ensure();
    if (world.over) return;
    const p = toLogical(event);
    ui.mouse.x = p.x;
    ui.mouse.y = p.y;
    // Seed rows (buy button first, then select).
    for (const row of ui.seedRows ?? []) {
      if (inBox(p.x, p.y, { x: row.buyX, y: row.buyY, w: row.buyW, h: row.buyH })) {
        act(buySeed(world, row.id), 'click');
        return;
      }
      if (inBox(p.x, p.y, row)) {
        selectSeed(world, row.id);
        sounds.click();
        return;
      }
    }
    // Tool belt.
    for (const b of ui.toolBtns ?? []) {
      if (inBox(p.x, p.y, b)) {
        selectTool(world, b.id);
        sounds.click();
        return;
      }
    }
    // Buttons.
    if (inBox(p.x, p.y, ui.pondBtn)) { act(refillCan(world), 'water'); return; }
    if (inBox(p.x, p.y, ui.endDayBtn)) {
      if (endDay(world)) sounds.day();
      return;
    }
    // Beds.
    const idx = plotAt(p.x, p.y);
    if (idx >= 0) {
      const before = world.tool;
      const ok = useOnPlot(world, idx);
      act(ok, before === 'can' ? 'water' : before === 'basket' ? 'harvest' : before === 'hoe' ? 'click' : 'plant');
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'h') { ui.showHelp = !ui.showHelp; return; }
    if (key === 'm') {
      const muted = sounds.toggleMute();
      world.message = muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.';
      return;
    }
    if (key === 'r' && world.over) {
      window.location.reload();
      return;
    }
    if (ui.showHelp || world.over) return;
    sounds.ensure();
    if (key === ' ') { event.preventDefault(); if (endDay(world)) sounds.day(); return; }
    if (key === 'q') { selectTool(world, 'hoe'); sounds.click(); return; }
    if (key === 'w') { selectTool(world, 'can'); sounds.click(); return; }
    if (key === 'e') { selectTool(world, 'basket'); sounds.click(); return; }
    if (key === 'p') { act(refillCan(world), 'water'); return; }
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= CROPS.length) {
      selectSeed(world, CROPS[num - 1].id);
      sounds.click();
    }
  });
}
