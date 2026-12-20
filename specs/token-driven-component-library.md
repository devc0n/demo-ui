---
title: Token-driven atomic component library — first iteration
labels: [ready-for-agent]
status: open
created: 2026-12-19
---

## Problem Statement

The library is a single placeholder component: consumers cannot build real interfaces with it, there is no visual system to give components a consistent look, and there is no way to see or demonstrate components without a host application. The maintainer also wants this repository to serve as a demonstration that a design-system-driven component library — design tokens plus atomic design — can be built with AI assistance, with the look-and-feel inspired by shadcn/ui and easy to retune later by editing tokens alone.

## Solution

Ship the first iteration of the library: a 3-tier design token system (Reference, Semantic, Component tiers of plain CSS custom properties, per ADR 0001 — no external CSS framework), components organized by atomic design level (Atoms and Molecules; Organism deferred), five components styled shadcn-inspired — Button, Link and Icon as Atoms, Accordion with its items as a Molecule — light and dark Themes switched by a theme attribute, one Styles entry that gives consumers the whole system in a single import, and a Storybook showcase (with a theme switcher, accessibility checking and autodocs) that lets the library demonstrate itself without a host application.

## User Stories

1. As a consumer developer, I want to opt into the library's design system with a single styles import, so that I don't have to assemble token files by hand.
2. As a consumer developer, I want design tokens layered into Reference, Semantic and Component tiers, so that I can restyle at exactly the right altitude — palette, role, or one component.
3. As a designer, I want to change the library's look-and-feel by editing token values alone, so that visual retuning never requires touching component code.
4. As a consumer developer, I want light and dark Themes shipped together and switched by a theme attribute on an ancestor element, so that dark mode is available with zero extra configuration.
5. As a maintainer, I want Reference-tier tokens to be meaning-free raw values, so that Semantic roles can be remapped without editing palettes.
6. As a maintainer, I want the Semantic tier to be the only place meaning is attached, so that component and consumer code never hard-codes palette values.
7. As a consumer developer, I want Component-tier tokens to override Semantic defaults per component, so that I can fine-tune one component without affecting the rest of the library.
8. As a designer, I want radii, spacing, shadows, focus indicators and motion to come from tokens, so that the whole library stays visually consistent.
9. As a consumer developer, I want a Button Atom with the variants default, secondary, outline, ghost and destructive, so that I can express UI intent through a shadcn-style variant system.
10. As a consumer developer, I want Button sizes sm, md and lg, so that buttons fit the density of my interface.
11. As a consumer developer, I want a disabled Button that is visually de-emphasised and non-interactive, so that unavailable actions read as unavailable.
12. As a consumer developer, I want Button to default to type="button", so that it can never accidentally submit a form.
13. As a designer, I want Button hover and focus states driven by tokens, so that state changes look consistent in every Theme.
14. As a consumer developer, I want a Link Atom that renders Button-style variants on an anchor element, so that navigational text matches the library's button aesthetics.
15. As a consumer developer, I want Link to require its href, so that it can never render an anchor that goes nowhere.
16. As a consumer developer, I want External links detected automatically from the href, so that I never maintain a separate flag that can drift from the URL.
17. As a user of an application built with this library, I want External links marked with an icon in front of the label, so that I can tell at a glance that I am leaving the application.
18. As a consumer developer, I want opening in a new tab to remain my choice, so that the library does not impose an opinionated navigation policy.
19. As a security-conscious consumer, I want rel="noopener noreferrer" added automatically whenever a Link opens in a new tab, so that I am safe by default without remembering to set it.
20. As a consumer developer, I want an Icon Atom with a typed icon-name union, so that a mistyped icon name fails at compile time.
21. As a consumer developer, I want the initial icon set to cover this library's needs — chevrons, check, x, plus, minus, search, arrow-right, alert and external-link — so that the first iteration needs no external icon dependency.
22. As a designer, I want icons to inherit colour from surrounding text and be sized from tokens, so that they adapt to every context and Theme.
23. As a user of assistive technology, I want decorative icons hidden from the accessibility tree, so that screen readers are not polluted by glyphs.
24. As a consumer developer, I want an Accordion Molecule that coordinates expansion state across its items, so that shadcn-style accordion behaviour comes for free.
25. As a consumer developer, I want one panel open at a time by default, with an option to allow several, so that I get the common case and the configurable case.
26. As a consumer developer, I want each item's open state to be two-way bindable, so that I can control or observe expansion from my application.
27. As a consumer developer, I want items to take a title and project their own content, so that every panel can carry arbitrary markup.
28. As a consumer developer, I want items to support a disabled state, so that locked sections cannot be toggled.
29. As a user of assistive technology, I want accordion headers wired with the correct ARIA relationships and expanded state, so that screen readers can announce and navigate the panels.
30. As a user sensitive to motion, I want panel open/close animation skipped when reduced motion is requested, so that the library respects my system setting.
31. As a maintainer, I want components organised into Atom and Molecule levels per atomic design, so that the library's structure communicates each component's role.
32. As a maintainer, I want the Organism level deferred until a real organism exists, so that empty folders never become ceremony.
33. As a consumer developer, I want every component exported from the library's public API, so that there is exactly one import surface.
34. As a maintainer, I want component selectors to keep the library's existing prefix, so that naming stays consistent.
35. As a maintainer, I want a Storybook showcase with one story per component covering all variants and states, so that the library can demonstrate itself without a host application.
36. As a designer, I want a theme switcher in Storybook, so that I can verify light and dark rendering side by side.
37. As a maintainer, I want accessibility checking inside Storybook, so that rendered combinations get axe coverage in a real browser.
38. As a contributor, I want documentation generated automatically for every component's inputs and outputs, so that the API is discoverable without reading source.
39. As a contributor, I want one script to launch Storybook, so that running the showcase is a single command.
40. As a coding agent, I want the quality gates to remain the single definition of passing after this work, so that the repository stays green and agent output stays enforceable.
41. As a maintainer, I want every component spec to assert zero axe violations, so that accessibility is enforced mechanically.
42. As a maintainer, I want mutation testing to hold its threshold on all new logic, so that test quality has a hard floor.
43. As a maintainer, I want the dead-code check to recognise story files and the Storybook dependencies, so that the showcase creates no false positives.
44. As a maintainer, I want the accordion's state engine to come from the Angular CDK's public accordion API, so that coordination logic is battle-tested rather than hand-rolled.
45. As a maintainer, I want the CDK to be the only new dependency and to be declared as a peer dependency, so that the library stays lean for consumers.

