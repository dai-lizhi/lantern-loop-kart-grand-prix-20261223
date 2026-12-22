// main.js — Lantern Loop Kart Grand Prix: race state machine tying the
// track, karts, items, input, sound and HUD together at 60 fps.
import { TRACK, START_INDEX, pointAt, buildScenery } from './track.js';
import { makeGrid, drivePlayer, driveRival, collideKarts, standings } from './karts.js';
import { makeItemBoxes, makeBoostPads, updateItems, useItem, ITEM_KINDS } from './items.js';
import { drawWorld, VIEW } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults } from './hud.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new SoundBank();
const LAPS = 3;

function freshState() {
  const karts = makeGrid();
  return {
    phase: 'title', time: 0, raceTime: 0, countdown: 3.6, lastCount: 4,
    karts, order: standings(karts), laps: LAPS,
    boxes: makeItemBoxes(), pads: makeBoostPads(), traps: [],
    scenery: buildScenery(), particles: [], events: [], flash: null,
    camera: { x: karts[0].x - VIEW.w / 2, y: karts[0].y - VIEW.h / 2 },
  };
}

let state = freshState();

function flash(text, seconds = 1.6) {
  state.flash = { text, until: state.time + seconds };
}

function startCountdown() {
  const keepScenery = state.scenery;
  state = freshState();
  state.scenery = keepScenery;
  state.phase = 'countdown';
  sound.unlock();
}

function updateLaps(kart) {
  const lap = kart.progress < 0 ? 1 : 1 + Math.floor(kart.progress / TRACK.count);
  if (lap > kart.lap && lap <= LAPS) {
    kart.lap = lap;
    if (kart.isPlayer) {
      flash(lap === LAPS ? 'FINAL LAP!' : `LAP ${lap}/${LAPS}`);
      sound.tone(784, 0.2, 'triangle', 0.14);
    }
  } else kart.lap = Math.max(kart.lap, Math.min(lap, LAPS));
  if (!kart.finished && kart.progress >= LAPS * TRACK.count) {
    kart.finished = true;
    kart.finishTime = state.raceTime;
    if (kart.isPlayer) {
      state.phase = 'finished';
      sound.fanfare();
      sound.setEngine(0, false);
    }
  }
}

function spawnParticles(kart, dt) {
  if (kart.drift && Math.abs(kart.speed) > 200 && Math.random() < 0.75) {
    state.particles.push({
      x: kart.x - Math.cos(kart.angle) * 18, y: kart.y - Math.sin(kart.angle) * 18,
      r: 5 + Math.random() * 7, life: 0.55,
    });
  }
  if (kart.boost > 0 && Math.random() < 0.6) {
    state.particles.push({
      x: kart.x - Math.cos(kart.angle) * 30, y: kart.y - Math.sin(kart.angle) * 30,
      r: 3 + Math.random() * 4, life: 0.3,
    });
  }
  void dt;
}

function handleEvents() {
  for (const ev of state.events) {
    if (ev.type === 'pickup') { flash(`GOT ${ITEM_KINDS[ev.item].label}!`, 1.2); sound.pickup(); }
    if (ev.type === 'use' && ev.item === 'boost') sound.boost();
    if (ev.type === 'pad') { flash('BOOST PAD!', 0.9); sound.boost(); }
    if (ev.type === 'spin') { flash('STUCK IN MOCHI!', 1.3); sound.spin(); }
    if (ev.type === 'shieldPop') { flash('SHIELD SAVED YOU!', 1.2); sound.pickup(); }
  }
  state.events.length = 0;
}

