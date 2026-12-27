function t(key) {
  return (dict[state.lang] && dict[state.lang][key]) || dict.en[key] || key;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function safeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function normalizeDateLookupText(value) {
  return safeText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uniqBy(list, getter) {
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const key = getter(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function decodeHtmlEntities(value) {
  const area = document.createElement('textarea');
  area.innerHTML = String(value || '');
  return area.value;
}

function extractBetween(text, marker) {
  const source = String(text || '');
  const startIndex = source.indexOf(marker);
  if (startIndex === -1) return '';
  const valueStart = startIndex + marker.length;
  const valueEnd = source.indexOf('"', valueStart);
  if (valueEnd === -1) return '';
  return source.slice(valueStart, valueEnd);
}
