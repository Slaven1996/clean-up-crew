# Change or add things

Prices, payments and rules are plain settings in `src/config/`. Most changes are one line there, and the comment at the top of each file explains its fields. `npm test` catches typos, such as a stain that needs an upgrade the shop doesn't sell.

| To do this | Edit |
| --- | --- |
| Pay more or less for cleaning | `src/config/pay.js` |
| Pay something else for one kind of stain | Its `pays` in `src/config/stains.js` |
| Change a price, or add an upgrade or another step | `src/config/upgrades.js`. The shop shows it by itself |
| Change how wide, far or fast a tool cleans | `src/config/tools.js` |
| Change when a place opens | `starsToOpen` in its file in `src/places/` |
| Add a kind of stain | An entry in `src/config/stains.js`, and its look in `src/stainPainters/` |
| Change how big random jobs are, or what a rank adds to them | `src/config/jobs.js` |
| Add a star or a company rank | `src/config/stars.js` or `src/config/ranks.js` |
| Add a kind of job | A file in `src/jobs/`. For one with a random mess, copy `random.js`. |
| Add spots where random jobs put stains and trash | `extraSpots` in the place's file in `src/places/` |
| Add a place | A file in `src/places/` |
| Add a screen to the pause menu | A file in `src/screens/` |
| Change what gets a "+$10" pop-up, or how long it stays | `src/config/rewards.js` |
| Add a sound, or change a volume | An entry in `src/sounds.js`, its file in `src/sounds/` and its credit in `SOUND_CREDITS.md` |
| Add a visual effect | A file in `src/effects/` |

Each of those folders has an `index.js` that lists what is in it and says what a new file must contain. Nothing else needs to change.

A new tool is the exception. Besides `src/config/tools.js`, it needs a model in `src/handheld.js` and a sound in `src/sounds.js`.

Ids, such as `'hot-water'`, are saved with each player's progress. Changing one makes players lose what they had under the old one.

## How the pieces talk to each other

- **Rules** are in `src/game/`. They don't draw anything, so `npm test` covers them.
- **`Game`** (`src/game/game.js`) starts jobs and holds the player's progress and tools.
- **Events** (`src/game/events.js`) say what just happened, such as a stain that is clean. Effects and screens listen to them, so the rules never need to know who is listening.

## Try something without earning it

In `npm run dev`, use these in the browser's console:

```js
game.goTo('home-street')    // go to a place by its id, even if it isn't open yet
game.progress.earn(1000)    // get money
game.buyStainUpgrades()     // get every upgrade that tough stains need

// start a random job where you are, even without the stars for it
game.game.start(game.game.job.place, game.game.jobTypes.find(({ id }) => id === 'random'))
```

To start over, delete the page's saved data: `localStorage.removeItem('clean-up-crew')`, then reload.
