---
name: game-pull-request
description: Use when work on the Clean up crew game is complete and needs a pull request, or when updating one. Covers summary, screenshots, merge risk, security and before/after performance, then merges it if the risk is low or medium.
---

# Create a pull request

Low and medium risk pull requests are merged right after they are opened, without a human review. High risk ones wait for Slaven, who may decide without reading the code. Either way, the description must give an honest, evidence-based picture in a few minutes.

Every pull request has all five sections below, in order. If one does not apply, keep its heading and say why in one sentence. Never invent a number, screenshot or test result. If you could not get one, say what is missing and why.

## Steps

1. **Confirm the work is finished.** Run the project's tests, lint and build, whichever exist. Fix failures, or open the pull request as a draft and say what fails.
2. **Read the whole diff** against the latest target branch: `git fetch origin main`, then `git diff origin/main...HEAD`. Write from the diff, not from memory. Remove unrelated changes, debug code and secrets.
3. **Collect the "before" evidence** from the merge base (`git merge-base origin/main HEAD`), using a separate worktree so your work is untouched. Collect the "after" evidence from the branch.
4. **Write the description** with the template below. If the repository has its own pull request template, fill that in and add any of the five sections it lacks. Keep any attribution lines the environment requires.
5. **Push the branch and open the pull request** against `main`. Use a short title that says what changes, such as "Add double jump to the player".
6. **Check the opened page**: images load, tables render, and all five sections are there. Then share the link.
7. **Merge it or leave it**, depending on the level in the Risk section:
   - **Low or medium:** use the **merge-pull-request** skill on it right away. Do not ask first.
   - **High:** do not merge. Tell the user that it needs their review, and why it is high.

Step 7 covers only a pull request that you opened for the user, that targets `main` and is not a draft. Leave it open if the user asked to look at it first.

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

The level decides whether a human looks at the change before players get it, so never lower it to get a merge through. If torn between two levels, choose the higher. Missing tests on changed behavior raise the level. Name specific failures and who would notice them, what the reviewer should check, and how to undo the change. "Something might break" is not useful.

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

Commit your work, then run:

```sh
npm install
npm run bench -- --before=origin/main
```

This builds both sides, takes turns measuring them in Chrome, and prints a table with the graphics card name. Nothing needs to be set up on the "before" side. Read `bench/README.md` for the options and for what each number means.

What the numbers can show depends on the machine. The benchmark detects a missing GPU itself:

| | Real GPU, such as a laptop | No GPU, such as a cloud sandbox |
| --- | --- | --- |
| Render loop CPU: time in the game's own code | Yes | Yes |
| GPU: time the graphics card spends drawing | Yes | Not available |
| Time between frames, and FPS | Yes, on a display faster than 120 Hz | Not available |
| Can it show that 120 FPS is met? | Yes | No. It can only show whether the game's own code got slower. |

- Take both sides from the same run of the benchmark. Never compare with numbers from another machine or an earlier day.
- On a laptop with two graphics cards, report both. The browser may use the slower one by default.
- The benchmark sprays every stain in turn. If your change affects something it never shows, extend the scene in `bench/page.js`. Changes there apply to both sides.
- If the change affects drawing (models, textures, shaders, lights, shadows, resolution) and there was no GPU, the main cost was not measured. Compare draw calls and triangles, and say in the verdict that GPU time is missing. Count that in the risk level: if the change could plausibly push the GPU over budget, it is high.
- If the change loads much more data, such as models or textures, also compare memory use in the browser's developer tools.

#### Judge

- **Over budget:** the 95th percentile of render loop CPU, GPU or time between frames is above 8.33 ms. Say so first, and whether "before" was over too.
- **Slower:** one of those times grew by more than 0.4 ms, which is 5% of the budget, and grew again when you repeated the benchmark with `--runs=5`. Explain why, and count it in the risk level.
- **Noise:** the difference is smaller than that, or does not repeat. Identical code can differ by about 10%, and GPU time on a graphics card that is barely working can differ far more.
- For load time and build size, explain anything more than 5% worse that repeats.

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

<Table printed by `npm run bench -- --before=origin/main`, one for each graphics card>

| Build size (MB) | Before | After |
| --- | --- | --- |
| `dist/` | | |

**Measured on:** <The line printed under the table, plus the display's refresh rate>

**Verdict:** <Within the 8.33 ms budget, over it, or not shown because there was no GPU. Then better, worse, no meaningful change or inconclusive, and why>
```
