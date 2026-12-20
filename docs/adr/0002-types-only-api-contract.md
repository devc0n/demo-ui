# Consume the RealWorld API contract as generated types only

The `realworld-demo` app treats the RealWorld OpenAPI spec as its single API contract. The spec is vendored in-repo and a script regenerates TypeScript **types only** from it; every runtime behaviour — HTTP calls, JWT handling, error mapping — lives in hand-written `@Service` services. Generated code is a build product of the spec, never the other way around, so the contract stays auditable and the runtime layer stays small enough for the repo's quality gates (lint, knip, mutation testing) to treat it as first-party code. If the hosted backend ever proves an obstacle, a mock generated from the same spec is the escape hatch — one contract, two consumers.

## Considered Options

- **Full generated client (hey-api/openapi-ts, openapi-generator)** — Rejected: generated runtime code would have to be exempted from knip, ESLint and mutation testing everywhere, and would hide the error handling and auth injection this demo needs to make explicit.
- **Hand-written models with no codegen** — Rejected: the spec is the contract; models copied by hand drift from `openapi.yml` silently, which defeats the point of using it.
