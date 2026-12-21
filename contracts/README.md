# The RealWorld API contract

This directory holds the repository's **single API contract** for the RealWorld demo
application, per [ADR 0002](../docs/adr/0002-types-only-api-contract.md): the vendored spec is
the source of truth, TypeScript **types only** are generated from it, and every runtime
behaviour — HTTP calls, JWT handling, error mapping — lives in hand-written `@Service` services
in the app. Generated code is a build product of the spec, never the other way around.

## Vendored spec

- `openapi.yml` — the official RealWorld OpenAPI 3.1.0 document (`RealWorld Conduit API` v2.0.0,
  server `https://api.realworld.show/api`), vendored **verbatim** (byte-identical) from
  [`realworld-apps/realworld`](https://github.com/realworld-apps/realworld) —
  `specs/api/openapi.yml` at commit
  `4248dbe042138a357578c15a655a38c12abba353` (2026-11-20), fetched 2026-12-21.
  SHA-256 of the vendored copy:
  `C5D1CFC6FAD0D4C93D3294248E6521849255E17C084E5673204228154E80939B`.
  - Do not hand-edit the vendored file. To update it, re-fetch from upstream at a chosen commit,
    replace the file, regenerate the types and commit both together.
  - Known deltas from the older markdown-only RealWorld docs: request/response bodies are
    **enveloped** (`{"user": {…}}`, `{"article": {…}}`, `{"comment": {…}}`), the current-user
    endpoints are `GET/PUT /user` (not `/users/current`), and Article pagination is
    `offset`/`limit` (not `page`/`limit`).

## Generated types

- `api.d.ts` — TypeScript types generated from `openapi.yml`; exports `paths`, `components` and
  `operations` interfaces. **Types only**: no runtime client, no generated HTTP code (ADR 0002).
  Committed, checked by the gates, and never hand-edited.

Regenerate with:

```sh
npm run generate:contract
```

The generator runs through pinned `npx -y openapi-typescript@7.13.0` rather than a devDependency:
openapi-typescript declares a `typescript@^5.x` peer that fails to resolve (ERESOLVE) against
this workspace's `typescript ~6.0.2`. The pinned-npx invocation installs into an isolated cache,
so the workspace tree stays clean; network is needed only at generation time, never at app build
time, because the output is committed.

## Reproducibility

`npm test` (and therefore `npm run check` and the pre-push hook) runs
[`scripts/check-contract.mjs`](../scripts/check-contract.mjs), which regenerates the types into a
throwaway file and compares them byte-for-byte against the committed `api.d.ts`. If the two drift,
the gate fails and tells you to run `npm run generate:contract`.

`npm run typecheck` compiles this directory under the workspace's strict settings
(`contracts/tsconfig.json`, with `skipLibCheck` off so the declaration file is genuinely checked,
not skipped).

## Consuming the types (for the app and its fixtures)

`contracts/api-consumer.ts` is the reference pattern; `import type { components, operations }
from './api'` and:

- **Envelope bodies are not generated schemas.** The spec envelopes every payload, but
  openapi-typescript emits the inner schema only — compose the wrapper by hand
  (`{ user: components['schemas']['User'] }`) or derive it from an operation's request/response
  type (`operations['Login']['requestBody']['content']['application/json']`).
- **The list shape is narrower than the single-article shape**: `MultipleArticlesResponse` items
  carry no `body`. Derive list fixtures from the operation's response type, not from `Article`.
- `GenericErrorModel.errors` is a loose `Record<string, string[]>` by spec design (keys identify
  fields/resources); narrow it with a small hand-written helper type in app code for precise
  fixtures.
- Fixtures written against these shapes fail at compile time if they drift from the contract —
  that is the point (user story 14). Never copy payload shapes by hand.
