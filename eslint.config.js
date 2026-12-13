// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');
const quranscroll = require('./eslint-rules');

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*', 'coverage/*', 'worker/.wrangler/*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // TypeScript itself reports real redeclarations; this rule misfires on the zod
      // `const Schema = …; type Schema = z.infer<…>` pattern used in packages/contracts.
      '@typescript-eslint/no-redeclare': 'off',
    },
  },
  {
    // App code: start/end only (D-049). Content components own their direction.
    files: ['src/**/*.{ts,tsx}'],
    plugins: { quranscroll },
    rules: {
      'quranscroll/no-physical-direction': [
        'error',
        { allowAlignmentIn: ['QuranText', 'TranslationText', 'TafsirPassage'] },
      ],
    },
  },
  {
    // e2e-only test hooks are reachable only through src/e2e-hooks.ts, so production can drop them.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/e2e-hooks.ts', 'src/e2e/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/e2e', '@/e2e/*', '**/e2e', '**/e2e/*'],
              message: 'Load e2e-only code through src/e2e-hooks.ts (PLAN Slice 0a AC6).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['worker/**/*.ts'],
    rules: {
      // Runtime-provided modules (cloudflare:workers, cloudflare:test) have no file on disk.
      'import/no-unresolved': ['error', { ignore: ['^cloudflare:'] }],
    },
  },
]);
