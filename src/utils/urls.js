function absoluteUrl(value) {
  if (!value) return '';
  try {
    return new URL(value, window.location.href).href;
  } catch (error) {
    return '';
  }
}

function resolveInstagramRedirectUrl(value) {
  const initialUrl = absoluteUrl(value);
  if (!initialUrl) return '';

  try {
    const parsed = new URL(initialUrl);
    const redirectValue = parsed.searchParams.get('u') || parsed.searchParams.get('url') || parsed.searchParams.get('href');
    if (redirectValue && /instagram\.com|facebook\.com/i.test(parsed.hostname)) {
      return absoluteUrl(decodeURIComponent(redirectValue));
    }
  } catch (error) {
  }

  return initialUrl;
}

function isReelUrl(value) {
  const url = String(value || '');
  return /\/reel\/|\/share\/reel\/|\/share\/r\//i.test(url);
}

function isStoryUrl(value) {
  return /\/stories\//i.test(String(value || ''));
}

function isPostUrl(value) {
  return /\/p\//i.test(String(value || ''));
}

function isPopupContentUrl(value) {
  const url = String(value || '');
  return isReelUrl(url) || isPostUrl(url);
}

function normalizeInstagramContentUrl(value) {
  const resolved = resolveInstagramRedirectUrl(value);
  if (!resolved) return '';

  try {
    const parsed = new URL(resolved);
    if (!/instagram\.com$/i.test(parsed.hostname)) return '';
    parsed.search = '';
    parsed.hash = '';
    return parsed.href.replace(/\/+$/, '/');
  } catch (error) {
    return '';
  }
}

function normalizeUrlText(value) {
  return String(value || '')
    .replace(/\\u0026/g, '&')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&');
}

function extractInstagramMediaUrls(value) {
  const source = normalizeUrlText(value);
  const out = [];
  const patterns = [
    /https?:\/\/(?:www\.)?instagram\.com\/(?:reel\/[^\s"'<>\\]+|share\/reel\/[^\s"'<>\\]+|share\/r\/[^\s"'<>\\]+|p\/[^\s"'<>\\]+)/gi,
    /\/(?:reel\/[^\s"'<>\\]+|share\/reel\/[^\s"'<>\\]+|share\/r\/[^\s"'<>\\]+|p\/[^\s"'<>\\]+)/gi
  ];

  patterns.forEach(pattern => {
    const matches = source.match(pattern) || [];
    matches.forEach(match => {
      const resolved = normalizeInstagramContentUrl(match);
      if (resolved) out.push(resolved);
    });
  });

  return uniqBy(out, item => item);
}

function extractRawUrls(value) {
  const source = normalizeUrlText(value);
  return uniqBy((source.match(/https?:\/\/[^\s"'<>\\]+/gi) || []).map(item => absoluteUrl(item)).filter(Boolean), item => item);
}

function unescapeJsonishUrl(value) {
  return decodeHtmlEntities(String(value || ''))
    .split('\\u0026').join('&')
    .split('\\/').join('/')
    .split('\\').join('');
}

function findFirstUrlContaining(text, needle) {
  const source = String(text || '');
  const hitIndex = source.indexOf(needle);
  if (hitIndex === -1) return '';
  const startIndex = source.lastIndexOf('http', hitIndex);
  if (startIndex === -1) return '';

  let endIndex = startIndex;
  while (endIndex < source.length) {
    const char = source[endIndex];
    if (char === '"' || char === '\'' || char === '<' || char === ' ' || char === '\n' || char === '\r' || char === '\t') break;
    endIndex++;
  }

  return source.slice(startIndex, endIndex);
}
