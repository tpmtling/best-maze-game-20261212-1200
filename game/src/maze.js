// Maze generation and route-finding for Saltmarsh Bells.
// A maze is a tile grid: 1 is a reed wall, 0 is open causeway.
// Odd coordinates are rooms; the tiles between rooms are knocked through
// by a recursive-backtracker walk, then a few extra loops are opened so a
// wrong turn can sometimes be escaped without retracing every step.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export const LEVELS = [
  { name: 'First Marsh', cols: 15, rows: 11, bells: 3, loops: 5, palette: 0 },
  { name: 'Bellwater Reach', cols: 19, rows: 13, bells: 3, loops: 7, palette: 1 },
  { name: 'The Drowned Choir', cols: 23, rows: 15, bells: 4, loops: 9, palette: 2 },
];

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function generateMaze(level, seed) {
  const rng = makeRng(seed);
  const w = level.cols * 2 + 1;
  const h = level.rows * 2 + 1;
  const tiles = new Uint8Array(w * h).fill(1);
  const at = (x, y) => y * w + x;
  const visited = new Set(['1,1']);
  tiles[at(1, 1)] = 0;
  const stack = [[1, 1]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx * 2, ny = cy + dy * 2;
      if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && !visited.has(nx + ',' + ny)) {
        options.push([nx, ny, dx, dy]);
      }
    }
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = options[Math.floor(rng() * options.length)];
    tiles[at(cx + dx, cy + dy)] = 0;
    tiles[at(nx, ny)] = 0;
    visited.add(nx + ',' + ny);
    stack.push([nx, ny]);
  }
  // Open a few loops: knock through walls that join two open tiles.
  let opened = 0, guard = 0;
  while (opened < level.loops && guard++ < 4000) {
    const x = 1 + Math.floor(rng() * (w - 2));
    const y = 1 + Math.floor(rng() * (h - 2));
    if (!tiles[at(x, y)]) continue;
    const horizontal = !tiles[at(x - 1, y)] && !tiles[at(x + 1, y)] && tiles[at(x, y - 1)] && tiles[at(x, y + 1)];
    const vertical = !tiles[at(x, y - 1)] && !tiles[at(x, y + 1)] && tiles[at(x - 1, y)] && tiles[at(x + 1, y)];
    if (horizontal || vertical) { tiles[at(x, y)] = 0; opened++; }
  }
  return { tiles, w, h, rng };
}

export function isOpen(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.w && y < maze.h && maze.tiles[y * maze.w + x] === 0;
}

export function openNeighbours(maze, x, y) {
  const out = [];
  for (const [dx, dy] of DIRS) if (isOpen(maze, x + dx, y + dy)) out.push([x + dx, y + dy]);
  return out;
}

// Breadth-first distances over open tiles from one start tile.
export function distanceField(maze, sx, sy) {
  const dist = new Int32Array(maze.w * maze.h).fill(-1);
  const queue = [[sx, sy]];
  dist[sy * maze.w + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (const [nx, ny] of openNeighbours(maze, x, y)) {
      if (dist[ny * maze.w + nx] === -1) {
        dist[ny * maze.w + nx] = dist[y * maze.w + x] + 1;
        queue.push([nx, ny]);
      }
    }
  }
  return dist;
}

// Shortest open-tile path from start to goal, both included, or null.
export function findPath(maze, sx, sy, gx, gy) {
  if (!isOpen(maze, gx, gy)) return null;
  const prev = new Map();
  const queue = [[sx, sy]];
  prev.set(sx + ',' + sy, null);
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === gx && y === gy) break;
    for (const [nx, ny] of openNeighbours(maze, x, y)) {
      const key = nx + ',' + ny;
      if (!prev.has(key)) { prev.set(key, [x, y]); queue.push([nx, ny]); }
    }
  }
  if (!prev.has(gx + ',' + gy)) return null;
  const path = [];
  let cur = [gx, gy];
  while (cur) { path.push(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
  return path.reverse();
}

// Place the exit far from the start, bells spread far from each other and
// from the start, and a prize or a mire patch in many dead ends: a wrong
// turn should cost something, but exploring should sometimes pay.
export function placeFeatures(maze, level, start) {
  const rng = maze.rng;
  const fromStart = distanceField(maze, start.x, start.y);
  let exit = start, best = -1;
  for (let y = 1; y < maze.h; y += 2) for (let x = 1; x < maze.w; x += 2) {
    const d = fromStart[y * maze.w + x];
    if (d > best) { best = d; exit = { x, y }; }
  }
  const bells = [];
  const anchors = [start, exit];
  for (let i = 0; i < level.bells; i++) {
    let pick = null, pickScore = -1;
    for (let y = 1; y < maze.h; y += 2) for (let x = 1; x < maze.w; x += 2) {
      if ((x === exit.x && y === exit.y) || bells.some(b => b.x === x && b.y === y)) continue;
      let nearest = Infinity;
      for (const a of anchors) {
        const field = distanceField(maze, a.x, a.y);
        nearest = Math.min(nearest, field[y * maze.w + x]);
      }
      const score = nearest + rng() * 6;
      if (score > pickScore) { pickScore = score; pick = { x, y, rung: false }; }
    }
    bells.push(pick);
    anchors.push(pick);
  }
  const deadEnds = [];
  for (let y = 1; y < maze.h; y++) for (let x = 1; x < maze.w; x++) {
    if (!isOpen(maze, x, y)) continue;
    if (openNeighbours(maze, x, y).length !== 1) continue;
    if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
    if (bells.some(b => b.x === x && b.y === y)) continue;
    deadEnds.push({ x, y });
  }
  const features = new Map();
  for (const end of deadEnds) {
    const roll = rng();
    if (roll < 0.42) features.set(end.x + ',' + end.y, { kind: 'mire', used: false });
    else if (roll < 0.72) features.set(end.x + ',' + end.y, { kind: 'cache', used: false });
    else if (roll < 0.86) features.set(end.x + ',' + end.y, { kind: 'oil', used: false });
  }
  return { exit, bells, features, par: best };
}
