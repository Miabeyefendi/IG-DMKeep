function isTranscriptTriggerText(value) {
  return /transkript|transcript|ver transcripcion|ver transcrição/i.test(String(value || ''));
}

function isDateMarkerNode(node, containerRect) {
  if (!node || !node.getBoundingClientRect) return false;
  if (node.closest('#' + APP_ID)) return false;
  if (node.closest(bubbleSel)) return false;
  if (node.closest('header, button, a')) return false;

  const rect = node.getBoundingClientRect();
  if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return false;
  if (node.children.length && rect.width > containerRect.width * 0.9) return false;

  return true;
}

function detectIsSent(bubble, containerRect) {
  const rect = bubble.getBoundingClientRect();
  const bg = window.getComputedStyle(bubble).backgroundColor;
  const rgb = bg.match(/\d+/g);
  if (rgb && rgb.length >= 3) {
    const r = +rgb[0];
    const g = +rgb[1];
    const b = +rgb[2];
    if (b > 160 && r < 170 && g < 170) return true;
    if (r > 45 && g > 45 && b > 45 && rect.left > containerRect.left + containerRect.width * 0.45) return true;
  }
  return rect.left + rect.width / 2 > containerRect.left + containerRect.width * 0.58;
}

function extractTimestampNearBubble(bubble) {
  if (!bubble || !bubble.getBoundingClientRect) return '';

  const taughtTime = learnedTime(bubble);
  if (taughtTime) return taughtTime;

  const bubbleRect = bubble.getBoundingClientRect();
  const bubbleCenter = bubbleRect.top + bubbleRect.height / 2;
  const scopes = [];
  const seenScopes = new Set();
  const seenTimes = new Set();
  const group = bubble.closest('[role="group"]');
  if (group) scopes.push(group);

  let node = bubble;
  for (let depth = 0; depth < 4 && node; depth++) {
    scopes.push(node);
    node = node.parentElement;
  }

  let bestLabel = '';
  let bestDistance = Number.POSITIVE_INFINITY;

  scopes.forEach(scope => {
    if (!scope || !scope.querySelectorAll || seenScopes.has(scope)) return;
    seenScopes.add(scope);

    scope.querySelectorAll('time').forEach(timeEl => {
      if (!timeEl || seenTimes.has(timeEl)) return;
      if (timeEl.closest('#' + APP_ID)) return;

      const rect = timeEl.getBoundingClientRect();
      if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;

      const label = getTimeElementLabel(timeEl);
      if (!label) return;

      seenTimes.add(timeEl);

      const timeCenter = rect.top + rect.height / 2;
      const distance = Math.abs(timeCenter - bubbleCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestLabel = label;
      }
    });
  });

  if (bestLabel) return bestLabel;

  let fallbackNode = bubble;
  for (let depth = 0; depth < 6 && fallbackNode; depth++) {
    const timeEl = fallbackNode.querySelector && fallbackNode.querySelector('time');
    const label = getTimeElementLabel(timeEl);
    if (label) return label;
    fallbackNode = fallbackNode.parentElement;
  }

  return '';
}

function extractLikeEmoji(bubble) {
  let likeEmoji = '';
  let searchEl = bubble.parentElement;

  for (let i = 0; i < 8; i++) {
    if (!searchEl) break;
    searchEl.querySelectorAll('span').forEach(span => {
      const value = safeText(span.textContent);
      if (['❤', '❤️', '♥', '😂', '😍', '🔥', '😢', '😮', '👍', '👏', '🥰', '💯', '😊', '😆', '🙏'].includes(value)) {
        const rect = span.getBoundingClientRect();
        if (rect.width > 0 && rect.width < 35) likeEmoji = value;
      }
    });
    searchEl.querySelectorAll('[aria-label]').forEach(node => {
      const label = String(node.getAttribute('aria-label') || '').toLowerCase();
      if (label.includes('unlike') || label.includes('begeniyi kaldir')) {
        if (!likeEmoji) likeEmoji = '❤';
      }
    });
    if (likeEmoji) break;
    searchEl = searchEl.parentElement;
  }

  return likeEmoji;
}

