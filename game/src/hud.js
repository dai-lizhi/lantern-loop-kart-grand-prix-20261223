// hud.js — race furniture: big lap counter, position, clock, speedometer,
// item slot, live standings tower, minimap, countdown, title and results.
import { TRACK, START_INDEX } from './track.js';
import { ITEM_KINDS } from './items.js';

export function formatTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(13,20,38,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawMinimap(ctx, state) {
  const x = 1052, y = 512, w = 204, h = 184;
  panel(ctx, x - 10, y - 10, w + 20, h + 20, 0.62);
  const sx = w / 2400, sy = h / 1600;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= TRACK.count; i += 4) {
    const c = TRACK.centre[i % TRACK.count];
    const px = x + c.x * sx, py = y + c.y * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  const s = TRACK.centre[START_INDEX];
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x + s.x * sx - 5, y + s.y * sy - 5, 10, 10);
  for (const k of state.karts) {
    ctx.fillStyle = k.body;
    ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(x + k.x * sx, y + k.y * sy, k.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

export function drawHud(ctx, state) {
  const player = state.karts[0];
  const position = state.order.indexOf(player) + 1;
  ctx.textBaseline = 'middle';
  // Lap counter — the biggest number on screen.
  panel(ctx, 22, 20, 238, 104);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 21px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('LAP', 42, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 58px Verdana';
  ctx.fillText(`${Math.min(player.lap, state.laps)}/${state.laps}`, 112, 78);
  ctx.font = 'bold 19px Verdana'; ctx.fillStyle = '#bcd3ff';
  ctx.fillText(formatTime(state.raceTime), 42, 106);
  // Position badge.
  panel(ctx, 276, 20, 150, 104);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 21px Verdana';
  ctx.fillText('POS', 294, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 58px Verdana';
  ctx.fillText(`${position}`, 352, 78);
  ctx.font = 'bold 22px Verdana'; ctx.fillStyle = '#bcd3ff';
  ctx.fillText('/ 8', 388, 92);
  // Item slot (clickable).
  panel(ctx, 1086, 20, 172, 124);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 18px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('ITEM  [SPACE]', 1172, 44);
  if (player.item) {
    const item = ITEM_KINDS[player.item];
    ctx.fillStyle = item.colour;
    ctx.beginPath(); ctx.roundRect(1128, 58, 88, 58, 12); ctx.fill();
    ctx.fillStyle = '#26324d'; ctx.font = 'bold 38px Verdana';
    ctx.fillText(item.glyph, 1172, 89);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Verdana';
    ctx.fillText(item.label, 1172, 132);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.roundRect(1128, 58, 88, 58, 12); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = 'bold 30px Verdana';
    ctx.fillText('?', 1172, 89);
    ctx.font = 'bold 14px Verdana';
    ctx.fillText('grab a lantern!', 1172, 132);
  }
  // Standings tower.
  panel(ctx, 22, 452, 196, 246, 0.62);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('STANDINGS', 40, 478);
  state.order.forEach((k, i) => {
    const y = 506 + i * 24;
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.roundRect(40, y - 9, 22, 18, 5); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.font = `${k.isPlayer ? 'bold ' : ''}16px Verdana`;
    ctx.fillText(`${i + 1}. ${k.name}`, 72, y);
    ctx.fillStyle = '#bcd3ff'; ctx.font = '14px Verdana';
    ctx.fillText(k.finished ? 'FIN' : `L${Math.min(k.lap, state.laps)}`, 178, y);
  });
  // Speedometer.
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  panel(ctx, 486, 622, 308, 76);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px Verdana';
  ctx.fillText(`${kmh}`, 600, 662);
  ctx.fillStyle = '#bcd3ff'; ctx.font = 'bold 18px Verdana';
  ctx.fillText('km/h', 672, 670);
  ctx.fillStyle = player.boost > 0 ? '#ffd23f' : 'rgba(255,255,255,0.35)';
  ctx.font = 'bold 17px Verdana';
  ctx.fillText(player.boost > 0 ? '★ BOOST! ★' : (player.drift ? 'DRIFTING!' : ''), 640, 638);
  drawMinimap(ctx, state);
  if (state.flash && state.time < state.flash.until) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px Verdana';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(13,20,38,0.85)';
    ctx.strokeText(state.flash.text, 640, 150);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(state.flash.text, 640, 150);
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,30,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 76px Verdana';
  ctx.lineWidth = 12; ctx.strokeStyle = '#26324d';
  ctx.strokeText('LANTERN LOOP', 640, 196);
  ctx.fillStyle = '#ffd23f'; ctx.fillText('LANTERN LOOP', 640, 196);
  ctx.font = 'bold 44px Verdana';
  ctx.strokeText('KART GRAND PRIX', 640, 258);
  ctx.fillStyle = '#ffffff'; ctx.fillText('KART GRAND PRIX', 640, 258);
  panel(ctx, 340, 316, 600, 196, 0.82);
  ctx.fillStyle = '#ffffff'; ctx.font = '21px Verdana';
  const lines = [
    '3 laps · 8 karts · one very smug trophy',
    'Drive:  WASD / Arrows  or hold the mouse',
    'Drift:  SHIFT      Use item:  SPACE / click slot',
    'Grab glowing ? lanterns for boosts, shields',
    'and sticky mochi. Cross the FINISH first!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 352 + i * 34));
  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = 'bold 34px Verdana';
  ctx.fillText('PRESS ANY KEY OR CLICK TO RACE', 640, 586);
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 104px Verdana';
  ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(13,20,38,0.9)';
  const label = state.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!';
  ctx.strokeText(label, 640, 178);
  ctx.fillStyle = label === 'GO!' ? '#58d68d' : '#ffd23f';
  ctx.fillText(label, 640, 178);
  panel(ctx, 452, 548, 376, 46, 0.78);
  ctx.font = 'bold 24px Verdana'; ctx.fillStyle = '#ffffff';
  ctx.fillText('on the grid — engines ready…', 640, 572);
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,30,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const playerPos = state.order.indexOf(state.karts[0]) + 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px Verdana';
  ctx.lineWidth = 11; ctx.strokeStyle = '#26324d';
  const headline = playerPos === 1 ? '★ YOU WIN! ★' : `FINISHED ${playerPos}${['st', 'nd', 'rd'][playerPos - 1] || 'th'}`;
  ctx.strokeText(headline, 640, 118);
  ctx.fillStyle = '#ffd23f'; ctx.fillText(headline, 640, 118);
  panel(ctx, 390, 172, 500, 392, 0.88);
  state.order.forEach((k, i) => {
    const y = 212 + i * 44;
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.roundRect(436, y - 15, 40, 30, 8); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = k.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.font = `${k.isPlayer ? 'bold ' : ''}25px Verdana`;
    ctx.fillText(`${i + 1}.  ${k.name}`, 496, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#bcd3ff'; ctx.font = '21px Verdana';
    ctx.fillText(k.finishTime ? formatTime(k.finishTime) : '—', 848, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px Verdana';
  ctx.fillText('PRESS R FOR A REMATCH', 640, 620);
}
