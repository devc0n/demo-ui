# 04 — AGENTS.md rules as lint rules

**What to build:** Every AGENTS.md coding rule that can be checked mechanically fails lint with a message telling the agent what to use instead. The matching prose is removed from AGENTS.md, so every agent session loads fewer tokens. Guidance that needs judgement (signals for state, `computed`/`linkedSignal`, Signal Forms, `@Service`, keeping components small) stays.

**Blocked by:** 03 — ESLint base presets, zero warnings

**Status:** done

- [x] Prefer angular-eslint built-ins where they exist: control flow over structural directives, `NgOptimizedImage`, `inject()` over constructor injection, signal inputs/outputs
- [x] Custom restricted-syntax/imports rules, each with a message pointing to the replacement: `standalone: true`, explicit OnPush change detection, `@HostBinding`/`@HostListener`, `@Input`/`@Output` decorators (covered by built-ins `prefer-signals`/`prefer-output-emitter-ref`, which the spec allows), `ngClass`/`ngStyle`, `CommonModule` import, signal `mutate`
- [x] Existing code passes
- [x] Canary per rule (at least `standalone: true`, `ngClass`, `@HostListener`): each fails with its custom message; reverted
- [x] AGENTS.md: every rule now enforced is removed; the rules needing judgement are kept
