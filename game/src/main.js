// main.js — boot for Kebun Empat Musim. Fits the fixed 1280x720 garden into any
// desktop window (letterboxed), runs the play loop, and stages the screenshot
// scenes: ?shot=spring|summer|autumn|winter plays the real rules forward and
// renders one frame, so a screenshot is a real render of the game's own code.
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { Sounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld(20261201);
const sounds = new Sounds();
const ui = {
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, inside: false },
  showHelp: false,
  seedRows: [],
  pondBtn: null,
  endDayBtn: null,
};

function fitCanvas() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w;
  canvas.height = h;
}

function drawFrame() {
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d331e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  render(ctx, world, ui);
}

function loop() {
  drawFrame();
  requestAnimationFrame(loop);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  fitCanvas();
  const info = stageShot(shot, world, ui);
  drawFrame();
  document.title = `Kebun Empat Musim — ${shot}`;
  window.__garden = { world, ui, shot: info };
  window.__shotReady = true;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  attachInput(canvas, world, ui, sounds);
  window.__garden = { world, ui, sounds };
  loop();
}
