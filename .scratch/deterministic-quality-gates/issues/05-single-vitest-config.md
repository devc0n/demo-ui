# 05 — Single Vitest config (Analog), drop `ng test`

**What to build:** Unit tests run through one plain Vitest configuration, the only test setup in the repo. Stryker (ticket 07) needs exactly this. `npm test` runs it, pre-push and `npm run check` run it, and a failing test blocks the push.

**Blocked by:** 01 — Check skeleton + Prettier gate

**Status:** ready-for-agent

- [ ] FIRST: confirm `@analogjs/vite-plugin-angular` supports Angular 22.3 and Vitest 5 (peer deps). If it doesn't, STOP and ask the maintainer. Do not fall back to Stryker's command runner
- [ ] Standalone Vitest config using the Analog Angular plugin with jsdom; TestBed environment initialised in a setup file
- [ ] `npm test` runs Vitest directly; the Angular CLI `test` target is removed, so the two configs can't drift
- [ ] Tests are part of `npm run check`
- [ ] The existing `DemoUi` spec passes under the new runner
- [ ] Canary: a failing assertion makes `npm run check` fail and names the test; reverted
