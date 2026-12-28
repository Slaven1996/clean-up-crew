# Clean-up crew

A first-person city-cleaning game built with three.js and Vite. It runs in the browser and deploys to GitHub Pages on every push to `main`. See the README for commands and file layout.

## Skills

- **[game-pull-request](.claude/skills/game-pull-request/SKILL.md)**
  - **When:** Use it every time work is complete and ready for a pull request, and when updating an open one.
  - **Why:** Every pull request needs a summary, before and after screenshots, a risk level, security notes and before and after performance numbers, so that Slaven can judge whether it is safe to merge into `main` and whether the game still fits its target of 120 FPS (8.33 ms per frame).
- **[merge-pull-request](.claude/skills/merge-pull-request/SKILL.md)**
  - **When:** Use it every time Slaven asks to merge a pull request or to fix its conflicts.
  - **Why:** Many features are built at the same time and keep editing the same lines. Fixing a conflict is not enough: the code behind it should be split up, so that the next feature of that kind does not conflict again, unless the conflict could not be avoided.
