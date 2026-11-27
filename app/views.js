// HTML for every page of the finder, built from the deal data. Every value
// is escaped before it goes into the page, and every price on screen is
// computed from the deal's own sale and usual prices, so the discount shown
// always matches the two prices.

import { discountOf, savingOf } from './filters.js';

export const VERDICT_LABELS = {
  'new-low': 'New low',
  strong: 'Strong deal',
  routine: 'Routine sale',
  weak: 'Check first',
};

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function usd(n) {
  return `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function checkedDay(iso) {
  return new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
}

function verdictBadge(deal) {
  return `<span class="verdict verdict-${escape(deal.verdict)}">${escape(VERDICT_LABELS[deal.verdict])}</span>`;
}

function priceLine(deal) {
  return `<p class="price"><strong>${usd(deal.price)}</strong> <s>${usd(deal.was)}</s>
    <span class="off">${discountOf(deal)}% off</span>
    <span class="save">save ${usd(savingOf(deal))}</span></p>`;
}

export function dealCard(deal) {
  return `<article class="card">
  <div class="card-top"><span class="store">${escape(deal.store)}</span><span class="category">${escape(deal.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(deal.id)}">${escape(deal.title)}</a></h3>
  ${verdictBadge(deal)}
  ${priceLine(deal)}
  <p class="evidence">${escape(deal.evidence)}</p>
  <p class="checked">Checked ${checkedDay(deal.checked)}</p>
  <p class="actions"><a class="buy" href="${escape(deal.url)}" rel="noopener" target="_blank">View at ${escape(deal.store)} &rarr;</a>
  <a class="details" href="#/deal/${encodeURIComponent(deal.id)}">Details</a></p>
</article>`;
}

function option(value, current, label) {
  return `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(label ?? value)}</option>`;
}

export function filterBar(deals, categories, stores, filters, shown, total) {
  const verdictOptions = ['All', 'new-low', 'strong', 'routine', 'weak']
    .map((v) => option(v, filters.verdict, v === 'All' ? 'Any verdict' : VERDICT_LABELS[v]))
    .join('');
  return `<section class="filters" aria-label="Search and filters">
  <label class="search">Search deals
    <input type="search" id="q" value="${escape(filters.query)}" placeholder="Try &ldquo;AirPods&rdquo;, &ldquo;TV&rdquo;, &ldquo;Ninja&rdquo;&hellip;" autocomplete="off">
  </label>
  <label>Category
    <select id="category">${option('All', filters.category, 'All categories')}${categories.map((c) => option(c, filters.category)).join('')}</select>
  </label>
  <label>Store
    <select id="store">${option('All', filters.store, 'All stores')}${stores.map((s) => option(s, filters.store)).join('')}</select>
  </label>
  <label>At least
    <select id="minDiscount">
      ${[0, 20, 30, 40, 50, 60].map((n) => option(String(n), String(filters.minDiscount), n === 0 ? 'Any discount' : `${n}% off`)).join('')}
    </select>
  </label>
  <label>Verdict
    <select id="verdict">${verdictOptions}</select>
  </label>
  <label>Sort by
    <select id="sort">
      ${option('verdict', filters.sort, 'Best verdict first')}
      ${option('discount', filters.sort, 'Biggest % off')}
      ${option('saving', filters.sort, 'Biggest saving $')}
      ${option('price-low', filters.sort, 'Lowest price')}
      ${option('price-high', filters.sort, 'Highest price')}
    </select>
  </label>
  <p class="count" role="status">Showing ${shown} of ${total} deals</p>
</section>`;
}

export function board(deals, categories, stores, filters, shown, stats) {
  const cards = shown.map(dealCard).join('\n');
  const empty = shown.length === 0
    ? '<li class="empty">No deal matches those filters. Clear the search or lower the discount.</li>'
    : '';
  return `<section class="hero">
  <p class="kicker">Black Friday &middot; 27 Nov &ndash; Cyber Monday &middot; 30 Nov 2026</p>
  <h1>Every deal checked. Only the real ones kept.</h1>
  <p class="lede">Thirty-eight Black Friday and Cyber Monday deals, each read in a deals
  source that names its store on 27 Nov 2026. Every deal carries its verdict:
  a new low, a strong price, a routine sale &mdash; or one to check first.</p>
  <dl class="stats">
    <div><dt>Deals checked</dt><dd>${stats.total}</dd></div>
    <div><dt>New lows</dt><dd>${stats.newLows}</dd></div>
    <div><dt>Average discount</dt><dd>${stats.avgDiscount}%</dd></div>
    <div><dt>Total savings</dt><dd>${usd(stats.totalSaving)}</dd></div>
  </dl>
</section>
${filterBar(deals, categories, stores, filters, shown.length, deals.length)}
<section class="grid" aria-label="Deals">${cards}</section>
${empty}
<section class="method">
  <h2>How a deal gets on this board</h2>
  <ol>
    <li>The price is read at the store or in a deals roundup that names the store &mdash; never guessed, never copied from another finder.</li>
    <li>The sale price is checked against the usual price, and the discount on screen is computed from those two numbers.</li>
    <li>A verdict is given with its evidence: a new low, a strong price, a routine sale, or a sticker-price cut to check first.</li>
    <li>Prices move fast on Black Friday. Each card says when its price was checked and where it was read, so you can re-check before you buy.</li>
  </ol>
</section>`;
}

export function dealPage(deal, siblings) {
  const same = siblings.filter((d) => d.id !== deal.id && (d.category === deal.category || d.title === deal.title));
  const compare = same.length > 0
    ? `<section class="compare"><h2>More in ${escape(deal.category)}</h2><ul>${same.slice(0, 4).map((d) => `<li><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a> &mdash; ${usd(d.price)} at ${escape(d.store)} (${discountOf(d)}% off)</li>`).join('')}</ul></section>`
    : '';
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="store">${escape(deal.store)}</span><span class="category">${escape(deal.category)}</span></div>
  <h1>${escape(deal.title)}</h1>
  ${verdictBadge(deal)}
  ${priceLine(deal)}
  <p class="evidence"><strong>Why this verdict:</strong> ${escape(deal.evidence)}</p>
  <dl class="facts">
    <div><dt>Store</dt><dd>${escape(deal.store)}</dd></div>
    <div><dt>Category</dt><dd>${escape(deal.category)}</dd></div>
    <div><dt>Sale price</dt><dd>${usd(deal.price)}</dd></div>
    <div><dt>Usual price</dt><dd>${usd(deal.was)}</dd></div>
    <div><dt>Discount</dt><dd>${discountOf(deal)}% off, save ${usd(savingOf(deal))}</dd></div>
    <div><dt>Price checked</dt><dd>${checkedDay(deal.checked)}</dd></div>
    <div><dt>Read in</dt><dd>${escape(deal.source)}</dd></div>
  </dl>
  <p class="actions"><a class="buy" href="${escape(deal.url)}" rel="noopener" target="_blank">View it at ${escape(deal.store)} &rarr;</a></p>
  <p class="note">Prices change during Black Friday week. The link opens the product at ${escape(deal.store)} &mdash; check the live price before you buy.</p>
</article>
${compare}`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
