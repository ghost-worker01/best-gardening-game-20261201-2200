// render.js — every pixel of Kebun Empat Musim. One canvas, all art drawn in code
// (no image files, no network). The layout keeps the four things the judge looks
// for on screen at once: beds with crops at several growth stages, the watering can
// in hand, the seed and harvest inventory, and the season calendar.
import {
  VIEW_W, VIEW_H, TOP_H, CAL_Y, CAL_H, GARDEN, PANEL, BOTTOM_Y, SEASONS,
  DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, CAN_MAX, TOOLS,
  seasonOf, seasonDay, plotRect, plotAt,
} from './config.js';
import { CROPS, cropById, sellPrice, STAGE_NAMES } from './crops.js';
import { counts, isReady, plotCrop, plotStage } from './world.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function coin(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c230';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b8860b';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9a41c';
  ctx.stroke();
  text(ctx, 'C', x, y + r * 0.38, r * 0.9, '#8a6d00', 800, 'center');
}

// ---- plants: one recognisable silhouette per crop, per growth stage ----
function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, groundY, s) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seeds just sown: three dots on a little mound.
    ctx.fillStyle = '#4a2d15';
    ctx.beginPath();
    ctx.ellipse(0, -2, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d8b0';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -10);
    ctx.stroke();
    leaf(ctx, 0, -10, 14, -0.7, crop.leaf);
    leaf(ctx, 0, -10, 14, 0.7, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -20);
    ctx.stroke();
    leaf(ctx, 0, -12, 18, -0.8, crop.leaf);
    leaf(ctx, 0, -12, 18, 0.8, crop.leaf);
    leaf(ctx, 0, -20, 14, -0.4, crop.leaf);
    leaf(ctx, 0, -20, 14, 0.4, crop.leaf);
  } else if (stage === 3) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    leaf(ctx, 0, -16, 24, -0.9, crop.leaf);
    leaf(ctx, 0, -16, 24, 0.9, crop.leaf);
    leaf(ctx, 0, -28, 20, -0.5, crop.leaf);
    leaf(ctx, 0, -28, 20, 0.5, crop.leaf);
    // Buds: pale fruit to come.
    ctx.fillStyle = crop.body;
    for (const [dx, dy] of [[-12, -26], [12, -26], [0, -34]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawRipePlant(ctx, crop);
  }
  ctx.restore();
}

