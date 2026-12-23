---
title: RealWorld demo application on the component library
labels: [ready-for-agent]
status: open
created: 2026-12-20
---

## Problem Statement

The library ships Button, Link, Icon and Accordion with its items, a 3-tier Design token system, light and dark Themes, one Styles entry and a Storybook showcase — but nothing consumes it. There is no application proving the library can build real screens: no forms, no lists, no composed layouts, and no evidence that the token system survives contact with a real product. The maintainer wants a demo application built around the RealWorld concept — the API spec that every RealWorld implementation targets as its contract — styled entirely with the library's own design system rather than RealWorld's shared Medium-clone CSS. The repository exists to demonstrate that a design-system-driven library can power a real application; today it cannot, and the library lacks the primitives — text inputs and friends — that real screens demand.

## Solution

Ship `realworld-demo`, an Angular application project inside this workspace implementing the full RealWorld feature set — JWT auth (register, sign in, settings update, logout), Article create/read/update/delete, Comment create/read/delete, paginated Article lists drawn from the global list, a personal Feed or filtered by Tag, Favorite and Following — against the hosted RealWorld API, with the vendored OpenAPI spec as the single contract: types regenerated from it and one hand-written typed service layer carrying every HTTP call (ADR 0002). The app consumes the library as a package consumer does, through its built artifact; every screen is composed from library Atoms and Molecules, and every visual value comes from the Design token tiers via the Styles entry — no RealWorld CSS and no second styling system (ADR 0001). Light and dark Themes are demonstrated by a Theme toggle in the app shell. UI primitives the screens demand join the library only when a screen demands them, each following the library's conventions. Feature routes lazy-load, and `npm run check` stays green through every phase.

## User Stories