## Implementation Decisions

- **Styling.** Plain CSS custom properties only, per ADR 0001: no Tailwind, no Bootstrap, no SCSS compilation. Tokens are the single source of visual truth; component styles reference tokens and never literal values.
- **Token tiers.** Reference tier: meaning-free raw values (palette shades, spacing scales, radii, font sizes, shadows, motion durations). Semantic tier: role-based names mapping Reference values to meaning (background, foreground, primary, secondary, accent, border, muted, destructive, ring, …); the only tier that attaches meaning. Component tier: per-component names (heights, paddings, radii, icon size, …) defaulting to Semantic values.
- **Themes.** Light is the default; dark activates via a theme attribute on an ancestor element. Only Semantic-tier values differ between Themes; Reference and Component tiers are theme-independent.
- **Styles entry.** The library ships one stylesheet that imports the three tiers in order, exposed as a package export subpath so consumers opt in with a single import.
- **Atomic structure.** Library source is organised into Atom and Molecule levels, one folder per component holding component, spec and story; everything re-exports from the public API. The Organism level is deferred and created lazily when a real organism appears. Selectors keep the existing `lib-` prefix; the package name is unchanged.
- **Component set.** Button, Link and Icon as Atoms; Accordion plus AccordionItem as one Molecule. The existing placeholder component stays untouched.
- **Button API.** Variant input (default, secondary, outline, ghost, destructive), size input (sm, md, lg), disabled input, and a type input defaulting to "button". Variant and size styling is applied through class bindings computed from the inputs — class bindings, never ngClass, per the lint rules.
- **Link API.** Required href input; the same variant set as Button but no sizes. Externalness is derived from the href: absolute or protocol-relative URLs are External links, everything else is internal. External links render the external-link icon in front of the projected label. The target is caller-controlled; when it is "_blank", rel="noopener noreferrer" is applied automatically.
- **Icon API.** A typed icon-name union covering the ten-icon initial set (chevron-down, chevron-up, check, x, plus, minus, search, arrow-right, triangle-alert, external-link). Hand-rolled stroke-based SVG geometry in the lucide style, rendered inline; colour via currentColor; size from a Component-tier token. Decorative by default — hidden from the accessibility tree — because meaningful icons are paired with visible text in this library.
- **Accordion.** The container extends the CDK's public accordion directive (multi input; default single-open) and provides the unique-selection dispatcher its items need. The item extends the CDK's accordion-item directive, which is documented to be extended and decorated as a component. The item exposes its open state as a two-way-bindable signal model, bridged to the CDK's expanded property and open/close events; it takes a title input, projects content, passes through disabled, renders its header as a button carrying the chevron icon, wires aria-expanded and aria-controls, and animates the panel with CSS that respects prefers-reduced-motion.
- **Division of labour with the CDK.** The CDK provides state coordination only; ARIA wiring and animation are this library's responsibility. The CDK's public accordion API was verified (entry point and type surface exist in 22.3.x) before committing to this design.
- **Dependencies.** The Angular CDK is added as a peer dependency at the Angular 22.3 range and as a dev dependency; Storybook packages are dev-only. No other additions.
- **Storybook.** Storybook 11 with its Angular framework package, the a11y addon and the themes addon; autodocs comes with the framework preset. One story file per component, colocated, covering all variants and states; the themes addon maps theme selection onto the theme attribute; a dedicated script launches it.
- **Gate adaptations (no thresholds lowered).** Story files are excluded from mutation testing — showcase configuration, not behaviour — and registered with the dead-code check so their exports and the Storybook dependencies are not flagged.

