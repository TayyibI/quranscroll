/** Project-local ESLint rules, registered as the `quranscroll` plugin in eslint.config.js. */
module.exports = {
  meta: { name: 'eslint-plugin-quranscroll' },
  rules: {
    'no-physical-direction': require('./no-physical-direction'),
  },
};
