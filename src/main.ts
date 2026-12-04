// The page: an animated cooking simulation of chinese crystal shrimp dumplings.

import { drawScene } from './scene';
import { STEPS, TOTAL_SECONDS, stepIndexAt } from './recipe';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const style = document.createElement('style');
style.textContent = `
  :root { color-scheme: light; }
  body {
    margin: 0;
    background: #f3e6cf;
    color: #3c2f1e;
    font-family: Georgia, 'Times New Roman', serif;
  }
  main { max-width: 56rem; margin: 0 auto; padding: 4.5rem 1rem 3rem; }
  h1 { font-size: 1.7rem; margin: 0 0 0.25rem; }
  .sub { margin: 0 0 1.25rem; color: #7a6543; font-style: italic; }
  .stage {
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: 0.75rem;
    overflow: hidden;
    box-shadow: 0 6px 24px rgba(60, 47, 30, 0.25);
    background: #fdf6e9;
  }
  canvas { display: block; width: 100%; height: 100%; }
  .caption {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    padding: 0.75rem 1rem;
    background: linear-gradient(transparent, rgba(40, 28, 12, 0.72));
    color: #fdf6e9;
    font-size: 1rem;
  }
  .caption b { color: #ffd98a; }
  .fact { margin: 0.9rem 0 1.1rem; min-height: 3em; line-height: 1.5; }
  .controls { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; }
  button {
    font: inherit;
    padding: 0.45rem 1.1rem;
    border: 1px solid #b98f4e;
    border-radius: 0.5rem;
    background: #fff8ea;
    color: #3c2f1e;
    cursor: pointer;
  }
  button:hover { background: #ffefc9; }
  .steps { list-style: none; margin: 1.4rem 0 0; padding: 0; display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .steps li {
    padding: 0.35rem 0.8rem;
    border-radius: 2rem;
    border: 1px solid #d8c49a;
    background: #fbf3e2;
    font-size: 0.85rem;
    color: #7a6543;
  }
  .steps li.now { background: #b8232f; border-color: #b8232f; color: #fdf6e9; }
  .steps li.done { background: #e5d9bd; text-decoration: line-through; }
`;
document.head.append(style);

app.innerHTML = `
  <h1>Crystal shrimp dumplings <span lang="zh">蝦餃</span></h1>
  <p class="sub">Har gow, step by step, in thirty-five seconds.</p>
  <div class="stage">
    <canvas id="scene" width="960" height="720" aria-label="An animated kitchen scene cooking crystal shrimp dumplings"></canvas>
    <div class="caption" id="caption"></div>
  </div>
  <p class="fact" id="fact"></p>
  <div class="controls">
    <button id="play">Pause</button>
    <button id="restart">Cook again</button>
  </div>
  <ol class="steps" id="steps"></ol>
`;

function need<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`Missing #${id} in index.html`);
  return el as unknown as T;
}

const cv = need<HTMLCanvasElement>('scene');
const caption = need<HTMLElement>('caption');
const fact = need<HTMLElement>('fact');
const playBtn = need<HTMLButtonElement>('play');
const restartBtn = need<HTMLButtonElement>('restart');
const stepsList = need<HTMLOListElement>('steps');
const maybeCtx = cv.getContext('2d');
if (maybeCtx === null) throw new Error('Canvas 2d context unavailable');
const ctx: CanvasRenderingContext2D = maybeCtx;
const stepLis = STEPS.map((step) => {
  const li = document.createElement('li');
  li.textContent = step.title;
  stepsList.append(li);
  return li;
});

let time = 0;
let playing = true;
let shownStep = -1;
let last = performance.now();

// Match the backing store to the element's real size and pixel ratio, so the
// drawing stays crisp on retina screens and at any window width.
function fitCanvas(): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = cv.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

function render(): void {
  drawScene(ctx, cv.width, cv.height, { time, done: time >= TOTAL_SECONDS });

  const idx = stepIndexAt(time);
  if (idx !== shownStep) {
    shownStep = idx;
    const step = STEPS[idx]!;
    caption.innerHTML = `<b>${step.title}.</b> ${step.fact}`;
    fact.textContent = step.fact;
    stepLis.forEach((li, i) => {
      li.className = i < idx ? 'done' : i === idx ? 'now' : '';
    });
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && time < TOTAL_SECONDS) {
    time = Math.min(TOTAL_SECONDS, time + dt);
  }
  render();
  if (time >= TOTAL_SECONDS && playing) {
    // Reached the end: park on the last frame. The label stays in the
    // play/pause pair so it never reads like the separate restart control.
    playing = false;
    playBtn.textContent = 'Play';
  }
  requestAnimationFrame(frame);
}

playBtn.addEventListener('click', () => {
  if (time >= TOTAL_SECONDS) {
    time = 0;
    shownStep = -1;
    playing = true;
    playBtn.textContent = 'Pause';
    return;
  }
  playing = !playing;
  playBtn.textContent = playing ? 'Pause' : 'Play';
});

restartBtn.addEventListener('click', () => {
  time = 0;
  shownStep = -1;
  playing = true;
  playBtn.textContent = 'Pause';
});

requestAnimationFrame(frame);