import type { StateCore, Token } from 'markdown-it'
import { getImageAlt } from './analyzer'
import type { SlideContext, TopLevelBlock } from './types'

function createWrapperToken(
  state: StateCore,
  type: string,
  tag: string,
  nesting: Token['nesting'],
  className?: string,
  extraAttrs?: [string, string][],
): Token {
  const token = new state.Token(type, tag, nesting)
  token.block = true
  if (nesting === 1) {
    if (className) {
      token.attrSet('class', className)
    }
    if (extraAttrs) {
      for (const [name, value] of extraAttrs) {
        token.attrSet(name, value)
      }
    }
  }
  return token
}

function splitOuterIgnored(blocks: TopLevelBlock[]): {
  leadingIgnored: Token[]
  middle: TopLevelBlock[]
  trailingIgnored: Token[]
} {
  let start = 0
  while (start < blocks.length && blocks[start]?.kind === 'ignored') {
    start += 1
  }

  let end = blocks.length
  while (end > start && blocks[end - 1]?.kind === 'ignored') {
    end -= 1
  }

  return {
    leadingIgnored: blocks.slice(0, start).flatMap((b) => b.tokens),
    middle: blocks.slice(start, end),
    trailingIgnored: blocks.slice(end).flatMap((b) => b.tokens),
  }
}

function extractImagesFromParagraph(
  block: TopLevelBlock,
  state: StateCore,
): {
  images: Token[]
  remainingBlockTokens: Token[]
} {
  const images: Token[] = []
  const inlineToken = block.tokens.find((t) => t.type === 'inline' && !t.hidden)
  if (!inlineToken || !inlineToken.children) {
    return { images, remainingBlockTokens: block.tokens }
  }

  const remainingChildren: Token[] = []
  for (const child of inlineToken.children) {
    if (child.type === 'image' && !child.hidden) {
      images.push(child)
    } else {
      remainingChildren.push(child)
    }
  }

  const hasVisibleRemaining = remainingChildren.some((child) => {
    if (child.hidden || child.type === 'marpit_comment' || child.type === 'marpit_hidden_inline') {
      return false
    }
    if (child.type === 'softbreak' || child.type === 'hardbreak') {
      return false
    }
    if (child.type === 'link_open' || child.type === 'link_close') {
      return false
    }
    if (child.type === 'text') {
      return child.content.trim().length > 0
    }
    return true
  })

  if (!hasVisibleRemaining) {
    // Preserve any hidden/comment tokens so comments aren't lost
    const commentTokens = remainingChildren.filter((c) => c.type === 'marpit_comment')
    return { images, remainingBlockTokens: commentTokens }
  }

  const clonedInline = new state.Token('inline', '', 0)
  clonedInline.children = remainingChildren
  clonedInline.content = inlineToken.content
  clonedInline.level = inlineToken.level

  const openTok = block.tokens[0]
  const closeTok = block.tokens[block.tokens.length - 1]
  if (openTok && closeTok && openTok !== closeTok) {
    return { images, remainingBlockTokens: [openTok, clonedInline, closeTok] }
  }

  return { images, remainingBlockTokens: [clonedInline] }
}

/**
 * Wrap `+++`-separated segments in `<div class="layout-columns"><div class="layout-col">...</div></div>`,
 * hoisting any leading heading before the first column above the grid.
 */
export function wrapColumns(ctx: SlideContext): void {
  const hasBreak = ctx.blocks.some((b) => b.kind === 'column_break')
  if (!hasBreak) return

  const { leadingIgnored, middle, trailingIgnored } = splitOuterIgnored(ctx.blocks)

  const segments: TopLevelBlock[][] = []
  let current: TopLevelBlock[] = []
  for (const block of middle) {
    if (block.kind === 'column_break') {
      segments.push(current)
      current = []
    } else {
      current.push(block)
    }
  }
  segments.push(current)

  const hoistedTokens: Token[] = []
  const firstSegment = segments[0]
  if (firstSegment && firstSegment.length > 0) {
    const firstNonIgnoredIdx = firstSegment.findIndex((b) => b.kind !== 'ignored')
    if (firstNonIgnoredIdx !== -1) {
      const candidate = firstSegment[firstNonIgnoredIdx]
      const hasMoreContentInFirstSegment = firstSegment
        .slice(firstNonIgnoredIdx + 1)
        .some((b) => b.kind !== 'ignored')
      if (candidate?.kind === 'heading' && hasMoreContentInFirstSegment) {
        const before = firstSegment.slice(0, firstNonIgnoredIdx)
        hoistedTokens.push(...before.flatMap((b) => b.tokens), ...candidate.tokens)
        segments[0] = firstSegment.slice(firstNonIgnoredIdx + 1)
      }
    }
  }

  const nonEmptyColumns = segments.filter((seg) => seg.some((b) => b.kind !== 'ignored'))
  if (nonEmptyColumns.length === 0) return

  const columnsOpen = createWrapperToken(
    ctx.state,
    'marpit_layout_columns_open',
    'div',
    1,
    'layout-columns',
    [['data-columns', String(nonEmptyColumns.length)]],
  )
  const columnsClose = createWrapperToken(ctx.state, 'marpit_layout_columns_close', 'div', -1)

  const wrappedColumns: Token[] = []
  for (const colBlocks of nonEmptyColumns) {
    const colOpen = createWrapperToken(ctx.state, 'marpit_layout_col_open', 'div', 1, 'layout-col')
    const colClose = createWrapperToken(ctx.state, 'marpit_layout_col_close', 'div', -1)
    wrappedColumns.push(colOpen, ...colBlocks.flatMap((b) => b.tokens), colClose)
  }

  ctx.bodyTokens = [
    ...leadingIgnored,
    ...hoistedTokens,
    columnsOpen,
    ...wrappedColumns,
    columnsClose,
    ...trailingIgnored,
  ]
}

