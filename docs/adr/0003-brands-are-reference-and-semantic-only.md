# A Brand changes only the Reference and Semantic tiers, and ships as a branch

A Brand restyles the library by editing only `reference.css` and `semantic.css` (plus self-hosted font files under `styles/tokens/`); no component stylesheet, Component tier token or application code changes. Where a Brand needs two components to diverge (e.g. pill-shaped actions next to softly rounded fields), the Semantic tier gets roles named by purpose — `--radius-action`, `--radius-field`, `--radius-surface`, `--font-family-sans`, `--font-weight-*` — rather than letting a Brand reach into the Component tier. Each Brand lives on its own long-lived branch off `main` (e.g. `brand/ikea`), so `git diff main..brand/<name>` touching only token files is the proof that the token system carries the whole visual identity.

## Considered Options

- **Brand edits the Component tier too** — Rejected: it would weaken the claim to "components plus their tokens change", and every Brand would have to know every component.
- **Runtime brand switch (`data-brand` attribute on main)** — Rejected for now: it adds app code and ships every Brand's values to every consumer, and the diff no longer demonstrates that nothing outside the tokens moved.

## Consequences

- Size-named roles (`--radius-md`) stay for geometry no Brand needs to separate; purpose-named roles are added only when a Brand demands the split.
- Control heights remain arithmetic on the spacing scale, so a Brand with taller controls also scales page spacing. Add `--control-height-*` roles only if that proves wrong.
