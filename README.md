# The Last Jar of Copperhead Cobb

A humorous single-player browser game about making moonshine in a fictional Appalachian county. Find a Partner, build a Still, keep the law off your back and go looking for the recipe pages of Copperhead Cobb, the county's long-lost master moonshiner.

For phones, tablets and laptops, in English and German. Version 1 is being built: so far you can explore the small town of Dry Gulp and the woods beyond it.

**Play:** <https://daniel-rose.github.io/last-jar-of-copperhead-cobb/>. Walk with the arrow keys or WASD and act with the space bar; on a phone, use the stick and the big button.

To play without browser bars and without a connection, put the game on the home screen: on iPhone and iPad with Share → Add to Home Screen, on Android with Install app in the browser menu. A new version is loaded in the background and used from the next start.

## Run, test and build

Needs Node.js 26 or newer.

```sh
npm install
npm run dev            # play while developing; open the network address on a phone in the same Wi-Fi
npm run typecheck      # both layers, and the rules layer again without any browser types
npm test               # rules, text files and layer separation
npx playwright install chromium   # once, before the first browser test
npm run test:browser   # builds the game and plays it with a keyboard and as a touch phone
npm run build          # writes the static site to dist/game
npm run preview        # serves that build
npm run art            # redraws src/assets and the app icon from the map and the generator; needs uv
npm run art:review     # plays every animation next to the first version; needs uv
```

Every push runs all tests. When they pass on `main`, the game is deployed to GitHub Pages.

## How it is built

- `src/rules`: the whole game state and every rule, without Phaser or the browser. Use it only through `src/rules/index.ts`: `newGame`, `act`, `advance` and `suggest`, plus `calendar` for the time and `places`, `route`, `areaAt` and `wayHome` for the map.
- `src/presentation`: draws the state with Phaser, with HTML controls on top, and passes input to the rules.
- `src/maps`: map data for both layers and for the art generator. The maps are Tiled files (`.json`): open them in [Tiled](https://www.mapeditor.org) to move trees, buildings, trails and marked places, then run `npm run art`.
- `src/offline`: the service worker, which keeps a copy of the whole game, and the build step that lists the files for it.
- `src/text`: all visible text, in English and German.

## Try the prototype

```sh
npm run prototype
```

Open the printed address. To play on a phone, use the network address in the same Wi-Fi.

## Documentation

- [Game design](docs/design.md)
- [Glossary](GLOSSARY.md)

## License

- Code: [MIT](LICENSE)
- Art in `src/assets`, `public/icons` and `prototype/still-run/assets`, and images produced by the scripts in `tools/art`: original work, © Daniel Rose, not covered by the MIT license
- Third-party agent skills in `.claude/skills`: see the license file in each folder

All characters and places are fictional. This project is not affiliated with any TV series or distillery. It does not teach distilling.
