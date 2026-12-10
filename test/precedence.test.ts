import { Marpit } from '@marp-team/marpit'
import { describe, expect, it } from 'vitest'
import marpitLayoutsPlugin from '../src/index'

function detectLayout(markdown: string, opts?: ConstructorParameters<typeof Marpit>[0]): string {
  const marpit = new Marpit(opts).use(marpitLayoutsPlugin)
  const { html } = marpit.render(markdown, { htmlAsArray: true })
  const match = (html[0] ?? '').match(/data-layout="([^"]+)"/)
  return match?.[1] ?? ''
}

describe('Auto-detection precedence rules', () => {
  it('columns takes precedence over quote, code, gallery, and lists', () => {
    const md = [
      '# Compare',
      '',
      '```ts',
      'const a = 1',
      '```',
      '',
      '+++',
      '',
      '![Img](a.png)',
      '',
      '![Img2](b.png)',
    ].join('\n')
    expect(detectLayout(md)).toBe('columns')
  })

  it('visual vs code distinguishes diagram languages from programming languages', () => {
    expect(detectLayout('```mermaid\ngraph LR; A-->B\n```')).toBe('visual')
    expect(detectLayout('```javascript\nconsole.log(1)\n```')).toBe('code')
  })

  it('gallery beats media and split when 2+ images are present', () => {
    expect(detectLayout('![A](a.png) ![B](b.png)')).toBe('gallery')
    expect(detectLayout('# Shots\n\n![A](a.png)\n\n![B](b.png)\n\n- Note')).toBe('gallery')
  })

  it('media vs split: heading + 1 image -> media, heading + 1 image + list -> split', () => {
    expect(detectLayout('# Showcase\n\n![Shot](shot.png)')).toBe('media')
    expect(detectLayout('# Showcase\n\n![Shot](shot.png)\n\nShort caption.')).toBe('media')
    expect(detectLayout('# Showcase\n\n![Shot](shot.png)\n\n- Bullet one\n- Bullet two')).toBe(
      'split',
    )
  })

  it('media vs split: heading + 1 image + substantive multi-sentence body -> split', () => {
    const md =
      '# Architecture\n\n![Arch](arch.png)\n\nFirst sentence explains ingestion. Second sentence explains storage.'
    expect(detectLayout(md)).toBe('split')
  })

  it('points vs content: heading + list -> points, heading + paragraph + list -> content', () => {
    expect(detectLayout('# Highlights\n\n- Fast\n- Typed')).toBe('points')
    expect(detectLayout('# Highlights\n\nIntro paragraph.\n\n- Fast\n- Typed')).toBe('content')
  })

  it('title beats section on slide #1, while slide #2 with lone h1 becomes section', () => {
    const marpit = new Marpit().use(marpitLayoutsPlugin)
    const { html } = marpit.render('# Slide 1\n\n---\n\n# Slide 2', { htmlAsArray: true })
    expect(html[0]).toContain('data-layout="title"')
    expect(html[1]).toContain('data-layout="section"')
  })
})
