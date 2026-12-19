# 01 — Check skeleton + Prettier gate

**What to build:** A single `npm run check` command that defines "passing" for agents, hooks and CI. It starts with one gate, a repository-wide Prettier format check. A fresh `npm install` sets up the git hooks automatically. On commit, staged files are formatted. On push, `check` runs. One GitHub Actions workflow runs `check` on every push and pull request, and holds no logic of its own. AGENTS.md gets a short "definition of done": `npm run check` must pass, `--no-verify` is forbidden, and failures are fixed rather than suppressed. Later tickets add their gates to this command.

**Blocked by:** None — can start immediately

**Status:** done

- [x] `npm run check` exists and exits non-zero when any of its gates fails
- [x] The Prettier config uses the existing devDependency; a separate format-check script exists and is part of `check`
- [x] husky installs through the npm `prepare` lifecycle; a fresh clone + `npm install` has working hooks
- [x] Pre-commit runs lint-staged, which formats staged files with Prettier
- [x] Pre-push runs `npm test && npm run knip && npm run mutate` (spec Implementation Decisions wins over the original "full `check`" wording; CI still runs full `check`)
- [x] The CI workflow (push + pull_request) runs `npm ci` then `npm run check`, and nothing else
- [x] AGENTS.md contains the definition-of-done section
- [x] Canary: a deliberately misformatted file makes `npm run check` fail and names the file; reverted afterwards
- [x] `npm run check` passes on the clean repo
