function inferResourceKind(url, mime, hint) {
  const lowerUrl = String(url || '').toLowerCase();
  const lowerMime = String(mime || '').toLowerCase();
  const lowerHint = String(hint || '').toLowerCase();

  if (lowerHint.includes('reel') || lowerUrl.includes('/reel/')) return 'reel';
  if (lowerHint.includes('story') || lowerUrl.includes('/stories/')) return 'story';
  if (lowerMime.startsWith('audio/') || /\.(m4a|aac|mp3|wav|ogg|oga)(\?|$)/i.test(lowerUrl) || /voice|audio/.test(lowerUrl)) return 'audio';
  if (lowerMime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(lowerUrl)) return 'image';
  if (lowerMime.startsWith('video/') || /\.(mp4|mov|webm)(\?|$)/i.test(lowerUrl)) return 'video';
  if (/scontent|cdninstagram|fbcdn/.test(lowerUrl)) {
    if (/voice|audio/.test(lowerUrl)) return 'audio';
    if (/video|dash_/.test(lowerUrl)) return 'video';
    return 'image';
  }
  return 'resource';
}

function shouldKeepResource(url, mime, hint) {
  const lowerUrl = String(url || '').toLowerCase();
  const lowerMime = String(mime || '').toLowerCase();
  const lowerHint = String(hint || '').toLowerCase();
  if (!lowerUrl && !lowerMime) return false;
  if (/instagram|fbcdn|cdninstagram|scontent/.test(lowerUrl)) return true;
  if (lowerUrl.includes('/reel/')) return true;
  if (lowerUrl.includes('/stories/')) return true;
  if (/\.(jpg|jpeg|png|webp|gif|mp4|webm|m4a|aac|mp3|ogg|oga|wav)(\?|$)/i.test(lowerUrl)) return true;
  if (lowerMime.startsWith('image/') || lowerMime.startsWith('audio/') || lowerMime.startsWith('video/')) return true;
  if (/reel|story|audio|voice|image|media|video/.test(lowerHint)) return true;
  return false;
}

function registerResource(url, source, extra) {
  const normalizedUrl = absoluteUrl(url);
  const options = extra || {};
  const mime = options.mime || '';
  const hint = options.hint || '';
  if (!shouldKeepResource(normalizedUrl, mime, hint) && !options.blob) return null;

  const kind = options.kind || inferResourceKind(normalizedUrl, mime, hint);
  const key = options.blobKey || normalizedUrl || (kind + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 8));
  if (state.resources.has(key)) return state.resources.get(key);

  const item = {
    key,
    kind,
    url: normalizedUrl,
    source,
    hint,
    mime,
    blob: options.blob || null,
    fileName: options.fileName || '',
    createdAt: new Date().toISOString()
  };

  state.resources.set(key, item);
  return item;
}