/**
 * Wrap images in `<div class="layout-gallery-grid">` with `<figure class="layout-gallery-item">`
 * and `<figcaption>` for each image's alt text, preserving all non-image blocks.
 */
export function wrapGallery(ctx: SlideContext): void {
  const { leadingIgnored, middle, trailingIgnored } = splitOuterIgnored(ctx.blocks)
  const allImages: Token[] = []
  const beforeGridTokens: Token[] = []
  const afterGridTokens: Token[] = []
  let seenImage = false

  for (const block of middle) {
    if (block.imageCount > 0 && (block.kind === 'image_only' || block.kind === 'paragraph')) {
      seenImage = true
      const { images, remainingBlockTokens } = extractImagesFromParagraph(block, ctx.state)
      allImages.push(...images)
      if (remainingBlockTokens.length > 0) {
        afterGridTokens.push(...remainingBlockTokens)
      }
    } else if (!seenImage) {
      beforeGridTokens.push(...block.tokens)
    } else {
      afterGridTokens.push(...block.tokens)
    }
  }

  if (allImages.length === 0) return

  const gridOpen = createWrapperToken(
    ctx.state,
    'marpit_layout_gallery_grid_open',
    'div',
    1,
    'layout-gallery-grid',
  )
  const gridClose = createWrapperToken(ctx.state, 'marpit_layout_gallery_grid_close', 'div', -1)

  const figureTokens: Token[] = []
  for (const imgToken of allImages) {
    const figOpen = createWrapperToken(
      ctx.state,
      'marpit_layout_gallery_item_open',
      'figure',
      1,
      'layout-gallery-item',
    )
    const figClose = createWrapperToken(ctx.state, 'marpit_layout_gallery_item_close', 'figure', -1)

    const imgInline = new ctx.state.Token('inline', '', 0)
    imgInline.children = [imgToken]
    figureTokens.push(figOpen, imgInline)

    const alt = getImageAlt(imgToken)
    if (alt.length > 0) {
      const capOpen = createWrapperToken(
        ctx.state,
        'marpit_layout_gallery_caption_open',
        'figcaption',
        1,
      )
      const capInline = new ctx.state.Token('inline', '', 0)
      const textToken = new ctx.state.Token('text', '', 0)
      textToken.content = alt
      capInline.children = [textToken]
      const capClose = createWrapperToken(
        ctx.state,
        'marpit_layout_gallery_caption_close',
        'figcaption',
        -1,
      )
      figureTokens.push(capOpen, capInline, capClose)
    }

    figureTokens.push(figClose)
  }

  ctx.bodyTokens = [
    ...leadingIgnored,
    ...beforeGridTokens,
    gridOpen,
    ...figureTokens,
    gridClose,
    ...afterGridTokens,
    ...trailingIgnored,
  ]
}

/**
 * Wrap non-image content in `<div class="layout-split-text">` and image content in
 * `<div class="layout-split-media">` for side-by-side grid placement.
 */
export function wrapSplit(ctx: SlideContext): void {
  const { leadingIgnored, middle, trailingIgnored } = splitOuterIgnored(ctx.blocks)
  const textTokens: Token[] = []
  const mediaTokens: Token[] = []

  for (const block of middle) {
    if (block.kind === 'ignored') {
      textTokens.push(...block.tokens)
      continue
    }

    if (block.kind === 'image_only') {
      mediaTokens.push(...block.tokens)
      continue
    }

    if (block.kind === 'paragraph' && block.imageCount > 0) {
      const { images, remainingBlockTokens } = extractImagesFromParagraph(block, ctx.state)
      if (images.length > 0) {
        const pOpen = createWrapperToken(ctx.state, 'paragraph_open', 'p', 1)
        const inline = new ctx.state.Token('inline', '', 0)
        inline.children = images
        const pClose = createWrapperToken(ctx.state, 'paragraph_close', 'p', -1)
        mediaTokens.push(pOpen, inline, pClose)
      }
      if (remainingBlockTokens.length > 0) {
        textTokens.push(...remainingBlockTokens)
      }
      continue
    }

    textTokens.push(...block.tokens)
  }

  if (mediaTokens.length === 0 && textTokens.length === 0) return

  const result: Token[] = [...leadingIgnored]

  if (textTokens.length > 0) {
    const textOpen = createWrapperToken(
      ctx.state,
      'marpit_layout_split_text_open',
      'div',
      1,
      'layout-split-text',
    )
    const textClose = createWrapperToken(ctx.state, 'marpit_layout_split_text_close', 'div', -1)
    result.push(textOpen, ...textTokens, textClose)
  }

  if (mediaTokens.length > 0) {
    const mediaOpen = createWrapperToken(
      ctx.state,
      'marpit_layout_split_media_open',
      'div',
      1,
      'layout-split-media',
    )
    const mediaClose = createWrapperToken(ctx.state, 'marpit_layout_split_media_close', 'div', -1)
    result.push(mediaOpen, ...mediaTokens, mediaClose)
  }

  result.push(...trailingIgnored)
  ctx.bodyTokens = result
}
