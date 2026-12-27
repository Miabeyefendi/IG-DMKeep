async function resolveReelMetadata(url) {
  if (!url) return null;
  if (state.reelMeta.has(url)) return state.reelMeta.get(url);

  let meta = { reelUrl: url, videoUrl: '', thumbnailUrl: '' };
  try {
    const response = await fetch(url, { credentials: 'include' });
    const html = await response.text();
    const ogVideo = extractBetween(html, 'property="og:video" content="') || extractBetween(html, '"video_url":"');
    const ogImage = extractBetween(html, 'property="og:image" content="') || extractBetween(html, '"thumbnail_url":"');
    const fallbackVideo = findFirstUrlContaining(html, '.mp4');

    if (ogVideo) meta.videoUrl = unescapeJsonishUrl(ogVideo);
    else if (fallbackVideo) meta.videoUrl = unescapeJsonishUrl(fallbackVideo);

    if (ogImage) meta.thumbnailUrl = unescapeJsonishUrl(ogImage);

    if (meta.videoUrl) registerResource(meta.videoUrl, 'reel-resolve', { kind: 'video', hint: 'reel-video' });
    if (meta.thumbnailUrl) registerResource(meta.thumbnailUrl, 'reel-resolve', { kind: 'image', hint: 'reel-thumb' });
  } catch (error) {
    meta = { reelUrl: url, videoUrl: '', thumbnailUrl: '', error: String(error && error.message || error) };
  }

  state.reelMeta.set(url, meta);
  return meta;
}

async function resolveKnownReels() {
  const reelUrls = getAllReelUrls().slice(0, 30);
  for (let i = 0; i < reelUrls.length; i++) {
    await resolveReelMetadata(reelUrls[i]);
  }
}

async function captureDialogMedia(force) {
  if (state.scanning && !force) return 0;
  const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(node => !node.closest('#' + APP_ID));
  const foundUrls = new Set();

  const canonicalCandidates = [
    document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
    document.querySelector('meta[property="og:url"]')?.getAttribute('content') || '',
    document.querySelector('meta[name="twitter:url"]')?.getAttribute('content') || '',
    window.location.href
  ];

  canonicalCandidates.forEach(value => {
    const url = normalizeInstagramContentUrl(value);
    if (isPopupContentUrl(url)) foundUrls.add(url);
  });

  if (!foundUrls.size && isPopupContentUrl(window.location.href)) {
    foundUrls.add(normalizeInstagramContentUrl(window.location.href));
  }

  dialogs.forEach(dialog => {
    extractInstagramMediaUrls(dialog.innerHTML || '').forEach(url => foundUrls.add(url));

    dialog.querySelectorAll('a[href], [href], [src], [data-url], [data-href]').forEach(node => {
      if (!node.attributes) return;
      Array.from(node.attributes).forEach(attribute => {
        extractInstagramMediaUrls(attribute.value || '').forEach(url => foundUrls.add(url));
      });
    });

    dialog.querySelectorAll('video, source').forEach(node => {
      const src = absoluteUrl(node.currentSrc || node.src || node.getAttribute('src') || '');
      if (!src) return;
      registerResource(src, 'dialog-video', { kind: 'video', mime: 'video/mp4', hint: 'dialog-video' });
    });
  });

  let added = 0;
  foundUrls.forEach(url => {
    if (!isPopupContentUrl(url)) return;
    const beforeSize = state.resources.size;
    registerResource(url, 'dialog-reel', { kind: 'reel', hint: isPostUrl(url) ? 'dialog-post-url' : 'dialog-reel' });
    if (state.resources.size > beforeSize) added++;
  });

  if (added && state.timeline.length) {
    refreshTimelineFromResources();
    await resolveKnownReels();
    renderTimeline();
  }

  return added;
}

function getVisibleReelTriggers(container) {
  const out = [];
  const seen = new Set();

  container.querySelectorAll('[aria-label]').forEach(node => {
    const label = safeText(node.getAttribute('aria-label') || '').toLowerCase();
    if (!/klip|clip|reel/i.test(label)) return;
    const outerGroup = node.closest('[role="group"]');
    if (node.matches('a[href^="/"]') || (outerGroup && outerGroup.parentElement.closest('[role="group"]'))) return;

    const target = node.closest('button, a, [role="button"], [role="group"]') || node;
    const group = target.closest('[role="group"]') || target;
    if (group.dataset.instadmReelHandled === '1') return;
    const rect = target.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;

    const signature = [
      Math.round(rect.top),
      Math.round(rect.left),
      safeText(group.textContent || '').slice(0, 80),
      label
    ].join('|');

    if (seen.has(signature)) return;
    seen.add(signature);
    out.push({ target, group, signature });
  });

  return out;
}

async function closeActivePopup() {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return;

  const closeButton = dialog.querySelector('[aria-label*="Kapat"], [aria-label*="Close"], [aria-label*="Cerrar"]');
  if (closeButton) {
    closeButton.click();
    await sleep(900);
    return;
  }

  document.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Escape',
    code: 'Escape',
    keyCode: 27,
    which: 27,
    bubbles: true
  }));
  await sleep(900);
}

