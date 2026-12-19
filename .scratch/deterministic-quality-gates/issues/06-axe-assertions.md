# 06 — axe assertions in component specs

**What to build:** Every component spec proves the rendered component has zero axe violations. When one fails, the agent sees the rule and the offending element. This turns the AGENTS.md "MUST pass all AXE checks" rule into a test. Known gap: jsdom can't compute color contrast.

**Blocked by:** 05 — Single Vitest config (Analog), drop `ng test`

**Status:** ready-for-agent

- [ ] axe-core plus a Vitest matcher are installed and registered in the test setup
- [ ] The `DemoUi` spec asserts no axe violations on the rendered fixture
- [ ] AGENTS.md: the AXE line is replaced with "every component spec asserts zero axe violations", plus a note that contrast is not checked automatically
- [ ] Canary: a rendered button with no accessible name fails, naming the rule and element; reverted
