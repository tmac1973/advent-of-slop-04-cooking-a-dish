// The edible things: prawns in three states (whole, chopped, cooked inside a
// dumpling), the seasoned filling, and the dumpling itself from raw to crystal.

import { clamp01, clusterSpot } from './anim';
import { contact, gloss, litEllipse, mix, quadAt, rgba, TAU } from './shade';

const RAW = '#b8ada4';
const RAW_HI = '#d8d0c6';
const RAW_LO = '#8f8479';
const COOK = '#ff9a72';
const COOK_HI = '#ffc9a8';
const COOK_LO = '#e2664a';

/**
 * A whole prawn: a fat crescent with segment bands and a small tail.
 * `cook` 0 = grey and raw, 1 = pink and cooked.
 */
export function drawPrawn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  cook: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size, size);

  const body = mix(RAW, COOK, cook);
  const hi = mix(RAW_HI, COOK_HI, cook);
  const lo = mix(RAW_LO, COOK_LO, cook);

  // tail fan
  ctx.fillStyle = mix('#a9a49c', '#f08a63', cook);
  ctx.beginPath();
  ctx.moveTo(0.62, -0.1);
  ctx.lineTo(1.02, -0.42);
  ctx.lineTo(1.06, 0.06);
  ctx.closePath();
  ctx.fill();

  // body: a fat crescent, drawn as a thick round-capped arc so it reads as a
  // curled prawn rather than a sector of a ring.
  const mid = 0.6;
  const band = 0.52;
  const g = ctx.createLinearGradient(0, -0.5, 0, 0.7);
  g.addColorStop(0, hi);
  g.addColorStop(0.55, body);
  g.addColorStop(1, lo);
  ctx.lineCap = 'round';
  ctx.lineWidth = band;
  ctx.strokeStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, mid, Math.PI * 0.1, Math.PI * 1.0);
  ctx.stroke();

  // segment bands across the body
  ctx.strokeStyle = rgba(mix('#8b8177', '#d8593a', cook), 0.45);
  ctx.lineWidth = 0.09;
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const a = Math.PI * (0.2 + k * 0.2);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (mid - band * 0.44), Math.sin(a) * (mid - band * 0.44));
    ctx.lineTo(Math.cos(a) * (mid + band * 0.44), Math.sin(a) * (mid + band * 0.44));
    ctx.stroke();
  }

  // belly sheen
  ctx.strokeStyle = `rgba(255,255,255,${0.3 + cook * 0.2})`;
  ctx.lineWidth = 0.1;
  ctx.beginPath();
  ctx.arc(0, 0, mid + band * 0.2, Math.PI * 0.35, Math.PI * 0.7);
  ctx.stroke();

  ctx.restore();
}

/** A chopped piece: a small rounded chunk, colour lerping as it cooks. */
export function drawPrawnPiece(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  seed: number,
  cook: number,
): void {
  const body = mix(RAW, COOK, cook);
  const hi = mix(RAW_HI, COOK_HI, cook);
  litEllipse(ctx, x, y, r, r * (0.72 + ((seed * 7) % 5) * 0.05), hi, body, mix(RAW_LO, COOK_LO, cook), -0.3, 1.2);
  ctx.fillStyle = `rgba(255,255,255,0.35)`;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.3, r * 0.24, r * 0.14, -0.5, 0, TAU);
  ctx.fill();
}

/** The mixed filling as one cohesive mass, studded with greens and prawn. */
export function drawFillingMass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  cook: number,
  t: number,
): void {
  litEllipse(ctx, x, y, rx, ry, mix('#c9bfae', '#f0b79c', cook), mix('#a8a08f', '#e08a68', cook), mix('#7d7666', '#b85a3e', cook));
  // spring onion flecks
  for (let k = 0; k < 14; k++) {
    const p = clusterSpot(k, rx * 0.78, ry / rx);
    ctx.fillStyle = k % 3 === 0 ? '#7f9a4e' : '#9bb463';
    ctx.save();
    ctx.translate(x + p.x, y + p.y);
    ctx.rotate(k * 1.3 + Math.sin(t + k) * 0.08);
    ctx.beginPath();
    ctx.roundRect(-3.2, -1.6, 6.4, 3.2, 1.6);
    ctx.fill();
    ctx.restore();
  }
  // prawn chunks riding in the mass
  for (let k = 0; k < 7; k++) {
    const p = clusterSpot(k + 3, rx * 0.62, ry / rx);
    drawPrawnPiece(ctx, x + p.x, y + p.y, rx * 0.13, k, cook);
  }
  gloss(ctx, x, y, rx, ry, 0.4, 0.4);
}

