# 06 — Showcase completeness and system verification

**What to build:** The capstone for the demo goal: prove the whole system the way a consumer meets it. Verify the library's single import surface — every component exported from the public API. Run mutation testing non-incrementally, the way CI does, and hold the threshold on all new logic. Walk Storybook in a real browser: every component, every variant and state, both Themes via the switcher. Hand-audit every token pairing against WCAG AA contrast — the one thing jsdom cannot compute. Keep the glossary honest: add any concept the implementation introduced. The repository ends green on the full aggregate check.

**Blocked by:** 03 — Button atom, 04 — Link atom, 05 — Accordion molecule

**Status:** open

- [ ] All five components exported from the public API; exactly one import surface
- [ ] Stryker full run (CI mode, non-incremental) meets the threshold on all new logic
- [ ] Storybook in a real browser shows every component, variant and state in both Themes
- [ ] Hand contrast audit passes WCAG AA on every foreground/background and surface pairing
- [ ] Knip reports no dead code, including the story files
- [ ] GLOSSARY.md reflects every concept the implementation introduced
- [ ] `npm run check` passes green (full, non-incremental)
