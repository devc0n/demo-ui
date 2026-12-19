---
title: Deterministic quality gates for agentic development
labels: [ready-for-agent]
status: open
created: 2026-12-19
---

## Problem Statement

Coding agents (opencode, Claude Code) write most of the code in this Angular component library. Today nothing in the repository checks their output mechanically: there is no linter, TypeScript `strict` and `strictTemplates` are off, Prettier is installed but never runs, and there are no git hooks, no CI, no accessibility checks and no measure of test quality. The coding standards exist only as prose in AGENTS.md, which is loaded into every agent session and costs tokens each time, yet still isn't enforced. Problems show up late, get found by a human or by an agent spending more tokens reasoning about them, and fixes aren't guaranteed to hold. The maintainer wants problems caught by cheap, deterministic tools that give the agent an exact, actionable failure at the moment it commits.

## Solution

Add a layered set of deterministic checks behind one aggregate command, `npm run check`. Every enforcement point calls it or its sub-scripts:

- **Pre-commit** (fast, seconds): format and lint the staged files, then typecheck the project (templates included).
- **Pre-push** (slower): unit tests including accessibility assertions, incremental mutation testing with a hard score threshold, and dead-code and unused-dependency detection.
- **CI**: one GitHub Actions job runs the full `npm run check`, including a full (non-incremental) mutation run. It is the backstop for `--no-verify` and environment drift.

Coding standards in AGENTS.md that a lint rule can enforce become lint rules, and are removed from AGENTS.md. AGENTS.md keeps only the guidance tools can't check, so it gets shorter and cheaper to load, and the enforced rules can't be ignored.

## User Stories

