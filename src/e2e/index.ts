/**
 * Test hooks that exist only in the `e2e` build profile (PLAN §1): the test clock, settings
 * seeder and diagnostics route land here in later slices.
 *
 * Import this module only through `src/e2e-hooks.ts`. CI fails if the marker below appears in a
 * production bundle (scripts/check-production-bundle.mjs, PLAN Slice 0a AC6).
 */
export const E2E_MODULE_MARKER = 'quranscroll:e2e-only-module';

export function installE2EHooks(): string {
  return E2E_MODULE_MARKER;
}
