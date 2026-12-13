/**
 * The only gate into `src/e2e/`. `process.env.EXPO_PUBLIC_APP_PROFILE` is inlined at build time,
 * so in every other profile this branch is constant-false and Metro leaves the module out.
 */
export function loadE2EHooks(): void {
  if (process.env.EXPO_PUBLIC_APP_PROFILE === 'e2e') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must be statically droppable
    require('./e2e').installE2EHooks();
  }
}