1. As a maintainer, I want one command that runs every quality check, so that agents, hooks and CI all share a single definition of "passing".
2. As a coding agent, I want `npm run check` to exit non-zero on any violation, so that I can tell pass from fail without reading the output.
3. As a coding agent, I want each failure to name the file, line and rule, so that I can fix it without exploring.
4. As a coding agent, I want each sub-check to be runnable on its own (lint, typecheck, test, mutate, knip), so that I can re-run only the one that failed.
5. As a coding agent, I want my commit blocked when staged files have lint errors, so that violations never enter history.
6. As a coding agent, I want staged files auto-formatted with Prettier on commit, so that I never spend tokens on formatting.
7. As a coding agent, I want lint auto-fixes applied to staged files on commit, so that trivially fixable problems don't need a round-trip.
8. As a coding agent, I want lint warnings to fail the same way errors do, so that I can't leave warnings behind for someone else.
9. As a coding agent, I want my commit blocked when the project doesn't typecheck, templates included, so that type errors in templates are caught as early as those in TypeScript.
10. As a maintainer, I want TypeScript `strict` mode on, so that implicit `any`, unchecked nulls and loose function types are rejected.
11. As a maintainer, I want strict template type checking on, so that binding mistakes in component templates fail at compile time.
12. As a maintainer, I want indexed access to return possibly-undefined types, so that array and record lookups are checked for absence.
13. As a maintainer, I want unused locals and parameters to be compile errors, so that agents don't leave dead variables behind.
14. As a maintainer, I want the existing stricter compiler flags (no implicit override, no implicit returns, no fallthrough, no property access from index signatures, strict injection parameters, strict input access modifiers) kept, so that the move to `strict` loses nothing.
15. As a maintainer, I want exact optional property types left off, so that agents don't fight Angular's signal input typings.
16. As a maintainer, I want typescript-eslint's strict type-checked preset, so that unsafe `any` flows, floating promises and needless conditions are caught.
17. As a maintainer, I want angular-eslint's recommended TypeScript and template rules, so that Angular-specific mistakes are caught.
18. As a maintainer, I want angular-eslint's template accessibility rules on, so that missing alt text, labels, keyboard handlers and ARIA misuse fail lint.
19. As a maintainer, I want lint to reject `standalone: true` in decorators, so that the AGENTS.md rule about the Angular v20+ default is enforced.
20. As a maintainer, I want lint to reject an explicit `ChangeDetectionStrategy.OnPush`, so that the AGENTS.md rule about the Angular v22+ default is enforced.
21. As a maintainer, I want lint to reject `@HostBinding` and `@HostListener`, so that host bindings live in the decorator's `host` object.
22. As a maintainer, I want lint to reject the `@Input` and `@Output` decorators, so that agents use `input()`, `output()` and `model()`.
23. As a maintainer, I want lint to reject `ngClass` and `ngStyle`, so that agents use class and style bindings.
24. As a maintainer, I want lint to reject importing `CommonModule`, so that components import only the directives and pipes they use.
25. As a maintainer, I want lint to reject `*ngIf`, `*ngFor` and `*ngSwitch`, so that templates use built-in control flow.
26. As a maintainer, I want lint to reject `mutate` on signals, so that state changes go through `set` and `update`.
27. As a maintainer, I want lint to reject constructor injection in favour of `inject()`, so that dependency injection is consistent.
28. As a maintainer, I want lint to require `NgOptimizedImage` for static images, so that the AGENTS.md image rule is enforced.
29. As a maintainer, I want lint to flag `any`, so that agents use `unknown` when a type is unclear.
30. As a maintainer, I want every AGENTS.md rule that lint now enforces removed from AGENTS.md, so that every agent session loads fewer tokens.
31. As a maintainer, I want AGENTS.md to keep the guidance lint can't enforce (signals for state, `computed` and `linkedSignal`, Signal Forms, `@Service`, keeping components small), so that judgement-based guidance isn't lost.
32. As a maintainer, I want AGENTS.md to tell agents that `npm run check` is the definition of done and that `--no-verify` is forbidden, so that agents know the contract up front.
33. As a coding agent, I want unit tests to run on push, so that broken behaviour never reaches the remote.
34. As a maintainer, I want every component spec to assert zero axe violations on the rendered component, so that the AGENTS.md "MUST pass all AXE checks" rule is checked mechanically.
35. As a coding agent, I want an axe failure to name the rule and the offending element, so that I can fix accessibility issues directly.
36. As a maintainer, I want mutation testing on push, so that tests that execute code without asserting its behaviour are caught.
37. As a maintainer, I want mutation testing to fail below an 80% mutation score, so that test quality has a hard floor.
38. As a coding agent, I want mutation testing to be incremental locally, so that a push only re-tests mutants in changed code and stays fast.
39. As a maintainer, I want mutation testing to use Stryker's native Vitest runner with per-test coverage from day one, so that it stays fast as the library grows and nobody has to remember to migrate later.
40. As a coding agent, I want the mutation report to list surviving mutants with file, line and mutation, so that I know exactly which assertion to add.
41. As a maintainer, I want one test configuration used by `npm test`, Stryker, hooks and CI, so that test environments can't drift apart.
42. As a maintainer, I want dead files, unused exports and unused dependencies flagged on push, so that orphaned agent leftovers get cleaned up.
43. As a maintainer, I want the library's public API entry point treated as an intended export surface by the dead-code check, so that public exports aren't reported as unused.
44. As a maintainer, I want git hooks installed automatically on `npm install`, so that a fresh clone (human or agent sandbox) is protected with no manual step.
45. As a maintainer, I want CI to run the full `npm run check` on every push and pull request, so that a `--no-verify` bypass is still caught before merge.
46. As a maintainer, I want CI to run a full, non-incremental mutation run, so that the incremental cache can't hide surviving mutants.
47. As a maintainer, I want CI to hold no check logic of its own beyond calling the npm scripts, so that local and CI results can't diverge.
48. As a maintainer, I want the existing `DemoUi` component and spec brought into compliance with every new check, so that the repository starts green.
49. As a maintainer, I want each check verified by planting a known violation and watching `npm run check` fail, so that I know every gate actually bites.
50. As a human contributor, I want the same hooks and checks to apply to me, so that human and agent code meet one standard.

## Implementation Decisions

- **Single aggregate entry point.** `npm run check` runs, in order: format check, lint, typecheck, unit tests, knip, mutation testing. Each also exists as its own npm script. Hooks and CI call these scripts and contain no logic of their own.
- **Hook split.**
  - Pre-commit: lint-staged runs Prettier write and ESLint fix (zero warnings) on staged files, then the project typecheck.
  - Pre-push: unit tests, knip and incremental mutation testing.
- **Hook tooling.** husky + lint-staged, installed through the npm `prepare` lifecycle.
- **TypeScript.**
  - Enable `strict`, `strictTemplates`, `noUncheckedIndexedAccess`, `noUnusedLocals` and `noUnusedParameters`.
  - Keep every existing strict flag.
  - Leave `exactOptionalPropertyTypes` off on purpose.
- **Template typecheck.** Plain `tsc` doesn't type-check Angular templates, so the typecheck script goes through the Angular compiler in no-emit mode. If the compiler's no-emit mode doesn't work for the library tsconfig, use a development library build as the fallback.
- **ESLint.**
  - Flat config combining typescript-eslint `strictTypeChecked`, angular-eslint recommended (TS + template) and angular-eslint template accessibility rules.
  - Rules taken from AGENTS.md: prefer built-in control flow, prefer `NgOptimizedImage`, no `CommonModule`, prefer `inject()`, prefer signal inputs and outputs. angular-eslint's built-in rules cover these where they exist.
  - `no-restricted-syntax` / `no-restricted-imports` selectors cover the gaps: `standalone: true`, explicit OnPush, `@HostBinding`/`@HostListener`, `@Input`/`@Output`, `ngClass`/`ngStyle`, signal `mutate`.
  - Run with zero warnings allowed.
