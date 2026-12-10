import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

describe('built package (requires `npm run build`)', () => {
  const hasDist = existsSync(resolve(root, 'dist/index.js'))

  it.skipIf(!hasDist)('does not import any @marp-team/marpit runtime subpath', () => {
    for (const file of ['dist/index.js', 'dist/index.cjs']) {
      const code = readFileSync(resolve(root, file), 'utf8')
      expect(code).not.toMatch(/@marp-team\/marpit\//)
    }
  })

  it.skipIf(!hasDist)('loads and runs in plain Node ESM and CJS without a bundler', () => {
    const script = `
      const esm = await import('./dist/index.js')
      const { createRequire } = await import('node:module')
      const cjs = createRequire(process.cwd() + '/')('./dist/index.cjs')
      const m = await import('@marp-team/marpit')
      const M = m.Marpit ?? m.default?.Marpit ?? m.default
      for (const mod of [esm, cjs]) {
        const html = new M().use(mod.default).render('# Hi').html
        if (!html.includes('data-layout="title"')) throw new Error('layout missing')
      }
      console.log('ok')
    `
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: root,
      encoding: 'utf8',
    })
    expect(out.trim()).toBe('ok')
  })
})
