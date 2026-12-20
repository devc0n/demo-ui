# 02 — Icon atom

**What to build:** The library's first component and the tracer bullet through the component pipeline: an Icon Atom with a typed icon-name union covering the ten-icon set — chevron-down, chevron-up, check, x, plus, minus, search, arrow-right, triangle-alert, external-link — hand-rolled lucide-style stroke SVG geometry rendered inline, no external icon dependency. Icons inherit colour from surrounding text via `currentColor` and take their size from a Component-tier token. Decorative by default: hidden from the accessibility tree, because meaningful icons in this library are paired with visible text. Exported from the public API with a spec asserting zero axe violations and a Storybook story showing every icon in both Themes.

**Blocked by:** 01 — Token foundation + Storybook showcase

**Status:** done

- [x] Icon name is a typed union; a name outside the union fails the type check (canary: verified, then reverted)
- [x] All ten icons render as inline SVG that inherits `currentColor`
- [x] Icon sizing comes from a Component-tier token
- [x] Icons are decorative by default — hidden from the accessibility tree
- [x] Component is exported from the public API and keeps the `lib-` selector prefix
- [x] Spec asserts zero axe violations
- [x] Story shows all ten icons in light and dark Themes
- [x] `npm run check` passes green
