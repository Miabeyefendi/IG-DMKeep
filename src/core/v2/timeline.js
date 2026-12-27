const itemKeys = new WeakMap();
let itemKeyCount = 0;

function buildTimelineKey(item) {
  // Two people can write "ok" twice in a minute: the key belongs to the item,
  // not to its content.
  if (!itemKeys.has(item)) itemKeys.set(item, 'item-' + (++itemKeyCount));
  return itemKeys.get(item);
}

function enrichTimeline() {
  let lastDateText = '';

  state.timeline.forEach(item => {
    if (item.type === 'date') {
      lastDateText = item.text;
      return;
    }

    item.dateText = lastDateText;

    if (item.type === 'message') {
      item.sender = getSenderLabel(item);
      item.avatarUrl = item.isSent ? '' : state.headerAvatar;
    } else if (item.type === 'media' && typeof item.isSent === 'boolean') {
      item.sender = getDirectionLabel(item.isSent);
      item.avatarUrl = item.isSent ? '' : state.headerAvatar;
    }
  });
}

function getAllImageUrls() {
  const urls = [];
  state.timeline.forEach(item => {
    if (item.type === 'message') {
      (item.images || []).forEach(image => urls.push(image.url));
    }
  });
  return uniqBy(urls.filter(Boolean), url => url);
}

function getAllAudioResources() {
  const list = [];
  state.timeline.forEach(item => {
    if (item.type === 'message') {
      (item.audio || []).forEach(audio => {
        if (audio.url) list.push({ kind: 'audio', url: audio.url, mime: audio.type || '' });
      });
    } else if (item.type === 'media' && item.mediaType === 'audio' && item.url) {
      list.push({ kind: 'audio', url: item.url, mime: item.mime || '' });
    }
  });
  state.resources.forEach(resource => {
    if (resource.kind === 'audio') list.push(resource);
  });
  return uniqBy(list.filter(Boolean), item => item.url || item.key || item.label);
}

function getAllReelUrls() {
  const urls = [];
  state.timeline.forEach(item => {
    if (item.type === 'message') {
      (item.links || []).forEach(link => {
        if (link.kind === 'reel') urls.push(link.url);
      });
    } else if (item.type === 'media' && item.mediaType === 'reel') {
      urls.push(item.url);
    }
  });
  state.resources.forEach(resource => {
    if (resource.kind === 'reel' && resource.url) urls.push(resource.url);
  });
  return uniqBy(urls.filter(Boolean), url => url);
}

function getImageUrlsFromItems(items) {
  const urls = [];
  (items || []).forEach(item => {
    if (item.type === 'message') {
      (item.images || []).forEach(image => urls.push(image.url));
    } else if (item.type === 'media' && item.mediaType === 'image') {
      urls.push(item.url);
    }
  });
  return uniqBy(urls.filter(Boolean), url => url);
}

function getAudioResourcesFromItems(items) {
  const list = [];
  (items || []).forEach(item => {
    if (item.type === 'message') {
      (item.audio || []).forEach(audio => {
        if (audio.url) list.push({ kind: 'audio', url: audio.url, mime: audio.type || '' });
      });
    } else if (item.type === 'media' && item.mediaType === 'audio' && item.url) {
      list.push({ kind: 'audio', url: item.url, mime: item.mime || '' });
    }
  });
  return uniqBy(list.filter(Boolean), item => item.url || item.key || item.label);
}

function getReelUrlsFromItems(items) {
  const urls = [];
  (items || []).forEach(item => {
    if (item.type === 'message') {
      (item.links || []).forEach(link => {
        if (link.kind === 'reel') urls.push(link.url);
      });
    } else if (item.type === 'media' && item.mediaType === 'reel') {
      urls.push(item.url);
    }
  });
  return uniqBy(urls.filter(Boolean), url => url);
}

function isItemVisible(item) {
  if (item.type === 'date') return true;

  const query = state.search.trim().toLowerCase();
  const searchTarget = safeText([
    item.text,
    item.previewText,
    item.type === 'message' ? getSenderLabel(item) : '',
    item.url,
    (item.links || []).map(link => link.url).join(' '),
    (item.images || []).map(image => image.url).join(' '),
    (item.audio || []).map(audio => audio.url || audio.label || '').join(' ')
  ].join(' ')).toLowerCase();

  if (query && !searchTarget.includes(query)) return false;

  if (state.filter === 'ALL') return true;
  if (state.filter === 'MESSAGES') return item.type === 'message';
  if (state.filter === 'IMAGES') return (item.type === 'message' && item.images && item.images.length) || (item.type === 'media' && item.mediaType === 'image');
  if (state.filter === 'AUDIO') return (item.type === 'message' && item.audio && item.audio.length) || (item.type === 'media' && item.mediaType === 'audio');
  if (state.filter === 'REELS') return (item.type === 'message' && (item.links || []).some(link => link.kind === 'reel')) || (item.type === 'media' && item.mediaType === 'reel');
  return true;
}

function getFilteredTimeline() {
  return state.timeline.filter(isItemVisible);
}

function getSelectableFilteredTimeline() {
  return getFilteredTimeline().filter(item => item.type !== 'date');
}

function getExportItems() {
  if (!state.selectedKeys.size) return state.timeline.slice();
  return state.timeline.filter(item => item.type !== 'date' && state.selectedKeys.has(buildTimelineKey(item)));
}

function mergeCapturedStandaloneAudio() {
  const known = new Set(getAllAudioResources().map(item => item.url).filter(Boolean));
  state.resources.forEach(resource => {
    if (resource.kind !== 'audio' || !resource.url || known.has(resource.url)) return;
    state.timeline.push({
      type: 'media',
      mediaType: 'audio',
      url: resource.url,
      key: resource.key || resource.url,
      text: resource.url,
      mime: resource.mime || '',
      top: Number.MAX_SAFE_INTEGER
    });
    known.add(resource.url);
  });
}

function hydrateCapturedResourcesIntoMessages() {
  const usedAudio = new Set(getAllAudioResources().map(item => item.url).filter(Boolean));
  const audioPool = Array.from(state.resources.values()).filter(resource => resource.kind === 'audio' && resource.url && !usedAudio.has(resource.url));

  state.timeline.forEach(item => {
    if (item.type !== 'message' || !item.audio || !item.audio.length || !audioPool.length) return;
    const needsAudioUrl = item.audio.some(entry => !entry.url);
    if (!needsAudioUrl) return;

    const nextAudio = audioPool.shift();
    if (!nextAudio) return;

    let assigned = false;
    item.audio = item.audio.map(entry => {
      if (entry.url || assigned) return entry;
      assigned = true;
      return {
        kind: entry.kind || 'audio',
        label: entry.label || '',
        url: nextAudio.url,
        type: entry.type || nextAudio.mime || ''
      };
    });
  });

}

function refreshTimelineFromResources() {
  mergeCapturedStandaloneReels();
  mergeCapturedStandaloneAudio();
  hydrateCapturedResourcesIntoMessages();
  enrichTimeline();
  computeStats();
  renderTimeline();
  updateStatsUi();
}

function computeStats() {
  const messages = state.timeline.filter(item => item.type === 'message');
  state.stats.messages = messages.length;
  state.stats.sent = messages.filter(item => item.isSent).length;
  state.stats.received = messages.filter(item => !item.isSent).length;
  state.stats.audio = getAllAudioResources().length;
  state.stats.reels = getAllReelUrls().length;
}
