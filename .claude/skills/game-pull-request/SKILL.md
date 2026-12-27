---
name: game-pull-request
description: Use when work on the Clean up crew game is complete and needs a pull request, or when updating one. Covers summary, screenshots, merge risk, security and before/after performance.
---

# Create a pull request

The reader is deciding whether to merge into `main`, possibly without reading the code. Give them an honest, evidence-based picture in a few minutes.

Every pull request has all five sections below, in order. If one does not apply, keep its heading and say why in one sentence. Never invent a number, screenshot or test result. If you could not get one, say what is missing and why.

## Steps

1. **Confirm the work is finished.** Run the project's tests, lint and build, whichever exist. Fix failures, or open the pull request as a draft and say what fails.
2. **Read the whole diff** against the latest target branch: `git fetch origin main`, then `git diff origin/main...HEAD`. Write from the diff, not from memory. Remove unrelated changes, debug code and secrets.
3. **Collect the "before" evidence** from the merge base (`git merge-base origin/main HEAD`), using a separate worktree so your work is untouched. Collect the "after" evidence from the branch.
4. **Write the description** with the template below. If the repository has its own pull request template, fill that in and add any of the five sections it lacks. Keep any attribution lines the environment requires.
5. **Push the branch and open the pull request** against `main`. Use a short title that says what changes, such as "Add double jump to the player".
6. **Check the opened page**: images load, tables render, and all five sections are there. Then share the link. Do not merge unless the user asks.

When later commits change behavior, update the affected sections and measure again.

## Section rules

### 1. Summary

Say what changed and why in plain language, starting with what a player or developer will notice. List the main changes, then how they were tested. Do not list every file.

### 2. Before and after screenshots

Required when players or users can see the change: gameplay, UI, art, animation, lighting, text or layout.

- Use the same scene, camera, window size and game state in both shots.
- Use a short GIF or video for motion.
- For something new, show the old screen where it will appear, or write "Did not exist".
- Check that no secrets or personal data are visible.
- Images need a URL that the reader can open; a local path will not work. With no way to upload to GitHub, commit the images to the pull request branch, link them by full commit SHA (`https://raw.githubusercontent.com/OWNER/REPO/SHA/PATH`), then remove them in a follow-up commit. The links keep working. Recommend a squash merge so the images stay out of the history of `main`. Raw links work this way only in a public repository.

If nothing visible changed, write "No visible change" and the reason.

### 3. Risk

Answer: **if this is merged into `main` without review, what could go wrong?** Choose one level:

| Level | Use when |
| --- | --- |
| Low | Docs, comments, tests or a small isolated change. Failure would be minor and easy to revert. |
| Medium | Changes gameplay, UI, shared code or a dependency. Failure could break a feature, but a revert fixes it. |
| High | Touches the engine, game loop, physics, save data, networking, accounts, payments, or build and release. Failure could stop the game, lose data, expose users or be hard to undo. |

If torn between two levels, choose the higher. Missing tests on changed behavior raise the level. Name specific failures and who would notice them, what the reviewer should check, and how to undo the change. "Something might break" is not useful.

### 4. Security

Tell the reviewer what to look at, with file names. Consider what the diff touches:

- Secrets, keys or tokens in code, assets, logs or screenshots
- Untrusted input: player names, chat, save files, mods, URLs, network messages
- Accounts, permissions, and personal or analytics data
- Multiplayer or leaderboards: does the server trust scores or state sent by the client?
- New or updated dependencies: source, known vulnerabilities, install scripts
- File access, code execution, and build or workflow permissions

For each relevant item, state the concern, what the change does about it, and what still needs a human check. If none apply, write "No security-relevant change found" and what you checked. Never claim the change is "secure".

### 5. Performance

**The target is 120 FPS, which leaves 8.33 ms for each frame.** Measure how long the render loop takes against that budget. Do not judge by FPS alone: the display caps it, and a machine without a GPU gives a number that says nothing about players.

Before and after numbers are required for any change that can affect the running game or its build: engine, code, assets, shaders, dependencies or settings.

#### Measure

Run `npm run bench` on release builds of both sides. If a build is too old to have the command, serve that build and point the current benchmark at it.

