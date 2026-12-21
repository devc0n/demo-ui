// Reproducibility gate for the RealWorld API contract (ADR 0002).
//
// The vendored spec (contracts/openapi.yml) and its generated types
// (contracts/api.d.ts) are both committed. This script re-runs the generator
// into a throwaway file and compares it against the committed output, proving
// that the checked-in types are exactly what the spec produces. If they drift,
// regenerate with `npm run generate:contract`.
//
// The generator is pinned here and in package.json's `generate:contract`
// script — openapi-typescript@7.13.0 declares a `typescript@^5.x` peer that
// cannot install beside this workspace's TypeScript ~6.0, so it runs through
// pinned npx instead of a devDependency (see the contract research notes).

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const GENERATOR = 'openapi-typescript@7.13.0';
const SPEC = 'contracts/openapi.yml';
const COMMITTED_TYPES = 'contracts/api.d.ts';

// Run from the repository root, wherever this script is invoked from.
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

const tempDir = mkdtempSync(join(repoRoot, '.contract-check-'));
const tempOutput = join(tempDir, 'api.d.ts');

// process.exit() would skip the finally cleanup below, so exit codes are
// assigned to process.exitCode and the process ends naturally.
try {
  const result = spawnSync(`npx -y ${GENERATOR} "${SPEC}" -o "${tempOutput}"`, {
    cwd: repoRoot,
    shell: true,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    console.error(`Contract check failed: ${GENERATOR} exited with ${result.status}.`);
    process.exitCode = result.status ?? 1;
  } else {
    let committed;
    try {
      committed = readFileSync(join(repoRoot, COMMITTED_TYPES));
    } catch {
      console.error(
        `Contract check failed: ${COMMITTED_TYPES} is missing.\n` +
          `Run \`npm run generate:contract\` to produce it from ${SPEC}.`,
      );
      process.exitCode = 1;
    }

    if (process.exitCode !== 1) {
      const regenerated = readFileSync(tempOutput);
      if (!regenerated.equals(committed)) {
        console.error(
          `Contract check failed: ${COMMITTED_TYPES} does not match what ${SPEC} generates.\n` +
            `Run \`npm run generate:contract\` and commit the regenerated types.`,
        );
        process.exitCode = 1;
      } else {
        console.log(`Contract check passed: ${COMMITTED_TYPES} is reproducible from ${SPEC}.`);
      }
    }
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