function extractUrlsFromText(text, source) {
  const matches = String(text || '').match(/https?:\/\/[^\s"'<>\\]+/g) || [];
  for (const match of matches.slice(0, 500)) {
    registerResource(match, source, { hint: 'text-extract' });
  }
}

function inspectJsonTree(root, source) {
  const queue = [root];
  const seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  let steps = 0;

  while (queue.length && steps < 6000) {
    steps++;
    const value = queue.shift();

    if (!value) continue;

    if (typeof value === 'string') {
      if (value.includes('http')) extractUrlsFromText(value, source);
      if (value.includes('/reel/') || value.includes('/stories/')) registerResource(value, source, { hint: 'json-link' });
      continue;
    }

    if (typeof value !== 'object') continue;

    if (seen) {
      if (seen.has(value)) continue;
      seen.add(value);
    }

    if (Array.isArray(value)) {
      for (let i = 0; i < value.length && i < 200; i++) queue.push(value[i]);
      continue;
    }

    const entries = Object.entries(value);
    for (let i = 0; i < entries.length && i < 200; i++) {
      const pair = entries[i];
      if (!pair) continue;
      const key = pair[0];
      const child = pair[1];
      if (typeof child === 'string') {
        if (/url|uri|src|image|audio|voice|video|story|reel|thumbnail|media/i.test(key) || child.includes('http')) {
          if (child.includes('http')) extractUrlsFromText(child, source + ':' + key);
          else registerResource(child, source, { hint: key });
        }
      } else if (child && typeof child === 'object') {
        queue.push(child);
      }
    }
  }
}

async function inspectResponseBody(response, sourceLabel) {
  try {
    const contentType = String(response.headers.get('content-type') || '').toLowerCase();
    const responseUrl = response.url || '';

    if (contentType.includes('application/json')) {
      const text = await response.text();
      extractUrlsFromText(text, sourceLabel + ':text');
      try {
        inspectJsonTree(JSON.parse(text), sourceLabel + ':json');
      } catch (error) {
      }
      return;
    }

    if (contentType.startsWith('image/') || contentType.startsWith('audio/') || contentType.startsWith('video/')) {
      registerResource(responseUrl, sourceLabel, { mime: contentType, hint: contentType });
    }
  } catch (error) {
  }
}

function installResourceHooks() {
  if (state.hooksInstalled) return;
  state.hooksInstalled = true;

  try {
    for (const entry of performance.getEntriesByType('resource')) {
      if (entry && entry.name) registerResource(entry.name, 'performance', { hint: 'performance' });
    }
  } catch (error) {
  }

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      state.resourceObserver = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry && entry.name) registerResource(entry.name, 'performance-observer', { hint: 'performance-observer' });
        }
      });
      state.resourceObserver.observe({ type: 'resource', buffered: true });
    } catch (error) {
    }
  }

  state.originalFetch = window.fetch.bind(window);
  window.fetch = async function (...args) {
    const response = await state.originalFetch(...args);
    try {
      const requestUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || response.url;
      registerResource(requestUrl, 'fetch-request', { hint: 'fetch-request' });
      inspectResponseBody(response.clone(), 'fetch-response');
    } catch (error) {
    }
    return response;
  };

  state.originalXhrOpen = XMLHttpRequest.prototype.open;
  state.originalXhrSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    this.__instaDmUrl = url;
    return state.originalXhrOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', function () {
      try {
        const responseUrl = this.responseURL || this.__instaDmUrl || '';
        const contentType = String(this.getResponseHeader('content-type') || '').toLowerCase();
        registerResource(responseUrl, 'xhr', { mime: contentType, hint: 'xhr' });
        if (contentType.includes('application/json') && typeof this.responseText === 'string' && this.responseText.length < 10000000) {
          extractUrlsFromText(this.responseText, 'xhr-text');
          try {
            inspectJsonTree(JSON.parse(this.responseText), 'xhr-json');
          } catch (error) {
          }
        }
      } catch (error) {
      }
    });
    return state.originalXhrSend.apply(this, arguments);
  };

  state.originalCreateObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (value) {
    const url = state.originalCreateObjectURL(value);
    if (value instanceof Blob) {
      const mime = value.type || '';
      const kind = inferResourceKind(url, mime, mime);
      if (kind !== 'resource') {
        registerResource(url, 'blob-url', {
          kind,
          mime,
          blob: value,
          blobKey: 'blob:' + kind + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 8),
          hint: mime
        });
      }
    }
    return url;
  };
}

async function resourceToBlob(resource) {
  if (resource.blob) return resource.blob;
  if (!resource.url) return null;
  const attempts = [
    { credentials: 'include', mode: 'cors', cache: 'force-cache' },
    { credentials: 'omit', mode: 'cors', cache: 'force-cache' },
    { credentials: 'same-origin', mode: 'cors', cache: 'force-cache' }
  ];

  let lastError = null;
  for (const init of attempts) {
    try {
      const response = await fetch(resource.url, init);
      if (!response.ok) {
        lastError = new Error('Fetch failed: ' + resource.url + ' [' + response.status + ']');
        continue;
      }
      const blob = await response.blob();
      if (blob && blob.size > 0) return blob;
      lastError = new Error('Empty blob: ' + resource.url);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Fetch failed: ' + resource.url);
}

async function resourceToBytes(resource) {
  const blob = await resourceToBlob(resource);
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}