function extractBubbleText(bubble) {
  const texts = [];
  const doubtful = [];
  const skipValues = new Set([
    'Begen',
    'Like',
    'Yanitla',
    'Reply',
    'Goruldu',
    'Seen',
    'Daha fazla',
    'More',
    'Mesaj...',
    'Message...',
    'Transkripti gör',
    'Transcript',
    'See transcript'
  ]);

  bubble.querySelectorAll('div[dir="auto"], span[dir="auto"]').forEach(node => {
    if (node.querySelector('div[dir="auto"], span[dir="auto"]')) return;
    if (node.closest('time')) return;
    if (isLearnedPart(node, ['sender', 'date', 'audio'])) return;
    const text = safeText(node.textContent);
    if (!text) return;
    if (skipValues.has(text) || isDateText(text)) {
      if (!node.closest('button, [role="button"]')) doubtful.push(text);
      return;
    }
    if (!texts.includes(text)) texts.push(text);
  });

  // Interface words and times are dropped beside real text, but "17:32" or
  // "Like" can also be the whole message.
  if (!texts.length && doubtful.length && !bubble.querySelector('img, video, audio, button, [role="button"]')) return doubtful.slice(0, 1);

  if (!texts.length && learned.message) return plainBubbleTexts(bubble);
  return texts;
}

// Reaction, reply and menu buttons repeat the sender's name in their labels.
// A word search over labels must skip them: "clipper" is not a clip.
function isActionNode(node, scope) {
  const group = node.closest('[role="group"]');
  return !!group && group !== scope && scope.contains(group);
}

function hasReelTrigger(scope) {
  const root = scope.closest('[role="group"]') || scope;
  return Array.from(root.querySelectorAll('[aria-label]')).some(node => {
    if (isActionNode(node, root) || node.matches('a[href^="/"]')) return false;
    const label = safeText(node.getAttribute('aria-label') || '').toLowerCase();
    return /klip|clip|reel/i.test(label);
  });
}

function extractBubbleImages(bubble) {
  const taughtImages = learnedImages(bubble);
  if (taughtImages.length) return uniqBy(taughtImages, item => item.url);
  if (hasReelTrigger(bubble)) return [];
  const out = [];
  bubble.querySelectorAll('img').forEach(img => {
    const src = absoluteUrl(img.currentSrc || img.src || '');
    if (!src) return;
    if (/profile|avatar/i.test(src)) return;
    if ((img.width || img.naturalWidth || 0) < 40 && (img.height || img.naturalHeight || 0) < 40) return;
    out.push({
      kind: 'image',
      url: src,
      alt: safeText(img.alt),
      width: img.naturalWidth || img.width || 0,
      height: img.naturalHeight || img.height || 0
    });
    registerResource(src, 'dom-image', { hint: 'image' });
  });
  return uniqBy(out, item => item.url);
}

