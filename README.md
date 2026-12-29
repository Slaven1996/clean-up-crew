# Clean-up crew

A small first-person game about cleaning up a city, built with [three.js](https://threejs.org). Clean every stain and bin every piece of trash on the block to beat the level.

Play it at <https://slaven1996.github.io/clean-up-crew/>. You need a keyboard and a mouse.

## Controls

The start screen lists every key.

The pressure washer reaches far and is best on grime. The broom is best on dirt and the mop on spills. Any tool can clean any stain, but the wrong one takes four times as long.

You can carry five pieces of trash at a time. Drop them in a trash can on the street, or at a marked drop-off: the dumpster or the wheelie bins.

## Run it locally

You need Node.js 22 or newer.

```sh
git clone https://github.com/Slaven1996/clean-up-crew.git
cd clean-up-crew
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` writes the released version to `dist/`. `npm run bench` [measures performance](bench/README.md).

## Where things are

The game is in `src/`, starting at `src/main.js`, with one file for each part of the game, named after what it holds. Prices, payments and other settings are in `src/config/`. [Change or add things](docs/extending.md) says what to edit for a new place, stain, upgrade or job. Things the player can do, such as jumping, are in `src/abilities/`. What the player sees and hears that doesn't change the game, such as birds, is in `src/effects/`. The performance benchmark is in `bench/`. The sound files are in `src/sounds/`, and [every sound is credited](SOUND_CREDITS.md).

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the game to GitHub Pages. Pull requests are tested and built but not published.

This needs one setting, once: in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.
