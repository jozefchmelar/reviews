import { readdir, readFile, mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';

const root = process.cwd();
const output = path.join(root, 'dist');
const markdown = new MarkdownIt({ html: false, linkify: true });
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function readDate(value, file) {
  const text = value instanceof Date && !Number.isNaN(value.valueOf())
    ? value.toISOString().slice(0, 10)
    : value;
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`${file}: date must use YYYY-MM-DD`);
  }
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== text) {
    throw new Error(`${file}: invalid date`);
  }
  return text;
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));
}

function stars(rating) {
  return `<span class="stars" aria-label="${rating} out of 5 stars"><span aria-hidden="true">${'★'.repeat(rating)}<span class="star-empty">${'★'.repeat(5 - rating)}</span></span></span>`;
}

function layout(title, description, prefix, content, script = '') {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)}</title>
  <link rel="stylesheet" href="${prefix}styles.css">
  <link rel="icon" href="${prefix}favicon.svg" type="image/svg+xml">
</head>
<body>
  <div class="topline"><span>Independent opinions, thoughtfully considered.</span><span>EST. 2026</span></div>
  <header class="masthead">
    <a class="wordmark" href="${prefix}index.html" aria-label="Jozef's Reviews home">Jozef's <em>Reviews</em><span class="wordmark-dot">.</span></a>
    <p>A PERSONAL GUIDE TO THE GOOD STUFF</p>
  </header>
  <nav class="navigation" aria-label="Main navigation"><a href="${prefix}index.html">THE REVIEWS</a><span>GOOD PLACES. HONEST TAKES.</span></nav>
  ${content}
  <footer class="footer"><a class="footer-brand" href="${prefix}index.html">Jozef's <em>Reviews</em>.</a><p>Good places are meant to be shared.</p><span>INDEPENDENTLY WRITTEN &amp; REVIEWED</span></footer>
  ${script}
