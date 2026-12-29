# Performance benchmark

Measures how long the game's render loop takes in a real browser. The target is 120 FPS, which leaves 8.33 ms for each frame.

```sh
npm run bench                          # measure the code as it is now
npm run bench -- --before=origin/main  # compare it with another commit
```

You need Node.js 22 or newer, Google Chrome and `npm install`. Chrome opens full screen several times. Leave the computer alone until it finishes, which takes about one minute, or two with `--before`. Plug a laptop in first.

It prints a Markdown table to paste into a pull request, and saves the numbers in `bench-results/`, which Git ignores.

| Option | What it does |
| --- | --- |
| `--before=<commit>` | Also builds and measures that commit, taking turns with the current code. Works with commits older than the benchmark. |
| `--runs=<number>` | Runs for each side. The table shows the median. Default: 3 |
| `--gpu=default`, `high` or `none` | Measure on one GPU only. `high` asks Chrome for the faster GPU in a laptop with two, and `none` turns the GPU off. By default it measures `default` and `high`. |
| `--place=<id>` | Measure another place, by its `id` in `src/places/`. A commit without that place is measured in its first place. |
| `--job=<id>` | Measure another kind of job, by its `id` in `src/jobs/`, at its largest. A commit without it is measured with the usual job. |
| `--headless` | Don't open a window. This is the default on Linux without a display. |

Set the `CHROME_PATH` environment variable if Chrome or Chromium is not in its usual place.

## What it measures

The camera visits every stain in the first place and cleans each one for half a second with the tool made for it, always from the same places. It buys the upgrades that tough stains need first. The first baseline below used only the pressure washer.

| Number | Meaning |
| --- | --- |
| Render loop CPU | Time spent in the game's own code for each frame |
| GPU | Time the graphics card spends drawing each frame |
| Time between frames | What the player sees. It also includes the browser's own work and waiting for the display. |
| Frames over 8.33 ms | The share of frames that missed 120 FPS |
| Draw calls, triangles | How much is drawn. These hardly change between runs. |

## Reading the results

- **Compare with `--before`, not with old numbers.** The same code gave 123 FPS and then 106 FPS on the same laptop within half an hour.
- **Small differences are noise.** Comparing identical code gave differences of up to 9% on the Intel GPU below. Repeat the run, with a higher `--runs`, before believing one.
- **Don't trust GPU time on a graphics card that is barely working.** On the NVIDIA GPU below, it varied up to ten times between identical builds, while the time between frames stayed the same.
- **Time between frames can't go below what the display allows.** That is 6.94 ms at 144 Hz. A 60 Hz display can never show 120 FPS, so use the CPU and GPU times there.
- **Vsync stays on.** With it off, a busy GPU makes the game's code wait, and the CPU time came out 12 times too high.
- **Without a GPU, only CPU time is measured.** The render loop runs back to back with nothing drawn. Only compare that with a run on the same machine.

## First baseline

Commit `dd4c660`, measured on 27 December 2026 on an Intel Core i5-12500H laptop with a 144 Hz display, Chrome 159, 1920x1010. Median of 3 runs.

| Metric | Intel Iris Xe (Chrome's default) | NVIDIA RTX 3050 Ti |
| --- | --- | --- |
| Render loop CPU, median / 99th percentile (ms) | 0.64 / 1.03 | 0.52 / 0.70 |
| GPU, median / 99th percentile (ms) | 5.81 / 8.39 | 0.34 / 0.50 |
| Time between frames, median / 99th percentile (ms) | 9.32 / 13.64 | 6.95 / 7.23 |
| Frames over 8.33 ms (%) | 69.8 | 0.1 |
| Average FPS | 106 | 144 |
| Most draw calls in a frame | 31 | 31 |
