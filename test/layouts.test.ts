import { Marpit } from '@marp-team/marpit'
import { describe, expect, it } from 'vitest'
import marpitLayoutsPlugin, { LAYOUT_NAMES } from '../src/index'

function renderSlides(markdown: string, opts?: ConstructorParameters<typeof Marpit>[0]) {
  const marpit = new Marpit(opts).use(marpitLayoutsPlugin)
  const env: { htmlAsArray: true; layoutWarnings?: string[] } = { htmlAsArray: true }
  const result = marpit.render(markdown, env)
  return { ...result, warnings: env.layoutWarnings ?? [] }
}

function getLayoutAttr(slideHtml: string): string | null {
  const match = slideHtml.match(/data-layout="([^"]+)"/)
  return match?.[1] ?? null
}

function hasLayoutClass(slideHtml: string, layout: string): boolean {
  const match = slideHtml.match(/<section[^>]*class="([^"]*)"/)
  const classes = match?.[1]?.split(/\s+/) ?? []
  return classes.includes(`layout-${layout}`)
}

describe('Auto-detection of all 13 layouts', () => {
  it('exports all 13 layout names in precedence order', () => {
    expect(LAYOUT_NAMES).toEqual([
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
    ])
  })

  it('1. detects columns when +++ separator is present', () => {
    const { html } = renderSlides('Left\n\n+++\n\nRight')
    expect(getLayoutAttr(html[0] ?? '')).toBe('columns')
    expect(hasLayoutClass(html[0] ?? '', 'columns')).toBe(true)
  })

  it('2. detects quote for blockquote with optional heading and attribution', () => {
    const { html } = renderSlides('# Wisdom\n\n> Stay hungry.\n\n— Author')
    expect(getLayoutAttr(html[0] ?? '')).toBe('quote')
    expect(hasLayoutClass(html[0] ?? '', 'quote')).toBe(true)
  })

  it('3. detects code for fenced and indented code blocks', () => {
    const md = [
      '# Snippet\n\n```ts\nconst x = 1\n```\n\nShort note.',
      '    const indented = true',
      '```\nplain fence\n```',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('code')
    expect(getLayoutAttr(html[1] ?? '')).toBe('code')
    expect(getLayoutAttr(html[2] ?? '')).toBe('code')
  })

  it('4. detects visual for mermaid, dot, graphviz, svg, chart fences and standalone <svg>', () => {
    const md = [
      '```mermaid\ngraph TD; A-->B;\n```',
      '```dot\ndigraph { a -> b }\n```',
      '```graphviz\ndigraph { a -> b }\n```',
      '```svg\n<svg viewBox="0 0 10 10"></svg>\n```',
      '# Sales\n\n```chart\ntype: bar\n```\n\nQuarterly trend.',
      '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" /></svg>',
      '<svg viewBox="0 0 100 100">\n  <rect width="80" height="80" />\n</svg>',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md, { markdown: { html: true } })
    for (const slide of html) {
      expect(getLayoutAttr(slide)).toBe('visual')
      expect(hasLayoutClass(slide, 'visual')).toBe(true)
    }
  })

  it('5. detects table for Markdown table (with GFM enabled) with optional heading and note', () => {
    const md = '# Metrics\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nNote.'
    const { html } = renderSlides(md, { markdown: 'default' })
    expect(getLayoutAttr(html[0] ?? '')).toBe('table')
    expect(hasLayoutClass(html[0] ?? '', 'table')).toBe(true)
  })

  it('6. detects gallery for 2 or more images', () => {
    const { html } = renderSlides('![One](one.png)\n\n![Two](two.png)')
    expect(getLayoutAttr(html[0] ?? '')).toBe('gallery')
    expect(hasLayoutClass(html[0] ?? '', 'gallery')).toBe(true)
  })

  it('7. detects media for 1 image with optional heading and short caption', () => {
    const md = [
      '![Solo](solo.png)',
      '# Lead\n\n![Solo](solo.png)',
      '# Lead\n\n![Solo](solo.png)\n\nA brief caption.',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('media')
    expect(getLayoutAttr(html[1] ?? '')).toBe('media')
    expect(getLayoutAttr(html[2] ?? '')).toBe('media')
  })

  it('8. detects split for 1 image alongside substantive text', () => {
    const md = [
      '# Feature\n\n![Diagram](d.png)\n\n- Item 1\n- Item 2',
      '![Diagram](d.png)\n\nFirst paragraph.\n\nSecond paragraph.',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('split')
    expect(getLayoutAttr(html[1] ?? '')).toBe('split')
  })

  it('9. detects points for heading followed by bulleted or ordered list', () => {
    const md = [
      '# Bullet Points\n\n- Alpha\n- Beta',
      '## Ordered Steps\n\n1. Step one\n2. Step two',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('points')
    expect(getLayoutAttr(html[1] ?? '')).toBe('points')
  })

  it('10. detects title only on slide #1 with h1 and optional short subtitle', () => {
    const md = ['# Deck Title\n\nSubtitle by Author', '# Slide 2 Heading\n\nShort sentence.'].join(
      '\n\n---\n\n',
    )
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('title')
    expect(getLayoutAttr(html[1] ?? '')).toBe('statement')
  })

  it('11. detects section for 1 or 2 headings (h1-h3) with no body text', () => {
    const md = ['# Cover Title', '# Section One', '## Section Two\n\n### Subsection'].join(
      '\n\n---\n\n',
    )
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('title')
    expect(getLayoutAttr(html[1] ?? '')).toBe('section')
    expect(getLayoutAttr(html[2] ?? '')).toBe('section')
  })

  it('12. detects statement for heading with 1-2 short sentences', () => {
    const md = [
      '## Key Idea\n\nSimplicity scales better than cleverness.',
      '## Two Sentences\n\nFirst short point. Second short point.',
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('statement')
    expect(getLayoutAttr(html[1] ?? '')).toBe('statement')
  })

  it('13. falls back to content for everything else', () => {
    const longParagraph = 'Sentence one. '.repeat(25)
    const md = [
      'Just a plain paragraph without a heading.',
      '- Standalone list without heading',
      `# Long Essay\n\n${longParagraph}`,
    ].join('\n\n---\n\n')
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('content')
    expect(getLayoutAttr(html[1] ?? '')).toBe('content')
    expect(getLayoutAttr(html[2] ?? '')).toBe('content')
  })

  it('ignores Marpit background images when inferring layout', () => {
    const md = '![bg](bg.jpg)\n\n# Welcome\n\nPresentation subtitle'
    const { html } = renderSlides(md)
    expect(getLayoutAttr(html[0] ?? '')).toBe('title')
  })
})
