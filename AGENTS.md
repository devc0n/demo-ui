You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## Definition of Done

- `npm run check` MUST pass before work is done. It is the single definition of "passing" used by git hooks and CI.
- NEVER use `git commit --no-verify` or `git push --no-verify`.
- Fix failures; do not suppress them (no disabling rules, skipping tests or lowering thresholds). The only exception: an inline `eslint-disable` where no fix exists, and it MUST carry a `-- reason` (enforced by `@eslint-community/eslint-comments/require-description`), as in `projects/demo-ui/src/test-setup.ts`.

## TypeScript Best Practices

- Prefer type inference when the type is obvious

## Angular Best Practices

- Use signals for state management
- Implement lazy loading for feature routes (`@angular/router` was removed as unused; install it when first needed)

## Accessibility Requirements

- Every component spec asserts zero axe violations (`expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations()`; the cast is needed to pass lint).
  - jsdom can't compute color contrast, so axe does not check it. Verify contrast by hand.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- `@angular/forms` was removed as unused; install it when the first form is needed
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable

## Templates

- Keep templates simple and avoid complex logic
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on `devc0n/demo-ui` via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
