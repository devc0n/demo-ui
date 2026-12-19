# 02 — Icon atom

**What to build:** The library's first component and the tracer bullet through the component pipeline: an Icon Atom with a typed icon-name union covering the ten-icon set — chevron-down, chevron-up, check, x, plus, minus, search, arrow-right, triangle-alert, external-link — hand-rolled lucide-style stroke SVG geometry rendered inline, no external icon dependency. Icons inherit colour from surrounding text via `currentColor` and take their size from a Component-tier token. Decorative by default: hidden from the accessibility tree, because meaningful icons in this library are paired with visible text. Exported from the public API with a spec asserting zero axe violations and a Storybook story showing every icon in both Themes.

**Blocked by:** 01 — Token foundation + Storybook showcase

**Status:** open

- [ ] Icon name is a typed union; a name outside the union fails the type check (canary: verified, then reverted)
- [ ] All ten icons render as inline SVG that inherits `currentColor`
- [ ] Icon sizing comes from a Component-tier token
- [ ] Icons are decorative by default — hidden from the accessibility tree
- [ ] Component is exported from the public API and keeps the `lib-` selector prefix
- [ ] Spec asserts zero axe violations
- [ ] Story shows all ten icons in light and dark Themes
- [ ] `npm run check` passes green
