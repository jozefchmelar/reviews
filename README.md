# Jozef's Reviews

A simple, static Jekyll review blog. Reviews live as Markdown files in this repository and are turned into a website at build time.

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

Requires Ruby 3.3 and Bundler. The `github-pages` gem uses the same Jekyll version and plugins as GitHub Pages.

```sh
bundle install
bundle exec jekyll build
```

The generated site is in `_site/`. For a local preview at the site root, use `bundle exec jekyll build --baseurl ""` and serve `_site/` with any static file server, for example `python3 -m http.server --directory _site`.

## Publish on GitHub Pages

In the repository settings, under **Pages**, select **Deploy from a branch**, then choose `main` and `/ (root)`. GitHub Pages will build the Jekyll site whenever changes are pushed to `main`.