1. As a visitor, I want a persistent app shell with navigation, so that I can move between the home list, sign-in, sign-up and account pages.
2. As a visitor, I want the shell's navigation to reflect my authentication state, so that I always know whether I am signed in and what I can reach.
3. As a user of the application, I want a Theme toggle in the shell, so that I can switch between light and dark and watch every library component re-skin instantly.
4. As a user of assistive technology, I want the Theme toggle to carry an accessible name and be keyboard-operable, so that I can switch Themes without a mouse.
5. As a designer, I want every colour, spacing, radius, shadow and motion value the app uses to come from the library's Design token tiers, so that the app reads as an instance of the design system rather than a separate stylesheet.
6. As a designer, I want dark mode to come solely from Semantic-tier overrides behind the Theme attribute, so that the app demonstrates the Theme system instead of carrying a second dark stylesheet.
7. As a designer, I want the app's interactive surfaces composed from library Atoms and Molecules, so that the demo shows the library doing real work rather than decorative use.
8. As a maintainer, I want the app's own styling to be plain CSS built on the Styles entry per ADR 0001, so that no second styling system enters the repository.
9. As a visitor, I want feature areas to load on demand, so that first paint is not blocked by screens I never visit.
10. As a coding agent, I want the RealWorld OpenAPI spec vendored in-repo with TypeScript types regenerated from it, so that every payload shape is enforced at compile time (ADR 0002).
11. As a coding agent, I want one hand-written typed service layer as the only place the app speaks HTTP, so that URL building, auth injection and error mapping stay auditable first-party code.
12. As a maintainer, I want the app to run against the hosted RealWorld API with zero backend infrastructure, so that the demo is one command away from running.
13. As a maintainer, I want a mock generated from the same spec as an escape hatch, built only if the hosted API proves an obstacle, so that one contract serves both real and offline development.
14. As a coding agent, I want test fixtures typed by the generated contract shapes, so that a fixture drifting from the API fails at compile time rather than in production.
15. As a coding agent, I want Signal Forms for every new form, so that form state is signal-based, type-safe and schema-validated.
16. As a visitor, I want to register an account, so that I can become a User and author content.
17. As a visitor, I want to sign in with my credentials, so that I can reach the features reserved for a User.
18. As a visitor, I want clear feedback when registration or sign-in fails — taken username or email, wrong password — so that I know why my action did not succeed.
19. As a User, I want my session to survive page reloads, so that I do not re-authenticate on every visit.
20. As a User, I want to end my session from the settings page, so that I can log out where I manage my account.
21. As a coding agent, I want authenticated-only areas guarded at the router, so that settings and the editor never render without a session.
22. As a security-conscious maintainer, I want the JWT handled at a single boundary — stored per the spec, injected by the transport, never scattered — so that auth logic stays auditable.
23. As a visitor, I want a home page listing Articles, so that I can discover content before I have an account.
24. As a reader, I want each list entry to show the Article's title, description, author Profile and Tags, so that I can judge relevance at a glance.
25. As a visitor, I want to see the available Tags, so that I know which topics the site covers.
26. As a reader, I want to filter the Article list by Tag, so that I can read within a topic I care about.
27. As a User, I want to switch the home list between the global list and my personal Feed, so that I can read everything or only the Profiles I follow.
28. As a reader, I want paginated navigation over the Article list, so that long lists stay usable and bounded.
29. As a reader, I want to open an Article and read its body rendered from markdown, so that the author's formatting survives to my screen.
30. As a security-conscious reader, I want rendered markdown sanitized before insertion, so that a malicious Article body cannot execute scripts in my browser.
31. As a reader, I want to see the Article's author Profile with bio and image, so that I can evaluate who I am reading.
32. As a User, I want to Favorite an Article and undo it, so that my appreciation tracks what I read.
33. As a reader, I want to see an Article's Favorite count, so that I know how the community received it.
34. As a User, I want to write a Comment on an Article, so that I can join the conversation.
35. As the Profile that wrote a Comment, I want to delete my Comment, so that I can retract what I said.
36. As a reader who did not write a Comment, I want no delete control over someone else's Comment, so that tampering is impossible rather than merely unlikely.
37. As the author Profile of an Article, I want a delete control on the Article page, so that I can retract my own work.
38. As a User, I want to write a new Article in the editor, so that I can publish.
39. As an Article's author, I want the editor to open pre-filled when I bring an existing Article, so that I can revise without retyping.
40. As an author, I want to assign Tags to my Article, so that readers find it by topic.
41. As an author, I want validation feedback on the fields I fill, so that I never submit a broken Article.
42. As an author, I want my saved changes reflected immediately where the Article appears, so that no stale UI outlives an edit.
43. As a visitor, I want to view a Profile page for any user, so that I can see who they are.
44. As a visitor, I want to browse the Articles an author Profile has written, so that I can read their body of work.
45. As a visitor, I want to browse the Articles a Profile has favorited, so that I can see what that person values.
46. As a User, I want to follow and unfollow another Profile, so that my Feed reflects the people I care about.
47. As a User, I want to update my account details from settings, so that my credentials and my public identity stay current.
48. As a User, I want my updated details reflected on my Profile, so that what others see matches what I maintain.
49. As a maintainer, I want every UI primitive the screens need to join the library only when a screen demands it, so that the library grows from real use rather than speculation.
50. As a consumer developer, I want each new library component to carry the library's conventions — Component-tier tokens, a colocated spec asserting zero axe violations, a Storybook story and a public-API export — so that growth never degrades consistency.
51. As a designer, I want new components restylable by editing tokens alone, so that retuning never requires touching component code.
52. As a maintainer, I want the Icon set's typed union to grow only as screens demand new glyphs, so that icon coverage stays deliberate.
53. As a maintainer, I want the work delivered in phases — shell and auth first, then the home feed and Article detail with Comments, then the editor, then Profile, settings and Following — so that every increment is demoable on its own.
54. As a coding agent, I want `npm run check` to pass after every phase, so that the repository's definition of done holds at each increment.
55. As a maintainer, I want every new screen covered by a screen-level spec asserting zero axe violations, so that accessibility is enforced mechanically.
56. As a maintainer, I want the mutation score floor to hold across app and library sources, so that test quality has a hard floor.
57. As a maintainer, I want the dead-code check to account for the app project and its new dependencies, so that the gates stay meaningful rather than noisy.

## Implementation Decisions

- **Project shape.** A new Angular application project named `realworld-demo` inside this workspace, beside the library project; the workspace's gates (typecheck, lint, test, knip, mutation, CI) extend over it automatically. `@angular/router` and `@angular/forms` are installed at first need, per workspace convention.
- **Library consumption.** The app imports the library the way a package consumer does — through its built artifact — so the demo exercises the shipped public API and Styles entry rather than a source shortcut. A dev script builds the library, then serves the app.
- **Contract (ADR 0002).** The RealWorld OpenAPI spec is vendored in-repo; a script regenerates TypeScript types only. All runtime HTTP is hand-written, typed and funnelled through `@Service`-decorated services with a single transport boundary that carries JWT injection and error mapping. Generated shapes type every fixture. No generated client.
- **Backend.** The hosted RealWorld API — no keys, demo accounts provided. Escape hatch: a mock generated from the same spec, built on demand only if the hosted API proves an obstacle.
- **Routing.** The canonical RealWorld routes verbatim — home, sign-in, sign-up, settings, editor (new and per-Article), the Article page, and Profile pages (written and favorited) — each feature area lazy-loaded.
- **Forms.** Signal Forms for every form: registration, sign-in, settings update, the editor and Comment composition.
- **Auth.** The JWT is stored in localStorage per the spec; authenticated-only areas are guarded at the router; logout lives on the settings page.
- **Styling (ADR 0001).** No RealWorld shared CSS anywhere. App-owned plain CSS is built on Semantic-tier tokens via the Styles entry import; layout, spacing, radii, shadows and motion all come from the tiers. Theme switching is the Theme attribute on an ancestor element; the shell's Theme toggle demonstrates dark re-skinning end to end. Colour contrast is verified by hand because jsdom cannot compute it.
- **Markdown.** Article bodies render client-side with a small markdown parser plus a sanitizer; sanitization is non-negotiable because bodies are user-authored content. Rendering stays app-side; promotion to a library component is deferred to the app-driven growth rule.
- **Library growth.** App-driven: primitives join the library when screens demand them — text inputs for forms first — each as an Atom or Molecule per atomic design, carrying Component-tier tokens, a colocated spec with zero axe violations, a Storybook story and a public-API export. The Icon union grows only as glyphs are demanded.
- **State.** Signals throughout; `computed()` for derived state; `linkedSignal()` where multiple sources must stay synchronized; `@Service` singletons for API access and session state.
- **Domain vocabulary.** The glossary's terms verbatim — especially User (the authenticated account) versus Profile (the public face): Articles and Comments name their author as a Profile, never as a User.

