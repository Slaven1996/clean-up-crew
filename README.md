# Clean-up crew

A small first-person game about cleaning up a city, built with [three.js](https://threejs.org). Clean every stain on the block to beat the level.

Play it at <https://slaven1996.github.io/clean-up-crew/>. You need a keyboard and a mouse.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Walk (hold Shift to run) |
| Mouse | Look |
| Hold left click | Clean |
| 1 | Pressure washer: long reach, best on grime |
| 2 | Broom: best on dirt |
| 3 | Mop: best on spills |
| M | Sound on or off |
| Esc | Pause |

Any tool can clean any stain, but the wrong one takes four times as long.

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

| File | What it holds |
| --- | --- |
| `src/world.js` | The street, houses, props and lighting |
| `src/stains.js` | The list of stains and where they are |
| `src/tools.js` | Each tool's reach, brush size and speed |
| `src/textures.js` | All textures, drawn in code |
| `src/audio.js` | Background and tool sounds |
| `src/sounds/` | The sound files, [credited here](SOUND_CREDITS.md) |
| `src/player.js` | Walking, looking and collisions |
| `src/main.js` | The game loop, winning and restarting |
| `bench/` | The performance benchmark |

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the game to GitHub Pages. Pull requests are tested and built but not published.

This needs one setting, once: in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.