function step(dt) {
  state.time += dt;
  const player = state.karts[0];
  if (state.phase === 'title') {
    // Slow orbit over the grid behind the title.
    const mid = pointAt(START_INDEX - 34, 0);
    state.camera.x = mid.x - VIEW.w / 2 + Math.sin(state.time * 0.14) * 60;
    state.camera.y = mid.y - VIEW.h / 2 + Math.cos(state.time * 0.11) * 36;
    if (input.anyPressed) { input.anyPressed = false; startCountdown(); }
    return;
  }
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastCount && n >= 0) { state.lastCount = n; sound.count(n === 0); }
    const mid = pointAt(START_INDEX - 30, 0);
    state.camera.x += (mid.x - VIEW.w / 2 - state.camera.x) * Math.min(1, dt * 3);
    state.camera.y += (mid.y - VIEW.h / 2 - state.camera.y) * Math.min(1, dt * 3);
    if (state.countdown <= -0.55) { state.phase = 'racing'; flash('GO!', 0.8); }
    return;
  }
  if (state.phase === 'finished') {
    for (const k of state.karts) if (!k.isPlayer && !k.finished) driveRival(k, dt, state.raceTime, player.progress);
    player.speed *= Math.max(0, 1 - 1.4 * dt);
    player.x += Math.cos(player.angle) * player.speed * dt;
    player.y += Math.sin(player.angle) * player.speed * dt;
    state.order = standings(state.karts);
    if (input.keys.has('r')) { input.keys.delete('r'); startCountdown(); }
    return;
  }
  // Racing.
  state.raceTime += dt;
  if (input.takeItem()) useItem(state, player);
  drivePlayer(player, input.read(player.angle), dt);
  for (const k of state.karts) {
    if (k.isPlayer) continue;
    if (k.item && k.useIn !== undefined) {
      k.useIn -= dt;
      if (k.useIn <= 0) { useItem(state, k); k.useIn = undefined; }
    }
    if (!k.finished) driveRival(k, dt, state.raceTime, player.progress);
  }
  collideKarts(state.karts);
  updateItems(state, dt);
  handleEvents();
  for (const k of state.karts) { updateLaps(k); spawnParticles(k, dt); if (k.shield > 0) k.shield -= dt; }
  state.order = standings(state.karts);
  for (const p of state.particles) { p.life -= dt; p.r += dt * 14; }
  state.particles = state.particles.filter((p) => p.life > 0);
  const lookX = player.x + Math.cos(player.angle) * 90 - VIEW.w / 2;
  const lookY = player.y + Math.sin(player.angle) * 90 - VIEW.h / 2;
  state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 4.2);
  state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 4.2);
  sound.setEngine(player.speed / 620, true);
}

function draw() {
  drawWorld(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.phase === 'countdown') drawCountdown(ctx, state);
    if (state.phase === 'finished') drawResults(ctx, state);
  }
}

// Deterministic screenshot scenes (?shot=grid|race|item|finish) so the
// maker's screenshots are real renders of exactly these race moments.
function setupShot(name) {
  state = freshState();
  const place = (kart, indexFloat, lane, speed) => {
    const p = pointAt(indexFloat, lane);
    kart.x = p.x; kart.y = p.y; kart.angle = p.angle; kart.speed = speed;
    kart.index = ((Math.round(indexFloat) % TRACK.count) + TRACK.count) % TRACK.count;
    kart.lateral = lane;
  };
  if (name === 'grid') {
    state.phase = 'countdown'; state.countdown = 2.4;
    const mid = pointAt(START_INDEX - 30, 0);
    state.camera.x = mid.x - VIEW.w / 2; state.camera.y = mid.y - VIEW.h / 2;
  } else if (name === 'race' || name === 'item') {
    state.phase = 'racing'; state.raceTime = 74.32;
    const base = Math.floor(TRACK.count * 0.55);
    state.karts.forEach((k, i) => {
      place(k, base + [26, 44, 12, 58, -6, 70, -20, 84][i], [-18, 30, -44, 8, 40, -30, 18, -6][i], 360 - i * 12);
      k.progress = TRACK.count + (base - START_INDEX) + [26, 44, 12, 58, -6, 70, -20, 84][i];
      k.lap = 2;
    });
    state.karts[0].item = name === 'item' ? 'boost' : 'shield';
    state.karts[0].shield = name === 'race' ? 6 : 0;
    state.karts[1].boost = 1.2;
    state.karts[3].drift = 1;
    flash(name === 'item' ? 'GOT STAR BOOST!' : 'LAP 2/3', 99);
    const p = state.karts[0];
    state.camera.x = p.x - VIEW.w / 2 + 60; state.camera.y = p.y - VIEW.h / 2;
  } else if (name === 'finish') {
    state.phase = 'racing'; state.raceTime = 168.47;
    state.karts.forEach((k, i) => {
      const back = [6, -34, -58, -86, -118, -150, -186, -224][i];
      place(k, START_INDEX + back, [-14, 26, -38, 12, 42, -24, 30, -8][i], 395 - i * 16);
      k.progress = LAPS * TRACK.count + back;
      k.lap = 3;
    });
    state.karts[0].item = 'boost'; state.karts[0].boost = 1.1;
    flash('FINAL LAP — CROSS FIRST!', 99);
    const p = state.karts[0];
    state.camera.x = p.x - VIEW.w / 2 + 120; state.camera.y = p.y - VIEW.h / 2;
  }
  state.order = standings(state.karts);
  state.time = 12;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
