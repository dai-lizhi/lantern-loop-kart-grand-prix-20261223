// render.js — all canvas painting: dusk meadow, kerbed asphalt ribbon,
// chequered finish line, lantern item boxes, detailed top-down karts.
import { TRACK, ROAD_HALF, START_INDEX, pointAt } from './track.js';
import { ITEM_KINDS } from './items.js';

export const VIEW = { w: 1280, h: 720 };

function ribbon(ctx, half, colour) {
  ctx.beginPath();
  for (let i = 0; i <= TRACK.count; i++) {
    const c = TRACK.centre[i % TRACK.count];
    const x = c.x + c.nx * half, y = c.y + c.ny * half;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = TRACK.count; i >= 0; i--) {
    const c = TRACK.centre[i % TRACK.count];
    ctx.lineTo(c.x - c.nx * half, c.y - c.ny * half);
  }
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function drawGround(ctx, cam) {
  const g = ctx.createLinearGradient(cam.x, cam.y, cam.x, cam.y + VIEW.h);
  g.addColorStop(0, '#3f7d4e'); g.addColorStop(1, '#2c5f3a');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 60, cam.y - 60, VIEW.w + 120, VIEW.h + 120);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  const tile = 120;
  const x0 = Math.floor(cam.x / tile) * tile, y0 = Math.floor(cam.y / tile) * tile;
  for (let x = x0; x < cam.x + VIEW.w + tile; x += tile)
    for (let y = y0; y < cam.y + VIEW.h + tile; y += tile)
      if (((x / tile) + (y / tile)) % 2 === 0) ctx.fillRect(x, y, tile, tile);
  // Infield lake with a lantern-lit dock.
  ctx.beginPath(); ctx.ellipse(1180, 760, 300, 168, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#2e6f9e'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(1180, 760, 268, 140, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#3d8ab8'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(1080 + i * 52, 716 + (i % 3) * 44, 34, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawKerbs(ctx) {
  for (let i = 0; i < TRACK.count; i += 4) {
    ctx.fillStyle = (i / 4) % 2 === 0 ? '#d64541' : '#f4f1e8';
    for (const side of [1, -1]) {
      ctx.beginPath();
      for (let s = 0; s <= 4; s++) {
        const c = TRACK.centre[(i + s) % TRACK.count];
        const x = c.x + c.nx * side * (ROAD_HALF + 13), y = c.y + c.ny * side * (ROAD_HALF + 13);
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let s = 4; s >= 0; s--) {
        const c = TRACK.centre[(i + s) % TRACK.count];
        ctx.lineTo(c.x + c.nx * side * ROAD_HALF, c.y + c.ny * side * ROAD_HALF);
      }
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawFinishAndGrid(ctx) {
  const c = TRACK.centre[START_INDEX];
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.atan2(c.ty, c.tx));
  const rows = 3, cols = 10, cellW = 21, cellH = (ROAD_HALF * 2) / cols;
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    ctx.fillStyle = (r + col) % 2 === 0 ? '#14181f' : '#ffffff';
    ctx.fillRect(-cellW * rows / 2 + r * cellW, -ROAD_HALF + col * cellH, cellW, cellH);
  }
  ctx.restore();
  // Painted starting-grid slots behind the line.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) for (const lane of [-42, 42]) {
    const p = pointAt(START_INDEX - 14 - row * 15, lane);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeRect(-26, -19, 52, 38);
    ctx.restore();
  }
  // Finish gantry banner.
  const a = pointAt(START_INDEX, -ROAD_HALF - 26), b = pointAt(START_INDEX, ROAD_HALF + 26);
  ctx.strokeStyle = '#26324d'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  const mid = pointAt(START_INDEX, 0);
  ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(mid.angle + Math.PI / 2);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-118, -16, 236, 32);
  ctx.fillStyle = '#26324d'; ctx.font = 'bold 22px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ FINISH ★', 0, 1);
  ctx.restore();
}

