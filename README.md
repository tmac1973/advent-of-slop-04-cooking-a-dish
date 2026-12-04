# Crystal shrimp dumplings — an animated kitchen

Day 4 of [Advent of AI Slop](https://advent-of-slop.quesma.com), "Cooking a dish".

One small page that cooks chinese crystal shrimp dumplings (蝦餃, har gow) for you: a canvas
animation runs the whole dish in thirty-five seconds — the wrapper rolled thin, prawns chopped
in a bowl, eleven pleats closed around the filling, the dumplings steaming in a bamboo basket
until the wrapper turns from opaque paste to glass, and the finished plate with soy and
chopsticks. A caption and a fact about the dish accompany each step, with pause and restart
controls.

Everything is drawn on a canvas from plain maths: no images, no libraries beyond Vite and
TypeScript, no network calls. The animation timing lives in pure functions (`src/anim.ts`) so
it can be reasoned about without a browser.

## Sources

- None. No external data, pictures or sounds are used; every pixel is drawn in code.
- The dish facts in `src/recipe.ts` are written from general knowledge of dim sum.

## How it was made

- Model: Claude (Anthropic), via the Haruspex Code assistant.
- Agent: Haruspex, working from this repository's `AGENTS.md`.
- Tokens: not measured exactly; roughly 100k input and 15k output tokens across the session
  that created the repository and built the page.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```