// Pure animation math for the cooking scene. No canvas here: every function
// maps a time (seconds) to numbers, so it can be unit-tested.

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

// Progress 0..1 of the stretch from `from` to `to` in the timeline, eased.
export function ease(t: number, from: number, to: number): number {
  const x = clamp01((t - from) / (to - from));
  return x * x * (3 - 2 * x);
}



// How the wrapper is being formed, given the time inside the "wrap" step.
// p0: dough on the board, p1: flattened disc, p2: pleats closing around filling.
export interface WrapShape {
  flatten: number; // 0 = dough ball, 1 = flat round wrapper
  fill: number; // 0..1 filling appears on the wrapper
  pleat: number; // 0..1 pleats closing into a dumpling
}

export function wrapShape(t: number): WrapShape {
  const flatten = ease(t, 0.3, 2.0);
  const fill = ease(t, 2.3, 3.4);
  const pleat = ease(t, 3.8, 8.2);
  return { flatten, fill, pleat };
}

// How many pleats have been closed at time t inside the wrap step.
export function pleatCount(t: number, max = 11): number {
  return Math.round(ease(t, 3.8, 8.2) * max);
}

// Wrapper transparency and prawn colour while steaming.
// steam: 0..1 progress of the steam step.
// Returns wrapper opacity (1 = opaque paste, ~0.25 = crystal glass) and
// prawn warmth (0 = grey raw, 1 = pink cooked).
export function steamed(steam: number): { crystal: number; prawn: number } {
  const crystal = ease(steam, 0.25, 0.9);
  const prawn = ease(steam, 0.15, 0.85);
  return { crystal, prawn };
}

// Where the prawn pieces are before they go on the wrapper (bowl) and after
// (dumpling centre), interpolated by fill progress.
export function prawnLanding(k: number, fill: number): { x: number; y: number } {
  // A little cluster of positions in the bowl.
  const bowlX = [(-0.5 + (k % 3) * 0.5) * 26, (-0.3 + (k % 2) * 0.6) * 22];
  const bowlY = [-14 + Math.floor(k / 3) * 14, -8 + (k % 3) * 9];
  // A tight cluster on the wrapper.
  const ang = (k * 137.5 * Math.PI) / 180; // golden angle, no overlap
  const rad = 6 + (k % 4) * 5;
  const targetX = Math.cos(ang) * rad;
  const targetY = Math.sin(ang) * rad * 0.7;
  return {
    x: bowlX[0]! + (targetX - bowlX[0]!) * fill,
    y: bowlY[1]! + (targetY - bowlY[1]!) * fill,
  };
}

// Steam wisps: deterministic pseudo-random offsets so every frame agrees.
export function wispOffset(i: number): { x: number; speed: number; phase: number } {
  const h = Math.sin(i * 127.1) * 43758.5453;
  const frac = h - Math.floor(h);
  return { x: (frac - 0.5) * 120, speed: 30 + ((i * 53) % 40), phase: frac * 6.283 };
}