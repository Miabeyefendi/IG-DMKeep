function mediaSenderLabel(item) {
  if (typeof item.isSent === 'boolean') return getDirectionLabel(item.isSent);
  return '';
}

function mediaMetaLabel(item) {
  const parts = [];
  if (item.dateText) parts.push(item.dateText);
  if (item.timestampLabel) parts.push(item.timestampLabel);
  return parts.join(' - ');
}

function buildAvatar(sender, avatarUrl, isSent) {
  if (avatarUrl) {
    return '<img class="idm-avatar-image" src="' + escapeHtml(avatarUrl) + '" alt="' + escapeHtml(sender) + '">';
  }

  const initial = escapeHtml((sender || getDirectionLabel(isSent)).charAt(0).toUpperCase() || '?');
  const cls = isSent ? ' is-sent' : '';
  return '<div class="idm-avatar-fallback' + cls + '">' + initial + '</div>';
}

function renderTimeline() {
  if (!els.timeline) return;

  const fragment = document.createDocumentFragment();
  const filtered = getFilteredTimeline();

  const hasNonDate = filtered.some(item => item.type !== 'date');
  const visibleSelectable = filtered.filter(item => item.type !== 'date');
  const selectedVisibleCount = visibleSelectable.filter(item => state.selectedKeys.has(buildTimelineKey(item))).length;

  if (els.listCount) {
    els.listCount.textContent = visibleSelectable.length + ' / ' + state.timeline.filter(item => item.type !== 'date').length + ' - ' + state.selectedKeys.size + ' ' + t('selectedCount');
  }
  if (els.selectAll) {
    els.selectAll.checked = !!visibleSelectable.length && selectedVisibleCount === visibleSelectable.length;
    els.selectAll.indeterminate = selectedVisibleCount > 0 && selectedVisibleCount < visibleSelectable.length;
  }
  if (els.selectAllText) {
    els.selectAllText.textContent = t('selectAll');
  }

  if (!filtered.length || !hasNonDate) {
    const empty = document.createElement('div');
    empty.className = 'idm-empty';
    empty.innerHTML = ICONS.chat + '<p>' + escapeHtml(state.timeline.length ? t('noMatches') : t('emptyState')) + '</p>';
    fragment.appendChild(empty);
    els.timeline.innerHTML = '';
    els.timeline.appendChild(fragment);
    return;
  }

  filtered.forEach(item => {
    if (item.type === 'date') {
      const dateEl = document.createElement('div');
      dateEl.className = 'idm-date-pill';
      dateEl.textContent = item.text;
      fragment.appendChild(dateEl);
      return;
    }

    if (item.type === 'media') {
      const key = buildTimelineKey(item);
      const mediaEl = document.createElement('div');
      mediaEl.className = 'idm-media-card';
      const label = item.mediaType === 'reel'
        ? t('reelLabel')
        : item.mediaType === 'audio'
            ? t('audioLabel')
            : t('imageLabel');
      const reelMeta = item.url ? state.reelMeta.get(item.url) : null;
      const senderLabel = mediaSenderLabel(item);
      const metaLabel = mediaMetaLabel(item);
      mediaEl.innerHTML =
        '<div class="idm-select-corner"><input class="idm-select-item" type="checkbox" data-select="' + escapeHtml(key) + '"' + (state.selectedKeys.has(key) ? ' checked' : '') + '></div>' +
        (senderLabel || metaLabel
          ? '<div class="idm-message-head">' +
            '<strong>' + escapeHtml(senderLabel || label) + '</strong>' +
            '<span>' + escapeHtml(metaLabel) + '</span>' +
            '</div>'
          : '') +
        '<div class="idm-link-row">' +
        '<span class="idm-chip' + (item.mediaType === 'audio' ? ' is-audio' : item.mediaType === 'reel' ? ' is-reel' : '') + '">' + escapeHtml(label) + '</span>' +
        '</div>' +
        '<div class="idm-link-row">' +
        '<a class="idm-link" href="' + escapeHtml(item.url || '#') + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.url || '') + '</a>' +
        (item.url ? '<button class="idm-btn" data-copy="' + escapeHtml(item.url) + '">' + escapeHtml(t('copyLabel')) + '</button>' : '') +
        '</div>' +
        (reelMeta && reelMeta.videoUrl ? '<div class="idm-link-row"><span class="idm-chip is-reel">MP4</span><a class="idm-link" href="' + escapeHtml(reelMeta.videoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(reelMeta.videoUrl) + '</a></div>' : '');
      fragment.appendChild(mediaEl);
      return;
    }

    const key = buildTimelineKey(item);
    const card = document.createElement('article');
    card.className = 'idm-message-card' + (item.isSent ? ' is-sent' : '');
    const hasReelLink = !!(item.links && item.links.some(link => link.kind === 'reel'));

    const imagePreview = !hasReelLink && item.images && item.images[0]
      ? '<a class="idm-thumb-link" href="' + escapeHtml(item.images[0].url) + '" target="_blank" rel="noopener noreferrer"><img class="idm-thumb" src="' + escapeHtml(item.images[0].url) + '" alt=""></a>'
      : '';

    const linkRows = [];
    if (item.links && item.links.length) {
      const displayLinks = item.links.some(link => link.kind === 'reel')
        ? item.links.filter(link => link.kind === 'reel')
        : item.links.filter(link => link.kind === 'post');
      displayLinks.slice(0, 4).forEach(link => {
        const chipLabel = link.kind === 'reel' ? t('reelLabel') : t('openLabel');
        const reelMeta = link.kind === 'reel' ? state.reelMeta.get(link.url) : null;
        linkRows.push(
          '<div class="idm-link-row">' +
          '<span class="idm-chip">' + escapeHtml(chipLabel) + '</span>' +
          '<a class="idm-link" href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(link.url) + '</a>' +
          '<button class="idm-btn" data-copy="' + escapeHtml(link.url) + '">' + escapeHtml(t('copyLabel')) + '</button>' +
          '</div>'
        );
        if (reelMeta && reelMeta.videoUrl) {
          linkRows.push(
            '<div class="idm-link-row">' +
            '<span class="idm-chip is-reel">MP4</span>' +
            '<a class="idm-link" href="' + escapeHtml(reelMeta.videoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(reelMeta.videoUrl) + '</a>' +
            '<button class="idm-btn" data-copy="' + escapeHtml(reelMeta.videoUrl) + '">' + escapeHtml(t('copyLabel')) + '</button>' +
            '</div>'
          );
        }
      });
    }

    if (item.audio && item.audio.length) {
      item.audio.slice(0, 4).forEach(track => {
        const trackValue = track.url || track.label || '';
        linkRows.push(
          '<div class="idm-link-row">' +
          '<span class="idm-chip is-audio">' + escapeHtml(t('audioLabel')) + '</span>' +
          '<span class="idm-link is-muted">' + escapeHtml(trackValue || t('audioLabel')) + '</span>' +
          (track.url ? '<button class="idm-btn" data-copy="' + escapeHtml(track.url) + '">' + escapeHtml(t('copyLabel')) + '</button>' : '') +
          '</div>'
        );
      });
    }

    const chips = [];
    if (item.images && item.images.length) chips.push('<span class="idm-chip is-image">' + escapeHtml(t('imageLabel')) + ': ' + item.images.length + '</span>');
    if (item.audio && item.audio.length) chips.push('<span class="idm-chip is-audio">' + escapeHtml(t('audioLabel')) + ': ' + item.audio.length + '</span>');
    if (item.links && item.links.some(link => link.kind === 'reel')) chips.push('<span class="idm-chip is-reel">' + escapeHtml(t('reelLabel')) + '</span>');
    if (item.liked) chips.push('<span class="idm-chip is-liked">' + escapeHtml(t('likeBadge')) + ': ' + escapeHtml(item.liked) + '</span>');

    card.innerHTML =
      '<div class="idm-select-corner"><input class="idm-select-item" type="checkbox" data-select="' + escapeHtml(key) + '"' + (state.selectedKeys.has(key) ? ' checked' : '') + '></div>' +
      '<div class="idm-avatar">' + buildAvatar(getSenderLabel(item), item.avatarUrl, item.isSent) + '</div>' +
      '<div class="idm-message-body">' +
      '<div class="idm-message-head">' +
      '<strong>' + escapeHtml(getSenderLabel(item)) + '</strong>' +
      '<span>' + escapeHtml(item.dateText || '') + (item.timestampLabel ? ' - ' + escapeHtml(item.timestampLabel) : '') + '</span>' +
      '</div>' +
      (chips.length ? '<div class="idm-chip-row">' + chips.join('') + '</div>' : '') +
      '<div class="idm-message-text">' + escapeHtml(item.text || item.previewText || t('attachmentOnly')) + '</div>' +
      imagePreview +
      (linkRows.length ? '<div class="idm-links-block">' + linkRows.join('') + '</div>' : '') +
      '</div>';

    fragment.appendChild(card);
  });

  els.timeline.innerHTML = '';
  els.timeline.appendChild(fragment);
}
