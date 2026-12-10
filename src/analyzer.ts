import type { StateCore, Token } from 'markdown-it'
import type { BlockKind, SlideContext, TopLevelBlock } from './types'

const DIAGRAM_LANGUAGES = new Set(['mermaid', 'dot', 'graphviz', 'svg', 'chart'])

const IGNORED_TOP_LEVEL_TYPES = new Set([
  'marpit_comment',
  'marpit_style',
  'marpit_header_open',
  'marpit_footer_open',
  'marpit_background_image',
  'marpit_hidden_inline',
])

const IGNORED_INLINE_TYPES = new Set([
  'marpit_comment',
  'marpit_background_image',
  'marpit_hidden_inline',
])

/**
 * Extract plain alt text from a markdown-it `image` token.
 */
export function getImageAlt(token: Token): string {
  if (token.children && token.children.length > 0) {
    return token.children
      .map((child) => child.content || getImageAlt(child))
      .join('')
      .trim()
  }
  return token.content.trim()
}

function isCommentOnlyHtml(content: string): boolean {
  return content.replace(/<!--[\s\S]*?-->/g, '').trim().length === 0
}

function isStandaloneSvgHtml(content: string): boolean {
  const withoutComments = content.replace(/<!--[\s\S]*?-->/g, '').trim()
  return /^<svg[\s>][\s\S]*<\/svg>$/i.test(withoutComments)
}

function countSentences(text: string): number {
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  const segments = trimmed.split(/[.!?]+(?:\s+|$)/).filter((s) => s.trim().length > 0)
  return Math.max(1, segments.length)
}

function isTokenIgnored(token: Token): boolean {
  return Boolean(token.hidden) || IGNORED_INLINE_TYPES.has(token.type)
}

interface InlineAnalysis {
  visibleText: string
  rawHtml: string
  imageCount: number
  hasOtherVisibleInline: boolean
  hasAnyVisible: boolean
}

function analyzeInlineChildren(children: Token[] | null): InlineAnalysis {
  if (!children || children.length === 0) {
    return {
      visibleText: '',
      rawHtml: '',
      imageCount: 0,
      hasOtherVisibleInline: false,
      hasAnyVisible: false,
    }
  }

  let visibleText = ''
  let rawHtml = ''
  let imageCount = 0
  let hasOtherVisibleInline = false
  let hasAnyVisible = false

  for (const child of children) {
    if (isTokenIgnored(child)) continue

    if (child.type === 'image') {
      imageCount += 1
      hasAnyVisible = true
      continue
    }

    if (child.type === 'softbreak' || child.type === 'hardbreak') {
      visibleText += ' '
      continue
    }

    if (child.type === 'link_open' || child.type === 'link_close') {
      continue
    }

    if (child.type === 'text' || child.type === 'code_inline' || child.type === 'emoji') {
      visibleText += child.content
      if (child.content.trim().length > 0) {
        hasAnyVisible = true
      }
      continue
    }

    if (child.type === 'html_inline') {
      if (!isCommentOnlyHtml(child.content)) {
        rawHtml += child.content
        hasOtherVisibleInline = true
        hasAnyVisible = true
      }
      continue
    }

    if (child.content.trim().length > 0) {
      visibleText += child.content
      hasAnyVisible = true
    }
  }

  return {
    visibleText: visibleText.trim(),
    rawHtml: rawHtml.trim(),
    imageCount,
    hasOtherVisibleInline,
    hasAnyVisible,
  }
}

function splitTopLevelBlocks(tokens: Token[]): Token[][] {
  const groups: Token[][] = []
  let current: Token[] = []
  let depth = 0

  for (const token of tokens) {
    current.push(token)
    depth += token.nesting
    if (depth <= 0) {
      groups.push(current)
      current = []
      depth = 0
    }
  }

  if (current.length > 0) {
    groups.push(current)
  }

  return groups
}

