// Words that can appear in a date, taken from the browser's own translations
// so that a page in any Instagram language is understood.
const DATE_LANGS = ('en tr es ru zh pt de fr it nl pl sv da nb fi cs sk hu ro bg uk el sr hr ar fa he hi bn ur id ms th vi ja ko fil').split(' ');
let dateWords = null;

function splitDateWords(text) {
  return normalizeDateLookupText(text).split(/[\p{Nd}\p{P}\p{S}\s]+/u).filter(Boolean);
}

function getDateWords() {
  if (dateWords) return dateWords;
  const strong = new Set('pzt sal car per cum cts cmt paz sept'.split(' '));
  const weak = new Set('at am pm a p m'.split(' '));
  const addAll = (set, text) => splitDateWords(text).forEach(word => set.add(word));

  uniqBy([document.documentElement.lang].concat(navigator.languages || [], DATE_LANGS).filter(Boolean), lang => lang).forEach(lang => {
    try {
      const names = [
        { month: 'long' }, { month: 'short' }, { month: 'long', day: 'numeric' }, { month: 'short', day: 'numeric' }
      ].map(options => new Intl.DateTimeFormat(lang, options));
      for (let month = 0; month < 12; month++) {
        names.forEach(format => format.formatToParts(new Date(2024, month, 15, 12)).forEach(part => addAll(part.type === 'month' ? strong : weak, part.value)));
      }
      ['long', 'short'].forEach(weekday => {
        const format = new Intl.DateTimeFormat(lang, { weekday });
        for (let day = 1; day <= 7; day++) addAll(strong, format.format(new Date(2024, 0, day, 12)));
      });
      const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
      addAll(strong, relative.format(0, 'day'));
      addAll(strong, relative.format(-1, 'day'));
      // Joining words and day halves: "at", "a las", "г.", "p. m.", "下午".
      [9, 21].forEach(hour => {
        const moment = new Date(2024, 4, 15, hour, 30);
        [{ dateStyle: 'long', timeStyle: 'short' }, { dateStyle: 'medium', timeStyle: 'short' }, { hour: 'numeric', minute: 'numeric', hour12: true }]
          .forEach(options => new Intl.DateTimeFormat(lang, options).formatToParts(moment)
            .forEach(part => { if (part.type === 'literal' || part.type === 'dayPeriod') addAll(weak, part.value); }));
      });
    } catch (error) {
    }
  });
  weak.forEach(word => { if (strong.has(word)) weak.delete(word); });
  dateWords = { strong, weak, all: Array.from(strong).concat(Array.from(weak)).sort((a, b) => b.length - a.length) };
  return dateWords;
}

// Chinese, Japanese and Korean dates have no spaces between the words.
function splitJoinedWords(word, all) {
  const out = [];
  let rest = word;
  while (rest) {
    const next = all.find(item => rest.startsWith(item));
    if (!next) return [word];
    out.push(next);
    rest = rest.slice(next.length);
  }
  return out;
}

function isDateText(text) {
  const value = safeText(text);
  if (!value || value.length > 60 || !/\p{Nd}/u.test(value)) return false;
  const hasTime = /(^|[^\p{Nd}.:])\p{Nd}{1,2}[:.]\p{Nd}{2}(?![\p{Nd}:])/u.test(value);
  const hasNumericDate = /\p{Nd}{1,4}[./-]\p{Nd}{1,2}[./-]\p{Nd}{2,4}/u.test(value);
  const { strong, weak, all } = getDateWords();
  let words = splitDateWords(value);
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(value)) words = [].concat(...words.map(word => splitJoinedWords(word, all)));
  if (!words.every(word => strong.has(word) || weak.has(word))) return false;
  return hasTime || hasNumericDate || words.some(word => strong.has(word));
}

function formatTimestampValue(value) {
  const raw = safeText(value);
  if (!raw) return '';

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  return String(parsed.getHours()).padStart(2, '0') + ':' + String(parsed.getMinutes()).padStart(2, '0');
}

function formatDateMarkerValue(value) {
  const raw = safeText(value);
  if (!raw) return '';

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  const locale = state.lang === 'tr' ? 'tr-TR' : (state.lang === 'es' ? 'es-ES' : 'en-US');
  const datePart = parsed.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  return datePart + ' ' + String(parsed.getHours()).padStart(2, '0') + ':' + String(parsed.getMinutes()).padStart(2, '0');
}

function getDateMarkerLabel(node) {
  if (!node) return '';

  const candidates = [
    safeText(node.textContent),
    safeText(node.getAttribute && node.getAttribute('aria-label')),
    safeText(node.getAttribute && node.getAttribute('title'))
  ];

  for (const candidate of candidates) {
    if (candidate && isDateText(candidate)) return candidate;
  }

  if (node.getAttribute) {
    const formatted = formatDateMarkerValue(node.getAttribute('datetime') || '');
    if (formatted && isDateText(formatted)) return formatted;
  }

  return '';
}

function getTimeElementLabel(timeEl) {
  if (!timeEl) return '';

  const candidates = [
    safeText(timeEl.textContent),
    safeText(timeEl.getAttribute && timeEl.getAttribute('aria-label')),
    safeText(timeEl.getAttribute && timeEl.getAttribute('title'))
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const match = candidate.match(/\b\d{1,2}:\d{2}\b(?:\s?[ap]\.?\s?m\b\.?)?/i);
    if (match) return match[0];
    if (/^\d{1,2}:\d{2}$/.test(candidate)) return candidate;
  }

  return formatTimestampValue(timeEl.getAttribute('datetime') || '');
}
