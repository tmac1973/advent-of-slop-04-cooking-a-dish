// The steps of the simulation, in order. Each step has a length in seconds,
// a caption, and a fact about the dish.

export interface Step {
  title: string;
  seconds: number;
  fact: string;
}

export const STEPS: Step[] = [
  {
    title: 'Make the wrapper',
    seconds: 6,
    fact: 'Har gow wrappers are wheat starch and tapioca dough, rolled thin and kept under a damp cloth so they never dry out.',
  },
  {
    title: 'Mix the filling',
    seconds: 6,
    fact: 'Chopped prawns are beaten with salt until sticky, then folded with sesame oil, white pepper and a little sugar.',
  },
  {
    title: 'Wrap the dumpling',
    seconds: 9,
    fact: 'The pleats are the pride of the dish: a good har gow carries nine to thirteen of them around its belly.',
  },
  {
    title: 'Steam',
    seconds: 8,
    fact: 'High heat, a rolling boil, 6 to 8 minutes. That is what turns the wrapper from opaque paste to glass.',
  },
  {
    title: 'Serve',
    seconds: 6,
    fact: 'Eat them straight out of the steamer, with soy and a drop or two of chilli oil. One bite, every time.',
  },
];

export const TOTAL_SECONDS = STEPS.reduce((sum, step) => sum + step.seconds, 0);

// The moment in the timeline (seconds) where each step begins.
export const STEP_STARTS: number[] = (() => {
  const starts: number[] = [];
  let t = 0;
  for (const step of STEPS) {
    starts.push(t);
    t += step.seconds;
  }
  return starts;
})();

export function stepIndexAt(time: number): number {
  for (let i = STEPS.length - 1; i >= 0; i--) {
    if (time >= STEP_STARTS[i]!) return i;
  }
  return 0;
}