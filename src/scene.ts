// Draws the cooking scene on a canvas for a given time in the timeline.
// The dish: chinese crystal shrimp dumplings (har gow / 蝦餃).

import { clamp01, ease, pleatCount, prawnLanding, steamed, wispOffset, wrapShape } from './anim';
import { STEP_STARTS, STEPS } from './recipe';

const PRAWN_COUNT = 12;

const C = {
  board: '#c89a63',
  boardEdge: '#a97e4a',
  dough: '#f3e9d4',
  doughEdge: '#dccfb2',
  wrapper: 'rgba(245, 236, 216, ALPHA)',
  pleat: '#e8dcc0',
  prawnRaw: '#b9b3ac',
  prawnRawHi: '#cdc7bf',
  prawnCooked: '#ff9d7e',
  prawnCookedHi: '#ffb894',
  filling: '#8fa05a',
  bamboo: '#d8b271',
  bambooDark: '#b98f4e',
  steam: 'rgba(255, 255, 255, ALPHA)',
  plate: '#eef1f4',
  plateRim: '#d4dae0',
  soy: '#3a2519',
};

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export interface SceneState {
  time: number; // seconds along the whole timeline
  done: boolean; // the last step finished: show the finished plate
}

export function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, state: SceneState): void {
  const t = state.time;
  const idx = stepIndex(t);
  const local = t - STEP_STARTS[idx]!; // time inside the current step

  ctx.clearRect(0, 0, w, h);

  // Warm background.
  const grad = ctx.createRadialGradient(w / 2, h * 0.45, 60, w / 2, h / 2, Math.max(w, h) * 0.8);
  grad.addColorStop(0, '#fdf6e9');
  grad.addColorStop(1, '#f3e6cf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2 + 10;
  const scale = Math.min(w, h) / 420;

  ctx.save();
  ctx.translate(cx, cy);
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

function drawWrapperStep(ctx: CanvasRenderingContext2D, t: number): void {
  // A ball of dough on the board that is pressed flat into a wrapper.
  drawBoard(ctx);
  const flatten = ease(t, 0.5, 2.6);
  const roll = ease(t, 3.0, 5.4);

  if (flatten < 1) {
    // ball squashing down
    const r = 46 - 10 * flatten;
    ctx.fillStyle = C.dough;
    ctx.strokeStyle = C.doughEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 10 * flatten, r * (1 + flatten * 0.7), r * (1 - flatten * 0.45), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // flat disc, rolled thinner and wider
    const rx = 66 + roll * 44;
    const ry = 26 + roll * 18;
    ctx.fillStyle = C.dough;
    ctx.strokeStyle = C.doughEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (roll > 0.4) {
      // rolling pin sweeping across
      const px = Math.sin(roll * Math.PI * 3) * 40;
      ctx.save();
      ctx.translate(px, 0);
      ctx.fillStyle = C.bambooDark;
      ctx.fillRect(-52, -8, 104, 16);
      ctx.fillStyle = C.bamboo;
      ctx.fillRect(-46, -10, 92, 20);
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------- step 1

function drawFillingStep(ctx: CanvasRenderingContext2D, t: number): void {
  // A bowl; prawns drop in and are chopped and mixed.
  drawBowl(ctx);
  const drop = ease(t, 0.3, 2.4);
  const chop = ease(t, 2.6, 4.8);

  for (let k = 0; k < PRAWN_COUNT; k++) {
    const landing = prawnLanding(k, 0);
    const fallStart = k * 0.14;
    const f = clamp01((t - fallStart) / 1.1) * drop;
    const y = landing.y - (1 - f) * 160;
    const wob = Math.sin(t * 3 + k) * (1 - f) * 6;
    drawPrawn(ctx, landing.x + wob, y, 10 - chop * 3, 0, mix(C.prawnRaw, C.prawnRawHi, (k % 3) / 3));
  }

  if (chop > 0.2) {
    // knife rocking over the bowl
    const rock = Math.sin(t * 10) * 0.12;
    ctx.save();
    ctx.translate(0, -60 - (1 - chop) * 30);
    ctx.rotate(rock);
    ctx.fillStyle = '#c9ced4';
    ctx.beginPath();
    ctx.moveTo(-60, 0);
    ctx.lineTo(60, 0);
    ctx.lineTo(52, 18);
    ctx.lineTo(-60, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5b4633';
    ctx.fillRect(56, -4, 34, 14);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- step 2

function drawWrapStep(ctx: CanvasRenderingContext2D, t: number): void {
  drawBoard(ctx);
  const shape = wrapShape(t);
  const rx = 110 * (0.6 + shape.flatten * 0.4);
  const ry = 70 * (0.5 + shape.flatten * 0.5);

  // wrapper
  ctx.fillStyle = C.dough;
  ctx.strokeStyle = C.doughEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // filling: prawns + chopped greens appear in the middle
  if (shape.fill > 0) {
    ctx.save();
    ctx.globalAlpha = shape.fill;
    for (let k = 0; k < PRAWN_COUNT; k++) {
      const landing = prawnLanding(k, shape.fill);
      drawPrawn(ctx, landing.x * shape.fill, landing.y * shape.fill, 8, 0, C.prawnRaw);
    }
    ctx.fillStyle = C.filling;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.fillRect(Math.cos(a) * 30 - 2, Math.sin(a) * 18 - 2, 5, 4);
    }
    ctx.restore();
  }

  // pleats closing up around the filling
  if (shape.pleat > 0) {
    const n = pleatCount(t);
    ctx.strokeStyle = C.pleat;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const a = -Math.PI + (k / 11) * Math.PI * 2;
      const r0 = 58 - shape.pleat * 26;
      const r1 = 74 - shape.pleat * 40;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.62);
      ctx.quadraticCurveTo(
        Math.cos(a) * (r0 + r1) * 0.55 - 8,
        Math.sin(a) * (r0 + r1) * 0.35,
        Math.cos(a) * r1,
        Math.sin(a) * r1 * 0.62 - shape.pleat * 10,
      );
      ctx.stroke();
    }
    // the dumpling body swelling as pleats close
    if (shape.pleat > 0.5) {
      const s = (shape.pleat - 0.5) * 2;
      ctx.globalAlpha = s;
      ctx.fillStyle = C.dough;
      ctx.beginPath();
      ctx.ellipse(0, -6 * s, 46, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.doughEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

// ---------------------------------------------------------------- step 3

function drawSteamStep(ctx: CanvasRenderingContext2D, t: number, state: SceneState): void {
  const total = STEPS[3]!.seconds;
  const steam = state.done ? 1 : clamp01(t / (total * 0.85));
  const { crystal, prawn } = steamed(steam);

  drawBasket(ctx);

  // three dumplings in the basket
  const spots = [
    [-70, 12],
    [62, 20],
    [-4, -34],
  ];
  for (const spot of spots) {
    drawDumpling(ctx, spot[0]!, spot[1]!, 1, crystal, prawn, 0);
  }

  // steam wisps rising, thicker as steam progress grows
  drawSteam(ctx, t, 0.35 + crystal * 0.65);

  // label the transformation
  if (crystal > 0.15 && crystal < 0.95) {
    ctx.fillStyle = 'rgba(90, 70, 40, 0.85)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('the wrapper turns to glass…', 0, 118);
  }
}

// ---------------------------------------------------------------- serve

function drawServeStep(ctx: CanvasRenderingContext2D, t: number, state: SceneState): void {
  const arrive = ease(t, 0.4, 2.6);

  // plate
  ctx.fillStyle = C.plateRim;
  ctx.beginPath();
  ctx.ellipse(0, 8, 150, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.plate;
  ctx.beginPath();
  ctx.ellipse(0, 4, 136, 50, 0, 0, Math.PI * 2);
  ctx.fill();

  // soy dish
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = C.plateRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(150, 60, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.soy;
  ctx.beginPath();
  ctx.ellipse(150, 60, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // dumplings slide onto the plate
  const spots = [
    [-78, 6],
    [6, 26],
    [70, -12],
  ];
  for (let i = 0; i < spots.length; i++) {
    const spot = spots[i]!;
    const dx = spot[0]!;
    const dy = spot[1]!;
    const f = clamp01(arrive * 1.3 - i * 0.15);
    const y = dy - (1 - f) * 120;
    drawDumpling(ctx, dx, y, f, 1, 1, 0);
  }

  // chopsticks
  if (arrive > 0.8) {
    ctx.strokeStyle = '#6b4f35';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(96, -70);
    ctx.lineTo(20, 24);
    ctx.moveTo(112, -62);
    ctx.lineTo(38, 30);
    ctx.stroke();
  }

  if (state.done) {
    drawSteam(ctx, t * 2, 0.5);
  }
}

// ---------------------------------------------------------------- pieces

function drawBoard(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.boardEdge;
  ctx.beginPath();
  ctx.ellipse(0, 16, 170, 118, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.board;
  ctx.beginPath();
  ctx.ellipse(0, 8, 170, 118, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBowl(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#7d8a99';
  ctx.beginPath();
  ctx.moveTo(-110, -20);
  ctx.quadraticCurveTo(-100, 90, 0, 92);
  ctx.quadraticCurveTo(100, 90, 110, -20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#95a3b2';
  ctx.beginPath();
  ctx.ellipse(0, -20, 110, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d6a78';
  ctx.beginPath();
  ctx.ellipse(0, -20, 96, 24, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBasket(ctx: CanvasRenderingContext2D): void {
  // bamboo steamer
  ctx.fillStyle = C.bambooDark;
  ctx.beginPath();
  ctx.ellipse(0, 34, 175, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.bamboo;
  ctx.beginPath();
  ctx.ellipse(0, 22, 175, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  // slats
  ctx.strokeStyle = C.bambooDark;
  ctx.lineWidth = 3;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(k * 42, 22 - Math.sqrt(Math.max(0, 1 - (k * 42 / 175) ** 2)) * 55);
    ctx.lineTo(k * 42, 22 + Math.sqrt(Math.max(0, 1 - (k * 42 / 175) ** 2)) * 55);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a38';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 22, 172, 60, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDumpling(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  crystal: number,
  prawn: number,
  _rot: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);

  const s = 1;
  // body: a plump half-moon
  ctx.beginPath();
  ctx.moveTo(-52 * s, 8 * s);
  ctx.quadraticCurveTo(0, -52 * s, 52 * s, 8 * s);
  ctx.quadraticCurveTo(0, 26 * s, -52 * s, 8 * s);
  ctx.closePath();

  // wrapper: from opaque dough to translucent crystal
  const alpha = 0.97 - crystal * 0.72;
  const base = mix('#f3e9d4', '#f7f2ea', crystal);
  ctx.fillStyle = withAlpha(base, alpha);
  ctx.fill();

  // prawn showing through, more as it turns crystal and cooks
  if (crystal > 0.1) {
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = crystal * (0.5 + prawn * 0.5);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI + 0.4;
      const px = Math.cos(a) * 22;
      const py = -8 + Math.sin(a) * 12;
      drawPrawn(ctx, px, py, 9, a, mix(C.prawnRaw, C.prawnCooked, prawn));
    }
    ctx.restore();
  }

  // outline and pleats on the crown
  ctx.strokeStyle = withAlpha('#c9b98f', 0.5 + crystal * 0.3);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-52 * s, 8 * s);
  ctx.quadraticCurveTo(0, -52 * s, 52 * s, 8 * s);
  ctx.stroke();

  ctx.lineWidth = 2;
  for (let k = 1; k <= 6; k++) {
    const u = k / 7;
    const bx = -52 + u * 104;
    const by = 8 - Math.sin(u * Math.PI) * 56;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 6, by + 10, bx + 2, by + 16);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPrawn(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.3, Math.PI * 1.6);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSteam(ctx: CanvasRenderingContext2D, t: number, strength: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const wisp = wispOffset(i);
    const rise = ((t * wisp.speed) % 190);
    const y = 60 - rise;
    const fade = strength * clamp01(1 - rise / 190) * clamp01(rise / 30);
    if (fade <= 0.02) continue;
    ctx.strokeStyle = withAlpha('#ffffff', fade * 0.75);
    ctx.lineWidth = 5 + Math.sin(t + wisp.phase) * 2;
    ctx.beginPath();
    const sway = Math.sin(t * 1.4 + wisp.phase) * 14;
    ctx.moveTo(wisp.x * 0.7 + sway, y + 34);
    ctx.quadraticCurveTo(wisp.x + sway * 1.6, y + 12, wisp.x * 0.8 + sway, y - 10);
    ctx.stroke();
  }
  ctx.restore();
}

function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('#')) {
    const v = parseInt(color.slice(1), 16);
    return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${clamp01(alpha)})`;
  }
  return color.replace('ALPHA', String(clamp01(alpha)));
}

