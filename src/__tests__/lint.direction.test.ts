/**
 * @jest-environment node
 *
 * PLAN Slice 0a AC4: lint fails on left/right/marginLeft/textAlign:'left' outside the allowlist,
 * and passes on start/end, and on textAlign:'right' inside the three allowlisted components.
 */
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const rule = require('../../eslint-rules/no-physical-direction');

const tester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const options = [{ allowAlignmentIn: ['QuranText', 'TranslationText', 'TafsirPassage'] }];
const screen = 'src/screens/home-screen.tsx';
const styles = (body: string) => `const styles = StyleSheet.create({ box: { ${body} } });`;

tester.run('no-physical-direction', rule, {
  valid: [
    { filename: screen, options, code: styles('start: 0, end: 0') },
    { filename: screen, options, code: styles('marginStart: 8, marginEnd: 8, paddingStart: 4') },
    { filename: screen, options, code: styles("textAlign: 'center'") },
    { filename: screen, options, code: styles("textAlign: 'auto'") },
    { filename: screen, options, code: styles('borderTopStartRadius: 4, borderEndWidth: 1') },
    { filename: screen, options, code: `<View style={{ marginHorizontal: 16, start: 2 }} />` },
    // Allowlisted components may align physically: kebab-case and PascalCase file names.
    { filename: 'src/components/quran-text.tsx', options, code: styles("textAlign: 'right'") },
    { filename: 'src/components/QuranText.tsx', options, code: styles("writingDirection: 'rtl'") },
    { filename: 'src/components/translation-text.tsx', options, code: styles("textAlign: 'left'") },
    { filename: 'src/components/tafsir-passage.tsx', options, code: styles("textAlign: 'right'") },
    {
      filename: 'src/components/tafsir-passage.tsx',
      options,
      code: styles("textAlign: isArabic ? 'right' : 'left'"),
    },
    // The default allowlist matches DESIGN/D-049 when no options are given.
    { filename: 'src/components/quran-text.tsx', code: styles("textAlign: 'right'") },
  ],
  invalid: [
    { filename: screen, options, code: styles('left: 0'), errors: [{ messageId: 'physicalKey' }] },
    { filename: screen, options, code: styles('right: 0'), errors: [{ messageId: 'physicalKey' }] },
    {
      filename: screen,
      options,
      code: styles('marginLeft: 8'),
      errors: [
        { messageId: 'physicalKey', data: { key: 'marginLeft', replacement: 'marginStart' } },
      ],
    },
    {
      filename: screen,
      options,
      code: styles('paddingRight: 8'),
      errors: [{ messageId: 'physicalKey' }],
    },
    {
      filename: screen,
      options,
      code: styles('borderTopLeftRadius: 4'),
      errors: [{ messageId: 'physicalKey' }],
    },
    {
      filename: screen,
      options,
      code: styles("'marginLeft': 8"),
      errors: [{ messageId: 'physicalKey' }],
    },
    {
      filename: screen,
      options,
      code: styles("textAlign: 'left'"),
      errors: [{ messageId: 'physicalAlignment' }],
    },
    {
      filename: screen,
      options,
      code: styles("textAlign: 'right'"),
      errors: [{ messageId: 'physicalAlignment' }],
    },
    {
      filename: screen,
      options,
      code: styles("textAlign: I18nManager.isRTL ? 'right' : 'left'"),
      errors: [{ messageId: 'physicalAlignment' }, { messageId: 'physicalAlignment' }],
    },
    {
      filename: screen,
      options,
      code: styles("writingDirection: 'rtl'"),
      errors: [{ messageId: 'physicalAlignment' }],
    },
    {
      filename: screen,
      options,
      code: `<View style={{ left: 4 }} />`,
      errors: [{ messageId: 'physicalKey' }],
    },
    // The allowlist covers alignment only; physical spacing is banned even in QuranText.
    {
      filename: 'src/components/quran-text.tsx',
      options,
      code: styles('marginLeft: 8'),
      errors: [{ messageId: 'physicalKey' }],
    },
    // A near-miss file name is not on the allowlist.
    {
      filename: 'src/components/quran-text-preview.tsx',
      options,
      code: styles("textAlign: 'right'"),
      errors: [{ messageId: 'physicalAlignment' }],
    },
  ],
});
