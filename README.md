# marpit-plugin-layouts

A TypeScript plugin for [Marpit](https://marpit.marp.app/) and [Marp Core](https://github.com/marp-team/marp-core) that automatically infers semantic slide layouts from Markdown content and supports explicit per-slide overrides via Marpit comment directives.

## Features

- **Automatic 13-layout inference** based on a deterministic precedence order.
- **Zero dropped content** — preserves all tokens, speaker notes, headers/footers, and background images.
- **Explicit directive overrides** via `<!-- _layout: <name> -->` (single slide) or `<!-- layout: <name> -->` (inherited).
- **Structural DOM wrappers** for multi-column (`+++`), gallery (`<figure>` + `<figcaption>`), and split media/text slides.
- **Standalone, theme-agnostic CSS** (`marpit-plugin-layouts/layouts.css`) built with CSS Grid, Flexbox, CSS custom properties, and `@media print` rules.
- **Extensible registry architecture** modeled around ordered `LayoutDefinition` rules.

## Installation

```bash
npm install marpit-plugin-layouts @marp-team/marpit
```

Or install directly from GitHub (`prepare` automatically builds `dist/`):

```bash
npm install github:<user>/marpit-plugin-layouts
```

## Usage

### With `@marp-team/marpit`

```ts
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Marpit } from '@marp-team/marpit'
import marpitLayoutsPlugin from 'marpit-plugin-layouts'

const require = createRequire(import.meta.url)
const layoutsCss = readFileSync(require.resolve('marpit-plugin-layouts/layouts.css'), 'utf8')

const marpit = new Marpit().use(marpitLayoutsPlugin)
marpit.themeSet.default = marpit.themeSet.add(layoutsCss)

const { html, css } = marpit.render(`
# Welcome to My Deck

Automatic title layout on slide 1

---

# Key Points

- Auto-detected as \`points\`
- Styled with CSS Grid & Flexbox
`)
```

### With `@marp-team/marp-core`

```ts
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import Marp from '@marp-team/marp-core'
import marpitLayoutsPlugin from 'marpit-plugin-layouts'

const require = createRequire(import.meta.url)
const layoutsCss = readFileSync(require.resolve('marpit-plugin-layouts/layouts.css'), 'utf8')

const marp = new Marp().use(marpitLayoutsPlugin)
const { html, css } = marp.render(markdown)
const fullCss = `${css}\n${layoutsCss}`
```

## Directive Overrides

Every resolved layout adds both `class="layout-<name>"` and `data-layout="<name>"` to the slide's `<section>` element.

- **Spot override (current slide only):**

  ```markdown
  <!-- _layout: statement -->

  # Big Idea

  This slide forces the statement layout.
  ```

- **Persistent override (inherited by subsequent slides):**

  ```markdown
  <!-- layout: content -->
  ```

- **Unknown layout names:** If an unknown layout name is specified, the plugin falls back to `content` and pushes a non-fatal warning message to `env.layoutWarnings` (if `env` is an object passed to `marpit.render(markdown, env)`).

## Layout Reference (Precedence Order)

Auto-detection evaluates rules in the following order and applies the first match:

| # | Layout | Auto-Detection Criteria | Structural Wrapping |
| --- | --- | --- | --- |
| 1 | `columns` | Contains one or more `+++` column-break lines | Wraps columns in `.layout-columns > .layout-col`; leading heading hoisted full-width above grid |
| 2 | `quote` | Primary `blockquote` with optional heading and/or short attribution paragraph | — |
| 3 | `code` | Fenced/indented code block (non-diagram) with optional heading and/or short note | — |
| 4 | `visual` | Fenced `mermaid`, `dot`, `graphviz`, `svg`, or `chart` block, or standalone `<svg>` HTML block | — |
| 5 | `table` | Markdown table with optional heading and/or short note | — |
| 6 | `gallery` | 2 or more non-background images | Wraps images in `.layout-gallery-grid` with `<figure class="layout-gallery-item">` and `<figcaption>` |
| 7 | `media` | 1 image as dominant element, with at most a heading and/or short caption | — |
| 8 | `split` | 1 image alongside substantive text (list, multiple paragraphs, or long body) | Wraps text in `.layout-split-text` and image in `.layout-split-media` |
| 9 | `points` | Heading followed by a bulleted or ordered list | — |
| 10 | `title` | Slide #1 containing an `h1` and at most one short subtitle/byline | — |
| 11 | `section` | 1 or 2 headings (`h1`–`h3`) with no body text | — |
| 12 | `statement` | 1 heading and 1–2 short sentences (no lists, tables, code, or images) | — |
| 13 | `content` | Fallback for all other slides | — |

## CSS Custom Properties (`layouts.css`)

`marpit-plugin-layouts/layouts.css` uses no hardcoded colors or font families. Customize spacing and proportions with these variables:

| Property | Default | Description |
| --- | --- | --- |
| `--layout-gap` | `1.5rem` (or `2rem`/`2.5rem` per layout) | Grid/flex gap between layout elements |
| `--layout-padding` | `2.5rem 3.5rem` | Slide section padding |
| `--layout-col-gap` | `0.75rem` | Vertical gap inside `.layout-col` and `.layout-split-text` |
| `--layout-max-width` | `52rem` | Max width for `quote` blocks |
| `--layout-quote-align` | `left` | Text alignment for `quote` slides |
| `--layout-attribution-align` | `right` | Text alignment for attribution paragraph in `quote` |
| `--layout-split-ratio` | `1fr 1fr` | CSS Grid column ratio for `split` slides |
| `--layout-gallery-min-col` | `14rem` | Minimum column width in `.layout-gallery-grid` |
| `--layout-gallery-img-max-height` | `18rem` | Max height of images inside `gallery` figures |
| `--layout-caption-gap` | `0.5rem` | Gap between gallery image and `<figcaption>` |
| `--layout-media-max-height` | `65%`–`75%` | Max height for images and diagrams in `media`, `visual`, and `split` |
| `--layout-list-gap` | `0.65rem` | Gap between items in `points` lists |
| `--layout-title-align` | `center` | Flex alignment on `title` slides |
| `--layout-title-text-align` | `center` | Text alignment on `title` slides |
| `--layout-section-align` | `center` | Flex alignment on `section` slides |
| `--layout-section-text-align` | `center` | Text alignment on `section` slides |
| `--layout-statement-align` | `center` | Text alignment on `statement` slides |
| `--layout-statement-max-width` | `48rem` | Max width of text on `statement` slides |

## Development

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

## License

[MIT](./LICENSE)
