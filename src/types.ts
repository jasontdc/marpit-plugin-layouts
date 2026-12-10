import type { StateCore, Token } from 'markdown-it'

/**
 * Built-in semantic layout names in auto-detection precedence order.
 */
export const LAYOUT_NAMES = [
  'columns',
  'quote',
  'code',
  'visual',
  'table',
  'gallery',
  'media',
  'split',
  'points',
  'title',
  'section',
  'statement',
  'content',
] as const

/**
 * Union type of all built-in semantic layout names.
 */
export type LayoutName = (typeof LAYOUT_NAMES)[number]

/**
 * Classification of a top-level markdown-it block within a slide.
 */
export type BlockKind =
  | 'ignored'
  | 'column_break'
  | 'heading'
  | 'blockquote'
  | 'code'
  | 'diagram'
  | 'table'
  | 'list'
  | 'image_only'
  | 'paragraph'
  | 'other'

/**
 * Analyzed top-level block inside a single slide.
 */
export interface TopLevelBlock {
  kind: BlockKind
  tokens: Token[]
  headingLevel?: number
  language?: string
  textLength: number
  sentenceCount: number
  imageCount: number
}

/**
 * Context passed to layout detectors and optional DOM wrappers for each slide.
 */
export interface SlideContext {
  slideIndex: number
  slideOpenToken: Token
  slideCloseToken: Token
  bodyTokens: Token[]
  blocks: TopLevelBlock[]
  contentBlocks: TopLevelBlock[]
  imageCount: number
  state: StateCore
}

/**
 * Definition of a layout rule in the layout registry.
 */
export interface LayoutDefinition {
  name: string
  detect: (ctx: SlideContext) => boolean
  wrap?: (ctx: SlideContext) => void
}

/**
 * Options for `marpitLayoutsPlugin`. Reserved for future extensibility (e.g., custom layouts).
 */
export type LayoutPluginOptions = Record<string, never>
