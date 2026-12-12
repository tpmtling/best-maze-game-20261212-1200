// Saltmarsh Bells: ring the signal bells in a foggy reed maze, chart the
// causeways as you go, and reach the tide gate before the mire eats your
// time. Keyboard walks, the mouse sends you down a corridor, chalk marks
// the turns you swear you will remember.

import { LEVELS, generateMaze, placeFeatures, findPath, isOpen, openNeighbours } from './maze.js';
import { drawView, drawMap, TILE } from './render.js';
import * as sfx from './audio.js';

const view = document.getElementById('view');
const mapCanvas = document.getElementById('map');
const vctx = view.getContext('2d');
const mctx = mapCanvas.getContext('2d');
const el = id => document.getElementById(id);

const game = {
  levelIndex: 0, level: LEVELS[0], maze: null, exit: null, bells: [],
  features: new Map(), explored: new Set(), trail: [], chalk: [],
  player: { x: 1.5, y: 1.5 }, facing: { x: 1, y: 0 }, moving: false,
  lantern: 4.3, stamina: 1, path: null, camera: { x: 0, y: 0 },
  time: 0, totalTime: 0, steps: 0, wrong: 0, score: 0, par: 0,
  gateOpen: false, running: false, paused: false, finished: false,
  lastTile: '1,1', visitedEnds: new Set(), bumpAt: 0,
};
const keys = new Set();
let toastTimer = 0;

function toast(text, holdMs = 2600) {
  const node = el('toast');
  node.textContent = text;
  node.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.style.opacity = '0'; }, holdMs);
}

function newLevel(index, seedBase) {
  game.levelIndex = index;
  game.level = LEVELS[index];
  const seed = (seedBase || 20261212) + index * 7919;
  game.maze = generateMaze(game.level, seed);
  const start = { x: 1, y: 1 };
  const placed = placeFeatures(game.maze, game.level, start);
  game.exit = placed.exit;
  game.bells = placed.bells;
  game.features = placed.features;
  game.par = placed.par;
  game.explored = new Set();
  game.trail = [[1, 1]];
  game.chalk = [];
  game.player = { x: 1.5, y: 1.5 };
  game.facing = { x: 1, y: 0 };
  game.lantern = 4.3;
  game.stamina = 1;
  game.path = null;
  game.time = 0;
  game.steps = 0;
  game.wrong = 0;
  game.gateOpen = false;
  game.finished = false;
  game.paused = false;
  game.lastTile = '1,1';
  game.visitedEnds = new Set();
  exploreAround();
  updateObjective();
}

function exploreAround() {
  const r = Math.ceil(game.lantern);
  const cx = Math.floor(game.player.x), cy = Math.floor(game.player.y);
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (x < 0 || y < 0 || x >= game.maze.w || y >= game.maze.h) continue;
    if (Math.hypot(x + 0.5 - game.player.x, y + 0.5 - game.player.y) <= game.lantern + 0.4) {
      game.explored.add(x + ',' + y);
    }
  }
}

function bellsRung() { return game.bells.filter(b => b.rung).length; }

function updateObjective() {
  const left = game.bells.length - bellsRung();
  el('objective').innerHTML = game.gateOpen
    ? 'Every bell is ringing. Follow the <b>green EXIT</b> marker to the tide gate!'
    : 'Ring <b>' + left + ' more signal bell' + (left === 1 ? '' : 's') + '</b> to open the tide gate. ' +
      'The compass points to the nearest bell; dead ends may hide caches, lantern oil, or mire.';
  el('bells').innerHTML = game.bells
    .map(b => '<span class="' + (b.rung ? 'lit' : '') + '">&#128276;</span>').join('');
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}

function updateHud() {
  el('hudLevel').textContent = (game.levelIndex + 1) + ' / ' + LEVELS.length;
  el('hudTime').textContent = formatTime(game.time);
  el('hudSteps').textContent = String(game.steps);
  el('hudWrong').textContent = String(game.wrong);
  el('hudScore').textContent = String(game.score);
  el('stamina').style.width = Math.round(game.stamina * 100) + '%';
}

function collides(x, y) {
  const r = 0.32;
  for (const [cx, cy] of [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]]) {
    if (!isOpen(game.maze, Math.floor(cx), Math.floor(cy))) return true;
  }
  return false;
}

