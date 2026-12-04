// Draws the cooking scene on a canvas for a given time in the timeline.
// The dish: chinese crystal shrimp dumplings (har gow / 蝦餃).

import {
  clamp01,
  clusterSpot,
  ease,
  easeBack,
  fillShape,
  fillingSpot,
  prawnDropAt,
  rollShape,
  steamed,
  wispOffset,
  wrapShape,
} from './anim';
import { drawDumpling, drawDumplingSitting, drawFillingMass, drawPrawn, drawPrawnPiece } from './food';
import { barrel, contact, flatDisc, gloss, litEllipse, rgba, TAU } from './shade';
import { STEP_STARTS, STEPS } from './recipe';

const WHOLE_PRAWNS = 6;
const PIECES = 12;

export interface SceneState {
  time: number; // seconds along the whole timeline
  done: boolean; // the last step finished: show the finished plate
}

export function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, state: SceneState): void {
  const t = state.time;
  const idx = stepIndex(t);
  const local = t - STEP_STARTS[idx]!;

  ctx.clearRect(0, 0, w, h);

  // Kitchen light falling on a warm counter.
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, 40, w * 0.5, h * 0.62, Math.max(w, h) * 0.85);
  bg.addColorStop(0, '#fff8ec');
  bg.addColorStop(0.55, '#f7ecd8');
  bg.addColorStop(1, '#e8d5b6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const scale = Math.min(w, h) / 420;
  ctx.save();
  ctx.translate(w / 2, h / 2 + 8);
  ctx.scale(scale, scale);

  switch (idx) {
    case 0:
      drawWrapperStep(ctx, local);
      break;
    case 1:
      drawFillingStep(ctx, local);
      break;
    case 2:
      drawWrapStep(ctx, local);
      break;
    case 3:
      drawSteamStep(ctx, local, state);
      break;
    default:
      drawServeStep(ctx, local, state);
      break;
  }

  ctx.restore();
}

function stepIndex(t: number): number {
  for (let i = STEPS.length - 1; i >= 0; i--) {
    if (t >= STEP_STARTS[i]!) return i;
  }
  return 0;
}

// ---------------------------------------------------------------- step 0
// The dough ball is pressed flat, then rolled thin under a wooden pin.

function drawWrapperStep(ctx: CanvasRenderingContext2D, t: number): void {
  drawBoard(ctx);
  const s = rollShape(t);

  // flour dust on the board
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let k = 0; k < 16; k++) {
    const p = clusterSpot(k, 128, 0.62);
    ctx.fillStyle = 'rgba(255, 252, 244, 0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 6, 5 + (k % 3) * 3, 2 + (k % 2) * 1.5, k, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  const rx = (46 + s.squash * 18) * (1 + s.roll * 0.62);
  const ry = (44 - s.squash * 26) * (1 + s.roll * 0.28) + 6;
  const y = 6 - s.squash * 4;

  contact(ctx, 0, y + ry * 0.75, rx * 1.05, ry * 0.4, 0.24);
  // still a ball while squashing (dome light), a rolled sheet afterwards (flat)
  if (s.squash < 0.7) {
    litEllipse(ctx, 0, y, rx, ry, '#fdf8ee', '#f0e6d1', '#cbb894', -0.36, 1.3);
  } else {
    flatDisc(ctx, 0, y, rx, ry, '#fbf6ea', '#d9caa9');
  }
  // rolled edge: a slightly firmer rim once the pin has been over it
  ctx.strokeStyle = rgba('#c2ad87', 0.5 + s.roll * 0.4);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
  gloss(ctx, 0, y, rx * 0.8, ry * 0.8, 0.5, 0.4);

  // flour puff kicked up by each pass of the pin
  if (s.puff > 0.05) {
    for (let k = 0; k < 5; k++) {
      const px = s.pinX + (k - 2) * 22;
      const a = s.puff * 0.28 * (1 - Math.abs(k - 2) / 3);
      ctx.fillStyle = `rgba(255, 253, 248, ${a})`;
      ctx.beginPath();
      ctx.ellipse(px, y - ry * 0.5 - k * 3, 16, 9, 0, 0, TAU);
      ctx.fill();
    }
  }

  // the pin: barrel plus handles, resting on the dough, lifting away at the end
  if (s.pinOn > 0.01) {
    const lift = (1 - s.pinOn) * 70;
    const py = y - ry * 0.62 - 12 - lift;
    ctx.save();
    ctx.globalAlpha = clamp01(0.2 + s.pinOn);
    contact(ctx, s.pinX, y - ry * 0.45 - lift * 0.15, 60, 9, 0.18 * s.pinOn);
    ctx.translate(s.pinX, py);
    barrel(ctx, 0, 0, 132, 26, '#e8c48f', '#9c7038');
    // wood grain
    ctx.strokeStyle = 'rgba(120, 86, 44, 0.28)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(-60, -8 + k * 7);
      ctx.bezierCurveTo(-20, -10 + k * 7, 20, -6 + k * 7, 60, -8 + k * 7);
      ctx.stroke();
    }
    // handles
    barrel(ctx, -84, 0, 40, 13, '#d9b483', '#8d6531');
    barrel(ctx, 84, 0, 40, 13, '#d9b483', '#8d6531');
    ctx.restore();
  }
}

