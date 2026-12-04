// Pure animation math for the cooking scene. No canvas here: every function
// maps a time (seconds) to numbers, so it can be unit-tested.

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

// Progress 0..1 of the stretch from `from` to `to` in the timeline, eased.
export function ease(t: number, from: number, to: number): number {
  const x = clamp01((t - from) / (to - from));
  return x * x * (3 - 2 * x);
}

// Same as ease but overshoots a little at the end: good for things dropping
// into place.
export function easeBack(t: number, from: number, to: number): number {
  const x = clamp01((t - from) / (to - from));
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
}

// How the wrapper is being worked on during the "make the wrapper" step.
// squash: 0 = round dough ball, 1 = pressed flat.
// roll:   0..1 how wide the rolling has made the disc.
// pinY / pinX: where the rolling pin is, sweeping as it works.
export interface RollShape {
  squash: number;
  roll: number;
  pinX: number;
  pinOn: number; // 0 = pin away above the board, 1 = touching the dough
  puff: number; // 0..1 flour puff strength, pulses with each pass
}

export function rollShape(t: number): RollShape {
  const squash = ease(t, 0.6, 2.4);
  const roll = ease(t, 2.6, 5.2);
  // Three passes over the dough while rolling.
  const passes = clamp01((t - 2.6) / 2.6);
  const pinX = Math.sin(passes * Math.PI * 3) * 34 * roll;
  const working = t > 2.4 && t < 5.6 ? 1 : 0;
  const pinOn = working ? ease(t, 2.2, 2.8) - ease(t, 5.2, 5.8) : 0;
  const puff = working ? Math.abs(Math.sin(passes * Math.PI * 3)) * roll : 0;
  return { squash, roll, pinX, pinOn, puff };
}

// How the filling comes together inside the "mix the filling" step.
// drop:    0..1 whole prawns settling into the bowl (per-prawn delay handled
//          by dropOf).
// chop:    0..1 whole prawns turning into chopped pieces.
// mix:     0..1 the chopped filling being stirred into one mass.
export interface FillShape {
  chop: number;
  mix: number;
  knifeDown: number; // rock angle driver for the cleaver
}

export function fillShape(t: number): FillShape {
  const chop = ease(t, 2.8, 5.0);
  const mix = ease(t, 5.0, 6.0);
  const knifeDown = t > 2.6 && t < 5.2 ? Math.sin(t * 9) : 0;
  return { chop, mix, knifeDown };
}

// Delay before prawn k drops into the bowl.
export const prawnDropAt = (k: number): number => 0.4 + k * 0.45;

// A position in a tidy cluster, given the item index k and a radius. Uses the
// golden angle so nothing overlaps.
export function clusterSpot(k: number, radius: number, squash = 1): { x: number; y: number } {
  const ang = k * 2.39996323; // golden angle
  const rad = radius * Math.sqrt((k + 0.5) / 12);
  return { x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * squash };
}

// Where prawn piece k sits at wrap-step time t: travelling from the bowl
// cluster to the centre of the wrapper as the filling is placed.
export function fillingSpot(k: number, t: number): { x: number; y: number; gone: boolean } {
  const leave = 2.3 + k * 0.12;
  const p = ease(t, leave, leave + 0.9);
  if (p <= 0) return { ...clusterSpot(k, 46, 0.6), gone: false };
  const from = clusterSpot(k, 46, 0.6);
  const to = clusterSpot(k, 22, 0.55);
  const arc = Math.sin(p * Math.PI) * 40; // lift while travelling
  return { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p - arc, gone: p >= 1 };
}

// Wrapper radius and dumpling-body growth during the "wrap the dumpling" step.
export interface WrapShape {
  disc: number; // 1 = full flat disc, 0 = swallowed into the dumpling
  mound: number; // 0..1 filling mound swelling in the middle
  seam: number; // 0..1 the pleated seam closed across the crown
  pleats: number; // how many pleats are tied
  flap: number; // 0..1 the open wrapper flap still to fold over
}

export function wrapShape(t: number): WrapShape {
  const disc = 1 - ease(t, 4.4, 8.2) * 0.72;
  const mound = ease(t, 2.6, 4.2);
  const seam = ease(t, 4.4, 8.2);
  const pleats = Math.round(seam * 11);
  const flap = 1 - ease(t, 3.8, 4.8);
  return { disc, mound, seam, pleats, flap };
}

// Wrapper transparency and prawn colour while steaming.
// steam: 0..1 progress of the steam step.
export function steamed(steam: number): { crystal: number; prawn: number } {
  return { crystal: ease(steam, 0.2, 0.85), prawn: ease(steam, 0.1, 0.8) };
}

// Steam wisps: deterministic pseudo-random offsets so every frame agrees.
export function wispOffset(i: number): { x: number; speed: number; phase: number; drift: number } {
  const h = Math.sin(i * 127.1) * 43758.5453;
  const frac = h - Math.floor(h);
  return {
    x: (frac - 0.5) * 150,
    speed: 34 + ((i * 53) % 46),
    phase: frac * 6.283,
    drift: ((i * 37) % 21) / 10 - 1,
  };
}