function onEnterTile(tx, ty) {
  game.steps++;
  game.trail.push([tx, ty]);
  if (game.trail.length > 900) game.trail.shift();
  const key = tx + ',' + ty;
  for (const bell of game.bells) {
    if (!bell.rung && bell.x === tx && bell.y === ty) {
      bell.rung = true;
      game.score += 300;
      sfx.ringBell(bellsRung() - 1);
      if (bellsRung() === game.bells.length) {
        game.gateOpen = true;
        sfx.gateOpens();
        toast('All bells rung — the tide gate is OPEN!');
      } else {
        toast('Bell rung! ' + bellsRung() + ' of ' + game.bells.length);
      }
      updateObjective();
    }
  }
  const feature = game.features.get(key);
  const isEnd = openNeighbours(game.maze, tx, ty).length === 1;
  if (isEnd && !game.visitedEnds.has(key) &&
      !(tx === game.exit.x && ty === game.exit.y) &&
      !game.bells.some(b => b.x === tx && b.y === ty)) {
    game.visitedEnds.add(key);
    game.wrong++;
    if (feature && !feature.used) {
      feature.used = true;
      if (feature.kind === 'mire') {
        game.time += 5;
        game.stamina = Math.max(0, game.stamina - 0.45);
        sfx.mireSuck();
        toast('Sucking mire! +5 seconds, and your legs are heavy.');
      } else if (feature.kind === 'cache') {
        game.score += 150;
        sfx.cacheClink();
        toast('A ferryman cache! +150 score.');
      } else {
        game.lantern = Math.min(6.2, game.lantern + 0.8);
        game.score += 50;
        sfx.cacheClink();
        toast('Lantern oil! Your light reaches further.');
      }
    } else {
      toast('Dead end. The reeds close behind you.');
    }
  }
  if (game.gateOpen && tx === game.exit.x && ty === game.exit.y) finishLevel();
}

function finishLevel() {
  game.finished = true;
  game.running = false;
  game.totalTime += game.time;
  const bonus = Math.max(0, Math.round((game.par * 2.2 - game.time) * 4)) +
    Math.max(0, 400 - game.wrong * 40);
  game.score += bonus;
  sfx.levelFanfare();
  const last = game.levelIndex === LEVELS.length - 1;
  el('endTitle').textContent = last ? 'Home across the marsh!' : 'The tide gate opens';
  el('endStats').textContent =
    game.level.name + '  ·  ' + formatTime(game.time) + '  ·  ' + game.steps +
    ' steps  ·  ' + game.wrong + ' dead ends  ·  score ' + game.score;
  el('endNote').textContent = last
    ? 'All three marshes crossed in ' + formatTime(game.totalTime) +
      '. The bells fall silent behind you, and the causeway is yours.'
    : 'Marsh bonus +' + bonus + '. The next marsh is wider, and the fog is thicker.';
  el('nextBtn').textContent = last ? 'Play again' : 'Into the next marsh';
  el('endScreen').hidden = false;
}

function movePlayer(dx, dy, dt, speed) {
  const nx = game.player.x + dx * speed * dt;
  const ny = game.player.y + dy * speed * dt;
  let moved = false;
  if (!collides(nx, game.player.y)) { game.player.x = nx; moved = true; }
  if (!collides(game.player.x, ny)) { game.player.y = ny; moved = true; }
  if (!moved && (dx || dy) && performance.now() - game.bumpAt > 350) {
    game.bumpAt = performance.now();
    sfx.bumpWall();
  }
  if (dx || dy) game.facing = { x: dx, y: dy };
  game.moving = moved;
  const tx = Math.floor(game.player.x), ty = Math.floor(game.player.y);
  const key = tx + ',' + ty;
  if (key !== game.lastTile) {
    game.lastTile = key;
    onEnterTile(tx, ty);
  }
  exploreAround();
}

