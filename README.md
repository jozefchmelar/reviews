# Jozef's Reviews

A simple, static review blog. Reviews live as Markdown files in this repository and are turned into a website at build time.

## Writing a review

Add a `.md` file to `reviews/`. The filename becomes the review's URL and must use lowercase letters, numbers, and hyphens, such as `the-corner-cafe.md`. Use this format:

```md
---
title: "The Corner Café"
category: "Coffee"
location: "Bratislava, Slovakia"
date: "2026-01-15"
rating: 4
excerpt: "A short summary that appears on the homepage."
---

Write your review here using Markdown.
```

Ratings must be whole numbers from 1 to 5. Dates use `YYYY-MM-DD`. The included reviews are fictional examples: remove them when adding your own.

## Build locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run build
```

The generated site is in `dist/`. Serve that directory with any static file server, for example `npx serve dist`.

## Publish on GitHub Pages

In the repository settings, under **Pages**, select **GitHub Actions** as the source. Push changes to `main` and the included workflow will build and publish the site. Updating or adding a review in GitHub will trigger a new deployment.