- **Prettier.** Add a project config using the existing devDependency. The format check covers the whole repository.
- **Test runner change (key decision).** Make a standalone Vitest config, using `@analogjs/vite-plugin-angular` with jsdom, the **only** test configuration.
  - `npm test` runs Vitest directly.
  - Remove the Angular CLI `test` target, so `ng test` no longer exists.
  - Reason: Stryker's native Vitest runner needs a plain Vitest config, and keeping two configs would let them drift apart.
- **Mutation testing.**
  - Stryker with the Vitest runner and `perTest` coverage analysis.
  - Mutate library source only (not specs, not the public-API barrel).
  - Mutation score break threshold of 80.
  - Incremental mode locally, with the incremental state file gitignored; full run in CI via an override flag.
  - Clear-text reporter so agents can read surviving mutants in the terminal.
- **Accessibility.** Add axe-core with a Vitest matcher. Every component spec asserts no axe violations on the rendered fixture.
- **Dead code.** knip configured with the library's public-API file as its entry point, with the Angular and Vitest plugins.
- **CI.** One GitHub Actions workflow on push and pull request: install with `npm ci`, run `npm run check` with full mutation testing.
- **AGENTS.md rewrite.**
  - Remove every rule now enforced by lint, the compiler or tests.
  - Add a short "definition of done" section: `npm run check` must pass, never use `--no-verify`, and fix the failures the tools report rather than suppressing them.
  - Inline `eslint-disable` needs a stated reason. Consider the `eslint-comments` plugin's require-description rule to enforce that.

## Testing Decisions

- **One seam:** `npm run check` (and its sub-scripts), judged only by exit code and the readability of its output. Hooks and CI are thin wrappers and aren't tested separately.
- **Verifying the gates:** for each layer, temporarily plant a known violation, confirm `npm run check` (or the matching sub-script) fails with a message naming the file and rule, then revert. Required canaries:
  - Prettier: a misformatted file.
  - TypeScript: a template binding to a non-existent property (proves `strictTemplates` is on) and an unchecked index access.
  - ESLint: `standalone: true`, an `ngClass` usage, an `<img>` without alt text, a floating promise.
  - axe: a rendered element with an a11y violation (e.g. a button with no accessible name).
  - Stryker: a branch with a test that runs it without asserting on it (the mutant survives and the score drops below 80).
  - knip: an unused exported helper and an unused dependency.
- **Green baseline:** after setup, `npm run check` passes on a clean checkout of the existing code.
- **What makes a good component test here:** assert on externally visible behaviour (rendered DOM, emitted outputs, accessibility tree), never on private fields or internal method calls. Mutation testing enforces this: tests that don't assert on behaviour leave mutants alive.
- **Prior art:** the single existing component spec (TestBed, `createComponent`, `whenStable`). It must be extended with a behavioural assertion and an axe assertion, because "should create" alone won't reach the mutation threshold.

## Out of Scope

- Real-browser accessibility testing (Playwright, Storybook). Color-contrast checks therefore remain unenforced, because jsdom can't compute contrast.
- Coverage-percentage thresholds. Mutation score covers this.
- Commit message linting (commitlint, conventional commits).
- Claude Code / opencode harness hooks (e.g. per-edit lint hooks). Enforcement is git hooks + CI only.
- Public API surface / breaking-change reports for the published package.
- Checks for the sibling `demo-app` project.
- Branch protection settings on the GitHub repository.

## Further Notes

- **Risk:** `@analogjs/vite-plugin-angular` must support Angular 22.3 and Vitest 5. Check its peer dependencies first. If it isn't compatible, stop and ask the maintainer. Do not silently fall back to Stryker's command runner on the Angular CLI test builder.
- **Risk:** turning `strict` back on may surface errors in existing code. The code base is a single component today, so the fallout should be small, and it gets more expensive the longer it waits.
- **Watch:** if pre-push takes noticeably longer than a minute as the library grows, look at Stryker's concurrency and mutate scope before weakening the threshold.
- Commit one layer at a time (TypeScript, Prettier, ESLint, test runner + axe, Stryker, knip, hooks, CI, AGENTS.md), so that each gate can be verified and reverted independently.
