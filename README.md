# Clean-up crew

A small first-person game about cleaning up a city, built with [three.js](https://threejs.org). Clean every stain and bin every piece of trash on the block to beat the level.

Play it at <https://slaven1996.github.io/clean-up-crew/>. You need a keyboard and a mouse.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Walk (hold Shift to run) |
| Mouse | Look |
| Hold left click | Clean |
| E | Pick up trash, or drop what you carry in a bin |
| 1 | Pressure washer: long reach, best on grime |
| 2 | Broom: best on dirt |
| 3 | Mop: best on spills |
| Esc | Pause |

Any tool can clean any stain, but the wrong one takes four times as long.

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

| File | What it holds |
| --- | --- |
| `src/world.js` | The street, houses, props and lighting |
| `src/stains.js` | The list of stains and where they are |
| `src/tools.js` | Each tool's reach, brush size and speed |
| `src/trash.js` | Where the trash and bins are, picking up and dropping |
| `src/trashModels.js` | The trash and bin models and their textures |
| `src/carry.js` | How much trash the player can carry, and what counts as binned |
| `src/textures.js` | All other textures, drawn in code |
| `src/player.js` | Walking, looking and collisions |
| `src/main.js` | The game loop, winning and restarting |
| `bench/` | The performance benchmark |

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the game to GitHub Pages. Pull requests are tested and built but not published.

This needs one setting, once: in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.