// ---------------------------------------------------------------- step 1
// Prawns drop into a bowl, get chopped with a cleaver, then folded into a mass.

function drawFillingStep(ctx: CanvasRenderingContext2D, t: number): void {
  const s = fillShape(t);

  drawBowl(ctx);

  // contents clipped to the bowl mouth
  ctx.save();
  bowlMouth(ctx);
  ctx.clip();

  if (s.mix < 0.08) {
    for (let k = 0; k < WHOLE_PRAWNS; k++) {
      const at = prawnDropAt(k);
      const f = easeBack(t, at, at + 0.55);
      if (f <= 0) continue;
      const spot = clusterSpot(k, 52, 0.5);
      const y = spot.y - (1 - f) * 190;
      drawPrawn(ctx, spot.x, y, 15 * (1 - s.chop * 0.55), spot.x * 0.012 + k * 0.4, 0);
    }
    // chopped pieces replacing the whole ones as the cleaver works
    if (s.chop > 0) {
      ctx.globalAlpha = s.chop;
      for (let k = 0; k < PIECES; k++) {
        const spot = clusterSpot(k, 54, 0.5);
        const jitter = Math.sin(t * 7 + k * 2) * 2.5 * s.knifeDown;
        drawPrawnPiece(ctx, spot.x, spot.y + jitter, 7, k, 0);
      }
      ctx.globalAlpha = 1;
    }
  } else {
    drawFillingMass(ctx, 0, 4, 74, 26, 0, t);
  }
  ctx.restore();

  // cleaver rocking down onto the filling
  if (s.chop > 0.02 && s.mix < 0.4) {
    const rock = s.knifeDown * 0.16;
    const lift = (1 - s.chop) * 20 - s.knifeDown * 6;
    ctx.save();
    ctx.translate(0, -44 - lift);
    ctx.rotate(rock);
    contact(ctx, 0, 60 - lift * 0.4, 56, 8, 0.16);
    // blade
    const steel = ctx.createLinearGradient(0, -18, 0, 16);
    steel.addColorStop(0, '#f2f5f8');
    steel.addColorStop(0.5, '#c3cbd4');
    steel.addColorStop(1, '#8d97a3');
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(-62, -14);
    ctx.lineTo(52, -18);
    ctx.lineTo(52, 10);
    ctx.quadraticCurveTo(0, 22, -62, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-62, 12);
    ctx.quadraticCurveTo(0, 21, 52, 10);
    ctx.stroke();
    // handle overlapping the blade so the joint cannot gape
    barrel(ctx, 62, -6, 62, 16, '#7d5c3c', '#4a3220');
    ctx.restore();
  }

  // chopsticks stirring the mass together
  if (s.mix > 0.05) {
    const spin = s.mix * 4;
    ctx.save();
    ctx.translate(Math.cos(spin) * 12, -10 + Math.sin(spin) * 5);
    ctx.rotate(-0.5);
    ctx.strokeStyle = '#6f5136';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(96, -78);
    ctx.moveTo(10, 4);
    ctx.lineTo(104, -70);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- step 2
// Filling goes on the wrapper, the flap folds over, pleats close along the seam.

function drawWrapStep(ctx: CanvasRenderingContext2D, t: number): void {
  drawBoard(ctx);
  const s = wrapShape(t);

  const rx = 78 * (0.72 + s.disc * 0.28);
  const ry = 50 * (0.62 + s.disc * 0.38);

  contact(ctx, 0, ry * 0.8, rx * 1.02, ry * 0.22, 0.16);
  flatDisc(ctx, 0, 0, rx, ry, '#fbf6ea', '#d9caa9');
  ctx.strokeStyle = rgba('#c2ad87', 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.stroke();

  // filling arriving from the bowl
  if (s.mound < 1) {
    for (let k = 0; k < PIECES; k++) {
      const p = fillingSpot(k, t);
      if (p.gone) continue;
      drawPrawnPiece(ctx, p.x, p.y, 7, k, 0);
    }
  }
  if (s.mound > 0 && s.mound * (1 - s.seam) > 0.02) {
    const show = s.mound * (1 - s.seam);
    drawFillingMass(ctx, 0, -2, 40 * show + 8, 20 * show + 5, 0, t);
  }

  // the wrapper flap folding over the filling
  if (s.flap > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp01(s.flap);
    ctx.fillStyle = rgba('#f4ead6', 0.9);
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry * (0.4 + s.flap * 1.5), rx, 0);
    ctx.quadraticCurveTo(0, ry * 0.5, -rx, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#c2ad87', 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // the dumpling body taking shape as the seam closes (it rests on the wrapper,
  // so no cast shadow of its own here)
  if (s.seam > 0.02) {
    drawDumpling(ctx, 0, -6 * s.seam, 0.76 + s.seam * 0.3, 0, 0, s.pleats);
  }
}

// ---------------------------------------------------------------- step 3
// In the basket: the skin turns from paste to glass, the prawns turn pink.

function drawSteamStep(ctx: CanvasRenderingContext2D, t: number, state: SceneState): void {
  const total = STEPS[3]!.seconds;
  const steam = state.done ? 1 : clamp01(t / (total * 0.8));
  const { crystal, prawn } = steamed(steam);

  // the basket rests on the stove: a soft ground shadow only. A drawn pot rim
  // always pokes out at the sides, wider than the basket it sits behind.
  contact(ctx, 0, 86, 196, 24, 0.34);
  drawBasket(ctx);

  const spots: [number, number][] = [
    [-74, 8],
    [66, 16],
    [-4, -30],
  ];
  for (const [dx, dy] of spots) {
    drawDumplingSitting(ctx, dx, dy, 0.94, crystal, prawn, 11);
  }

  drawSteam(ctx, t, 0.4 + crystal * 0.6, -10);
}

// ---------------------------------------------------------------- step 4

function drawServeStep(ctx: CanvasRenderingContext2D, t: number, state: SceneState): void {
  const arrive = ease(t, 0.3, 2.4);

  // plate
  contact(ctx, 0, 44, 170, 30, 0.3);
  litEllipse(ctx, 0, 10, 158, 62, '#ffffff', '#e9eef3', '#b9c3cd', -0.32, 1.32);
  litEllipse(ctx, 0, 4, 138, 52, '#ffffff', '#f4f7fa', '#cfd8e0', -0.3, 1.3);
  gloss(ctx, 0, 4, 130, 46, 0.7, 0.3);

  // soy dish
  contact(ctx, 152, 66, 40, 14, 0.26);
  litEllipse(ctx, 152, 58, 38, 19, '#ffffff', '#eef1f5', '#bcc6d0', -0.3, 1.3);
  litEllipse(ctx, 152, 56, 29, 14, '#5b3a24', '#33200f', '#1d1208', -0.34, 1.3);
  gloss(ctx, 152, 56, 26, 12, 0.5, 0.3);

  const spots: [number, number][] = [
    [-74, 10],
    [4, 28],
    [72, -8],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [dx, dy] = spots[i]!;
    const f = clamp01(arrive * 1.35 - i * 0.18);
    if (f <= 0) continue;
    drawDumplingSitting(ctx, dx, dy - (1 - f) * 130, 0.6 + f * 0.42, 1, 1, 11);
  }

  // chopsticks arriving, then lifting the last dumpling clear of the plate
  const lift = ease(t, 3.2, 4.6);
  const [gx, gy] = [72, -8 - lift * 54];
  if (arrive > 0.55) {
    ctx.save();
    ctx.globalAlpha = clamp01((arrive - 0.55) / 0.3);
    for (const [off, tilt] of [
      [-9, -0.06],
      [9, 0.05],
    ] as [number, number][]) {
      ctx.save();
      ctx.translate(gx + off, gy + 6);
      ctx.rotate(-0.62 + tilt + lift * 0.1);
      barrel(ctx, 62, 0, 150, 8, '#8a6844', '#4e3620');
      ctx.restore();
    }
    ctx.restore();
    if (lift > 0.05) {
      drawDumpling(ctx, gx, gy + 12, 0.9 + lift * 0.1, 1, 1, 11);
    }
  }

  if (state.done || t > 4) {
    drawSteam(ctx, t * 1.6, 0.5, -30);
  }
}

// ---------------------------------------------------------------- props

function drawBoard(ctx: CanvasRenderingContext2D): void {
  // A rectangular board, not an ellipse: the ellipse read as a baked potato.
  const bx = -196;
  const by = -96;
  const bw = 392;
  const bh = 196;
  contact(ctx, 0, 104, 200, 26, 0.28);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 34);
  ctx.clip();

  const g = ctx.createLinearGradient(0, by, 0, by + bh);
  g.addColorStop(0, '#e4bd88');
  g.addColorStop(0.45, '#c8965c');
  g.addColorStop(1, '#a2763f');
  ctx.fillStyle = g;
  ctx.fillRect(bx, by, bw, bh);

  // grain
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#7d5528';
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 8; k++) {
    const y = by + 14 + k * 25;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.bezierCurveTo(bx + bw * 0.33, y + 6, bx + bw * 0.66, y - 6, bx + bw, y + 3);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(122, 84, 42, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 34);
  ctx.stroke();

  // light along the top edge
  ctx.strokeStyle = 'rgba(255, 241, 212, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx + 40, by + 3);
  ctx.lineTo(bx + bw - 40, by + 3);
  ctx.stroke();
}

function drawBowl(ctx: CanvasRenderingContext2D): void {
  contact(ctx, 0, 96, 130, 26, 0.3);
  // body
  ctx.beginPath();
  ctx.moveTo(-116, -18);
  ctx.quadraticCurveTo(-104, 96, 0, 100);
  ctx.quadraticCurveTo(104, 96, 116, -18);
  ctx.closePath();
  const g = ctx.createLinearGradient(-116, 0, 116, 90);
  g.addColorStop(0, '#aab6c4');
  g.addColorStop(0.4, '#7e8c9c');
  g.addColorStop(1, '#4d5866');
  ctx.fillStyle = g;
  ctx.fill();
  // rim
  litEllipse(ctx, 0, -18, 116, 32, '#dfe6ee', '#a9b5c3', '#6f7c8b', -0.3, 1.3);
  // inside
  litEllipse(ctx, 0, -14, 100, 26, '#3f4a57', '#576372', '#78848f', -0.2, 1.2);
  gloss(ctx, 0, -18, 112, 30, 0.5, 0.24);
}

/** The bowl's interior, as a path ready to clip contents into. */
function bowlMouth(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.ellipse(0, -12, 98, 30, 0, 0, TAU);
  ctx.closePath();
}

function drawBasket(ctx: CanvasRenderingContext2D): void {
  contact(ctx, 0, 66, 190, 34, 0.34);
  // side of the basket
  const side = ctx.createLinearGradient(0, -10, 0, 60);
  side.addColorStop(0, '#e0bd7f');
  side.addColorStop(0.5, '#c39a56');
  side.addColorStop(1, '#8e6a34');
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(-180, 8);
  ctx.lineTo(-180, 44);
  ctx.quadraticCurveTo(0, 78, 180, 44);
  ctx.lineTo(180, 8);
  ctx.quadraticCurveTo(0, 42, -180, 8);
  ctx.closePath();
  ctx.fill();
  // woven bands on the side
  ctx.strokeStyle = 'rgba(120, 84, 40, 0.35)';
  ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    const x = -135 + k * 90;
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.quadraticCurveTo(x + 10, 34, x, 52);
    ctx.stroke();
  }
  // rim
  litEllipse(ctx, 0, 8, 182, 64, '#f0d49b', '#d3ad6b', '#9a7238', -0.3, 1.32);
  // base slats
  litEllipse(ctx, 0, 16, 168, 54, '#c9a463', '#b18a4c', '#7e5a2c', -0.2, 1.25);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 16, 168, 54, 0, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(94, 66, 32, 0.5)';
  ctx.lineWidth = 4;
  for (let k = -6; k <= 6; k++) {
    ctx.beginPath();
    ctx.moveTo(k * 28, -40);
    ctx.lineTo(k * 28, 72);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226, 196, 140, 0.5)';
  ctx.lineWidth = 2;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(-170, 16 + k * 20);
    ctx.lineTo(170, 16 + k * 20);
    ctx.stroke();
  }
  ctx.restore();
  // rim highlight
  ctx.strokeStyle = 'rgba(255, 244, 216, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 8, 178, 61, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

/** Rising steam: soft columns that widen and thin as they climb. */
function drawSteam(ctx: CanvasRenderingContext2D, t: number, strength: number, baseY: number): void {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const w = wispOffset(i);
    const rise = (t * w.speed + i * 40) % 230;
    const y = baseY - rise;
    const fade = strength * clamp01(1 - rise / 230) * clamp01(rise / 34);
    if (fade <= 0.02) continue;
    const grow = 1 + rise / 90;
    const sway = Math.sin(t * 1.1 + w.phase) * 16 * grow + w.drift * rise * 0.22;
    // cool-tinted vapour: plain white is invisible on the warm background
    const g = ctx.createRadialGradient(w.x + sway, y, 0, w.x + sway, y, 36 * grow);
    g.addColorStop(0, `rgba(222, 235, 247, ${fade * 0.85})`);
    g.addColorStop(0.55, `rgba(228, 239, 249, ${fade * 0.42})`);
    g.addColorStop(1, 'rgba(232, 241, 250, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(w.x + sway, y, 32 * grow, 26 * grow, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
