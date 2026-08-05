# Multi-Account GitHub SSH Setup — Web App Guide

An interactive, step-by-step guide for configuring multiple GitHub accounts on a single Windows machine using separate SSH keys. Built with Next.js, React 19, and TypeScript.

> Live: [click here](https://github-multi-account.vercel.app)

## Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Configuration](#configuration)
- [Design System](#design-system)
- [How It Works](#how-it-works)
- [Browser Support](#browser-support)
- [License](#license)

## About

This app provides a polished, editorial-style walkthrough for developers who need to use both a personal and a work GitHub account on the same machine. It covers everything from generating SSH keys to configuring the SSH agent, editing `~/.ssh/config`, updating git remotes, and testing connections — all in 10 clearly numbered steps with copy-to-clipboard commands, progress tracking, and dark mode.

## Features

- **10-step guided walkthrough** — each step includes explanations, runnable commands, and expandable "why" sections
- **Dark / Light mode** — respects system preference, persisted in `localStorage`
- **Progress tracking** — checkbox per step, visual progress rail, and summary bar; all persisted in `localStorage`
- **Copy-to-clipboard** — one-click copy on every terminal block
- **Scroll-reveal animations** — elements fade and slide in as you scroll (IntersectionObserver-based)
- **Terminal typing animation** — CSS keyframe animation on code blocks when they enter the viewport
- **Hero animation** — staggered entrance animation using anime.js (CDN) on desktop
- **Responsive layout** — mobile-first grid system; progress rail hidden on small screens
- **Reduced-motion support** — all animations disabled when `prefers-reduced-motion: reduce` is active
- **Keyboard accessible** — all interactive elements are focusable with visible focus rings
- **SEO metadata** — title and description set via Next.js `Metadata` API

## Tech Stack

| Layer     | Technology                                                                |
| --------- | ------------------------------------------------------------------------- |
| Framework | [Next.js 16](https://nextjs.org/) (App Router)                            |
| Language  | [TypeScript 5](https://www.typescriptlang.org/)                           |
| UI        | [React 19](https://react.dev/)                                            |
| Fonts     | Playfair Display, Source Serif 4, JetBrains Mono (via `next/font/google`) |
| Linting   | ESLint 9 with `eslint-config-next` (core-web-vitals + TypeScript)         |
| Animation | [anime.js 3.2](https://animejs.com/) (loaded from CDN)                    |

## Project Structure

```
webapp/
├── public/               # Static assets (SVGs, images)
│   ├── diagram.png
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src/
│   └── app/
│       ├── globals.css   # Global styles, CSS custom properties, component styles
│       ├── layout.tsx    # Root layout — fonts, metadata, HTML wrapper
│       └── page.tsx      # Home page — all interactive UI (client component)
├── eslint.config.mjs     # ESLint flat config
├── next.config.ts        # Next.js configuration
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript compiler options
└── README.md             # This file
```

## Getting Started

### Prerequisites

- **Node.js** 18.17 or later
- **npm**, **yarn**, **pnpm**, or **bun** as your package manager

### Installation

```bash
# Clone the repository
git clone https://github.com/dotHP-harshu/github-multi-account.git
cd github-multi-account

# Install dependencies
npm install
```

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm start`     | Serve the production build           |
| `npm run lint`  | Run ESLint across the project        |

## Configuration

### `next.config.ts`

Currently uses the default Next.js configuration. Extend it as needed:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Add custom config here
};

export default nextConfig;
```

### `tsconfig.json`

- Target: ES2017
- Module resolution: bundler
- Strict mode: enabled
- Path alias: `@/*` maps to `./src/*`

### `eslint.config.mjs`

Uses the flat config format with two presets:

- `eslint-config-next/core-web-vitals` — performance and accessibility rules
- `eslint-config-next/typescript` — TypeScript-specific rules

Ignored paths: `.next/`, `out/`, `build/`, `next-env.d.ts`.

## Design System

The app uses a custom design system defined entirely through CSS custom properties in `globals.css`.

### Color Tokens

| Token (Light)    | Token (Dark)     | Usage                                   |
| ---------------- | ---------------- | --------------------------------------- |
| `--bg`           | `--bg`           | Page background (`#f5f0eb` / `#1a1815`) |
| `--fg`           | `--fg`           | Primary text (`#1c1a18` / `#e8e0d6`)    |
| `--fg-muted`     | `--fg-muted`     | Secondary text                          |
| `--card`         | `--card`         | Card backgrounds                        |
| `--terminal-bg`  | `--terminal-bg`  | Terminal block backgrounds              |
| `--border`       | `--border`       | Primary borders and accents             |
| `--border-light` | `--border-light` | Subtle dividers                         |

### Typography

- **Display**: Playfair Display — hero headings, step numbers
- **Body**: Source Serif 4 — paragraphs, descriptions
- **Mono**: JetBrains Mono — code blocks, terminal UI, labels, buttons

All three are loaded via `next/font/google` with CSS variable bindings.

### Components

| Class                             | Description                                                                 |
| --------------------------------- | --------------------------------------------------------------------------- |
| `.terminal`                       | Dark terminal block with header, dots, copy button                          |
| `.terminal-typing`                | Adds typing animation to terminal content                                   |
| `.step-card`                      | Numbered step with checkbox, content, and optional expandable "why" section |
| `.card` / `.card-hover`           | Bordered card with hover state                                              |
| `.btn-primary` / `.btn-secondary` | Filled and outlined buttons                                                 |
| `.progress-rail`                  | Fixed left-side scroll progress indicator                                   |
| `.nav-bar`                        | Fixed top navigation                                                        |
| `.hero`                           | Hero section with decorative elements                                       |

## How It Works

### Progress Persistence

Each step has a checkbox (`.step-check`). Clicking it toggles a `done` class and writes the state to `localStorage` under `step-<number>`. On load, the app reads `localStorage` and restores the checkbox states. The progress bar width and summary count are derived from the number of checked steps.

### Scroll Animations

Elements are registered with the scroll-reveal system using `register()`. Each entry specifies an offset (`x`, `y`), a target `completeAt` progress ratio, and optional `skipOpacity`. On scroll, `updateReveal()` calculates each element's viewport progress and applies a `translateX/Y` + `scale` + `opacity` transform via `easeOutCubic`.

### Theme Toggle

Dark mode is toggled by setting `data-theme="dark"` on `<html>` and adding/removing the `.dark` class. The preference is stored in `localStorage` under `theme`. On initial load, the app checks `localStorage` first, then falls back to `prefers-color-scheme: dark`.

### Hero Animation

On desktop (`>= 768px`), anime.js runs a staggered timeline that animates the decorative square, line, label, heading, subtitle, CTA buttons, and terminal mockup into view on page load.

## Browser Support

- Chrome / Edge 90+
- Firefox 90+
- Safari 15+

The app degrades gracefully: animations are disabled when `prefers-reduced-motion: reduce` is active, and the scroll-reveal system falls back to IntersectionObserver where available.

## License

<a href="./LICENSE">
MIT
</a>

---

<div style="display:flex; justify-content:center; align-items:center;">

<h1 style="text-align:center;">Made with ❤️ by <b>dothp</b></h1>

</div>

---