function classifyBlock(tokens: Token[]): TopLevelBlock {
  const first = tokens[0]
  if (!first) {
    return {
      kind: 'ignored',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.hidden || IGNORED_TOP_LEVEL_TYPES.has(first.type)) {
    return {
      kind: 'ignored',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'html_block') {
    if (isCommentOnlyHtml(first.content)) {
      return {
        kind: 'ignored',
        tokens,
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }
    if (isStandaloneSvgHtml(first.content)) {
      return {
        kind: 'diagram',
        tokens,
        language: 'svg',
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }
    return {
      kind: 'other',
      tokens,
      textLength: first.content.trim().length,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'heading_open') {
    const level = Number.parseInt(first.tag.slice(1), 10)
    const inlineToken = tokens.find((t) => t.type === 'inline')
    const analysis = analyzeInlineChildren(inlineToken?.children ?? null)
    return {
      kind: 'heading',
      tokens,
      headingLevel: Number.isNaN(level) ? 1 : level,
      textLength: analysis.visibleText.length,
      sentenceCount: countSentences(analysis.visibleText),
      imageCount: analysis.imageCount,
    }
  }

  if (first.type === 'blockquote_open') {
    return {
      kind: 'blockquote',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'fence') {
    const lang = first.info.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
    const kind: BlockKind = DIAGRAM_LANGUAGES.has(lang) ? 'diagram' : 'code'
    return {
      kind,
      tokens,
      language: lang || undefined,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'code_block') {
    return {
      kind: 'code',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'table_open') {
    return {
      kind: 'table',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount: 0,
    }
  }

  if (first.type === 'bullet_list_open' || first.type === 'ordered_list_open') {
    let imageCount = 0
    for (const token of tokens) {
      if (token.type === 'inline' && !token.hidden && token.children) {
        for (const child of token.children) {
          if (child.type === 'image' && !isTokenIgnored(child)) {
            imageCount += 1
          }
        }
      }
    }
    return {
      kind: 'list',
      tokens,
      textLength: 0,
      sentenceCount: 0,
      imageCount,
    }
  }

  if (first.type === 'paragraph_open') {
    const inlineToken = tokens.find((t) => t.type === 'inline' && !t.hidden)
    if (!inlineToken) {
      return {
        kind: 'ignored',
        tokens,
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }

    const analysis = analyzeInlineChildren(inlineToken.children)
    if (!analysis.hasAnyVisible) {
      return {
        kind: 'ignored',
        tokens,
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }

    if (
      analysis.visibleText === '+++' &&
      analysis.imageCount === 0 &&
      !analysis.hasOtherVisibleInline
    ) {
      return {
        kind: 'column_break',
        tokens,
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }

    if (
      analysis.imageCount >= 1 &&
      analysis.visibleText.length === 0 &&
      !analysis.hasOtherVisibleInline
    ) {
      return {
        kind: 'image_only',
        tokens,
        textLength: 0,
        sentenceCount: 0,
        imageCount: analysis.imageCount,
      }
    }

    if (
      analysis.imageCount === 0 &&
      analysis.visibleText.length === 0 &&
      isStandaloneSvgHtml(analysis.rawHtml)
    ) {
      return {
        kind: 'diagram',
        tokens,
        language: 'svg',
        textLength: 0,
        sentenceCount: 0,
        imageCount: 0,
      }
    }

    return {
      kind: 'paragraph',
      tokens,
      textLength: analysis.visibleText.length,
      sentenceCount: countSentences(analysis.visibleText),
      imageCount: analysis.imageCount,
    }
  }

  return {
    kind: 'other',
    tokens,
    textLength: 0,
    sentenceCount: 0,
    imageCount: 0,
  }
}

/**
 * Analyze the top-level blocks within a slide and construct a `SlideContext`.
 */
export function analyzeSlide(
  slideIndex: number,
  slideOpenToken: Token,
  slideCloseToken: Token,
  bodyTokens: Token[],
  state: StateCore,
): SlideContext {
  const blockGroups = splitTopLevelBlocks(bodyTokens)
  const blocks = blockGroups.map(classifyBlock)
  const contentBlocks = blocks.filter((b) => b.kind !== 'ignored')
  const imageCount = contentBlocks.reduce((sum, block) => sum + block.imageCount, 0)

  return {
    slideIndex,
    slideOpenToken,
    slideCloseToken,
    bodyTokens,
    blocks,
    contentBlocks,
    imageCount,
    state,
  }
}
