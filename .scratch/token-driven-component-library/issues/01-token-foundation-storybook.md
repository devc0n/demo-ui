# 01 — Token foundation + Storybook showcase

**What to build:** The visual system's skeleton, end to end but thin. Three tiers of design tokens as plain CSS custom properties, per ADR 0001: the Reference tier holds meaning-free raw values (palette shades, spacing, radii, font sizes, shadows, motion), the Semantic tier maps them to role names with light+dark value sets — the only tier that attaches meaning — and the Component tier holds per-component overrides defaulting to Semantic values. One Styles entry imports the three tiers in order and ships as a package export subpath, so consumers opt in with a single import. Themes switch via a theme attribute; light is the default. Storybook 11 is installed with the Angular framework package, autodocs, the a11y addon and the themes addon, plus a `npm run storybook` script and colocated stories; a design-tokens story renders sample markup styled only by Semantic tokens, and the themes switcher proves both Themes render. Knip and Stryker are taught about story files so the showcase raises no false positives.

**Blocked by:** None — can start immediately

**Status:** open

- [ ] Three token files exist in Reference → Semantic → Component order; Reference values carry no meaning, Semantic values exist for light and dark
- [ ] The Styles entry export subpath yields the whole system; tiers load in order
- [ ] Setting the theme attribute on an ancestor switches every Semantic value; light applies with no attribute
- [ ] `npm run storybook` starts Storybook 11 with the a11y and themes addons configured
- [ ] A tokens story renders sample markup in both Themes via the themes switcher
- [ ] Story files are excluded from mutation testing and registered with knip; both gates pass
- [ ] Foreground/background and primary surface token pairings hand-checked against WCAG AA contrast
- [ ] `npm run check` passes green
