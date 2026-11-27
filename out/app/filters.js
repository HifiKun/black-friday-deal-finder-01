// Filtering and sorting for the deal board. Pure functions over the deal
// list: the page keeps its filter state in one object and re-renders on
// every change, so search, category, store, discount, verdict and sort all
// compose instead of fighting each other.

export const VERDICT_ORDER = ['new-low', 'strong', 'routine', 'weak'];

export function discountOf(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savingOf(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// The verdicts, best first, as the board ranks them when sorting by verdict.
export function verdictRank(deal) {
  return VERDICT_ORDER.indexOf(deal.verdict);
}

export function categoriesOf(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function emptyFilters() {
  return { query: '', category: 'All', store: 'All', minDiscount: 0, verdict: 'All', sort: 'verdict' };
}

export function applyFilters(deals, filters) {
  const q = filters.query.trim().toLowerCase();
  const kept = deals.filter((deal) => {
    if (q !== '' && !`${deal.title} ${deal.store} ${deal.category}`.toLowerCase().includes(q)) return false;
    if (filters.category !== 'All' && deal.category !== filters.category) return false;
    if (filters.store !== 'All' && deal.store !== filters.store) return false;
    if (discountOf(deal) < filters.minDiscount) return false;
    if (filters.verdict !== 'All' && deal.verdict !== filters.verdict) return false;
    return true;
  });
  return sortDeals(kept, filters.sort);
}

export function sortDeals(deals, sort) {
  const rows = [...deals];
  switch (sort) {
    case 'discount':
      return rows.sort((a, b) => discountOf(b) - discountOf(a) || savingOf(b) - savingOf(a));
    case 'saving':
      return rows.sort((a, b) => savingOf(b) - savingOf(a));
    case 'price-low':
      return rows.sort((a, b) => a.price - b.price);
    case 'price-high':
      return rows.sort((a, b) => b.price - a.price);
    case 'verdict':
    default:
      return rows.sort((a, b) => verdictRank(a) - verdictRank(b) || discountOf(b) - discountOf(a));
  }
}
