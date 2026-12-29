const filters = document.querySelectorAll('[data-filter]');
const search = document.querySelector('[data-search-input]');
const reviews = document.querySelectorAll('[data-review]');
const empty = document.querySelector('[data-empty]');
let category = '';

function updateReviews() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const review of reviews) {
    const matches = (!category || review.dataset.category === category)
      && review.dataset.search.includes(query);
    review.hidden = !matches;
    if (matches) visible++;
  }
  if (empty) empty.hidden = visible !== 0;
}

for (const filter of filters) {
  filter.addEventListener('click', () => {
    category = filter.dataset.filter;
    for (const button of filters) {
      const active = button === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    updateReviews();
  });
}
search.addEventListener('input', updateReviews);
