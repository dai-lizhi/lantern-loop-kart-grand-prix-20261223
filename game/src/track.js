// track.js — the Lantern Loop circuit: a closed spline through hand-placed
// control points, sampled into a centreline with tangents, kerbs and scenery.
export const WORLD = { w: 2400, h: 1600 };
export const ROAD_HALF = 92;

const CONTROL = [
  [420, 1180], [330, 820], [430, 470], [760, 300], [1120, 380],
  [1330, 210], [1700, 250], [1980, 480], [1880, 820], [2050, 1120],
  [1720, 1330], [1280, 1180], [980, 1360], [640, 1330],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(samplesPerSpan = 46) {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < samplesPerSpan; s++) pts.push(catmull(p0, p1, p2, p3, s / samplesPerSpan));
  }
  const m = pts.length;
  const centre = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % m], [px, py] = pts[(i - 1 + m) % m];
    let tx = nx - px, ty = ny - py;
    const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
    return { x, y, tx, ty, nx: -ty, ny: tx };
  });
  let length = 0;
  for (let i = 0; i < m; i++) {
    const a = centre[i], b = centre[(i + 1) % m];
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return { centre, length, count: m };
}

export const TRACK = buildTrack();

// Start/finish sits on the long southern straight.
export const START_INDEX = Math.floor(TRACK.count * 0.86);

export function pointAt(indexFloat, lateral = 0) {
  const m = TRACK.count;
  const i = ((Math.floor(indexFloat) % m) + m) % m;
  const f = indexFloat - Math.floor(indexFloat);
  const a = TRACK.centre[i], b = TRACK.centre[(i + 1) % m];
  const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
  const nx = a.nx + (b.nx - a.nx) * f, ny = a.ny + (b.ny - a.ny) * f;
  const tx = a.tx + (b.tx - a.tx) * f, ty = a.ty + (b.ty - a.ty) * f;
  return { x: x + nx * lateral, y: y + ny * lateral, tx, ty, nx, ny, angle: Math.atan2(ty, tx) };
}

// Nearest centreline sample near a hint index (karts only move a little per frame).
export function nearestIndex(x, y, hint) {
  const m = TRACK.count;
  let best = hint, bestD = Infinity;
  for (let d = -70; d <= 70; d++) {
    const i = (((hint + d) % m) + m) % m;
    const c = TRACK.centre[i];
    const dd = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y);
    if (dd < bestD) { bestD = dd; best = i; }
  }
  const c = TRACK.centre[best];
  const lateral = (x - c.x) * c.nx + (y - c.y) * c.ny;
  return { index: best, lateral, dist: Math.sqrt(bestD) };
}

export function wrapDelta(a, b) {
  const m = TRACK.count;
  let d = (a - b) % m;
  if (d > m / 2) d -= m;
  if (d < -m / 2) d += m;
  return d;
}

// Deterministic scenery: lanterns line the kerbs, pines and rocks fill the infield.
export function buildScenery() {
  const items = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < TRACK.count; i += 16) {
    const side = (i / 16) % 2 === 0 ? 1 : -1;
    const p = pointAt(i, side * (ROAD_HALF + 34));
    items.push({ kind: 'lantern', x: p.x, y: p.y, hue: [18, 45, 340, 190][(i / 16) % 4 | 0] });
  }
  for (let k = 0; k < 260; k++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    let clear = true;
    for (let i = 0; i < TRACK.count; i += 6) {
      const c = TRACK.centre[i];
      if ((c.x - x) ** 2 + (c.y - y) ** 2 < (ROAD_HALF + 56) ** 2) { clear = false; break; }
    }
    if (clear) items.push({ kind: rnd() < 0.78 ? 'pine' : 'rock', x, y, s: 0.7 + rnd() * 0.9, r: rnd() * 6.28 });
  }
  return items;
}
