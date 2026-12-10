import type { Marpit } from '@marp-team/marpit'
import type MarkdownIt from 'markdown-it'
import type { StateCore, Token } from 'markdown-it'
import { analyzeSlide } from './analyzer'
import { defaultLayouts } from './layouts'
import type { LayoutDefinition, LayoutPluginOptions } from './types'

export { defaultLayouts } from './layouts'
export { layoutsCss } from './layouts-css'
export {
  LAYOUT_NAMES,
  type BlockKind,
  type LayoutDefinition,
  type LayoutName,
  type LayoutPluginOptions,
  type SlideContext,
  type TopLevelBlock,
} from './types'

function recordWarning(state: StateCore, message: string): void {
  if (!state.env || typeof state.env !== 'object') return
  const env = state.env as Record<string, unknown>
  if (!Array.isArray(env.layoutWarnings)) {
    env.layoutWarnings = []
  }
  ;(env.layoutWarnings as string[]).push(message)
}

function registerCoreRule(md: MarkdownIt, ruleName: string, fn: (state: StateCore) => void): void {
  const ruler = md.core.ruler as MarkdownIt['core']['ruler'] & {
    __rules__?: Array<{ name: string }>
  }
  const rules = ruler.__rules__ ?? []

  if (rules.some((r) => r.name === 'marpit_collect')) {
    md.core.ruler.before('marpit_collect', ruleName, fn)
  } else if (rules.some((r) => r.name === 'marpit_directives_apply')) {
    md.core.ruler.after('marpit_directives_apply', ruleName, fn)
  } else {
    md.core.ruler.push(ruleName, fn)
  }
}

/**
 * Marpit plugin that automatically infers semantic slide layouts from Markdown content
 * and supports explicit per-slide overrides via `<!-- _layout: <name> -->` or `<!-- layout: <name> -->`.
 */
export const marpitLayoutsPlugin: Marpit.Plugin<
  [options?: LayoutPluginOptions],
  { marpit: Marpit }
> = (md: MarkdownIt & { marpit?: Marpit }, _options?: LayoutPluginOptions) => {
  // Equivalent to `marpitPlugin()` from '@marp-team/marpit/plugin', which is not resolvable
  // via extensionless subpath in Node ESM (Marpit has no `exports` map).
  if (!md.marpit) {
    throw new Error('Marpit plugin has detected incompatible markdown-it instance.')
  }

  md.marpit.customDirectives.local.layout = (value: unknown) => {
    if (typeof value !== 'string') return {}
    const trimmed = value.trim()
    return trimmed ? { layout: trimmed } : { layout: undefined }
  }

  const registry = defaultLayouts
  const registryMap = new Map<string, LayoutDefinition>(
    registry.map((def) => [def.name.toLowerCase(), def]),
  )
  const fallbackLayout = registryMap.get('content') ?? registry[registry.length - 1]

  registerCoreRule(md, 'marpit_layouts', (state) => {
    if (state.inlineMode) return

    const tokens = state.tokens
    const outputTokens: Token[] = []
    let slideIndex = 0
    let i = 0

    while (i < tokens.length) {
      const token = tokens[i]
      if (!token) {
        i += 1
        continue
      }

      if (token.type !== 'marpit_slide_open') {
        outputTokens.push(token)
        i += 1
        continue
      }

      const slideOpenToken = token
      const bodyTokens: Token[] = []
      let slideCloseToken: Token | undefined
      let j = i + 1

      while (j < tokens.length) {
        const inner = tokens[j]
        if (inner?.type === 'marpit_slide_close') {
          slideCloseToken = inner
          break
        }
        if (inner) {
          bodyTokens.push(inner)
        }
        j += 1
      }

      if (!slideCloseToken) {
        outputTokens.push(slideOpenToken, ...bodyTokens)
        break
      }

      const ctx = analyzeSlide(slideIndex, slideOpenToken, slideCloseToken, bodyTokens, state)

      const rawDirective = slideOpenToken.meta?.marpitDirectives?.layout
      let resolved: LayoutDefinition | undefined

      if (typeof rawDirective === 'string' && rawDirective.trim().length > 0) {
        const requested = rawDirective.trim()
        const matched = registryMap.get(requested.toLowerCase())
        if (matched) {
          resolved = matched
        } else {
          recordWarning(
            state,
            `Unknown layout "${requested}" on slide ${slideIndex + 1}; falling back to "content".`,
          )
          resolved = fallbackLayout
        }
      } else {
        resolved = registry.find((def) => def.detect(ctx)) ?? fallbackLayout
      }

      if (resolved) {
        slideOpenToken.attrJoin('class', `layout-${resolved.name}`)
        slideOpenToken.attrSet('data-layout', resolved.name)
        resolved.wrap?.(ctx)
      }

      outputTokens.push(slideOpenToken, ...ctx.bodyTokens, slideCloseToken)
      slideIndex += 1
      i = j + 1
    }

    state.tokens = outputTokens
  })
}

export default marpitLayoutsPlugin
