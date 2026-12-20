# Style with plain CSS custom properties, not an external CSS framework

The library takes its look-and-feel from shadcn/ui, but shadcn's styling stack is an implementation detail, not its identity: all styling is expressed through the 3-tier design token system as plain CSS custom properties. No external CSS library is used — no Tailwind, no Bootstrap, no SCSS compilation step. The token files are the single inspectable source of truth, and consumers restyle the library by editing tokens alone.

## Structural hairlines

One codified exception to the tokens-only rule: hairline geometry — 1px borders and the focus ring's 2px outline with its 2px offset — is structural rendering convention rather than a visual design decision, so it stays literal in component stylesheets while every colour, size, radius, shadow and motion value comes from the token tiers.

## Considered Options

- **Tailwind CSS v4** — shadcn's actual styling stack. Rejected: it would require toolchain integration in both the library build and Storybook, push Tailwind configuration onto consumers, and layer a second token system (Tailwind's theme) on top of ours.
- **SCSS** — Rejected: it introduces build-time SCSS variables next to runtime custom properties (two variable systems for one job) and a compilation step that obscures the tokens; the shipped artifact would be plain CSS either way.
- **Bootstrap or any other external CSS library** — Rejected by project constraint: no external CSS libraries.
