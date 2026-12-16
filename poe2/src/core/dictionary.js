/**
 * Pure EN <-> RU cross-language search over PoE 2 1.0 gems, uniques, items, and stat modifiers.
 */

function scoreMatch(haystack, needle) {
  if (haystack === needle) return 100;
  if (haystack.startsWith(needle)) return 75;
  if (haystack.includes(needle)) return 45;
  return 0;
}

function rankRecord(en, ru, query) {
  return Math.max(scoreMatch((en || '').toLowerCase(), query), scoreMatch((ru || '').toLowerCase(), query));
}

function collectEntryHits(entries, query, kindFilter) {
  if (kindFilter === 'stat') return [];
  const hits = [];
  for (const entry of entries || []) {
    if (kindFilter !== 'all' && entry.kind !== kindFilter) continue;
    const score = rankRecord(entry.en, entry.ru, query);
    if (score > 0) hits.push({ ...entry, score });
  }
  return hits;
}

function collectStatHits(stats, query, kindFilter) {
  if (kindFilter !== 'all' && kindFilter !== 'stat') return [];
  const hits = [];
  for (const st of stats || []) {
    const score = rankRecord(st.en, st.ru, query);
    if (score > 0) hits.push({ kind: 'stat', en: st.en, ru: st.ru, score });
  }
  return hits;
}

export function searchDictionary(dict, rawQuery, options = {}) {
  const query = (rawQuery || '').trim().toLowerCase();
  if (!query || !dict) return [];
  const limit = options.limit || 25;
  const kindFilter = options.kind || 'all';
  const hits = [
    ...collectEntryHits(dict.entries, query, kindFilter),
    ...collectStatHits(dict.stats, query, kindFilter),
  ];
  hits.sort((a, b) => b.score - a.score || a.en.length - b.en.length);
  return hits.slice(0, limit);
}
