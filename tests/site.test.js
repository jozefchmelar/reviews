import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('category and search filters work together and show an empty state', async () => {
  function button(category) {
    return {
      dataset: { filter: category },
      classList: { toggle() {} },
      setAttribute(name, value) { this[name] = value; },
      addEventListener(event, handler) { this[event] = handler; },
    };
  }
  const all = button('');
  const coffee = button('Coffee');
  const search = { value: '', addEventListener(event, handler) { this[event] = handler; } };
  const reviews = [
    { dataset: { category: 'Coffee', search: 'corner cafe bratislava' } },
    { dataset: { category: 'Shopping', search: 'good bookshop prague' } },
  ];
  const empty = { hidden: true };
  const document = {
    querySelectorAll(selector) { return selector === '[data-filter]' ? [all, coffee] : reviews; },
    querySelector(selector) { return selector === '[data-search-input]' ? search : empty; },
  };
  const script = await readFile(new URL('../public/site.js', import.meta.url), 'utf8');
  vm.runInNewContext(script, { document });

  coffee.click();
  assert.equal(coffee['aria-pressed'], 'true');
  assert.equal(reviews[0].hidden, false);
  assert.equal(reviews[1].hidden, true);
  search.value = 'prague';
  search.input();
  assert.equal(empty.hidden, false);
  all.click();
  assert.equal(empty.hidden, true);
  assert.equal(reviews[1].hidden, false);
});
