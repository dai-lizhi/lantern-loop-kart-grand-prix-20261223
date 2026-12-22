// karts.js — the eight racers: physics for the player kart, a racing-line
// brain for the seven rivals, drift, boost and spin-out states.
import { TRACK, ROAD_HALF, START_INDEX, pointAt, nearestIndex, wrapDelta } from './track.js';

export const RACERS = [
  { name: 'YOU', body: '#ffcf3f', trim: '#e2543e', helmet: '#fff3d6', skill: 1 },
  { name: 'MISO', body: '#e2543e', trim: '#7c2d12', helmet: '#ffe9c9', skill: 0.965 },
  { name: 'PUDDING', body: '#7ec8e3', trim: '#1d5f7a', helmet: '#eaf7ff', skill: 0.95 },
  { name: 'BASIL', body: '#58b368', trim: '#1f5c2e', helmet: '#eaffea', skill: 0.94 },
  { name: 'PLUM', body: '#b388eb', trim: '#5b2a86', helmet: '#f3eaff', skill: 0.93 },
  { name: 'COCOA', body: '#c98a5a', trim: '#6b3a1d', helmet: '#fff1e0', skill: 0.92 },
  { name: 'SODA', body: '#4fd1c5', trim: '#14665e', helmet: '#e6fffa', skill: 0.905 },
  { name: 'PEPPER', body: '#f2f2f2', trim: '#333a45', helmet: '#ffe3e3', skill: 0.89 },
];

export function makeGrid() {
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const idx = START_INDEX - 14 - row * 15;
    const p = pointAt(idx, col === 0 ? -42 : 42);
    return {
      ...r, id: i, isPlayer: i === 0,
      x: p.x, y: p.y, angle: p.angle, speed: 0, steer: 0,
      index: ((idx % TRACK.count) + TRACK.count) % TRACK.count,
      lateral: col === 0 ? -42 : 42, progress: -14 - row * 15,
      lap: 1, finished: false, finishTime: 0,
      boost: 0, spin: 0, shield: 0, drift: 0, item: null,
      lane: (i % 3 - 1) * 34, wobble: i * 1.7, offRoad: false,
    };
  });
}

const MAX_SPEED = 430, ACCEL = 300, BRAKE = 460;

export function drivePlayer(k, input, dt) {
  if (k.spin > 0) { k.spin -= dt; k.speed *= Math.max(0, 1 - 3.2 * dt); k.angle += 9 * dt; }
  const boosting = k.boost > 0;
  if (boosting) k.boost -= dt;
  const top = (boosting ? MAX_SPEED * 1.45 : MAX_SPEED) * (k.offRoad ? 0.45 : 1);
  if (input.up) k.speed += (boosting ? ACCEL * 1.5 : ACCEL) * dt;
  else if (input.down) k.speed -= BRAKE * dt;
  else k.speed -= k.speed * 0.55 * dt;
  k.speed = Math.max(-120, Math.min(top, k.speed));
  const grip = input.drift && Math.abs(k.speed) > 180 ? 1.55 : 1;
  k.drift = input.drift && Math.abs(k.speed) > 180 ? Math.sign(input.steer || 1) : 0;
  const turn = 2.35 * grip * Math.min(1, Math.abs(k.speed) / 190) * Math.sign(k.speed || 1);
  if (k.spin <= 0) k.angle += input.steer * turn * dt;
  k.steer = input.steer;
  move(k, dt);
}

export function driveRival(k, dt, raceTime, playerProgress) {
  if (k.spin > 0) { k.spin -= dt; k.speed *= Math.max(0, 1 - 3.2 * dt); k.angle += 9 * dt; move(k, dt); return; }
  if (k.boost > 0) k.boost -= dt;
  // Rubber-banding keeps the pack honest but beatable.
  const gap = playerProgress - k.progress;
  const catchUp = Math.max(-0.035, Math.min(0.05, gap / 9000));
  const lookAhead = 26 + Math.abs(k.speed) / 9;
  const wob = Math.sin(raceTime * 0.7 + k.wobble) * 16;
  const target = pointAt(k.index + lookAhead, k.lane + wob);
  const want = Math.atan2(target.y - k.y, target.x - k.x);
  let diff = want - k.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  k.steer = Math.max(-1, Math.min(1, diff * 2.4));
  k.angle += k.steer * 2.5 * Math.min(1, Math.abs(k.speed) / 190) * dt;
  const cornerSlow = 1 - Math.min(0.42, Math.abs(diff) * 0.55);
  const top = MAX_SPEED * (k.skill + catchUp) * cornerSlow * (k.boost > 0 ? 1.4 : 1) * (k.offRoad ? 0.5 : 1);
  k.speed += Math.sign(top - k.speed) * Math.min(Math.abs(top - k.speed), ACCEL * 0.92 * dt);
  k.drift = Math.abs(diff) > 0.55 && k.speed > 240 ? Math.sign(diff) : 0;
  move(k, dt);
}

function move(k, dt) {
  k.x += Math.cos(k.angle) * k.speed * dt;
  k.y += Math.sin(k.angle) * k.speed * dt;
  const near = nearestIndex(k.x, k.y, k.index);
  const delta = wrapDelta(near.index, k.index);
  k.progress += delta;
  k.index = near.index;
  k.lateral = near.lateral;
  k.offRoad = Math.abs(near.lateral) > ROAD_HALF - 6;
}

export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < 34 * 34) {
        const d = Math.sqrt(d2), push = (34 - d) / 2;
        a.x -= dx / d * push; a.y -= dy / d * push;
        b.x += dx / d * push; b.y += dy / d * push;
        const swap = (a.speed - b.speed) * 0.18;
        a.speed -= swap; b.speed += swap;
      }
    }
  }
}

export function standings(karts) {
  return [...karts].sort((a, b) => (b.finished - a.finished) || (a.finishTime && b.finishTime ? a.finishTime - b.finishTime : b.progress - a.progress));
}