function extractBubbleLinks(bubble) {
  const out = [];
  const scope = bubble.closest('[role="group"]') || bubble;

  function pushLink(url, text, sourceHint) {
    if (!url) return;
    let kind = 'link';
    if (isReelUrl(url)) kind = 'reel';
    else if (isPostUrl(url)) kind = 'post';
    else return;

    if (/\/direct\//i.test(url)) return;
    if (/https?:\/\/(?:www\.)?instagram\.com\/[^/?#]+\/?$/i.test(url)) return;

    out.push({
      kind,
      url,
      text: safeText(text)
    });
    registerResource(url, sourceHint || 'dom-link', { hint: kind });
  }

  scope.querySelectorAll('a[href]').forEach(anchor => {
    const href = resolveInstagramRedirectUrl(anchor.getAttribute('href') || '');
    pushLink(href, anchor.textContent, 'dom-link');
  });

  scope.querySelectorAll('*').forEach(node => {
    if (!node.attributes) return;
    Array.from(node.attributes).forEach(attribute => {
      const rawValue = String(attribute.value || '');
      if (!rawValue) return;
      extractInstagramMediaUrls(rawValue).forEach(url => {
        pushLink(url, node.textContent || attribute.name, 'dom-attr-link');
      });
    });
  });

  extractInstagramMediaUrls(scope.innerHTML || '').forEach(url => {
    pushLink(url, 'html', 'dom-html-link');
  });

  return uniqBy(out, item => item.kind + '|' + item.url);
}

function extractBubbleAudio(bubble) {
  const taughtAudio = learnedAudio(bubble);
  if (taughtAudio.length) return uniqBy(taughtAudio, item => item.url + '|' + item.label);
  const out = [];
  const scope = bubble.closest('[role="group"]') || bubble;

  scope.querySelectorAll('audio, video, source').forEach(node => {
    const src = absoluteUrl(node.currentSrc || node.src || node.getAttribute('src') || '');
    const type = String(node.getAttribute('type') || '').toLowerCase();
    if (!src) return;

    const isAudio = node.tagName.toLowerCase() === 'audio' || type.startsWith('audio/') || /audio|voice|\.(m4a|aac|mp3|wav|ogg|oga)(\?|$)/i.test(src);
    if (!isAudio) return;

    out.push({
      kind: 'audio',
      url: src,
      type
    });
    registerResource(src, 'dom-audio', { mime: type, hint: 'audio' });
  });

  scope.querySelectorAll('*').forEach(node => {
    if (!node.attributes || isActionNode(node, scope) || node.matches('a[href^="/"], a[href^="/"] *, img')) return;
    Array.from(node.attributes).forEach(attribute => {
      const rawValue = String(attribute.value || '');
      if (!rawValue) return;
      if (!/blob:|audio|voice|m4a|aac|mp3|wav|ogg|playback|listen/i.test(rawValue)) return;

      const src = absoluteUrl(rawValue);
      const attrName = String(attribute.name || '').toLowerCase();
      const isAudioUrl = src && (/^blob:/i.test(src) || /\.(m4a|aac|mp3|wav|ogg|oga)(\?|$)/i.test(src) || /audio|voice|playback|listen/i.test(src));
      if (!isAudioUrl && !/audio|voice|playback|listen/.test(attrName)) return;

      out.push({
        kind: 'audio',
        url: src,
        type: attrName
      });
      if (src) registerResource(src, 'dom-audio-attr', { hint: attrName || 'audio-attr' });
    });
  });

  extractRawUrls(scope.innerHTML || '').forEach(url => {
    if (!/\.(m4a|aac|mp3|wav|ogg|oga)(\?|$)/i.test(url) && !/audio|voice|playback|listen/i.test(url)) return;
    if (/\.(jpe?g|png|webp|gif|heic)(\?|$)/i.test(url)) return;
    out.push({
      kind: 'audio',
      url,
      type: 'html-audio'
    });
    registerResource(url, 'dom-audio-html', { hint: 'audio-html' });
  });

  scope.querySelectorAll('button, [role="button"], [aria-label]').forEach(node => {
    if (isActionNode(node, scope) || node.matches('a[href^="/"]')) return;
    const label = String(node.getAttribute('aria-label') || node.textContent || '').toLowerCase();
    if (!label) return;
    if (!/voice|audio|ses|oynat|play/i.test(label)) return;
    out.push({
      kind: 'audio-control',
      label: safeText(label),
      url: ''
    });
  });

  const bubbleText = safeText(scope.textContent || '');
  const hasTranscriptHint = isTranscriptTriggerText(bubbleText);
  // "0:07" next to a play button is a voice message, "17:32" on its own is text.
  const hasDurationHint = /\b\d{1,2}:\d{2}\b/.test(bubbleText) && !!bubble.querySelector('button, [role="button"], svg') && !bubble.querySelector('img');
  if ((hasTranscriptHint || hasDurationHint) && !out.length) {
    out.push({
      kind: 'audio-control',
      label: hasDurationHint ? bubbleText.match(/\b\d{1,2}:\d{2}\b/)[0] : 'audio-control',
      url: ''
    });
  }

  return uniqBy(out, item => (item.url || '') + '|' + (item.label || ''));
}

function scrapeScreen(container) {
  const items = [];
  const containerRect = container.getBoundingClientRect();

  learnedNodes('date', container).forEach(node => {
    const rect = node.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
    if (node.closest(bubbleSel)) return;
    const text = safeText(node.textContent) || getTimeElementLabel(node);
    if (text) items.push({ type: 'date', text, top: rect.top, node });
  });

  if (!items.length) container.querySelectorAll('span, div, time').forEach(node => {
    if (!isDateMarkerNode(node, containerRect)) return;
    const text = getDateMarkerLabel(node);
    if (!text || text.length <= 3 || text.length >= 60) return;

    const child = node.querySelector('span, div, time');
    if (child && getDateMarkerLabel(child)) return;
    items.push({ type: 'date', text, top: node.getBoundingClientRect().top, node });
  });

  // V1-style CSS color fallback: detect gray-colored date spans
  if (items.filter(i => i.type === 'date').length === 0) {
    container.querySelectorAll('span').forEach(s => {
      if (s.closest('#' + APP_ID)) return;
      const rect = s.getBoundingClientRect();
      if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
      const color = window.getComputedStyle(s).color;
      const rgb = color.match(/\d+/g);
      if (!rgb) return;
      const r = +rgb[0], g = +rgb[1], b = +rgb[2];
      if (r > 90 && r < 210 && g > 90 && g < 210 && b > 90 && b < 210 && Math.abs(r - g) < 20 && Math.abs(g - b) < 20) {
        const text = safeText(s.textContent);
        if (text.length > 3 && text.length < 60 && isDateText(text)) {
          items.push({ type: 'date', text, top: rect.top, node: s });
        }
      }
    });
  }

  // Second fallback: check all spans/divs without color restriction
  if (items.filter(i => i.type === 'date').length === 0) {
    container.querySelectorAll('span, div').forEach(s => {
      if (s.closest('#' + APP_ID)) return;
      if (s.closest(bubbleSel)) return;
      const rect = s.getBoundingClientRect();
      if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
      const text = safeText(s.textContent);
      if (text.length > 5 && text.length < 60 && isDateText(text)) {
        const child = s.querySelector('span, div');
        if (child && isDateText(safeText(child.textContent))) return;
        items.push({ type: 'date', text, top: rect.top, node: s });
      }
    });
  }

  container.querySelectorAll('a[href]').forEach(anchor => {
    const rect = anchor.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
    if (anchor.closest(bubbleSel)) return;

    const href = absoluteUrl(anchor.getAttribute('href') || '');
    if (!href) return;

    if (href.includes('/reel/')) {
      items.push({
        type: 'media',
        mediaType: 'reel',
        url: href,
        key: href,
        top: rect.top,
        node: anchor
      });
      registerResource(href, 'standalone-link', { hint: 'reel' });
    }
  });

  container.querySelectorAll('img').forEach(img => {
    const rect = img.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
    if (img.closest(bubbleSel)) return;
    if (isLearnedPart(img, ['sender'])) return;
    // A taught photo beside its bubble is already part of that message.
    if (isLearnedPart(img, ['image']) && messageRow(img).querySelector(bubbleSel)) return;

    const src = absoluteUrl(img.currentSrc || img.src || '');
    if (!src) return;
    if (/profile|avatar/i.test(src)) return;
    if ((img.width || img.naturalWidth || 0) < 60) return;

    items.push({
      type: 'media',
      mediaType: 'image',
      url: src,
      key: src,
      top: rect.top,
      node: img
    });
    registerResource(src, 'standalone-image', { hint: 'image' });
  });

  container.querySelectorAll(bubbleSel).forEach(bubble => {
    const rect = bubble.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;

    const texts = extractBubbleText(bubble);
    const images = extractBubbleImages(bubble);
    const links = extractBubbleLinks(bubble);
    const audio = extractBubbleAudio(bubble);
    const isSent = detectIsSent(bubble, containerRect);
    const timestampLabel = extractTimestampNearBubble(bubble);

    applyPendingReelAssignments(items, bubble, isSent, timestampLabel);

    if (!texts.length && !images.length && !links.length && !audio.length) return;

    items.push({
      type: 'message',
      text: texts.join(' ') || '',
      previewText: texts.join(' ') || t('attachmentOnly'),
      isSent,
      liked: extractLikeEmoji(bubble),
      timestampLabel,
      sender: '',
      senderName: learnedSender(bubble),
      nameHints: readNameHints(bubble),
      node: bubble,
      images,
      links,
      audio,
      top: rect.top
    });
  });

  items.sort((a, b) => a.top - b.top);
  return items;
}
