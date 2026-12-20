# 03 — Button atom

**What to build:** A Button Atom styled shadcn-inspired from tokens alone: variants default, secondary, outline, ghost and destructive (no link variant — Link covers that), sizes sm/md/lg, a disabled state that reads as visually de-emphasised and non-interactive, and a `type` defaulting to `"button"` so it can never accidentally submit a form. Variant and size styling is applied through class bindings computed from the inputs; hover and focus states come from tokens so they look consistent in every Theme. Exported with a spec asserting every variant branch and zero axe violations, and a Storybook story covering every variant, size and state.

**Blocked by:** 01 — Token foundation + Storybook showcase

**Status:** done

- [x] `type` defaults to `"button"` and is overridable by the caller
- [x] All five variant and three size branches are asserted by the spec (mutation-killing coverage)
- [x] Disabled is visually de-emphasised and non-interactive
- [x] Hover and focus styling is driven by tokens
- [x] Styling uses class bindings computed from the inputs, never ngClass
- [x] Spec asserts zero axe violations
- [x] Story covers every variant × size × state combination
- [x] `npm run check` passes green
