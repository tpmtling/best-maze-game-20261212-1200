// Rendering for Saltmarsh Bells: the lantern-lit causeway view and the
// chart that fills in as you explore. Everything is drawn with canvas
// shapes; the game ships no image files.

export const TILE = 46;

const PALETTES = [
  { sky: '#0d2b3a', wall: '#1d5c4d', wallTop: '#2a9d8f', floor: '#cdbb8f', floorAlt: '#bfa87c', water: '#14506b' },
  { sky: '#2b1d3a', wall: '#4a3a6b', wallTop: '#7b6ba8', floor: '#d9c7a7', floorAlt: '#c9b28d', water: '#3a2a5e' },
  { sky: '#33161d', wall: '#6b2d3a', wallTop: '#a84a5b', floor: '#e0cfa8', floorAlt: '#cdb48d', water: '#57222f' },
];

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) >>> 0;
  n = (n ^ (n >> 13)) >>> 0;
  return ((n * 1274126177) >>> 0) / 4294967296;
}

function tileShade(game, x, y) {
  // 2 = in lantern light, 1 = charted earlier, 0 = still fog.
  const dx = x + 0.5 - game.player.x, dy = y + 0.5 - game.player.y;
  const d = Math.hypot(dx, dy);
  if (d <= game.lantern) return 2;
  if (game.explored.has(x + ',' + y)) return 1;
  return 0;
}

function drawWall(ctx, px, py, x, y, pal, shade) {
  ctx.fillStyle = shade === 2 ? pal.wall : '#122e33';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = shade === 2 ? pal.wallTop : '#1a4046';
  const rng = hash(x, y);
  for (let i = 0; i < 7; i++) {
    const rx = px + 4 + hash(x * 7 + i, y) * (TILE - 8);
    const lean = (hash(x, y * 7 + i) - 0.5) * 10;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, py + TILE);
    ctx.quadraticCurveTo(rx + lean, py + TILE * 0.5, rx + lean * 1.6, py + 3 + rng * 8);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(px, py, TILE, 4);
}

