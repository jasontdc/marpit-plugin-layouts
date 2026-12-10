import type { BlockKind, LayoutDefinition, SlideContext } from './types'
import { wrapColumns, wrapGallery, wrapSplit } from './wrappers'

const MAX_SHORT_NOTE_LENGTH = 160
const MAX_MEDIA_CAPTION_LENGTH = 100
const MAX_STATEMENT_LENGTH = 240

function hasOnlyKinds(ctx: SlideContext, allowed: Set<BlockKind>): boolean {
  return ctx.contentBlocks.every((block) => allowed.has(block.kind))
}

function isPrimaryWithOptionalHeaderAndNote(ctx: SlideContext, primaryKind: BlockKind): boolean {
  if (ctx.imageCount > 0) return false
  const allowed = new Set<BlockKind>([primaryKind, 'heading', 'paragraph'])
  if (!hasOnlyKinds(ctx, allowed)) return false

  let primaryCount = 0
  let headingCount = 0
  let paragraphCount = 0

  for (const block of ctx.contentBlocks) {
    if (block.kind === primaryKind) primaryCount += 1
    else if (block.kind === 'heading') headingCount += 1
    else if (block.kind === 'paragraph') {
      paragraphCount += 1
      if (block.textLength > MAX_SHORT_NOTE_LENGTH) return false
    }
  }

  return primaryCount >= 1 && headingCount <= 1 && paragraphCount <= 1
}

/**
 * Built-in semantic layout definitions in auto-detection precedence order.
 */
export const defaultLayouts: readonly LayoutDefinition[] = [
  {
    name: 'columns',
    detect: (ctx) => ctx.contentBlocks.some((b) => b.kind === 'column_break'),
    wrap: wrapColumns,
  },
  {
    name: 'quote',
    detect: (ctx) => isPrimaryWithOptionalHeaderAndNote(ctx, 'blockquote'),
  },
  {
    name: 'code',
    detect: (ctx) => isPrimaryWithOptionalHeaderAndNote(ctx, 'code'),
  },
  {
    name: 'visual',
    detect: (ctx) => isPrimaryWithOptionalHeaderAndNote(ctx, 'diagram'),
  },
  {
    name: 'table',
    detect: (ctx) => isPrimaryWithOptionalHeaderAndNote(ctx, 'table'),
  },
  {
    name: 'gallery',
    detect: (ctx) => ctx.imageCount >= 2,
    wrap: wrapGallery,
  },
  {
    name: 'media',
    detect: (ctx) => {
      if (ctx.imageCount !== 1) return false
      const allowed = new Set<BlockKind>(['image_only', 'heading', 'paragraph'])
      if (!hasOnlyKinds(ctx, allowed)) return false

      let headingCount = 0
      let paragraphCount = 0

      for (const block of ctx.contentBlocks) {
        if (block.kind === 'heading') {
          headingCount += 1
        } else if (block.kind === 'paragraph') {
          // If the single image is inline inside a paragraph with text, allow a short caption
          paragraphCount += 1
          if (block.textLength > MAX_MEDIA_CAPTION_LENGTH || block.sentenceCount > 1) {
            return false
          }
        }
      }

      return headingCount <= 1 && paragraphCount <= 1
    },
  },
  {
    name: 'split',
    detect: (ctx) => ctx.imageCount === 1,
    wrap: wrapSplit,
  },
  {
    name: 'points',
    detect: (ctx) => {
      if (ctx.imageCount > 0) return false
      const allowed = new Set<BlockKind>(['heading', 'list'])
      if (!hasOnlyKinds(ctx, allowed)) return false

      const firstHeadingIdx = ctx.contentBlocks.findIndex((b) => b.kind === 'heading')
      const firstListIdx = ctx.contentBlocks.findIndex((b) => b.kind === 'list')
      return firstHeadingIdx !== -1 && firstListIdx !== -1 && firstHeadingIdx < firstListIdx
    },
  },
  {
    name: 'title',
    detect: (ctx) => {
      if (ctx.slideIndex !== 0 || ctx.imageCount > 0) return false
      const allowed = new Set<BlockKind>(['heading', 'paragraph'])
      if (!hasOnlyKinds(ctx, allowed)) return false

      const h1Index = ctx.contentBlocks.findIndex(
        (b) => b.kind === 'heading' && b.headingLevel === 1,
      )
      if (h1Index === -1) return false

      const extras = ctx.contentBlocks.filter((_, idx) => idx !== h1Index)
      if (extras.length > 1) return false

      const extra = extras[0]
      if (!extra) return true
      if (extra.kind === 'heading') {
        return (extra.headingLevel ?? 6) >= 2 && (extra.headingLevel ?? 6) <= 3
      }
      if (extra.kind === 'paragraph') {
        return extra.textLength <= MAX_SHORT_NOTE_LENGTH
      }
      return false
    },
  },
  {
    name: 'section',
    detect: (ctx) => {
      if (ctx.imageCount > 0) return false
      const count = ctx.contentBlocks.length
      if (count < 1 || count > 2) return false
      if (!ctx.contentBlocks.every((b) => b.kind === 'heading')) return false
      const firstHeading = ctx.contentBlocks[0]
      return (firstHeading?.headingLevel ?? 6) <= 3
    },
  },
  {
    name: 'statement',
    detect: (ctx) => {
      if (ctx.imageCount > 0) return false
      const allowed = new Set<BlockKind>(['heading', 'paragraph'])
      if (!hasOnlyKinds(ctx, allowed)) return false

      const headings = ctx.contentBlocks.filter((b) => b.kind === 'heading')
      const paragraphs = ctx.contentBlocks.filter((b) => b.kind === 'paragraph')
      if (headings.length !== 1 || paragraphs.length < 1 || paragraphs.length > 2) {
        return false
      }

      const totalSentences = paragraphs.reduce((sum, p) => sum + p.sentenceCount, 0)
      const totalLength = paragraphs.reduce((sum, p) => sum + p.textLength, 0)
      return totalSentences >= 1 && totalSentences <= 2 && totalLength <= MAX_STATEMENT_LENGTH
    },
  },
  {
    name: 'content',
    detect: () => true,
  },
]