## Testing Decisions

- **One new seam (confirmed with the maintainer).** Screen-level integration specs enter through TestBed — the library's established pattern — and inject their single fake at the app's HTTP transport boundary; real services and real components run underneath. That one seam exercises URL building, pagination parameters, JWT injection, error mapping and signal state.
- **What makes a good test here:** assert on externally visible behaviour only — rendered DOM, accessibility tree, observable state — never on private fields or internal method calls. Mutation testing enforces this: tests that execute code without asserting behaviour leave mutants alive. Specs are written alongside each screen, not after — mutation runs incrementally.
- **Modules under test:** every screen (home, sign-in, sign-up, Article detail, editor, Profile, settings); the service logic beneath them through that logic; library components added during growth, at the existing component seam, which does not change.
- **Prior art:** the existing component specs (TestBed, `createComponent`, `setInput`, `whenStable`, the vitest-axe matcher), the quality-gates spec's testing philosophy, and the two published specs' seam declarations.
- **Fixture fidelity.** Response fixtures are typed by the generated contract shapes, including the spec's error shapes; adversarial markdown fixtures prove the sanitizer bites.
- **Token CSS carries no unit seam.** jsdom neither resolves custom properties nor computes contrast; tokens are verified visually in Storybook and by hand against WCAG AA.
- **No browser E2E.** RealWorld's shared E2E suite is skipped — it validates the Medium UI, not ours — and app confidence comes from screen specs plus the gates.

## Out of Scope

- Building the mock backend now — the escape hatch is built only if the hosted API proves an obstacle.
- RealWorld's shared E2E suite or any browser E2E testing.
- Reviving or repurposing the deleted demo-app skeleton.
- Publishing the library to a registry or npm-linking the app — workspace dist consumption only.
- Library components no RealWorld screen demands — no speculative Badge, Card, Tabs or Skeleton builds ahead of need.
- Real-browser accessibility or visual-regression gates.
- Features beyond the RealWorld list: notifications, free-text search beyond Tag filtering, Tag editing or deletion, account deletion.
- Our own backend implementation or hosting.
- Renaming or restructuring the library — package name, selector prefix and export surface unchanged.

## Further Notes

- **Vocabulary.** The Publishing-domain terms (User, Profile, Article, Comment, Tag, Feed, Favorite, Following) are defined in the repository glossary alongside the library's design-system terms; this spec uses both throughout.
- **ADRs.** Styling follows ADR 0001; the contract approach follows ADR 0002.
- **Phasing.** P1: shell, Theme toggle and auth — first library additions are the form inputs. P2: home feed and Article detail with Comments and Favorites. P3: the editor (Article create/update). P4: Profile pages, settings and Following. Each phase ends demoable and green under `npm run check`.
- **Risk / watch.** Hosted API availability and CORS semantics — the escape hatch exists for this. Signal Forms' compatibility with this workspace's Angular version must be verified at first use; if incompatible, stop and ask the maintainer rather than silently falling back (the repo's precedent with the CDK). Route guards need explicit provider wiring in jsdom specs. The mutation floor on app services may take deliberate spec-writing to reach — specs land with each screen.
- **Icon growth.** The typed union covers ten glyphs today; screens (authoring affordances, the Theme toggle, pagination) may demand more — grow it deliberately, not speculatively.
- **Demo intent.** The repository exists to demonstrate a design-system-driven library powering a real app; the app doubles as the library's largest showcase, so screen composition must stay legible and self-explanatory.
