# Notes

## Feature 1: Pokémon cards

**Prompt:** "Start the first feature: Pokémon cards."

**Plan (plan mode).** I proposed Vite + React + TypeScript + Tailwind v4, a card grid fed by the PokeAPI list endpoint (`/pokemon?limit=24&offset=N`), and artwork URLs built from the Pokémon id, so there are no extra requests per card. I asked the user four questions and they chose: the recommended stack, Ukrainian UI text, a "Load more" button (24 per page), and Vitest.

**Corrections during planning.**
- The user said NOTES.md is the file for these notes (they wrote "nodes.md"). It records how we worked, not the code changes.
- The user noticed ESLint was missing from the plan. I added it.

**What was built.** `src/api/pokemon.ts` (`fetchPokemonPage`), `PokemonCard`, `PokemonGrid`, `App` with loading and error states and a retry button, plus 4 Vitest tests.

**Surprises while implementing.**
- My assumption that the Vite template includes ESLint was wrong. It now ships oxlint. I replaced oxlint with ESLint, as the user asked.
- `typescript-eslint` does not support TypeScript 7 (it needs <6.1). I pinned TypeScript to 6.0.3 instead of forcing the install.
- The Vite template was generated in a scratchpad and copied in, to avoid overwriting `.git`, `LICENSE` and `README.md`.

**Checks.** `npm run lint`, `tsc -b`, `npm run build` and `npm test` (4 tests) all pass.

**Browser check (Claude in Chrome).** The Chrome tools only appeared after the user restarted with `claude --chrome` and ran `/chrome`. I then checked the page: 24 cards with all images loaded, "Load more" gives 48 unique cards, a simulated fetch failure shows the error and retry loads 24 more (72 unique cards), and the console had no errors. I could not check the responsive layout (resizing the window did not change the viewport). The user checked it by hand and confirmed it works.

**Open points.** Types are not shown on cards because the list endpoint does not return them. They can be added in the details feature.