First read the graphics card name that the browser reports (`UNMASKED_RENDERER_WEBGL`), and put it in the pull request. It decides what the numbers can show:

| | Real GPU, such as a laptop | No GPU, such as a cloud sandbox |
| --- | --- | --- |
| Renderer name | Names a graphics card | Says SwiftShader, llvmpipe or similar |
| Render loop time (CPU) | Yes | Yes, compared only with "before" on the same sandbox |
| GPU time | Yes | Write "Not available" |
| Time between frames, and FPS | Yes, on a display faster than 120 Hz | Write "Not available" |
| Can it show that 120 FPS is met? | Yes | No. It can only show whether the game's own code got slower. |

- **Render loop time** is the time spent inside the game's `requestAnimationFrame` callback.
- **GPU time** is the time the graphics card spends on the frame (`EXT_disjoint_timer_query_webgl2`). The callback does not include it.
- **Time between frames** catches delays that neither timer sees. Both can fit the budget while frames still arrive late.

Rules for a fair comparison:

- Use the same machine, graphics card, browser, window size, scene and duration for both sides. A laptop can have two graphics cards, and the browser may pick the slower one.
- With a real GPU, leave vsync and the frame cap **on**. With them off, the callback waits for the GPU and looks far slower than it is.
- Without a GPU, do not wait for the screen between frames. Run the loop for a fixed number of frames, with drawing skipped.
- Measure the busiest scene the change affects, not an empty one. Run each side at least three times and report the median.
- If the change affects drawing (models, textures, shaders, lights, shadows, resolution) and there was no GPU, the main cost was not measured. Say so in the verdict and ask for a run on a real GPU before merging.

#### Judge

- **Over budget:** the 95th percentile of render loop time, GPU time or time between frames is above 8.33 ms. Say so first, and whether "before" was over too.
- **Slower:** any of those times grew by more than 0.4 ms, which is 5% of the budget. Explain why, and count it in the risk level.
- **Inconclusive:** the runs vary by more than the difference between the two sides.
- For memory, load time and build size, explain anything more than 5% worse.

For scale, this is `main` at `dd4c660` on Slaven's laptop (Windows, 144 Hz display, 1920x1010, vsync on). Do not use it as "before" for a run on another machine.

| Median / 95th percentile (ms) | Intel Iris Xe (Chrome's default) | NVIDIA RTX 3050 Ti |
| --- | --- | --- |
| Render loop time | 0.53 / 0.72 | 0.42 / 0.60 |
| GPU time | 4.86 / 6.83 | 0.63 / 3.66 |
| Time between frames | 7.89 / 10.25 | 6.95 / 7.14 |
| Frames over budget | 39% | 0% |

For a change that cannot affect the game or build, such as docs only, write "No performance impact expected" and why. If measurement was needed but not possible, write "Not measured", give the reason, and keep the pull request as a draft.

## Template

```markdown
## Summary

<What changed and why, in one to three sentences.>

- <Main change>

**Tested:** <What was run and the result>

## Before and after

| Before | After |
| --- | --- |
| ![Before: <scene>](<url>) | ![After: <scene>](<url>) |

## Risk: <Low, Medium or High>

**If merged without review:** <What could go wrong and who would notice>

**Check before merging:** <Specific things to try or read>

**How to undo:** <Revert, or the extra steps needed>

## Security

- **<Concern>** (`<file>`): <What the change does and what to check>

## Performance

| Metric | Before | After | Change |
| --- | --- | --- | --- |
| Render loop time, median / 95th / 99th percentile (ms) | | | |
| GPU time, median / 95th / 99th percentile (ms) | | | |
| Time between frames, median / 95th / 99th percentile (ms) | | | |
| Frames over 8.33 ms (%) | | | |
| Average FPS, for reference | | | |
| Peak memory (MB) | | | |
| Load time (s), from launch to playable | | | |
| Build size (MB) | | | |

**Measured on:** <Machine, graphics card name from the browser, display refresh rate, resolution, scene, duration, number of runs, before and after commits>

**Verdict:** <Within the 8.33 ms budget, over it, or not shown because there was no GPU. Then better, worse, no meaningful change or inconclusive, and why>
```
