# 08 — knip dead code and unused dependencies

**What to build:** Orphaned files, unused exports and unused dependencies that agents leave behind fail `npm run check`. Public library exports are treated as intended. It runs last, so it has to account for every tool added by the earlier tickets.

**Blocked by:** 03 — ESLint base presets, 05 — Single Vitest config, 07 — Stryker mutation testing

**Status:** done

- [x] knip configured with the library's public-API file as its entry point; Angular, Vitest and ESLint plugins enabled
- [x] Every devDependency added by earlier tickets (husky, lint-staged, eslint stack, analog, axe, stryker) is recognised as used, or explicitly ignored with a reason (axe-core: pinned version; unused scaffold deps @angular/forms and @angular/router removed)
- [x] knip is part of `npm run check`
- [x] The clean repo passes
- [x] Canary: an unused exported helper fails; an unused dependency fails; both reverted