function drawFloor(ctx, px, py, x, y, pal, shade) {
  ctx.fillStyle = shade === 2 ? ((x + y) % 2 ? pal.floor : pal.floorAlt) : '#5d5a48';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(90,70,40,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, py + TILE / 2); ctx.lineTo(px + TILE, py + TILE / 2);
  ctx.stroke();
  if (hash(x * 3, y * 5) < 0.16) {
    ctx.fillStyle = shade === 2 ? pal.water : '#274b57';
    ctx.beginPath();
    ctx.ellipse(px + TILE / 2, py + TILE / 2, TILE * 0.32, TILE * 0.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBell(ctx, cx, cy, rung, now) {
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - 13, cy + 16); ctx.lineTo(cx - 13, cy - 14);
  ctx.moveTo(cx + 13, cy + 16); ctx.lineTo(cx + 13, cy - 14);
  ctx.moveTo(cx - 16, cy - 14); ctx.lineTo(cx + 16, cy - 14); ctx.stroke();
  if (!rung) {
    const pulse = 16 + Math.sin(now / 280) * 5;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, pulse + 16);
    glow.addColorStop(0, 'rgba(255,214,10,0.75)');
    glow.addColorStop(1, 'rgba(255,214,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, pulse + 16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = rung ? '#8a7a4a' : '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy + 8);
  ctx.quadraticCurveTo(cx - 10, cy - 10, cx, cy - 12);
  ctx.quadraticCurveTo(cx + 10, cy - 10, cx + 10, cy + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = rung ? '#6b5d38' : '#c9a227';
  ctx.fillRect(cx - 12, cy + 8, 24, 4);
  ctx.beginPath(); ctx.arc(cx, cy + 15, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(rung ? 'RUNG' : 'BELL', cx, cy - 20);
}

function drawGate(ctx, cx, cy, open, now) {
  if (open) {
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    glow.addColorStop(0, 'rgba(6,214,160,0.8)');
    glow.addColorStop(1, 'rgba(6,214,160,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = open ? '#06d6a0' : '#3d6a80';
  ctx.fillRect(cx - 17, cy - 18, 7, 38);
  ctx.fillRect(cx + 10, cy - 18, 7, 38);
  ctx.beginPath(); ctx.arc(cx, cy - 16, 17, Math.PI, 0); ctx.lineWidth = 7;
  ctx.strokeStyle = open ? '#06d6a0' : '#3d6a80'; ctx.stroke();
  ctx.fillStyle = open ? '#d8fff2' : '#9fc5b8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'EXIT OPEN' : 'TIDE GATE', cx, cy - 40);
  if (!open) {
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 6); ctx.lineTo(cx + 14, cy + 10);
    ctx.moveTo(cx + 14, cy - 6); ctx.lineTo(cx - 14, cy + 10);
    ctx.stroke();
  } else if (Math.sin(now / 200) > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('>>>', cx, cy + 6);
  }
}

function drawFeature(ctx, cx, cy, feature) {
  if (feature.used) return;
  if (feature.kind === 'mire') {
    ctx.fillStyle = '#4a3220';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 17, 11, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.ellipse(cx - 5, cy, 8, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('MIRE +5s', cx, cy - 14);
  } else if (feature.kind === 'cache') {
    ctx.fillStyle = '#7a4a21'; ctx.fillRect(cx - 13, cy - 6, 26, 16);
    ctx.fillStyle = '#a86a2e'; ctx.fillRect(cx - 13, cy - 12, 26, 8);
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(cx - 3, cy - 8, 6, 8);
    ctx.fillStyle = '#fff3c4'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('CACHE', cx, cy - 18);
  } else {
    ctx.fillStyle = '#8ecae6';
    ctx.beginPath(); ctx.arc(cx, cy + 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 3, cy - 12, 6, 8);
    ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('LANTERN OIL', cx, cy - 18);
  }
}

function drawPlayer(ctx, cx, cy, game, now) {
  const bob = game.moving ? Math.sin(now / 90) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 15, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.arc(cx, cy + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd6a5';
  ctx.beginPath(); ctx.arc(cx, cy - 4 + bob, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d2b4a';
  ctx.beginPath(); ctx.arc(cx, cy - 7 + bob, 8, Math.PI, 0); ctx.fill();
  const lx = cx + game.facing.x * 17, ly = cy + 6 + game.facing.y * 10 + bob;
  ctx.fillStyle = '#ffd60a';
  ctx.fillRect(lx - 5, ly - 7, 10, 13);
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2; ctx.strokeRect(lx - 5, ly - 7, 10, 13);
}

export function drawView(ctx, game, now) {
  const { maze } = game;
  const pal = PALETTES[game.level.palette];
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, W, H);
  const camX = clamp(game.player.x * TILE - W / 2, 0, Math.max(0, maze.w * TILE - W));
  const camY = clamp(game.player.y * TILE - H / 2, 0, Math.max(0, maze.h * TILE - H));
  game.camera = { x: camX, y: camY };
  const x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(maze.w - 1, Math.ceil((camX + W) / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(maze.h - 1, Math.ceil((camY + H) / TILE));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x * TILE - camX, py = y * TILE - camY;
    const shade = tileShade(game, x, y);
    if (shade === 0) {
      ctx.fillStyle = '#0a1c26';
      ctx.fillRect(px, py, TILE, TILE);
      if (hash(x * 11, y * 13) < 0.3) {
        ctx.fillStyle = 'rgba(160,200,210,0.07)';
        ctx.beginPath();
        ctx.ellipse(px + TILE / 2 + Math.sin(now / 1600 + x) * 6, py + TILE / 2, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    if (maze.tiles[y * maze.w + x]) drawWall(ctx, px, py, x, y, pal, shade);
    else drawFloor(ctx, px, py, x, y, pal, shade);
    if (shade === 1) { ctx.fillStyle = 'rgba(6,20,28,0.45)'; ctx.fillRect(px, py, TILE, TILE); }
  }
  // The thread of where you have walked.
  if (game.trail.length > 1) {
    ctx.strokeStyle = 'rgba(244,211,94,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    game.trail.forEach(([tx, ty], i) => {
      const px = (tx + 0.5) * TILE - camX, py = (ty + 0.5) * TILE - camY;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const [key, feature] of game.features) {
    const [fx, fy] = key.split(',').map(Number);
    if (tileShade(game, fx, fy) === 0) continue;
    drawFeature(ctx, (fx + 0.5) * TILE - camX, (fy + 0.5) * TILE - camY, feature);
  }
  for (const mark of game.chalk) {
    const px = (mark.x + 0.5) * TILE - camX, py = (mark.y + 0.5) * TILE - camY;
    ctx.strokeStyle = '#8ecae6'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px - 9, py - 9); ctx.lineTo(px + 9, py + 9);
    ctx.moveTo(px + 9, py - 9); ctx.lineTo(px - 9, py + 9);
    ctx.stroke();
  }
  for (const bell of game.bells) {
    if (tileShade(game, bell.x, bell.y) === 0 && !bell.rung) continue;
    drawBell(ctx, (bell.x + 0.5) * TILE - camX, (bell.y + 0.5) * TILE - camY, bell.rung, now);
  }
  if (tileShade(game, game.exit.x, game.exit.y) > 0 || game.gateOpen) {
    drawGate(ctx, (game.exit.x + 0.5) * TILE - camX, (game.exit.y + 0.5) * TILE - camY, game.gateOpen, now);
  }
  if (game.path && game.path.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [tx, ty] of game.path) {
      ctx.beginPath();
      ctx.arc((tx + 0.5) * TILE - camX, (ty + 0.5) * TILE - camY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const pcx = game.player.x * TILE - camX, pcy = game.player.y * TILE - camY;
  const light = ctx.createRadialGradient(pcx, pcy, 30, pcx, pcy, game.lantern * TILE);
  light.addColorStop(0, 'rgba(255,220,130,0.20)');
  light.addColorStop(0.75, 'rgba(255,220,130,0.05)');
  light.addColorStop(1, 'rgba(4,14,20,0.42)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
  drawPlayer(ctx, pcx, pcy, game, now);
  drawCompass(ctx, game, W);
}

function drawCompass(ctx, game, W) {
  const target = game.gateOpen
    ? { x: game.exit.x, y: game.exit.y, label: 'EXIT', color: '#06d6a0' }
    : nearestBell(game);
  if (!target) return;
  const dx = target.x + 0.5 - game.player.x, dy = target.y + 0.5 - game.player.y;
  const dist = Math.round(Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const cx = W - 64, cy = 58;
  ctx.fillStyle = 'rgba(7,24,33,0.85)';
  ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - 8);
  ctx.rotate(angle);
  ctx.fillStyle = target.color;
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(-10, -9); ctx.lineTo(-4, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(target.label + ' ' + dist, cx, cy + 32);
}

function nearestBell(game) {
  let best = null, bestD = Infinity;
  for (const bell of game.bells) {
    if (bell.rung) continue;
    const d = Math.hypot(bell.x + 0.5 - game.player.x, bell.y + 0.5 - game.player.y);
    if (d < bestD) { bestD = d; best = bell; }
  }
  return best ? { x: best.x, y: best.y, label: 'BELL', color: '#ffd60a' } : null;
}

export function drawMap(ctx, game, now) {
  const { maze } = game;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = '#08141d';
  ctx.fillRect(0, 0, W, H);
  const cell = Math.min(W / maze.w, H / maze.h);
  const ox = (W - cell * maze.w) / 2, oy = (H - cell * maze.h) / 2;
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (!game.explored.has(x + ',' + y)) continue;
    ctx.fillStyle = maze.tiles[y * maze.w + x] ? '#1d5c4d' : '#cdbb8f';
    ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
  }
  for (const bell of game.bells) {
    if (!game.explored.has(bell.x + ',' + bell.y) && !bell.rung) continue;
    ctx.fillStyle = bell.rung ? '#8a7a4a' : '#ffd60a';
    ctx.beginPath();
    ctx.arc(ox + (bell.x + 0.5) * cell, oy + (bell.y + 0.5) * cell, Math.max(4, cell * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.explored.has(game.exit.x + ',' + game.exit.y) || game.gateOpen) {
    ctx.fillStyle = '#06d6a0';
    const ex = ox + (game.exit.x + 0.5) * cell, ey = oy + (game.exit.y + 0.5) * cell;
    ctx.fillRect(ex - 6, ey - 6, 12, 12);
    ctx.fillStyle = '#d8fff2';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', ex, ey - 10);
  }
  const px = ox + game.player.x * cell, py = oy + game.player.y * cell;
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.arc(px, py, 5 + Math.sin(now / 220) * 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  const pct = Math.round(100 * game.explored.size / (maze.w * maze.h));
  ctx.fillStyle = '#9fc5b8';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('charted ' + pct + '%', 8, H - 8);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