async function openVisibleReelAndCapture(container, handledTriggers) {
  const triggers = getVisibleReelTriggers(container).filter(item => !handledTriggers.has(item.signature));
  if (!triggers.length) return false;

  const selected = triggers[0];
  handledTriggers.add(selected.signature);
  selected.group.dataset.instadmReelHandled = '1';

  const scrollBefore = container.scrollTop;
  const previousUrl = window.location.href;
  const capturedUrls = new Set();
  const bubble = selected.group.querySelector(bubbleSel) || selected.target.closest(bubbleSel) || selected.group;
  const bubbleText = extractBubbleText(bubble).join(' ');
  const bubbleTop = Math.round(bubble.getBoundingClientRect().top);
  const bubbleTimestamp = extractTimestampNearBubble(bubble);
  const bubbleIsSent = detectIsSent(bubble, container.getBoundingClientRect());

  selected.target.click();

  let waited = 0;
  while (waited < 7000) {
    await sleep(150);
    waited += 150;
    const liveUrl = normalizeInstagramContentUrl(window.location.href);
    if (isPopupContentUrl(liveUrl)) capturedUrls.add(liveUrl);
    if (document.querySelector('[role="dialog"]') || window.location.href !== previousUrl) break;
  }

  let observeWindow = 0;
  while (observeWindow < 4000) {
    await sleep(150);
    observeWindow += 150;
    const liveUrl = normalizeInstagramContentUrl(window.location.href);
    if (isPopupContentUrl(liveUrl)) capturedUrls.add(liveUrl);
  }

  capturedUrls.forEach(url => {
    registerResource(url, 'dialog-route', { kind: 'reel', hint: isPostUrl(url) ? 'dialog-post-url' : 'dialog-reel' });
  });

  if (capturedUrls.size) {
    state.pendingReelAssignments.push({
      signature: selected.signature,
      isSent: bubbleIsSent,
      timestampLabel: bubbleTimestamp,
      text: safeText(bubbleText),
      top: bubbleTop,
      urls: Array.from(capturedUrls),
      applied: false
    });
  }

  await captureDialogMedia(true);
  await sleep(600);
  await closeActivePopup();
  await sleep(900);
  container.scrollTop = scrollBefore;
  await sleep(400);
  return true;
}

function queueDialogCapture() {
  if (state.scanning) return;
  if (state.dialogCaptureTimer) clearTimeout(state.dialogCaptureTimer);
  state.dialogCaptureTimer = setTimeout(() => {
    captureDialogMedia(false).catch(error => {
      console.warn('InstaDM dialog capture failed:', error);
    });
  }, 1800);
}

function installPopupObserver() {
  if (state.dialogObserver) return;

  state.dialogObserver = new MutationObserver(() => {
    queueDialogCapture();
  });

  state.dialogObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'src', 'data-url', 'data-href']
  });

  document.addEventListener('click', () => {
    queueDialogCapture();
  }, true);

  window.addEventListener('popstate', queueDialogCapture);
  queueDialogCapture();
}

function mergeCapturedStandaloneReels() {
  const known = new Set(getAllReelUrls());
  state.resources.forEach(resource => {
    if (resource.kind !== 'reel' || !resource.url || known.has(resource.url)) return;
    state.timeline.push({
      type: 'media',
      mediaType: 'reel',
      url: resource.url,
      key: resource.url,
      text: resource.url,
      top: Number.MAX_SAFE_INTEGER
    });
    known.add(resource.url);
  });
}

function applyPendingReelAssignments(items, bubble, isSent, timestampLabel) {
  if (!state.pendingReelAssignments.length) return;

  const bubbleTop = Math.round(bubble.getBoundingClientRect().top);
  let insertOffset = 0.01;

  state.pendingReelAssignments.forEach(assignment => {
    if (assignment.applied) return;
    if (assignment.isSent !== isSent) return;
    if (assignment.timestampLabel && timestampLabel && assignment.timestampLabel !== timestampLabel) return;

    const topMatch = Math.abs(assignment.top - bubbleTop) <= 80;
    if (!topMatch) return;

    const urlsToAdd = assignment.urls.filter(url => url);
    if (!urlsToAdd.length) return;

    urlsToAdd.forEach(url => {
      items.push({
        type: 'media',
        mediaType: 'reel',
        url,
        key: url,
        text: '',
        isSent: assignment.isSent,
        timestampLabel: assignment.timestampLabel || '',
        top: bubbleTop + insertOffset
      });
      insertOffset += 0.01;
    });

    assignment.urls.forEach(url => {
      registerResource(url, 'pending-reel-assignment', {
        kind: 'reel',
        hint: isPostUrl(url) ? 'assigned-post-reel' : 'assigned-reel'
      });
    });
    assignment.urls = assignment.urls.filter(url => !urlsToAdd.includes(url));
    if (!assignment.urls.length) assignment.applied = true;
  });
}
