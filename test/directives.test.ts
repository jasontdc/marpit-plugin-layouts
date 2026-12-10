import { Marpit } from '@marp-team/marpit'
import { describe, expect, it } from 'vitest'
import marpitLayoutsPlugin from '../src/index'

describe('Explicit layout directive overrides', () => {
  it('supports spot directive <!-- _layout: ... --> on a single slide only', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = ['<!-- _layout: statement -->\n\n# Slide 1\n\nSubtitle', '# Slide 2'].join(
      '\n\n---\n\n',
    )

    const { html } = marpit.render(md, { htmlAsArray: true })
    expect(html[0]).toContain('data-layout="statement"')
    expect(html[0]).toContain('layout-statement')
    expect(html[1]).toContain('data-layout="section"')
    expect(html[1]).toContain('layout-section')
  })

  it('supports persistent directive <!-- layout: ... --> inherited by subsequent slides', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '<!-- layout: content -->\n\n# Slide 1',
      '# Slide 2\n\n- Point',
      '<!-- _layout: section -->\n\n# Slide 3',
      '# Slide 4',
    ].join('\n\n---\n\n')

    const { html } = marpit.render(md, { htmlAsArray: true })
    expect(html[0]).toContain('data-layout="content"')
    expect(html[1]).toContain('data-layout="content"')
    expect(html[2]).toContain('data-layout="section"')
    expect(html[3]).toContain('data-layout="content"')
  })

  it('still performs structural DOM wrapping when forcing split, columns, or gallery', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '<!-- _layout: split -->\n\n# Forced Split\n\n![Img](a.png)',
      '<!-- _layout: gallery -->\n\n![Only One](one.png)',
      '<!-- _layout: columns -->\n\nCol 1\n\n+++\n\nCol 2',
    ].join('\n\n---\n\n')

    const { html } = marpit.render(md, { htmlAsArray: true })
    expect(html[0]).toContain('data-layout="split"')
    expect(html[0]).toContain('<div class="layout-split-text">')
    expect(html[0]).toContain('<div class="layout-split-media">')

    expect(html[1]).toContain('data-layout="gallery"')
    expect(html[1]).toContain('<div class="layout-gallery-grid">')
    expect(html[1]).toContain('<figcaption>Only One</figcaption>')

    expect(html[2]).toContain('data-layout="columns"')
    expect(html[2]).toContain('<div class="layout-columns" data-columns="2">')
    expect(html[2]).toContain('<div class="layout-col">')
  })

  it('falls back to content and records a warning in env.layoutWarnings for unknown layout names', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const env: { htmlAsArray: true; layoutWarnings?: string[] } = { htmlAsArray: true }
    const { html } = marpit.render('<!-- _layout: nonexistent -->\n\n# Title', env)

    expect(html[0]).toContain('data-layout="content"')
    expect(html[0]).toContain('layout-content')
    expect(env.layoutWarnings).toBeDefined()
    expect(env.layoutWarnings).toHaveLength(1)
    expect(env.layoutWarnings?.[0]).toContain('nonexistent')
  })

  it('preserves existing slide classes from _class directive alongside layout class', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const { html } = marpit.render('<!-- _class: lead invert -->\n\n# Welcome')
    const sectionMatch = html.match(/<section[^>]*class="([^"]*)"/)
    const classes = sectionMatch?.[1]?.split(/\s+/) ?? []
    expect(classes).toContain('lead')
    expect(classes).toContain('invert')
    expect(classes).toContain('layout-title')
  })
})
