/**
 * Bans physical (left/right) layout in app code; use start/end so RTL flips for free
 * (D-019, amended by D-049; PLAN Slice 0a AC4).
 *
 * Components that render content in its own direction (QuranText, TranslationText,
 * TafsirPassage) may set physical *alignment* (`textAlign: 'left' | 'right'`,
 * `writingDirection`). They may not use physical margins, padding, borders or positions.
 */
const path = require('node:path');

const PHYSICAL_KEYS = {
  left: 'start',
  right: 'end',
  marginLeft: 'marginStart',
  marginRight: 'marginEnd',
  paddingLeft: 'paddingStart',
  paddingRight: 'paddingEnd',
  borderLeftWidth: 'borderStartWidth',
  borderRightWidth: 'borderEndWidth',
  borderLeftColor: 'borderStartColor',
  borderRightColor: 'borderEndColor',
  borderTopLeftRadius: 'borderTopStartRadius',
  borderTopRightRadius: 'borderTopEndRadius',
  borderBottomLeftRadius: 'borderBottomStartRadius',
  borderBottomRightRadius: 'borderBottomEndRadius',
};

const ALIGNMENT_VALUES = {
  textAlign: new Set(['left', 'right']),
  writingDirection: new Set(['ltr', 'rtl']),
};

const DEFAULT_ALLOWLIST = ['QuranText', 'TranslationText', 'TafsirPassage'];

/** `quran-text.tsx`, `QuranText.tsx`, `quran_text.styles.ts` → `qurantext`. */
const normalise = (name) => name.toLowerCase().replace(/[-_]/g, '');

function fileComponentName(filename) {
  return normalise(path.basename(filename).split('.')[0]);
}

function keyName(property) {
  if (property.computed && property.key.type !== 'Literal') return null;
  if (property.key.type === 'Identifier') return property.key.name;
  if (property.key.type === 'Literal' && typeof property.key.value === 'string')
    return property.key.value;
  return null;
}

/** String literals a value can evaluate to, through `?:`, `&&`, `||`, `??` and `as`. */
function literalStrings(node) {
  switch (node.type) {
    case 'Literal':
      return typeof node.value === 'string' ? [node] : [];
    case 'TemplateLiteral':
      return node.expressions.length === 0 ? [{ ...node, value: node.quasis[0].value.cooked }] : [];
    case 'ConditionalExpression':
      return [...literalStrings(node.consequent), ...literalStrings(node.alternate)];
    case 'LogicalExpression':
      return [...literalStrings(node.left), ...literalStrings(node.right)];
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return literalStrings(node.expression);
    default:
      return [];
  }
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Use start/end instead of left/right (RTL support, D-049).' },
    schema: [
      {
        type: 'object',
        properties: { allowAlignmentIn: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      physicalKey: "'{{key}}' is physical; use '{{replacement}}' so the layout flips in RTL.",
      physicalAlignment:
        "{{key}}: '{{value}}' is only allowed in {{allowlist}}. Elsewhere use start/end or let the text direction decide.",
    },
  },
  create(context) {
    const allowlist = context.options[0]?.allowAlignmentIn ?? DEFAULT_ALLOWLIST;
    const filename = context.filename ?? context.getFilename();
    const alignmentAllowed = allowlist.map(normalise).includes(fileComponentName(filename));

    return {
      Property(node) {
        const key = keyName(node);
        if (!key) return;

        if (Object.hasOwn(PHYSICAL_KEYS, key)) {
          context.report({
            node: node.key,
            messageId: 'physicalKey',
            data: { key, replacement: PHYSICAL_KEYS[key] },
          });
          return;
        }

        if (Object.hasOwn(ALIGNMENT_VALUES, key) && !alignmentAllowed) {
          for (const lit of literalStrings(node.value)) {
            if (ALIGNMENT_VALUES[key].has(lit.value)) {
              context.report({
                node: lit,
                messageId: 'physicalAlignment',
                data: { key, value: lit.value, allowlist: allowlist.join(', ') },
              });
            }
          }
        }
      },
    };
  },
};