/**
 * A dumpling. `crystal` 0 = opaque paste, 1 = glass. `prawn` is how cooked the
 * filling looks through the skin. Pleats fan along the crown seam.
 */
export function drawDumpling(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  crystal: number,
  prawn: number,
  pleats = 11,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);

  const top: [number, number] = [-54, 10];
  const ctl: [number, number] = [0, -56];
  const end: [number, number] = [54, 10];

  // body
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  ctx.quadraticCurveTo(ctl[0], ctl[1], end[0], end[1]);
  ctx.quadraticCurveTo(0, 30, top[0], top[1]);
  ctx.closePath();

  const skinHi = mix('#fbf6ea', '#ffffff', crystal * 0.6);
  const skinMid = mix('#efe4cd', '#f6f1e8', crystal);
  const skinLo = mix('#d3c3a4', '#d9d2c4', crystal);
  ctx.save();
  ctx.clip();
  litEllipse(ctx, 0, -12, 58, 44, skinHi, skinMid, skinLo, -0.36, 1.3);

  // prawns sit behind the skin, then a wash of dough is laid over them: opaque
  // paste when raw, almost clear once steamed to glass.
  // the prawns glow through the skin as soft blushes, never as cut-outs
  const show = 0.12 + crystal * 0.6;
  for (let k = 0; k < 3; k++) {
    const px = -18 + k * 17;
    const py = -14 + (k % 2) * 9;
    const tone = mix('#c9b8ab', '#ff8a5e', prawn);
    const g = ctx.createRadialGradient(px, py, 0, px, py, 21);
    g.addColorStop(0, rgba(tone, 0.7 * show));
    g.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, 21, 14, 0.3 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  // a veil of dough over the top: opaque paste when raw, near-clear once glassy
  ctx.fillStyle = rgba(mix('#efe4cd', '#f8f4ee', crystal), 1 - crystal * 0.5);
  ctx.fillRect(-60, -60, 120, 100);

  // belly shadow so it sits in the light
  const shade = ctx.createLinearGradient(0, 4, 0, 30);
  shade.addColorStop(0, 'rgba(150, 120, 80, 0)');
  shade.addColorStop(1, `rgba(150, 120, 80, ${0.3 - crystal * 0.12})`);
  ctx.fillStyle = shade;
  ctx.fillRect(-60, 4, 120, 30);
  ctx.globalAlpha = 1;

  // pleats: a scalloped rope along the crown, each fold an overlapping arc
  const n = Math.max(0, Math.min(11, Math.round(pleats)));
  for (let k = 0; k < n; k++) {
    const u0 = k / 11;
    const u1 = (k + 1.35) / 11;
    const [ax, ay] = quadAt(top, ctl, end, Math.min(1, u0));
    const [bx, by] = quadAt(top, ctl, end, Math.min(1, u1));
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;

    ctx.beginPath();
    ctx.moveTo(ax, ay + 2);
    ctx.quadraticCurveTo(mx, my + 22, bx, by + 3);
    ctx.quadraticCurveTo(mx, my + 7, ax, ay + 2);
    ctx.closePath();
    ctx.fillStyle = rgba(mix('#efe6d2', '#faf6ee', crystal), 0.92);
    ctx.fill();
    ctx.strokeStyle = rgba(mix('#c2ab7f', '#ded6c6', crystal), 0.85);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // sheen kept inside the body so nothing floats past the silhouette
  ctx.strokeStyle = `rgba(255, 253, 246, ${0.4 + crystal * 0.25})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-8, 2, 34, Math.PI * 1.06, Math.PI * 1.44);
  ctx.stroke();
  ctx.restore();

  // rim light on the crown
  ctx.strokeStyle = rgba(mix('#c3ae86', '#f2ece0', crystal), 0.9);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  ctx.quadraticCurveTo(ctl[0], ctl[1], end[0], end[1]);
  ctx.stroke();

  ctx.restore();
}

/** Dumpling resting on a surface, with its contact shadow. */
export function drawDumplingSitting(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  crystal: number,
  prawn: number,
  pleats = 11,
): void {
  contact(ctx, x, y + 14 * size, 46 * size, 12 * size, 0.26);
  drawDumpling(ctx, x, y, size, crystal, prawn, pleats);
}

export const prawnColour = (cook: number): string => mix(RAW, COOK, cook);
