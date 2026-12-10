import { Marpit } from '@marp-team/marpit'
import { describe, expect, it } from 'vitest'
import marpitLayoutsPlugin from '../src/index'

describe('Structural DOM wrappers & content preservation', () => {
  it('wraps 2-column and 3-column +++ slides and hoists leading heading above the grid', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '# Full Width Heading\n\nLeft col text\n\n+++\n\nRight col text',
      'First\n\n+++\n\nSecond\n\n+++\n\nThird',
    ].join('\n\n---\n\n')

    const { html } = marpit.render(md, { htmlAsArray: true })

    const s1 = html[0] ?? ''
    expect(s1).not.toContain('+++')
    expect(s1).toContain('<div class="layout-columns" data-columns="2">')
    expect(s1.match(/<div class="layout-col">/g)).toHaveLength(2)
    // Heading must appear BEFORE .layout-columns
    expect(s1.indexOf('<h1')).toBeLessThan(s1.indexOf('<div class="layout-columns"'))
    expect(s1).toContain('Left col text')
    expect(s1).toContain('Right col text')

    const s2 = html[1] ?? ''
    expect(s2).not.toContain('+++')
    expect(s2).toContain('<div class="layout-columns" data-columns="3">')
    expect(s2.match(/<div class="layout-col">/g)).toHaveLength(3)
    expect(s2).toContain('First')
    expect(s2).toContain('Second')
    expect(s2).toContain('Third')
  })

  it('wraps gallery images in .layout-gallery-grid with <figure> and <figcaption> alt text', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '# Gallery Heading',
      '',
      '![First caption](https://example.com/1.png)',
      '',
      '![Second caption](https://example.com/2.png)',
      '',
      'Closing gallery note.',
    ].join('\n')

    const { html } = marpit.render(md)
    expect(html).toContain('data-layout="gallery"')
    expect(html).toContain('<div class="layout-gallery-grid">')
    expect(html.match(/<figure class="layout-gallery-item">/g)).toHaveLength(2)
    expect(html).toContain('<figcaption>First caption</figcaption>')
    expect(html).toContain('<figcaption>Second caption</figcaption>')
    expect(html).toContain('Gallery Heading')
    expect(html).toContain('Closing gallery note.')
    expect(html.indexOf('Gallery Heading')).toBeLessThan(
      html.indexOf('<div class="layout-gallery-grid">'),
    )
    expect(html.indexOf('<div class="layout-gallery-grid">')).toBeLessThan(
      html.indexOf('Closing gallery note.'),
    )
  })

  it('wraps split slides into .layout-split-text and .layout-split-media regardless of order', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '# Split Heading\n\n![Visual](vis.png)\n\n- Bullet A\n- Bullet B',
      '![Visual First](vis2.png)\n\nParagraph 1.\n\nParagraph 2.',
    ].join('\n\n---\n\n')

    const { html } = marpit.render(md, { htmlAsArray: true })

    for (const slide of html) {
      expect(slide).toContain('data-layout="split"')
      expect(slide).toContain('<div class="layout-split-text">')
      expect(slide).toContain('<div class="layout-split-media">')
    }
    expect(html[0]).toContain('Split Heading')
    expect(html[0]).toContain('Bullet A')
    expect(html[0]).toContain('vis.png')
    expect(html[1]).toContain('Paragraph 1.')
    expect(html[1]).toContain('Paragraph 2.')
    expect(html[1]).toContain('vis2.png')
  })

  it('never drops user content tokens on complex slides or headers/footers', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const md = [
      '---',
      'header: Deck Header',
      'footer: Deck Footer',
      '---',
      '',
      '# Complex Split',
      '',
      '![Photo](photo.jpg) Inline caption text stays intact.',
      '',
      '- Alpha item',
      '- Beta item',
      '',
      '<!-- Speaker note preserved -->',
    ].join('\n')

    const { html, comments } = marpit.render(md)
    expect(html).toContain('Deck Header')
    expect(html).toContain('Deck Footer')
    expect(html).toContain('Complex Split')
    expect(html).toContain('photo.jpg')
    expect(html).toContain('Inline caption text stays intact.')
    expect(html).toContain('Alpha item')
    expect(html).toContain('Beta item')
    expect(comments[0]).toContain('Speaker note preserved')
  })
})
