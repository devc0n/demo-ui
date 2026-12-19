# 03 — ESLint base presets, zero warnings

**What to build:** Lint catches unsafe typing, Angular mistakes and template accessibility problems. Warnings fail the same way errors do. Staged files are auto-fixed and linted at commit; the whole repository is linted in `npm run check`.

**Blocked by:** 02 — Strict TypeScript + template typecheck

**Status:** ready-for-agent

- [ ] Flat ESLint config: typescript-eslint `strictTypeChecked`, angular-eslint recommended (TS + template), angular-eslint template accessibility rules
- [ ] Lint scripts run with zero warnings allowed
- [ ] lint-staged runs ESLint fix on staged TS and HTML files, after Prettier
- [ ] Lint is part of `npm run check`
- [ ] Prettier and ESLint don't conflict (formatting rules are left to Prettier)
- [ ] Inline disable comments must carry a reason (eslint-comments require-description or equivalent)
- [ ] Existing code passes
- [ ] Canary: a floating promise fails; an `<img>` without alt fails; both reverted
- [ ] AGENTS.md lines now enforced by these presets (e.g. avoid `any`) are removed
