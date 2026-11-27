// Bargain Beacon: the deal board's behaviour. One page, two hash routes:
//   #/            the board, with search and filters
//   #/deal/<id>   one deal, with its verdict and evidence
//
// The board keeps its filter state in one object. Every control writes to
// it and re-renders; the search box keeps focus while typing by restoring
// the caret after each render. window.__shotReady tells a screenshot
// script the page has finished rendering.

import { deals } from './data.js';
import { applyFilters, categoriesOf, discountOf, emptyFilters, savingOf, storesOf } from './filters.js';
import { board, dealPage, missingPage } from './views.js';

const app = document.getElementById('app');
const filters = emptyFilters();
const categories = categoriesOf(deals);
const stores = storesOf(deals);

function stats() {
  const total = deals.length;
  const newLows = deals.filter((d) => d.verdict === 'new-low').length;
  const avgDiscount = Math.round(deals.reduce((sum, d) => sum + discountOf(d), 0) / total);
  const totalSaving = Math.round(deals.reduce((sum, d) => sum + savingOf(d), 0));
  return { total, newLows, avgDiscount, totalSaving };
}

function wireFilters() {
  const query = app.querySelector('#q');
  const set = (key, value) => {
    filters[key] = value;
    render();
  };
  query.addEventListener('input', () => {
    filters.query = query.value;
    const caret = query.selectionStart;
    render();
    const again = app.querySelector('#q');
    again.focus();
    again.setSelectionRange(caret, caret);
  });
  app.querySelector('#category').addEventListener('change', (event) => set('category', event.target.value));
  app.querySelector('#store').addEventListener('change', (event) => set('store', event.target.value));
  app.querySelector('#minDiscount').addEventListener('change', (event) => set('minDiscount', Number(event.target.value)));
  app.querySelector('#verdict').addEventListener('change', (event) => set('verdict', event.target.value));
  app.querySelector('#sort').addEventListener('change', (event) => set('sort', event.target.value));
}

// A filtered board can be shared as a link: #/?q=TV&category=TVs&store=Best+Buy
// &minDiscount=50&verdict=strong&sort=discount. The hash query is applied
// only when it changes, so typing in the search box is never clobbered by
// the link that opened the page.
let appliedHash = null;

function readFiltersFromHash() {
  const query = location.hash.match(/^#\/\?(.+)$/);
  const raw = query ? query[1] : '';
  if (raw === appliedHash) return;
  appliedHash = raw;
  if (!query) return;
  const params = new URLSearchParams(query[1]);
  if (params.has('q')) filters.query = params.get('q');
  if (params.has('category')) filters.category = params.get('category');
  if (params.has('store')) filters.store = params.get('store');
  if (params.has('minDiscount')) filters.minDiscount = Number(params.get('minDiscount')) || 0;
  if (params.has('verdict')) filters.verdict = params.get('verdict');
  if (params.has('sort')) filters.sort = params.get('sort');
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Deal not found'} | Bargain Beacon`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    readFiltersFromHash();
    const shown = applyFilters(deals, filters);
    document.title = 'Bargain Beacon — Black Friday deal finder';
    app.innerHTML = board(deals, categories, stores, filters, shown, stats());
    wireFilters();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
