// items.js — glowing item lanterns on the track and the three things they
// hand out: a Star Boost, a Bubble Shield and a Sticky Mochi trap.
import { TRACK, pointAt } from './track.js';

export const ITEM_KINDS = {
  boost: { label: 'STAR BOOST', colour: '#ffd23f', glyph: '★' },
  shield: { label: 'BUBBLE SHIELD', colour: '#7ec8e3', glyph: '◯' },
  mochi: { label: 'STICKY MOCHI', colour: '#ffb7d5', glyph: '●' },
};

export function makeItemBoxes() {
  const boxes = [];
  const rows = [0.06, 0.22, 0.38, 0.55, 0.71, 0.9];
  for (const f of rows) {
    for (const lane of [-48, 0, 48]) {
      const idx = Math.floor(TRACK.count * f);
      const p = pointAt(idx, lane);
      boxes.push({ x: p.x, y: p.y, index: idx, lane, active: true, timer: 0, phase: boxes.length * 0.9 });
    }
  }
  return boxes;
}

export function makeBoostPads() {
  return [0.14, 0.47, 0.68].map((f) => {
    const idx = Math.floor(TRACK.count * f);
    const p = pointAt(idx, 0);
    return { x: p.x, y: p.y, angle: p.angle, index: idx };
  });
}

export function rollItem(position, total) {
  // Racers at the back draw stronger help, like any good party racer.
  const r = Math.random();
  const back = total > 1 ? (position - 1) / (total - 1) : 0;
  if (r < 0.34 + back * 0.34) return 'boost';
  if (r < 0.72) return 'shield';
  return 'mochi';
}

export function updateItems(state, dt) {
  for (const box of state.boxes) {
    if (!box.active) { box.timer -= dt; if (box.timer <= 0) box.active = true; }
  }
  for (const kart of state.karts) {
    if (kart.finished) continue;
    for (const box of state.boxes) {
      if (!box.active || kart.item) continue;
      if ((kart.x - box.x) ** 2 + (kart.y - box.y) ** 2 < 30 * 30) {
        box.active = false; box.timer = 6;
        const pos = state.order.indexOf(kart) + 1;
        kart.item = rollItem(pos, state.karts.length);
        if (kart.isPlayer) state.events.push({ type: 'pickup', item: kart.item });
        if (!kart.isPlayer) kart.useIn = 1.2 + Math.random() * 2.4;
      }
    }
    for (const pad of state.pads) {
      if ((kart.x - pad.x) ** 2 + (kart.y - pad.y) ** 2 < 44 * 44 && kart.boost <= 0) {
        kart.boost = Math.max(kart.boost, 0.85);
        if (kart.isPlayer) state.events.push({ type: 'pad' });
      }
    }
    for (const trap of state.traps) {
      if (trap.owner === kart.id || trap.arm > 0) continue;
      if ((kart.x - trap.x) ** 2 + (kart.y - trap.y) ** 2 < 26 * 26) {
        trap.dead = true;
        if (kart.shield > 0) { kart.shield = 0; if (kart.isPlayer) state.events.push({ type: 'shieldPop' }); }
        else { kart.spin = 1.15; if (kart.isPlayer) state.events.push({ type: 'spin' }); }
      }
    }
  }
  state.traps = state.traps.filter((t) => !t.dead);
  for (const trap of state.traps) if (trap.arm > 0) trap.arm -= dt;
}

export function useItem(state, kart) {
  if (!kart.item || kart.finished) return;
  const kind = kart.item;
  kart.item = null;
  if (kind === 'boost') kart.boost = Math.max(kart.boost, 1.7);
  else if (kind === 'shield') kart.shield = 9;
  else state.traps.push({
    x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34,
    owner: kart.id, arm: 0.7, dead: false,
  });
  if (kart.isPlayer) state.events.push({ type: 'use', item: kind });
}