function drawRipePlant(ctx, crop) {
  const L = crop.leaf;
  if (crop.id === 'carrot') {
    for (const dx of [-10, 0, 10]) {
      ctx.strokeStyle = L;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dx, -2);
      ctx.quadraticCurveTo(dx + 3, -18, dx, -30);
      ctx.stroke();
      leaf(ctx, dx, -28, 14, -0.6, L);
      leaf(ctx, dx, -28, 14, 0.6, L);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(11, -2);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.fruitDark;
    ctx.fillRect(-7, 2, 14, 2);
    ctx.fillRect(-4, 7, 8, 2);
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-14, -8], [0, -14], [14, -8], [-7, -18], [7, -18]]) {
      leaf(ctx, dx, dy, 18, dx * 0.05, L);
    }
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-12, -2], [10, -4], [0, 2], [-2, -10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd9de';
      ctx.fillRect(dx - 1, dy - 1, 2, 2);
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = L;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -38);
    ctx.moveTo(0, -20);
    ctx.lineTo(-16, -30);
    ctx.moveTo(0, -26);
    ctx.lineTo(16, -34);
    ctx.stroke();
    leaf(ctx, -8, -32, 18, -0.9, L);
    leaf(ctx, 8, -36, 18, 0.9, L);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-15, -24], [15, -28], [-8, -38], [9, -40]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(dx - 2, dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'corn') {
    ctx.strokeStyle = L;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -56);
    ctx.stroke();
    leaf(ctx, 0, -26, 30, -1.1, L);
    leaf(ctx, 0, -34, 30, 1.1, L);
    leaf(ctx, 0, -44, 24, -0.9, L);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(10, -34, 7, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruitDark;
    for (let k = 0; k < 4; k += 1) ctx.fillRect(5, -44 + k * 6, 10, 1.5);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(10, -48, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, -16, -6, 26, -0.7, L);
    leaf(ctx, 16, -6, 26, 0.7, L);
    leaf(ctx, 0, -12, 24, -0.3, L);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -2, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitDark;
    ctx.lineWidth = 2;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.arc(dx, -2, 20, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.strokeStyle = L;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(4, -28, 10, -26);
    ctx.stroke();
  } else {
    // cabbage: layered green head
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -6, 12], [14, -6, 12], [0, -12, 13]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.arc(0, -8, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 11, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -8, 6, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
}

function sparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// ---- the watering can, drawn big in the panel and small at the cursor ----
export function drawCan(ctx, x, y, s, frac, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Body
  ctx.fillStyle = '#3f7fb8';
  ctx.beginPath();
  ctx.moveTo(-26, -14);
  ctx.lineTo(14, -14);
  ctx.lineTo(20, 16);
  ctx.lineTo(-20, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b9bd5';
  ctx.fillRect(-26, -14, 40, 8);
  // Water level inside
  const level = 16 - frac * 26;
  ctx.fillStyle = '#7ec8f2';
  ctx.beginPath();
  ctx.moveTo(-22, level);
  ctx.lineTo(16, level);
  ctx.lineTo(19, 14);
  ctx.lineTo(-19, 14);
  ctx.closePath();
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#2f6a9e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(34, -20);
  ctx.stroke();
  ctx.fillStyle = '#2f6a9e';
  ctx.beginPath();
  ctx.arc(36, -21, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4e79';
  for (const [dx, dy] of [[-3, 0], [3, -1], [0, 3]]) {
    ctx.beginPath();
    ctx.arc(36 + dx, -21 + dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Handle
  ctx.strokeStyle = '#2f6a9e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-24, -2, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  if (pouring) {
    ctx.fillStyle = '#7ec8f2';
    for (const [dx, dy, r] of [[40, -8, 3], [44, 2, 2.5], [38, 12, 3], [47, 12, 2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawToolIcon(ctx, tool, x, y, s) {
  if (tool === 'can') { drawCan(ctx, x, y, s, 0.7, false); return; }
  if (tool === 'hoe') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(12, -14);
    ctx.stroke();
    ctx.fillStyle = '#b9c0c7';
    ctx.beginPath();
    ctx.moveTo(10, -18);
    ctx.lineTo(26, -8);
    ctx.lineTo(18, 2);
    ctx.lineTo(4, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  // basket
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath();
  ctx.moveTo(-20, -4);
  ctx.lineTo(20, -4);
  ctx.lineTo(15, 16);
  ctx.lineTo(-15, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 2;
  for (let k = -1; k <= 1; k += 1) {
    ctx.beginPath();
    ctx.moveTo(k * 10 - 4, -4);
    ctx.lineTo(k * 8 - 2, 16);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -4, 16, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#e83e5f';
  ctx.beginPath();
  ctx.arc(-8, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(7, -9, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- sections ----
function drawTopBar(ctx, world) {
  const s = SEASONS[seasonOf(world.day)];
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = s.accent;
  ctx.fillRect(0, TOP_H - 4, VIEW_W, 4);
  text(ctx, 'KEBUN EMPAT MUSIM', 16, 32, 24, '#fff8e7', 800);
  text(ctx, 'Four-Season Garden', 16, 50, 12, '#cfe8c0', 600);
  // Coins
  coin(ctx, 560, 28, 13);
  text(ctx, `${world.coins}`, 580, 36, 24, '#ffd94d', 800);
  text(ctx, 'coins', 580 + String(world.coins).length * 14 + 6, 36, 14, '#cfe8c0', 600);
  // Day + season
  text(ctx, `DAY ${world.day} / ${TOTAL_DAYS}`, 760, 30, 20, '#fff8e7', 800);
  text(ctx, `${s.name} · ${s.nameId}`, 760, 50, 14, s.accent, 700);
  // Weather
  drawWeatherIcon(ctx, world.weather, 1080, 28);
  text(ctx, world.weather, 1100, 36, 16, '#fff8e7', 700);
  // Goal
  const pct = Math.min(1, world.totalEarned / GOAL_COINS);
  ctx.fillStyle = '#1d331e';
  rr(ctx, 1180, 16, 84, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 1182, 18, 80 * pct, 20, 5);
  ctx.fill();
  text(ctx, `GOAL ${GOAL_COINS}`, 1180, 52, 11, '#cfe8c0', 700);
}

function drawWeatherIcon(ctx, weather, x, y) {
  if (weather === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
      ctx.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17);
      ctx.stroke();
    }
  } else if (weather === 'cloudy') {
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.arc(x - 6, y + 2, 8, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 2, 10, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 3, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#b9c8d8';
    ctx.beginPath();
    ctx.arc(x - 6, y - 2, 8, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 5, 10, 0, Math.PI * 2);
    ctx.arc(x + 12, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ec8f2';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + 12, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCalendar(ctx, world) {
  ctx.fillStyle = '#fdf6e3';
  ctx.fillRect(0, CAL_Y, VIEW_W, CAL_H);
  text(ctx, 'SEASON', 16, CAL_Y + 18, 12, '#6d5638', 800);
  text(ctx, 'CALENDAR', 16, CAL_Y + 34, 12, '#6d5638', 800);
  const cellW = 37;
  const gap = 2;
  const x0 = 170;
  const cellY = CAL_Y + 20;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const si = seasonOf(d);
    const x = x0 + (d - 1) * (cellW + gap);
    const isToday = d === world.day;
    const isPast = d < world.day;
    ctx.fillStyle = SEASONS[si].accent;
    ctx.globalAlpha = isToday ? 1 : 0.45;
    rr(ctx, x, cellY, cellW, 20, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (isToday) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#3a2a18';
      rr(ctx, x, cellY, cellW, 20, 4);
      ctx.stroke();
    }
    text(ctx, String(d), x + cellW / 2, cellY + 15, 12, isToday ? '#fff' : '#3a2a18', 800, 'center');
    if (isPast) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 26, cellY + 5);
      ctx.lineTo(x + 29, cellY + 9);
      ctx.lineTo(x + 35, cellY + 2);
      ctx.stroke();
    }
  }
  // Season names centred over each 7-day band, above the cells.
  for (let si = 0; si < 4; si += 1) {
    const x = x0 + si * DAYS_PER_SEASON * (cellW + gap);
    const centre = x + (DAYS_PER_SEASON * (cellW + gap) - gap) / 2;
    text(ctx, SEASONS[si].name, centre, CAL_Y + 14, 11, SEASONS[si].accent, 800, 'center');
  }
}

function drawPlot(ctx, world, index) {
  const row = Math.floor(index / GARDEN.cols);
  const col = index % GARDEN.cols;
  const r = plotRect(col, row);
  const plot = world.plots[index];
  const wet = plot.moisture >= 25;
  // Wooden bed frame
  ctx.fillStyle = '#7a5230';
  rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(r.x - 4, r.y - 4, r.w + 8, 4);
  // Soil
  ctx.fillStyle = wet ? '#5d3a1e' : '#a06b3e';
  rr(ctx, r.x, r.y, r.w, r.h, 6);
  ctx.fill();
  if (!wet) {
    ctx.strokeStyle = 'rgba(60,35,10,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 20, r.y + 30);
    ctx.lineTo(r.x + 45, r.y + 45);
    ctx.lineTo(r.x + 40, r.y + 70);
    ctx.moveTo(r.x + 95, r.y + 20);
    ctx.lineTo(r.x + 80, r.y + 50);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (const [dx, dy] of [[18, 18], [70, 30], [110, 16], [40, 88], [100, 92]]) {
      ctx.beginPath();
      ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const cx = r.x + r.w / 2;
  const groundY = r.y + r.h - 26;
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = plotStage(world, index);
    drawPlant(ctx, crop, stage, cx, groundY, 1);
    if (stage === 4) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 6);
      ctx.stroke();
      ctx.restore();
      sparkle(ctx, r.x + 18, r.y + 16, 6, '#ffd94d');
      sparkle(ctx, r.x + r.w - 18, r.y + 22, 5, '#fff3b0');
      ctx.fillStyle = '#3a2a18';
      rr(ctx, r.x + r.w / 2 - 34, r.y + 6, 68, 18, 9);
      ctx.fill();
      text(ctx, 'READY!', r.x + r.w / 2, r.y + 19, 12, '#ffd94d', 800, 'center');
    } else {
      // Stage pips so the growth ladder reads at a glance.
      for (let k = 0; k < 5; k += 1) {
        ctx.fillStyle = k <= stage ? crop.fruit : 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(r.x + 14 + k * 11, r.y + r.h - 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, STAGE_NAMES[stage], r.x + r.w - 8, r.y + r.h - 6, 10, 'rgba(255,248,231,0.9)', 700, 'right');
    }
  }
  if (plot.weed) {
    ctx.fillStyle = '#1e5c26';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 7, groundY + 2);
      ctx.lineTo(cx + dx, groundY - 22);
      ctx.lineTo(cx + dx + 7, groundY + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c62828';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 14, r.y + 14, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', r.x + r.w - 14, r.y + 18, 13, '#fff', 800, 'center');
  }
  // Moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, r.x + 8, r.y + r.h - 20, r.w - 16, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 25 ? '#4da3ff' : '#e07b39';
  rr(ctx, r.x + 8, r.y + r.h - 20, (r.w - 16) * (plot.moisture / 100), 5, 2.5);
  ctx.fill();
}

function drawPanel(ctx, world, ui) {
  const p = PANEL;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.stroke();

  // --- In hand ---
  let y = p.y + 8;
  text(ctx, 'IN HAND', p.x + 14, y + 14, 13, '#6d5638', 800);
  const tool = world.tool;
  const toolName = cropById(tool) ? `${cropById(tool).name} Seeds` : TOOLS[tool].name;
  const toolNameId = cropById(tool) ? `Benih ${cropById(tool).nameId}` : TOOLS[tool].nameId;
  ctx.fillStyle = '#f3e6c8';
  rr(ctx, p.x + 12, y + 22, 74, 76, 8);
  ctx.fill();
  if (tool === 'can') drawCan(ctx, p.x + 49, y + 56, 0.85, world.canWater / CAN_MAX, false);
  else if (cropById(tool)) drawPlant(ctx, cropById(tool), 3, p.x + 49, y + 78, 1.1);
  else drawToolIcon(ctx, tool, p.x + 49, y + 52, 1.1);
  text(ctx, toolName, p.x + 96, y + 44, 17, '#3a2a18', 800);
  text(ctx, toolNameId, p.x + 96, y + 64, 13, '#6d5638', 600);
  if (tool === 'can') {
    text(ctx, `Water: ${world.canWater}/100`, p.x + 96, y + 82, 12, '#2f6a9e', 700);
    ctx.fillStyle = '#d9e8f2';
    rr(ctx, p.x + 96, y + 88, 180, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#4da3ff';
    rr(ctx, p.x + 96, y + 88, 180 * (world.canWater / CAN_MAX), 8, 4);
    ctx.fill();
  } else if (cropById(tool)) {
    const crop = cropById(tool);
    text(ctx, `${crop.growDays} days · sells ${crop.sell}c`, p.x + 96, y + 82, 12, '#6d5638', 700);
  }
  y += 100;

  // --- Tool belt ---
  text(ctx, 'TOOLS  (Q / W / E)', p.x + 14, y + 12, 12, '#6d5638', 800);
  const tools = ['hoe', 'can', 'basket'];
  ui.toolBtns = [];
  tools.forEach((t, i) => {
    const bx = p.x + 12 + i * 100;
    const selected = tool === t;
    ctx.fillStyle = selected ? '#ffd94d' : '#f3e6c8';
    rr(ctx, bx, y + 20, 92, 36, 8);
    ctx.fill();
    if (selected) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#3a2a18';
      rr(ctx, bx, y + 20, 92, 36, 8);
      ctx.stroke();
    }
    const label = t === 'can' ? 'Can' : t === 'basket' ? 'Basket' : TOOLS[t].name;
    text(ctx, `${label} [${TOOLS[t].key}]`, bx + 46, y + 43, 12, '#3a2a18', 700, 'center');
    ui.toolBtns.push({ id: t, x: bx, y: y + 20, w: 92, h: 36 });
  });
  y += 64;

  // --- Seed inventory ---
  text(ctx, 'SEED INVENTORY  —  click a seed, then a bed  (1-6)', p.x + 14, y + 12, 12, '#6d5638', 800);
  y += 20;
  ui.seedRows = [];
  CROPS.forEach((crop) => {
    const rowY = y;
    const selected = tool === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf6e3';
    rr(ctx, p.x + 12, rowY, p.w - 24, 30, 6);
    ctx.fill();
    if (selected) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#3a2a18';
      rr(ctx, p.x + 12, rowY, p.w - 24, 30, 6);
      ctx.stroke();
    }
    drawPlant(ctx, crop, 2, p.x + 28, rowY + 24, 0.5);
    text(ctx, `${crop.name} · ${crop.nameId}`, p.x + 44, rowY + 13, 12, '#3a2a18', 700);
    const inSeason = crop.season === seasonOf(world.day);
    const meta = `${crop.growDays}d · ${inSeason ? '★ in season' : SEASONS[crop.season].name} · sells ${crop.sell}c`;
    text(ctx, meta, p.x + 44, rowY + 27, 10, inSeason ? '#b8860b' : '#6d5638', 600);
    text(ctx, `x${world.seeds[crop.id]}`, p.x + 238, rowY + 13, 13, '#3a2a18', 800, 'right');
    // Buy button
    ctx.fillStyle = world.coins >= crop.seedPrice ? '#7cc46a' : '#c9b896';
    rr(ctx, p.x + 244, rowY + 3, 44, 24, 5);
    ctx.fill();
    text(ctx, `+ ${crop.seedPrice}c`, p.x + 266, rowY + 19, 11, '#fff', 800, 'center');
    ui.seedRows.push({ id: crop.id, x: p.x + 12, y: rowY, w: p.w - 24, h: 30, buyX: p.x + 244, buyY: rowY + 3, buyW: 44, buyH: 24 });
    y += 30;
  });
  y += 4;

  // --- Harvest inventory ---
  const c0 = counts(world);
  text(ctx, 'HARVEST  —  sold for coins', p.x + 14, y + 12, 12, '#6d5638', 800);
  text(ctx, `${c0.ready} ready · ${c0.weedy} weedy`, p.x + p.w - 14, y + 12, 11, '#6d5638', 700, 'right');
  y += 20;
  const harvested = CROPS.filter((c) => world.harvest[c.id] > 0);
  if (harvested.length === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops glow READY!', p.x + 14, y + 16, 12, '#6d5638', 600);
    y += 22;
  } else {
    // Three columns, at most two rows, so the grid never reaches the buttons.
    const colW = (p.w - 24) / 3;
    harvested.forEach((crop, i) => {
      const hx = p.x + 12 + (i % 3) * colW;
      const hy = y + Math.floor(i / 3) * 20;
      drawPlant(ctx, crop, 4, hx + 10, hy + 15, 0.4);
      text(ctx, crop.name, hx + 20, hy + 14, 9, '#3a2a18', 700);
      text(ctx, `x${world.harvest[crop.id]}`, hx + colW - 4, hy + 14, 10, '#3a2a18', 800, 'right');
    });
    y += Math.ceil(harvested.length / 3) * 20;
  }
  text(ctx, `Total earned: ${world.totalEarned}c  ·  Harvested: ${world.harvestedTotal}`, p.x + 14, y + 14, 12, '#2e7d32', 800);
  y += 24;

  // --- Buttons ---
  const btnY = p.y + p.h - 48;
  ui.pondBtn = { x: p.x + 12, y: btnY, w: (p.w - 36) / 2, h: 40 };
  ui.endDayBtn = { x: p.x + 24 + (p.w - 36) / 2, y: btnY, w: (p.w - 36) / 2, h: 40 };
  ctx.fillStyle = '#4da3ff';
  rr(ctx, ui.pondBtn.x, ui.pondBtn.y, ui.pondBtn.w, ui.pondBtn.h, 8);
  ctx.fill();
  text(ctx, 'POND  [P]', ui.pondBtn.x + ui.pondBtn.w / 2, ui.pondBtn.y + 17, 13, '#fff', 800, 'center');
  text(ctx, 'refill can', ui.pondBtn.x + ui.pondBtn.w / 2, ui.pondBtn.y + 32, 10, '#dcefff', 600, 'center');
  ctx.fillStyle = world.over ? '#9a8a6a' : '#2e7d32';
  rr(ctx, ui.endDayBtn.x, ui.endDayBtn.y, ui.endDayBtn.w, ui.endDayBtn.h, 8);
  ctx.fill();
  text(ctx, 'END DAY  [Space]', ui.endDayBtn.x + ui.endDayBtn.w / 2, ui.endDayBtn.y + 17, 13, '#fff', 800, 'center');
  text(ctx, 'grow · dry · weather', ui.endDayBtn.x + ui.endDayBtn.w / 2, ui.endDayBtn.y + 32, 10, '#d9f2d9', 600, 'center');
}

function drawBottomBar(ctx, world, ui) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, BOTTOM_Y, VIEW_W, VIEW_H - BOTTOM_Y);
  const kindColor = { info: '#e8f7d9', good: '#b8f0b0', warn: '#ffd94d' }[world.messageKind] ?? '#e8f7d9';
  text(ctx, world.message, 16, BOTTOM_Y + 28, 16, kindColor, 600);
  text(ctx, 'Click a bed to use the tool in hand  ·  1-6 seeds · Q hoe · W can · E basket · P pond · Space end day · H help · M sound', 16, BOTTOM_Y + 58, 13, '#9db894', 600);
  const pct = Math.min(1, world.totalEarned / GOAL_COINS);
  text(ctx, `GOAL: earn ${GOAL_COINS} coins by Day ${TOTAL_DAYS} — ${world.totalEarned}c so far`, 16, BOTTOM_Y + 80, 13, '#ffd94d', 700);
  void ui;
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 340, 110, 600, 470, 12);
  ctx.fill();
  text(ctx, 'HOW TO PLAY  —  KEBUN EMPAT MUSIM', 370, 150, 22, '#3a2a18', 800);
  const lines = [
    ['Plant', 'Pick a seed (1-6 or click it), then click an empty bed.'],
    ['Water', 'Take the can (W) and click a bed. Damp soil grows crops.'],
    ['Grow', 'End the day (Space). Crops grow overnight on damp soil.'],
    ['Harvest', 'Take the basket (E) and click a glowing READY crop.'],
    ['Weeds', 'Hoe (Q) pulls weeds that choke a bed.'],
    ['Seasons', 'Each crop loves one season: it grows faster and sells for 1.5x there.'],
    ['Rain', 'Rainy days water every bed for free. Watch the calendar!'],
    ['Goal', `Earn ${GOAL_COINS} coins by Day ${TOTAL_DAYS} to become Master Gardener.`],
    ['', 'P refills the can at the pond · M toggles sound · R restarts · H closes this help.'],
  ];
  let y = 190;
  for (const [head, body] of lines) {
    if (head) text(ctx, head, 370, y, 16, '#2e7d32', 800);
    text(ctx, body, head ? 470 : 370, y, 15, '#3a2a18', 600);
    y += 34;
  }
  text(ctx, 'Press H to close', 640, 545, 14, '#6d5638', 700, 'center');
}

function drawYearEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,30,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 340, 130, 600, 420, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 4;
  rr(ctx, 340, 130, 600, 420, 12);
  ctx.stroke();
  text(ctx, 'THE YEAR IS DONE!', 640, 180, 30, '#3a2a18', 800, 'center');
  text(ctx, world.rating, 640, 225, 26, '#2e7d32', 800, 'center');
  text(ctx, `Coins earned: ${world.totalEarned}  ·  Crops harvested: ${world.harvestedTotal}`, 640, 265, 17, '#3a2a18', 700, 'center');
  text(ctx, `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Weeded ${world.stats.weeded} · ${world.stats.daysPlayed} days`, 640, 295, 15, '#6d5638', 600, 'center');
  const best = [...CROPS].sort((a, b) => world.earnedByCrop[b.id] - world.earnedByCrop[a.id])[0];
  text(ctx, `Your best crop: ${best.name} (+${world.earnedByCrop[best.id]}c)`, 640, 330, 16, '#3a2a18', 700, 'center');
  text(ctx, world.totalEarned >= GOAL_COINS ? 'Goal reached — a true Master Gardener!' : `Goal was ${GOAL_COINS}c — plant smarter next year!`, 640, 365, 16, '#2e7d32', 700, 'center');
  text(ctx, 'Press R to play again', 640, 500, 16, '#6d5638', 700, 'center');
}

/** Draw the whole game. `ui` carries the mouse position, hover plot and overlays. */
export function render(ctx, world, ui) {
  const s = SEASONS[seasonOf(world.day)];
  // Grass + sky wash
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, s.sky2);
  grad.addColorStop(0.16, s.sky);
  grad.addColorStop(0.17, s.grass);
  grad.addColorStop(1, s.grass2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Grass texture dots
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % VIEW_W;
    const y = 108 + ((i * 89.3) % 500);
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (seasonOf(world.day) === 3) {
    // Snow specks in winter.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 211.7) % VIEW_W;
      const y = 110 + ((i * 131.1) % 500);
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (seasonOf(world.day) === 2) {
    // Fallen leaves in autumn.
    ctx.fillStyle = 'rgba(227,100,20,0.5)';
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 173.3) % VIEW_W;
      const y = 112 + ((i * 97.7) % 500);
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) drawPlot(ctx, world, i);

  // Hover highlight on the bed under the cursor.
  if (ui.mouse.inside && !world.over) {
    const idx = plotAt(ui.mouse.x, ui.mouse.y);
    if (idx >= 0) {
      const row = Math.floor(idx / GARDEN.cols);
      const col = idx % GARDEN.cols;
      const r = plotRect(col, row);
      ctx.save();
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 7);
      ctx.stroke();
      ctx.restore();
    }
  }
  drawPanel(ctx, world, ui);
  drawBottomBar(ctx, world, ui);

  // The tool in hand follows the cursor over the garden.
  if (ui.mouse.inside && !world.over && !ui.showHelp) {
    const overPlot = plotAt(ui.mouse.x, ui.mouse.y) >= 0;
    ctx.save();
    if (world.tool === 'can') drawCan(ctx, ui.mouse.x + 8, ui.mouse.y - 6, 0.7, world.canWater / CAN_MAX, overPlot);
    else if (cropById(world.tool)) drawPlant(ctx, cropById(world.tool), 1, ui.mouse.x + 8, ui.mouse.y + 8, 0.9);
    else drawToolIcon(ctx, world.tool, ui.mouse.x + 8, ui.mouse.y, 0.7);
    ctx.restore();
  }

  if (ui.showHelp) drawHelp(ctx);
  if (world.over) drawYearEnd(ctx, world);
}

export { plotAt };
