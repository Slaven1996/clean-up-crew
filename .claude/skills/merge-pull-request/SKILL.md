---
name: merge-pull-request
description: Use right after opening a low or medium risk Clean up crew pull request, and when the user asks to merge one or to fix its merge conflicts. Fixes the conflicts, separates the code that caused them so they do not come back, then merges.
---

# Merge a pull request

A conflict is a sign that two features share lines they did not need to share. Fixing only the conflict means fixing it again on the next pull request. So: fix it, remove its cause, check the game, then merge.

Every merge to `main` publishes the game. You may merge a pull request in two cases, and no other:

- **The user asked you to merge it.** That covers that one pull request, at any risk level.
- **You opened it with the game-pull-request skill and its risk is low or medium.** Slaven approved these in advance, so do not ask. High risk always waits for Slaven.

## 1. Look before changing anything

1. Read the pull request's description, and fetch every branch: `git fetch origin 'refs/heads/*:refs/remotes/origin/*'`.
2. If another agent or person is still working on the branch, agree who changes it first.
3. List the conflicts without touching your files: `git merge-tree --write-tree --name-only origin/main origin/<branch>`.
4. For each conflict, find the pull request that put the other side on `main` (`git log origin/main -- <file>`) and learn what it was for.
5. Run the same `merge-tree` command between the other open pull requests, and between each of them and `main`. A file that conflicts again and again is the one to split.

## 2. Fix the conflicts

- Work on the pull request's own branch. Run `git merge origin/main`. Do not rebase or force-push.
- Keep what both sides meant to do. Never take one whole side just to make the conflict go away. If the two features cannot both work as intended, ask the user which one wins.
- Look beyond the marked lines. Two changes can merge cleanly and still break each other, such as two features that both set the camera height.
- Add a test that uses both features together when they affect the same thing.
- Run `npm test` and `npm run build`. Commit the merge **on its own**, so the refactor can be reviewed and reverted separately.

## 3. Decide whether each conflict was avoidable

Ask: **if someone adds another feature of this kind next week, will they edit these same lines?**

| Answer | Do |
| --- | --- |
| Yes. The features are separate and only share a file or a list. | Separate them (step 4). |
| No. Both changed the same behavior, such as the same speed or the same wall. | Leave the code alone. The conflict was a real decision. |
| No. It was a one-time event, such as a rename, a move or a dependency update. | Leave the code alone. |
| Yes, but another open pull request already separates them. | Leave it to that one. Doing it twice creates a new conflict. |

Write the answer and the reason for each conflict in the pull request. "Could not be avoided" is a good answer when it is true.

## 4. Separate the code

Aim for this: **adding a feature means adding a file, plus at most one line in a list.**

| What keeps conflicting | How to separate it |
| --- | --- |
| Many models, tools, sounds or props in one file | One file each, in a folder, all with the same shape. One `index.js` lists them. |
| One class or function that every feature adds lines to | Each feature becomes its own file with the same few methods. The shared code loops over the list and names no feature. `src/abilities/` is the example to copy. |
| Rows of keys, labels or settings in HTML or in several places | Each feature states its own, and the page is built from the list. |
| Constants or textures for unrelated things in one file | Move each next to the feature that uses it. |
| One test file that everyone adds to | One test file for each feature. |
| Documentation that repeats the code, such as a list of every file | Delete the repetition. Describe folders, not files. |

Rules for the refactor:

- **No change in behavior.** Existing tests must pass. Only their imports, and calls to a function you reshaped, may change.
- **Only what conflicted.** Split the code behind this pull request's conflicts, not the whole game. Mention other hot spots to the user instead.
- **Keep it simple.** Prefer a plain list and plain files to a framework, events or automatic file discovery. If the result is harder to read than the conflict was to fix, undo it.
- **One entry on each line** in lists, in alphabetical order when order does not matter. Two pull requests can still collide there, but the answer is obvious.
- **Count the cost for others.** Moving code makes other open pull requests conflict once. Repeat the `merge-tree` check from step 1 against your result and compare. Go ahead only if it ends more conflicts than it causes, or if the ones it causes are one-time and simple to fix.

Improve only the code you had to move: remove what is now unused, and fix names and comments that are no longer true. Commit the refactor on its own.

## 5. Check the game

1. Run `npm test` and `npm run build`.
2. Play it in a real browser. Try the features from **both** sides of the conflict, separately and together. Check that the console has no errors.
3. Update the pull request with the **game-pull-request** skill: new screenshots, risk, security, and a new benchmark against `origin/main`. Old numbers do not count after a merge.
4. Add a section called "Conflicts and decoupling" to the description, with one row for each conflict: the file, the cause, and what changed or why it could not be avoided. Name the open pull requests that now need a fix, and what the fix is.

## 6. Merge

Merge only when all of these are true. Otherwise stop and tell the user what is in the way.

- GitHub reports no conflicts, and the checks passed on the latest commit.
- `main` has not moved since you tested. If it has, merge it in and check again.
- No review comment is unanswered, and nobody has asked for the merge to wait.
- The risk level still fits the final diff, including any conflict fixes and refactoring. If it is now high and the user did not ask for this merge, leave it for them.
- No performance number is over budget or clearly slower, as the **game-pull-request** skill defines it. A missing GPU measurement alone does not stop a low or medium risk merge, but say in the report that it is missing.

Then:

1. Merge with the exact commit you tested, so a late push cannot slip in: `gh api -X PUT repos/Slaven1996/clean-up-crew/pulls/<number>/merge -f merge_method=squash -f sha=<commit>`. Squashing keeps screenshots out of the history of `main`.
2. Watch the "Build and deploy" run on `main` until it finishes. If it fails, tell the user at once and offer to revert.
3. Tell whoever owns each affected pull request what moved and how to update.

When there are several pull requests to merge, do them one at a time and start again from step 1 for each. Take first the one that separates code the others share.

## Report

Tell the user, in a few sentences: whether it is merged and live, its risk level, what conflicted, what was separated or why it was unavoidable, and which open pull requests need an update.
