# Dependabot Handling Procedure

Follow these steps, in order, when the user asks to **handle Dependabot** (e.g. "check the new Dependabot PRs", "handle dependabot").

## Exception to the no-autonomous-commit rule
A request to handle Dependabot authorizes, without a further go-ahead:
- merging the green Dependabot PRs (step 2);
- committing fixes to a side branch, pushing it and opening a PR (step 5);
- merging those fix PRs once green (step 5).

Run the whole procedure through to the report without stopping for a go-ahead. The exception does not authorize pushing to `main`, merging a PR that is not green, or anything outside this procedure.

## 1. Review open PRs
```bash
gh pr list --state open --json number,title,author,mergeable,mergeStateStatus,statusCheckRollup
```
- Check each PR's diff for unexpected changes (major bumps, new packages).
- **Green** means every check run succeeded. A `NEUTRAL` CodeQL summary check counts as green.

## 2. Merge the green PRs
- Only if all related checks are green. Merge one at a time with `gh pr merge <number> --merge`.
- PRs that share a lockfile can conflict after the previous merge. Comment `@dependabot rebase` on the conflicted PR, then wait for green checks again.
- Leave any red PR open and report why it fails.

## 3. Check what the merges raised
Wait until the `main` workflows of the **last** merge commit finish (`gh run list --branch main`). Cancelled runs on earlier merge commits are superseded, not failures. Then check:
```bash
gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open&per_page=100'
gh api 'repos/{owner}/{repo}/code-scanning/alerts?state=open'
gh api 'repos/{owner}/{repo}/secret-scanning/alerts?state=open'
gh pr list --state open
npm audit
npm --prefix app audit
```

## 4. Update local `main`
```bash
git switch main
git pull --ff-only
```

## 5. Fix what remains (only if needed)
- Create `fix/<description>` from `main`, fix, and verify with `npm test`, `npm run typecheck` and `npm run lint`.
- Commit, push the side branch and open a **separate** PR with a Conventional Commits title. Do not stop to ask first.
- When every check is green, merge it with `gh pr merge <number> --merge`.
- After it merges, repeat steps 3 and 4. Continue until nothing is left to fix, or report what cannot be fixed.

## 6. Clean Expo build
Start only when everything is merged, including all fix PRs, and local `main` is up to date.

Confirm first that `app/ios` and `app/android` hold no hand-made files that cannot be regenerated (release keystores, signing profiles).
```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
rm -rf node_modules app/node_modules app/dist app/.expo
npm run install:all
CI=1 npm run app:prebuild
npm --prefix app run build:web -- --clear
npm run typecheck
npm run lint
```
- Without a UTF-8 locale `pod install` fails while `expo prebuild` still exits 0. Confirm the log says `Pod installation complete!`.
- Pass `--clear` through `npm --prefix app`; `npm run build -- --clear` drops the flag.

## 7. Full testing
Run the [Full Testing Protocol](testing-strategy.md#2-full-testing-protocol-run-full-testing) only here, at the end, not after each merge or fix.

If a stage fails, fix it as in step 5 (PR, merge when green), then repeat steps 6 and 7.

## 8. Report
Give the merged PRs, remaining alerts or PRs, any fix PRs, and the test summary table.
