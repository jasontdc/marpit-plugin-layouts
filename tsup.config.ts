import { copyFile } from 'node:fs/promises'
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['@marp-team/marpit', '@marp-team/marpit/plugin'],
  async onSuccess() {
    await copyFile('src/layouts.css', 'dist/layouts.css')
  },
})
