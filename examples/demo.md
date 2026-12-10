---
marp: true
paginate: true
---

# marpit-plugin-layouts

Automatic semantic slide layouts for Marpit & Marp

---

# Part I: Core Layouts

## Overview of automatic detection

---

# Key Benefits

- Zero boilerplate for common slide structures
- Deterministic 13-layout precedence order
- Explicit overrides via Marpit directives
- Theme-agnostic CSS Grid and Flexbox rules

---

# Two-Column Comparison

Left column introduces the problem space and core constraints.

+++

Right column outlines the solution architecture and benefits.

---

> Simplicity is prerequisite for reliability.

— Edsger W. Dijkstra

---

# TypeScript Integration

```ts
import Marpit from '@marp-team/marpit'
import marpitLayoutsPlugin from 'marpit-plugin-layouts'

const marpit = new Marpit().use(marpitLayoutsPlugin)
const { html } = marpit.render('# Hello World')
```

---

# Architecture Flow

```mermaid
flowchart LR
  Markdown --> Tokens --> Analyzer --> Layout
```

---

# Layout Summary

| Layout | Trigger | Wrapper |
| --- | --- | --- |
| `columns` | `+++` break | `.layout-columns` |
| `gallery` | 2+ images | `.layout-gallery-grid` |
| `split` | 1 image + text | `.layout-split-text` / `.layout-split-media` |

---

# Image Gallery

![First Figure](https://example.com/one.png)

![Second Figure](https://example.com/two.png)

---

# Spotlight Media

![Hero Visual](https://example.com/hero.png)

Clean single-image focus with an optional caption.

---

# Feature Walkthrough

![System Diagram](https://example.com/system.png)

- Parses Markdown tokens after Marpit directives
- Preserves every user token without dropping content
- Separates media and text into CSS Grid areas

---

# Design Philosophy

Layouts should adapt to your writing, never force you to fight markup.

---

<!-- _layout: content -->

# Full Content Fallback

This slide uses an explicit `<!-- _layout: content -->` directive so it renders in normal reading order even though it has only one heading and one short sentence.

It also demonstrates how multi-paragraph prose and custom combinations stay readable.
