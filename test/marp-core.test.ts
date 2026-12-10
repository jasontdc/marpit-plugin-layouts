import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Marp from '@marp-team/marp-core'
import { describe, expect, it } from 'vitest'
import marpitLayoutsPlugin, { LAYOUT_NAMES, layoutsCss } from '../src/index'

describe('Compatibility with @marp-team/marp-core', () => {
  it('works with Marp (inlineSVG enabled) and renders all 13 layouts in examples/demo.md', () => {
    const marp = new Marp().use(marpitLayoutsPlugin)
    const demoPath = resolve(import.meta.dirname, '../examples/demo.md')
    const demoMarkdown = readFileSync(demoPath, 'utf8')

    const { html } = marp.render(demoMarkdown)

    for (const layoutName of LAYOUT_NAMES) {
      expect(html).toContain(`data-layout="${layoutName}"`)
      expect(html).toContain(`layout-${layoutName}`)
    }
  })

  it('works with Marp when inlineSVG is disabled', () => {
    const marp = new Marp({ inlineSVG: false }).use(marpitLayoutsPlugin)
    const { html } = marp.render('# Title\n\nSubtitle\n\n---\n\n- A\n- B')
    expect(html).toContain('data-layout="title"')
    expect(html).toContain('data-layout="content"')
  })

  it('exports layoutsCss matching src/layouts.css for browser and Web Worker bundling', () => {
    const cssPath = resolve(import.meta.dirname, '../src/layouts.css')
    const cssFile = readFileSync(cssPath, 'utf8')

    expect(typeof layoutsCss).toBe('string')
    expect(layoutsCss).toBe(cssFile)
    for (const layoutName of LAYOUT_NAMES) {
      expect(layoutsCss).toContain(`section.layout-${layoutName}`)
    }

    const marp = new Marp().use(marpitLayoutsPlugin)
    const { css } = marp.render('# Hello')
    const fullCss = `${css}\n${layoutsCss}`
    expect(fullCss).toContain('layout-title')
  })
})
