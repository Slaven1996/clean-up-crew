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

Before and after numbers are required for any change that can affect the running game or its build: engine, code, assets, shaders, dependencies or settings.

| Metric | Notes |
| --- | --- |
| Average FPS | Turn off the frame cap and vsync, or say they were on |
| Frame time, 95th and 99th percentile (ms) | Shows stutter that average FPS hides |
| Peak memory (MB) | During the same scene |
| Load time (s) | From launch to playable |
| Build or download size (MB) | Release build |

Add metrics that fit the change, such as draw calls, physics step time, or network traffic.

- Use the same machine, release build, settings, scene and duration for both sides.
- Run each side at least three times and report the median.
- Record the hardware, resolution, scene and commits so that someone can repeat it.
- Measure the busiest scene the change affects, not an empty one.
- Explain any metric that is more than 5% worse, and count it in the risk level. If the runs vary by more than the difference, call it inconclusive.
- On a machine without a real GPU, label FPS and frame times as not representative of players' hardware.
- Use the project's benchmark if there is one. If not, describe how you measured, and suggest adding a repeatable benchmark.
- If there is no earlier playable version, write "No baseline" under Before and record After as the first baseline.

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
| Average FPS | | | |
| Frame time, 95th percentile (ms) | | | |
| Frame time, 99th percentile (ms) | | | |
| Peak memory (MB) | | | |
| Load time (s) | | | |
| Build size (MB) | | | |

**Measured on:** <Hardware, resolution, scene, duration, number of runs, before and after commits>

**Verdict:** <Better, worse, no meaningful change or inconclusive, and why>
```
