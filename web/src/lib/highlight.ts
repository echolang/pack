import {
  createHighlighterCoreSync,
  type LanguageRegistration,
  type ShikiTransformer,
  type ThemeRegistrationRaw,
} from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import echoGrammar from './echo.tmLanguage.json'

// The scope split of the Echo docs, with every colour a CSS variable so index.css can switch the palette
// between the light and the dark code block. The background stays transparent: .prose-pack pre paints it.
//
//   --hl-name     types, functions, namespaces: what you scan for
//   --hl-data     literals, strings, properties, attribute values
//   --hl-keyword  keywords
//   --hl-muted    comments and operators, which you read past
//   --hl-punct    punctuation, which you barely read at all
//   --hl-text     variables and everything unscoped, most of a function body
const theme: ThemeRegistrationRaw = {
  name: 'pack',
  type: 'light',
  colors: {
    'editor.background': 'transparent',
    'editor.foreground': 'var(--hl-text)',
  },
  settings: [
    { settings: { foreground: 'var(--hl-text)' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: 'var(--hl-muted)' } },
    {
      scope: [
        'keyword',
        'keyword.control',
        'keyword.other',
        'keyword.operator.word',
        'storage.modifier',
        'storage.type.function',
        'storage.type.class',
        'entity.name.tag',
      ],
      settings: { foreground: 'var(--hl-keyword)' },
    },
    { scope: ['keyword.operator'], settings: { foreground: 'var(--hl-muted)' } },
    {
      scope: ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator', 'punctuation.section'],
      settings: { foreground: 'var(--hl-punct)' },
    },
    // the `$` belongs to the variable it introduces
    { scope: ['punctuation.definition.variable'], settings: { foreground: 'var(--hl-text)' } },
    {
      scope: [
        'string',
        'string.quoted',
        'punctuation.definition.string',
        'constant.numeric',
        'constant.language',
        'constant.other',
        'variable.other.constant',
        'variable.other.property',
        'entity.other.attribute-name',
        'support.type.property-name',
      ],
      settings: { foreground: 'var(--hl-data)' },
    },
    {
      scope: [
        'entity.name.function',
        'entity.name.type',
        'entity.name.class',
        'entity.name.namespace',
        'entity.name.symbol',
        'entity.name.constant',
        'support.function',
        'support.class',
        'support.type',
        'variable.language.axis',
      ],
      settings: { foreground: 'var(--hl-name)' },
    },
    { scope: ['invalid', 'invalid.illegal'], settings: { foreground: 'var(--hl-name)', fontStyle: 'underline' } },
  ],
}

export const highlighter = createHighlighterCoreSync({
  themes: [theme],
  langs: [echoGrammar as unknown as LanguageRegistration],
  engine: createJavaScriptRegexEngine(),
})

export const highlightTheme = theme.name!

// shiki writes the theme's colours onto the <pre> as an inline style, which would outrank .prose-pack pre
export const highlightTransformers: ShikiTransformer[] = [
  {
    pre(node) {
      delete node.properties.style
    },
  },
]
