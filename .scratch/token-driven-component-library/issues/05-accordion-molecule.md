# 05 — Accordion molecule

**What to build:** An Accordion Molecule whose state engine is the Angular CDK's public accordion API — the only new dependency, declared as a peer dependency at the Angular 22.3 range and a dev dependency. The container extends the CDK accordion directive: one panel open at a time by default, multiple optional. The item extends the CDK accordion-item directive, which is documented to be extended and decorated as a component: it takes a title, projects its own content, exposes its open state as a two-way-bindable signal `model()` bridged to the CDK's expanded property and events, passes through disabled, renders its header as a button carrying a chevron icon, and wires `aria-expanded` and `aria-controls`. Panel open/close animation is CSS that respects `prefers-reduced-motion`. The CDK provides state coordination only — the ARIA wiring and the animation are this library's responsibility.

**Blocked by:** 02 — Icon atom (chevron icons, plus the tokens and Storybook it rides on)

**Status:** open

- [ ] `@angular/cdk` ^22.3.0 added as peer and dev dependency; nothing else added
- [ ] Container is single-open by default; `multi` allows several panels open
- [ ] The item's open state is two-way bindable and stays in sync in both directions
- [ ] Disabled blocks toggling and is reflected in the render
- [ ] `aria-expanded` and `aria-controls` are wired on every header button
- [ ] Animation is skipped when the user requests reduced motion
- [ ] Spec asserts zero axe violations; single/multi coordination mutants are killed
- [ ] Story covers single-open, multi-open and disabled states
- [ ] `npm run check` passes green