## Testing Decisions

- **One seam (confirmed with the maintainer):** component public API through TestBed specs — the established pattern in this repository. No new seams.
- **What makes a good test here:** assert on externally visible behaviour only — rendered DOM, attributes, emitted outputs, accessibility tree — never on private fields or internal method calls. Mutation testing enforces this: tests that execute code without asserting behaviour leave mutants alive.
- **Modules under test:** all five new components, through their public inputs, outputs and rendered result.
- **Prior art:** the existing placeholder component's spec (TestBed, createComponent, setInput, whenStable, the vitest-axe matcher) and the quality-gates spec's testing philosophy.
- **Coverage demanded by the mutation floor:** every Button and Link variant branch, external-vs-internal detection on both sides, target/rel hardening, accordion open/close coordination in single- and multi-open modes, disabled states, and the two-way open-state bridge in both directions.
- **Token CSS carries no unit seam.** jsdom does not resolve external stylesheets or custom properties, and asserting on CSS file contents would test implementation, not behaviour. Tokens are verified visually in Storybook and by hand for contrast, because jsdom cannot compute contrast (AGENTS.md).
- **Storybook is the showcase, not a check.** The a11y addon is configured but not wired into the aggregate check; real-browser accessibility testing remains out of scope per the quality-gates spec.

## Out of Scope

- Wiring the sibling demo-app to consume the library (deferred; separate repository, no linkage today).
- Organism-level components (deferred until a real organism exists).
- Components beyond Button, Link, Icon, Accordion and AccordionItem — no Badge, Input, Label, Checkbox, FormField, Card or Separator in this iteration.
- An external icon-library dependency (hand-rolled set only; swapping in a catalog such as lucide later is an internal change to one component).
- Router-aware links — href-based anchors only.
- Real-browser accessibility or visual-regression testing as a gate (the Storybook a11y addon is configured, not enforced).
- Publishing the package to a registry.
- Porting the tokens to other frameworks (they are written to be portable; no React or Vue port here).
- Adopting Tailwind, Bootstrap or any other external CSS framework — barred by ADR 0001.

## Further Notes

- **Verified facts.** The Angular CDK 22.3.x publishes the accordion as a public entry point: a container directive (multi, open-all/close-all) and an item directive documented as "expected to be extended and decorated as a component" (expanded with change event, disabled, toggle/open/close, opened/closed events). Storybook 11.0.7 is current and supports Angular 18+; the themes and a11y addons are at matching versions.
- **Risk / watch.** The CDK accordion item may require a unique-selection dispatcher provider when used outside Angular Material; verify against the installed package during implementation and provide it at the container level if needed.
- **Stryker runs incrementally locally.** New files mutate in full, so specs must be written alongside each component, not after the fact.
- **Contrast.** jsdom cannot compute contrast, so token pairings (foreground/background, primary/primary-foreground, destructive surfaces) must be checked by hand against WCAG AA.
- **Vocabulary.** Design token, Reference/Semantic/Component tier, Theme, Styles entry, Atom, Molecule, Organism, Internal link and External link are defined in the repository glossary; this spec uses that vocabulary throughout. The styling decision is recorded in ADR 0001.
- **Demo intent.** The repository exists to demonstrate how easily AI can build this kind of library, so the token files and story coverage double as the showcase: keep them legible and self-explanatory.
