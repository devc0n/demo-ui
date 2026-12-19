# 07 — Stryker mutation testing with the Vitest runner

**What to build:** Tests that run code without asserting on its behaviour are caught. A push fails when the mutation score drops below 80%, and the terminal lists each surviving mutant with its file, line and mutation. Local runs are incremental, so a push only re-tests changed code. CI runs everything.

**Blocked by:** 05 — Single Vitest config (Analog), drop `ng test`

**Status:** ready-for-agent

- [ ] Stryker with the native Vitest runner and `perTest` coverage analysis, reusing the single Vitest config
- [ ] Mutates library source only (not specs, not the public-API barrel)
- [ ] `break` threshold 80; clear-text reporter shows surviving mutants
- [ ] Incremental mode locally, with the incremental state file gitignored; CI forces a full run
- [ ] Mutation testing is part of `npm run check` (so it runs in pre-push and CI)
- [ ] The `DemoUi` spec gets a real behavioural assertion so the baseline is at or above 80
- [ ] Canary: a branch with a test that runs it without asserting leaves a mutant alive and fails the threshold; reverted
