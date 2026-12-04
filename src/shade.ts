// Lighting and paint primitives. Everything here is about making flat shapes
// look like objects with volume: dome shading, contact shadows, glossy sweeps.

import { clamp01 } from './anim';

export const TAU = Math.PI * 2;

/** Accepts both '#rrggbb' and the 'rgb(r,g,b)' that mix() returns. */
function rgbOf(color: string): [number, number, number] {
  if (color.startsWith('#')) {
    const v = parseInt(color.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  const m = /rgba?\(([^)]+)\)/.exec(color);
  if (m === null) return [0, 0, 0];
  const p = m[1]!.split(',').map((n) => Math.round(Number(n.trim())));
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];
}

export function mix(a: string, b: string, t: number): string {
  const pa = rgbOf(a);
  const pb = rgbOf(b);
  const k = clamp01(t);
  const c = pa.map((p, i) => Math.round(p + (pb[i]! - p) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = rgbOf(hex);
  return `rgba(${r},${g},${b},${clamp01(a)})`;
}

/**
 * An ellipse shaded like a dome: brightest at (hl, hl in unit space, default
 * upper left), darkest at the far edge. This one helper is what stops the
 * scene looking like coloured paper cut-outs.
 */
export function litEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  hi: string,
  mid: string,
  lo: string,
  hl = -0.34,
  hr = 1.28,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(Math.max(0.001, rx), Math.max(0.001, ry));
  const g = ctx.createRadialGradient(hl, hl * (ry > 0 ? 0.9 : 0), 0.04, 0.1, 0.15, hr);
  g.addColorStop(0, hi);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Shading for a thin flat shape seen at an angle: light across it, no dome. */
export function flatDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  hi: string,
  lo: string,
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y - ry, x, y + ry);
  g.addColorStop(0, hi);
  g.addColorStop(0.6, mix(hi, lo, 0.28));
  g.addColorStop(1, lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Soft shadow an object casts where it meets a surface. */
export function contact(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.22): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.001, rx), Math.max(0.001, ry));
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(96, 66, 34, ${a})`);
  g.addColorStop(0.6, `rgba(96, 66, 34, ${a * 0.55})`);
  g.addColorStop(1, 'rgba(96, 66, 34, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A rounded bar with light across its width: rolling pins, chopsticks, handles. */
export function barrel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  hi: string,
  lo: string,
  r = h / 2,
): void {
  const g = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
  g.addColorStop(0, hi);
  g.addColorStop(0.42, mix(hi, lo, 0.35));
  g.addColorStop(1, lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
  ctx.fill();
}

/** Thin bright sweep near the top of a shape: the sheen on wet dough or glaze. */
export function gloss(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  a = 0.5,
  span = 0.55,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.strokeStyle = `rgba(255, 253, 246, ${clamp01(a)})`;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  ctx.arc(0.06, 0.12, 0.72, -Math.PI * (0.5 + span * 0.5), -Math.PI * (0.5 - span * 0.5));
  ctx.stroke();
  ctx.restore();
}

/** Point on a quadratic bezier, for placing details along a curved edge. */
export function quadAt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  u: number,
): [number, number] {
  const m = 1 - u;
  return [
    m * m * p0[0] + 2 * m * u * p1[0] + u * u * p2[0],
    m * m * p0[1] + 2 * m * u * p1[1] + u * u * p2[1],
  ];
}