</body>
</html>`;
}

function reviewCard(review, featured = false) {
  return `<article class="review-card${featured ? ' featured' : ''}" data-review data-category="${escape(review.category)}" data-search="${escape(`${review.title} ${review.category} ${review.location} ${review.excerpt}`.toLowerCase())}">
    <div class="card-top"><span class="eyebrow">${escape(review.category)}</span><span class="card-number">${featured ? 'THE LATEST REVIEW' : 'A JOZEF’S REVIEW'}</span></div>
    <h3><a href="reviews/${escape(review.slug)}/index.html">${escape(review.title)}</a></h3>
    <p class="card-excerpt">${escape(review.excerpt)}</p>
    <div class="card-bottom"><div>${stars(review.rating)}<span class="rating-number">${review.rating}.0 <span>/ 5</span></span></div><a class="read-link" href="reviews/${escape(review.slug)}/index.html" aria-label="Read review of ${escape(review.title)}">READ REVIEW <span aria-hidden="true">↗</span></a></div>
    <div class="card-meta"><span>${escape(review.location)}</span><span>${formatDate(review.date)}${review.sample ? ' · SAMPLE' : ''}</span></div>
  </article>`;
}

async function loadReviews() {
  const directory = path.join(root, 'reviews');
  const files = (await readdir(directory)).filter((file) => file.endsWith('.md')).sort();
  return Promise.all(files.map(async (file) => {
    const slug = file.slice(0, -3);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`${file}: filename must contain only lowercase letters, numbers, and hyphens`);
    }
    const { data, content } = matter(await readFile(path.join(directory, file), 'utf8'));
    for (const field of ['title', 'category', 'location', 'excerpt']) {
      if (typeof data[field] !== 'string' || !data[field].trim()) {
        throw new Error(`${file}: ${field} must be a non-empty string`);
      }
    }
    if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) {
      throw new Error(`${file}: rating must be a whole number from 1 to 5`);
    }
    if (data.sample !== undefined && typeof data.sample !== 'boolean') {
      throw new Error(`${file}: sample must be true or false`);
    }
    return { ...data, slug, date: readDate(data.date, file), content };
  })).then((reviews) => reviews.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)));
}

function homepage(reviews) {
  const categories = [...new Set(reviews.map((review) => review.category))].sort();
  const cards = reviews.map((review, index) => reviewCard(review, index === 0)).join('\n');
  const content = `<main class="page">
    <section class="intro"><div><p class="eyebrow intro-label"><span></span> THE INDEPENDENT REVIEW JOURNAL</p><h1>A good place<br>is <em>worth sharing.</em></h1><p class="intro-copy">A personal collection of places, experiences, and honest opinions. The good, the great, and everything in between.</p><a class="intro-link" href="#reviews">EXPLORE THE REVIEWS <span aria-hidden="true">↓</span></a></div><div class="intro-aside"><span class="aside-star">✳</span><p>A LITTLE<br>MORE<br><em>considered.</em></p><span>REVIEWS BY JOZEF</span></div></section>
    <section class="reviews-section" id="reviews"><div class="section-heading"><div><p class="eyebrow">THE JOURNAL <span class="heading-line"></span> EST. 2026</p><h2>The reviews<span>.</span></h2></div><p>Thoughtful takes on places<br>worth knowing about.</p></div>
    <div class="filter-bar"><div class="filters" aria-label="Filter reviews by category"><button class="filter active" type="button" data-filter="" aria-pressed="true">All reviews <span>${reviews.length}</span></button>${categories.map((category) => `<button class="filter" type="button" data-filter="${escape(category)}" aria-pressed="false">${escape(category)}</button>`).join('')}</div><label class="search"><span class="search-icon" aria-hidden="true">⌕</span><span class="sr-only">Search reviews</span><input type="search" placeholder="Search reviews" data-search-input></label></div>
    ${reviews.length ? `<div class="review-grid">${cards}</div><p class="empty-state" data-empty hidden>No reviews found. Try a different search or category.</p>` : '<p class="empty-state">No reviews yet. Check back soon.</p>'}
    </section>
    <section class="closing-note"><span class="closing-symbol">✳</span><div><p class="eyebrow">A NOTE FROM JOZEF</p><h2>For the curious<br><em>and the discerning.</em></h2></div><p>Because a thoughtful recommendation can make all the difference. Thanks for being here.</p></section>
  </main>`;
  return layout("Jozef's Reviews | Good places, honest takes", 'A personal collection of places, experiences, and honest opinions.', '', content, '<script src="site.js" defer></script>');
}

function reviewPage(review) {
  const content = `<main class="article-page"><a class="back-link" href="../../index.html">← ALL REVIEWS</a><article><header class="article-header"><p class="eyebrow">${escape(review.category)} <span class="article-divider">/</span> ${escape(review.location)}</p><h1>${escape(review.title)}<span>.</span></h1><p class="article-deck">${escape(review.excerpt)}</p><div class="article-meta"><div>${stars(review.rating)} <span class="rating-number">${review.rating}.0 <span>/ 5</span></span></div><p>BY JOZEF <span>·</span> ${formatDate(review.date)}${review.sample ? ' <span>·</span> FICTIONAL SAMPLE' : ''}</p></div></header><div class="article-body">${markdown.render(review.content)}</div></article><div class="article-end"><span>✳</span><p>Thanks for reading.</p><a href="../../index.html">EXPLORE MORE REVIEWS →</a></div></main>`;
  return layout(`${review.title} | Jozef's Reviews`, review.excerpt, '../../', content);
}

const reviews = await loadReviews();
await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, 'reviews'), { recursive: true });
await cp(path.join(root, 'public'), output, { recursive: true });
await writeFile(path.join(output, 'index.html'), homepage(reviews));
for (const review of reviews) {
  const directory = path.join(output, 'reviews', review.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'index.html'), reviewPage(review));
}
console.log(`Built ${reviews.length} review${reviews.length === 1 ? '' : 's'} in dist/`);