function drawScenery(ctx, scenery, cam, time) {
  for (const s of scenery) {
    if (s.x < cam.x - 90 || s.x > cam.x + VIEW.w + 90 || s.y < cam.y - 90 || s.y > cam.y + VIEW.h + 90) continue;
    if (s.kind === 'pine') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(s.x + 7, s.y + 9, 24 * s.s, 10 * s.s, 0, 0, Math.PI * 2); ctx.fill();
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ['#1e4d2b', '#27663a', '#33804a'][layer];
        ctx.beginPath();
        ctx.arc(s.x, s.y - layer * 7 * s.s, (25 - layer * 6) * s.s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'rock') {
      ctx.fillStyle = '#8b93a1';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 17 * s.s, 12 * s.s, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a7aeba';
      ctx.beginPath(); ctx.ellipse(s.x - 4, s.y - 4, 10 * s.s, 6 * s.s, s.r, 0, Math.PI * 2); ctx.fill();
    } else {
      const glow = 0.75 + Math.sin(time * 2.4 + s.x) * 0.25;
      ctx.fillStyle = `hsla(${s.hue},95%,62%,${0.20 * glow})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2c1c'; ctx.fillRect(s.x - 2, s.y, 4, 16);
      ctx.fillStyle = `hsl(${s.hue},95%,64%)`;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 8, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(s.x - 3, s.y - 12, 3.4, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawItemBox(ctx, box, time) {
  if (!box.active) return;
  const bob = Math.sin(time * 3 + box.phase) * 4;
  ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(time * 1.6 + box.phase) * 0.18);
  ctx.fillStyle = 'rgba(255,210,63,0.28)';
  ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(time * 4 + box.phase) * 4, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(-17, -17, 17, 17);
  grad.addColorStop(0, '#ffe98a'); grad.addColorStop(0.55, '#ffb703'); grad.addColorStop(1, '#fb8500');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill();
  ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#7c3f00'; ctx.font = 'bold 27px Verdana';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

function drawKart(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(4, 7, 27, 17, k.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(k.angle);
  if (k.boost > 0) {
    const flame = 26 + Math.sin(time * 42 + k.id) * 9;
    const grad = ctx.createLinearGradient(-24, 0, -24 - flame, 0);
    grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.45, '#ffb703'); grad.addColorStop(1, 'rgba(251,85,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-22, -9); ctx.lineTo(-24 - flame, 0); ctx.lineTo(-22, 9); ctx.closePath(); ctx.fill();
  }
  // Wheels (front pair turns with steering).
  ctx.fillStyle = '#14181f';
  for (const [wx, wy, front] of [[15, -17, 1], [15, 17, 1], [-15, -18, 0], [-15, 18, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate(k.steer * 0.42);
    ctx.beginPath(); ctx.roundRect(-8, -5, 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#cfd6e4'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14181f'; ctx.restore();
  }
  // Body, nose, side pods and rear wing.
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.roundRect(-24, -15, 12, 30, 4); ctx.fill();
  ctx.fillStyle = k.body;
  ctx.beginPath(); ctx.roundRect(-20, -14, 42, 28, 11); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, -9); ctx.lineTo(31, 0); ctx.lineTo(18, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.roundRect(-6, -17, 20, 6, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-6, 11, 20, 6, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(9, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26324d'; ctx.font = 'bold 12px Verdana';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(k.id + 1), 9, 1);
  // Driver: suit, arms, helmet with visor stripe.
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.ellipse(-7, 0, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = k.trim; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(6, -8); ctx.moveTo(-4, 7); ctx.lineTo(6, 8); ctx.stroke();
  ctx.fillStyle = k.helmet;
  ctx.beginPath(); ctx.arc(-8, 0, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = k.body; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(-8, 0, 8.6, -0.7, 0.7); ctx.stroke();
  if (k.shield > 0) {
    ctx.strokeStyle = 'rgba(126,200,227,0.9)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(126,200,227,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(time * 5) * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (k.isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(k.x - 10, k.y - 46 + bob); ctx.lineTo(k.x + 10, k.y - 46 + bob); ctx.lineTo(k.x, k.y - 32 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c3f00'; ctx.lineWidth = 2; ctx.stroke();
  }
}

export function drawWorld(ctx, state) {
  const cam = state.camera;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam);
  ribbon(ctx, ROAD_HALF + 22, '#cbb98a');
  drawKerbs(ctx);
  ribbon(ctx, ROAD_HALF, '#39404e');
  ribbon(ctx, ROAD_HALF - 26, '#414a5c');
  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([26, 30]);
  ctx.beginPath();
  for (let i = 0; i <= TRACK.count; i++) {
    const c = TRACK.centre[i % TRACK.count];
    if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  drawFinishAndGrid(ctx);
  for (const pad of state.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = 'rgba(64,224,208,0.85)';
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(s * 26 - 8, -34); ctx.lineTo(s * 26 + 14, 0); ctx.lineTo(s * 26 - 8, 34);
      ctx.lineTo(s * 26 - 20, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const trap of state.traps) {
    ctx.fillStyle = '#ffb7d5';
    ctx.beginPath(); ctx.ellipse(trap.x, trap.y, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8fb8';
    ctx.beginPath(); ctx.ellipse(trap.x - 4, trap.y - 4, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawScenery(ctx, state.scenery, cam, state.time);
  for (const box of state.boxes) drawItemBox(ctx, box, state.time);
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(240,240,240,${Math.max(0, p.life) * 0.5})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, state.time);
  ctx.restore();
  // Soft dusk vignette.
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  v.addColorStop(0, 'rgba(20,16,60,0)'); v.addColorStop(1, 'rgba(20,16,60,0.28)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export { ITEM_KINDS };
