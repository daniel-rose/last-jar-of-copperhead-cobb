# The Last Jar of Copperhead Cobb

Browser game. Design: `docs/design.md`. Everything in this repository and its issues is written in English; talk to the maintainer in German.

## Commands

- `npm run dev`: run the game
- `npm run typecheck && npm test`: types, rules, text files and layer separation; run often
- `npm run test:browser`: build and play it in a browser; run before committing
- `npm run build`: static site in `dist/game`
- `npm run art`: redraw `src/assets` and `public/icons` after changing a map or `tools/art`; never edit those images by hand

## Structure

- `src/rules` holds all state and rules and knows nothing about Phaser, the browser, the wall clock or language. Its only interface is `src/rules/index.ts`; rules tests go through it. State is plain data, chance comes only from `random` in the state, and what happened is returned as events.
- `src/presentation` draws the state and collects input. It never changes state itself.
- All visible text lives in `src/text/en.json` and `src/text/de.json`, with identical keys.
- Tuning numbers live in `src/rules/tuning.ts`.
- `src/offline` keeps the built game playable without a connection. The build lists every file in `dist/game` by itself; the page must refer to scripts and images by their hashed names, so import assets instead of putting them in `public`.
- `prototype/` is throwaway code: reference only, do not extend or import it.

## Agent skills

### Issue tracker

Issues and specs live in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, unchanged. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
