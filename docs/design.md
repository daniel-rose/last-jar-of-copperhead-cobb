# Game design

Decisions agreed for **The Last Jar of Copperhead Cobb**. Terms are defined in [GLOSSARY.md](../GLOSSARY.md).

## Frame

- Free, public, single-player browser game. Everyone else is computer-controlled. No accounts, no server.
- Runs on phones, tablets and laptops. Landscape. Touch: on-screen stick and action buttons. Laptop: keyboard. Installable, playable offline after the first load.
- Set in a fictional present-day Appalachian county. Humorous, roughly age 12+. Weapons and explosives only ever hit Stills and objects, never people. Nobody dies.
- English by default, German from version 1. Language follows the browser and can be changed in the settings. "Moonshine" is never translated. Repository, issues and documentation are in English.
- Distilling is playful and abstract: no real quantities, temperatures or instructions.
- Original work: no names, characters, logos or art from the TV series or other games, and no real people. Copperhead Cobb is fictional.

## Look and sound

- Approved style: 16×16 tiles, lanky 16×28 characters, earthy Appalachian palette, log cabins, rust and copper, dark plum outlines. Sprites are drawn by `tools/art/generate.py`.
- Every season has its own palette. Design is discussed in Penpot; finished art lives in this repository. PixelLab is the fallback if hand-made animation falls short.
- Banjo, fiddle and harmonica from freely licensed sources, forest ambience, tenser music in danger. Characters speak in text only.

## World

- Running clock, one day takes 12–15 minutes; menus and dialogs pause it. At night people see less, but firelight shows further.
- A day takes 13 minutes. A new game begins on the first day of spring at 8:00. It gets light from 5:00 to 7:00 and dark from 19:00 to 21:00.
- The player can rest anywhere until 6:00, 12:00, 18:00 or 22:00.
- Four seasons of 7 days each.
  - Winter: Mash ferments very slowly and needs heating, tracks in the snow give you away, prices rise.
  - Spring: rain washes tracks away, creeks run high.
  - Summer: Mash ferments fast, foliage hides you, many hikers.
  - Autumn: ingredients are cheap after harvest, hunters roam.
- Open-ended, with ranks from backwoods beginner to county legend. Cobb's scattered recipe pages are the long-term goal.

## Version 1

One town, one forest, two shops.

1. **Character**: name, looks, one of three backgrounds with a small perk (farmer, mechanic, salesperson). 500 dollars.
2. **Partner**: three candidates, each with a strength, a weakness, a cut and a favor they want first. One active at a time, swapping allowed. Each teaches one skill.
3. **Buying**: each shop remembers recent purchases. Bulk sugar or copper looks suspicious, innocent items distract. A farmer trades sugar for Moonshine, for example 2 liters for 5 sacks; trading raises hardly any Suspicion but supply is limited.
4. **Still**: pot body, wood or gas, two upgrades including the Thumper. Wood is cheap but smokes and burns unevenly. Gas is smokeless and steady but expensive, heavy, and suspicious in bulk.
5. **Still Site**: discoverable Clearings rated by water, cover, distance from trails and hauling distance. Camouflage shrinks how far others can see. Hauling by backpack or wheelbarrow.
6. **Run**: the Mash ferments over days. The Run itself takes 2–3 minutes: hold the temperature, feed the fire, pour away the Foreshots, cut at the right moment, then dilute. Foreshots left in make customers sick, hurt reputation and raise Suspicion. Diluting gives more liters, too much annoys customers.
7. **Discovery**: hikers, hunters and deputies walk the woods with visible fields of view. Damp the fire, hide or distract them; the Partner keeps watch. A witness who gets away reports you, leaving a little time to dismantle.
8. **Selling**: customers have tastes, a top price and discretion. Short haggling. Good Moonshine brings better customers; always selling in one place draws attention.
9. **Law**: county-wide Suspicion rises with risky behavior and fades over time. When caught, flee or talk your way out; otherwise lose carried goods, pay a fine, lose days. A Raid costs the Still. No game over: odd jobs always lead back in. Witnesses and shopkeepers can be bribed; each has a hidden honesty hinted at by gossip.
10. **Saving**: automatic, in the browser, three slots, export and import as a file.
11. Cobb's first recipe page can be found.

### Learned from the prototype

The first playtest found the Run hectic and hard, and its state unreadable. So:

- The first Run is calm: one visitor at a time, slow to notice. Visitors grow more frequent and sharper with every Run.
- The screen always shows how much Mash is left in the pot, split into Foreshots, good part and tails, and how many jars are filled. The end of the Foreshots is announced.
- One large action button offers the one thing worth doing now; it never needs more than a thumb. Only camouflage and whistling have buttons of their own.
- The Partner puts the camouflage net on and off, so it works from anywhere. Heat builds up under the net.
- Arrows at the screen edge point to visitors out of view. The game pauses when the browser loses focus.
- Every Run uses up its Mash. A new one has to be set and ferment for days before the next Run.

## Version 2 (needs its own design round)

Bootleggers, Straw Buyers, Rivals (stealing, blowing up and shooting up Stills), bribable deputies (the sheriff never is), trail cameras on both sides, quad, boot, golf cart and pickup each suited to different Still Sites, submarine and column Still Bodies, pumped Condensers, Partner aging, retirement and falling-out (an angry ex-Partner becomes a Rival who knows your Still Sites).

## Technology

- Phaser 4, TypeScript, Vite; maps in Tiled.
- Game rules are strictly separate from rendering and covered by automated tests.
- Static hosting on GitHub Pages once the repository is public.
- Work after the prototype is split across at most three parallel sessions in separate worktrees: Opus for planning, rules and merging, Sonnet for well-defined tickets, Haiku for simple chores. No Fable.
