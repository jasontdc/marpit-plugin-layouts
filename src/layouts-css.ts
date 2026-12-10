/**
 * Standalone, theme-agnostic structural CSS for all 13 slide layouts.
 * Matches `src/layouts.css` / `dist/layouts.css` for bundler- and Web Worker-friendly imports.
 */
export const layoutsCss = `/* ==========================================================================
   marpit-plugin-layouts — Structural Layout Stylesheet
   Theme-agnostic CSS Grid & Flexbox rules targeting section.layout-<name>
   ========================================================================== */

section[data-layout] {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--layout-gap, 1.5rem);
  padding: var(--layout-padding, 2.5rem 3.5rem);
}

/* 1. columns */
section.layout-columns {
  justify-content: center;
}

section.layout-columns > .layout-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: var(--layout-gap, 2rem);
  align-items: start;
  width: 100%;
}

section.layout-columns > .layout-columns[data-columns="2"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

section.layout-columns > .layout-columns[data-columns="3"] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

section.layout-columns .layout-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--layout-col-gap, 0.75rem);
}

/* 2. quote */
section.layout-quote {
  align-items: center;
  justify-content: center;
  text-align: var(--layout-quote-align, left);
}

section.layout-quote > blockquote {
  max-width: var(--layout-max-width, 52rem);
  width: 100%;
  margin: 0;
}

section.layout-quote > p {
  max-width: var(--layout-max-width, 52rem);
  width: 100%;
  text-align: var(--layout-attribution-align, right);
}

/* 3. code */
section.layout-code {
  justify-content: center;
}

section.layout-code > pre {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  overflow-x: auto;
}

/* 4. visual */
section.layout-visual {
  align-items: center;
  justify-content: center;
}

section.layout-visual > svg,
section.layout-visual > pre {
  max-width: 100%;
  max-height: var(--layout-media-max-height, 70%);
  margin: 0 auto;
}

/* 5. table */
section.layout-table {
  justify-content: center;
}

section.layout-table > table {
  width: 100%;
  border-collapse: collapse;
}

/* 6. gallery */
section.layout-gallery {
  justify-content: center;
}

section.layout-gallery .layout-gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--layout-gallery-min-col, 14rem), 1fr));
  gap: var(--layout-gap, 1.5rem);
  align-items: start;
  width: 100%;
}

section.layout-gallery .layout-gallery-item {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--layout-caption-gap, 0.5rem);
}

section.layout-gallery .layout-gallery-item img {
  max-width: 100%;
  max-height: var(--layout-gallery-img-max-height, 18rem);
  object-fit: contain;
}

section.layout-gallery .layout-gallery-item figcaption {
  text-align: center;
  font-size: 0.85em;
}

/* 7. media */
section.layout-media {
  align-items: center;
  justify-content: center;
  text-align: center;
}

section.layout-media img {
  max-width: 100%;
  max-height: var(--layout-media-max-height, 65%);
  object-fit: contain;
}

/* 8. split */
section.layout-split {
  display: grid;
  grid-template-columns: var(--layout-split-ratio, 1fr 1fr);
  gap: var(--layout-gap, 2.5rem);
  align-items: center;
}

section.layout-split > header,
section.layout-split > footer {
  grid-column: 1 / -1;
}

section.layout-split > .layout-split-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--layout-col-gap, 0.75rem);
}

section.layout-split > .layout-split-media {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

section.layout-split > .layout-split-media img {
  max-width: 100%;
  max-height: var(--layout-media-max-height, 75%);
  object-fit: contain;
}

/* 9. points */
section.layout-points {
  justify-content: center;
}

section.layout-points > ul,
section.layout-points > ol {
  display: flex;
  flex-direction: column;
  gap: var(--layout-list-gap, 0.65rem);
}

/* 10. title */
section.layout-title {
  align-items: var(--layout-title-align, center);
  justify-content: center;
  text-align: var(--layout-title-text-align, center);
}

/* 11. section */
section.layout-section {
  align-items: var(--layout-section-align, center);
  justify-content: center;
  text-align: var(--layout-section-text-align, center);
}

/* 12. statement */
section.layout-statement {
  align-items: center;
  justify-content: center;
  text-align: var(--layout-statement-align, center);
}

section.layout-statement > h1,
section.layout-statement > h2,
section.layout-statement > h3,
section.layout-statement > p {
  max-width: var(--layout-statement-max-width, 48rem);
}

/* 13. content */
section.layout-content {
  justify-content: flex-start;
}

/* Print / PDF compatibility */
@media print {
  section[data-layout],
  section.layout-columns .layout-col,
  section.layout-split > .layout-split-text,
  section.layout-split > .layout-split-media {
    overflow: visible;
  }

  section.layout-columns .layout-col,
  section.layout-gallery .layout-gallery-item,
  section.layout-split > .layout-split-text,
  section.layout-split > .layout-split-media,
  section[data-layout] figure,
  section[data-layout] pre,
  section[data-layout] table,
  section[data-layout] blockquote {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`