function step(dt) {
  if (!game.running || game.paused || game.finished) { game.moving = false; return; }
  game.time += dt;
  let dx = 0, dy = 0;
  if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
  if (keys.has('arrowright') || keys.has('d')) dx += 1;
  if (keys.has('arrowup') || keys.has('w')) dy -= 1;
  if (keys.has('arrowdown') || keys.has('s')) dy += 1;
  const hurrying = (keys.has('shift')) && game.stamina > 0.02;
  if (dx || dy) {
    game.path = null;
    const len = Math.hypot(dx, dy);
    movePlayer(dx / len, dy / len, dt, hurrying ? 7.2 : 4.6);
    game.stamina = clamp(game.stamina + (hurrying ? -dt * 0.32 : dt * 0.14), 0, 1);
  } else if (game.path && game.path.length) {
    const [tx, ty] = game.path[0];
    const gx = tx + 0.5 - game.player.x, gy = ty + 0.5 - game.player.y;
    const dist = Math.hypot(gx, gy);
    if (dist < 0.08) game.path.shift();
    else movePlayer(gx / dist, gy / dist, dt, 5.4);
    game.stamina = clamp(game.stamina + dt * 0.14, 0, 1);
  } else {
    game.moving = false;
    game.stamina = clamp(game.stamina + dt * 0.2, 0, 1);
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  step(dt);
  drawView(vctx, game, now);
  drawMap(mctx, game, now);
  updateHud();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
  keys.add(key === ' ' ? 'space' : key);
  if (!game.running) return;
  if (key === 'p' || key === 'escape') {
    game.paused = !game.paused;
    toast(game.paused ? 'Paused — press P to walk on.' : 'Walking on.', game.paused ? 60000 : 1200);
  }
  if (key === 'r') { newLevel(game.levelIndex); toast(game.level.name + ' again, from the first reed.'); }
  if (key === 'm') toast(sfx.toggleMute() ? 'Sound off.' : 'Sound on.', 1200);
  if (key === ' ') dropChalk();
});
window.addEventListener('keyup', event => {
  const key = event.key.toLowerCase();
  keys.delete(key === ' ' ? 'space' : key);
});

function dropChalk() {
  const tx = Math.floor(game.player.x), ty = Math.floor(game.player.y);
  const existing = game.chalk.findIndex(m => m.x === tx && m.y === ty);
  if (existing >= 0) game.chalk.splice(existing, 1);
  else {
    if (game.chalk.length >= 12) game.chalk.shift();
    game.chalk.push({ x: tx, y: ty });
  }
  sfx.chalkTap();
}

view.addEventListener('click', event => {
  if (!game.running || game.paused) return;
  const rect = view.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (view.width / rect.width) + game.camera.x;
  const py = (event.clientY - rect.top) * (view.height / rect.height) + game.camera.y;
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (!isOpen(game.maze, tx, ty)) { toast('That is solid reed. Click a corridor.'); return; }
  const path = findPath(game.maze, Math.floor(game.player.x), Math.floor(game.player.y), tx, ty);
  if (path && path.length > 1) {
    game.path = path.slice(1);
    toast('Walking the causeway there — any key takes back control.', 1600);
  }
});
view.addEventListener('contextmenu', event => { event.preventDefault(); if (game.running) dropChalk(); });

el('startBtn').addEventListener('click', () => {
  el('startScreen').hidden = true;
  game.running = true;
  toast(game.level.name + ': ring ' + game.bells.length + ' bells, then find the tide gate.');
});
el('nextBtn').addEventListener('click', () => {
  el('endScreen').hidden = true;
  if (game.levelIndex === LEVELS.length - 1) {
    game.score = 0; game.totalTime = 0;
    newLevel(0);
  } else {
    newLevel(game.levelIndex + 1);
  }
  game.running = true;
  toast(game.level.name + ': ring ' + game.bells.length + ' bells.');
});

// Screenshot staging: ?shot=cover|gate|dusk plays a real route through the
// maze at once (the same tile-entry rules as live play), then holds still
// so the maker can photograph the game as it truly renders.
function walkRoute(goals, stopShort = 0) {
  for (const goal of goals) {
    const path = findPath(game.maze, Math.floor(game.player.x), Math.floor(game.player.y), goal.x, goal.y);
    if (!path) continue;
    const tiles = stopShort ? path.slice(0, Math.max(1, path.length - stopShort)) : path;
    for (const [tx, ty] of tiles.slice(1)) {
      game.player.x = tx + 0.5;
      game.player.y = ty + 0.5;
      game.lastTile = tx + ',' + ty;
      onEnterTile(tx, ty);
      exploreAround();
    }
  }
  game.time = game.steps * 0.44 + game.wrong * 5;
}

function stageShot(name) {
  el('startScreen').hidden = true;
  game.running = true;
  if (name === 'cover') {
    walkRoute([game.bells[0]]);
    const next = game.bells[1];
    walkRoute([next], 4);
    dropChalk();
    toast('Bell rung! ' + bellsRung() + ' of ' + game.bells.length + ' — follow the compass.', 60000);
  } else if (name === 'gate') {
    walkRoute([...game.bells]);
    walkRoute([game.exit], 4);
    toast('All bells rung — the tide gate is OPEN!', 60000);
  } else if (name === 'dusk') {
    newLevel(1);
    game.running = true;
    walkRoute([game.bells[0], game.bells[1]]);
    walkRoute([game.bells[2]], 8);
    toast('Bellwater Reach: 2 of ' + game.bells.length + ' bells rung.', 60000);
  }
  game.paused = true;
  updateObjective();
  updateHud();
}

newLevel(0);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
