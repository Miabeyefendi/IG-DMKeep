function serializeTimeline() {
  return state.timeline.map(item => {
    const base = Object.assign({}, item);
    if (base.top != null) delete base.top;
    return base;
  });
}

function buildExportPayload(items) {
  const exportItems = items || state.timeline;
  return {
    version: VERSION,
    exportedAt: new Date().toISOString(),
    threadUrl: state.threadUrl,
    conversationTitle: state.conversationTitle,
    headerAvatar: state.headerAvatar,
    stats: state.stats,
    options: state.scanOptions,
    timeline: exportItems.map(item => {
      const base = Object.assign({}, item);
      if (base.top != null) delete base.top;
      if (base.type === 'message') {
        base.sender = getSenderLabel(base);
        if (!base.text) base.previewText = t('attachmentOnly');
      }
      return base;
    }),
    reels: Array.from(state.reelMeta.values()),
    resources: Array.from(state.resources.values()).map(resource => ({
      key: resource.key,
      kind: resource.kind,
      url: resource.url,
      source: resource.source,
      hint: resource.hint,
      mime: resource.mime,
      fileName: resource.fileName,
      hasBlob: !!resource.blob
    }))
  };
}

function buildTextExport(items, options) {
  const exportItems = items || state.timeline;
  const includeLinks = !options || options.includeLinks !== false;
  const lines = [];
  let lastDate = '';

  for (const item of exportItems) {
    if (item.type === 'date') {
      lastDate = item.text;
      lines.push('---');
      lines.push(t('exportDateLabel') + ': ' + item.text);
      continue;
    }

    if (item.type === 'media') {
      const label = item.mediaType === 'reel'
        ? t('reelLabel')
        : item.mediaType === 'audio'
            ? t('audioLabel')
            : t('imageLabel');
      lines.push(t('standaloneMedia') + ': [' + label + '] ' + (item.url || ''));
      continue;
    }

    if (item.type !== 'message') continue;

    if (item.dateText && item.dateText !== lastDate) {
      lastDate = item.dateText;
      lines.push('---');
      lines.push(t('exportDateLabel') + ': ' + item.dateText);
    }

    const senderLabel = getSenderLabel(item);
    let line = senderLabel + ': ' + (item.text || t('attachmentOnly'));
    if (item.timestampLabel) line += ' [' + item.timestampLabel + ']';
    if (item.liked) line += ' [' + t('likeBadge') + ': ' + item.liked + ']';
    lines.push(line);

    if (includeLinks && state.scanOptions.includeImages) {
      (item.images || []).forEach((image, index) => {
        lines.push('  [' + t('exportImageLabel') + ' ' + (index + 1) + '] ' + image.url);
      });
    }

    if (includeLinks && state.scanOptions.includeAudio) {
      (item.audio || []).forEach((audio, index) => {
        if (audio.url) lines.push('  [' + t('exportAudioLabel') + ' ' + (index + 1) + '] ' + audio.url);
      });
    }

    if (includeLinks && state.scanOptions.includeReels) {
      (item.links || []).forEach(link => {
        if (link.kind === 'reel') {
          lines.push('  [Reel] ' + link.url);
          const meta = state.reelMeta.get(link.url);
          if (meta && meta.videoUrl) lines.push('  [' + t('exportReelVideoLabel') + '] ' + meta.videoUrl);
        }
      });
    }
  }

  lines.push('');
  lines.push(t('generatedByLabel') + ' - ' + GITHUB_URL);
  return lines.join('\n');
}

function buildMarkdownExport(items) {
  const exportItems = items || state.timeline;
  const lines = ['# ' + (state.conversationTitle || t('threadFallback')), '', '- ' + t('exportedAtLabel') + ': ' + new Date().toISOString(), '- ' + t('exportThreadLabel') + ': ' + state.threadUrl, ''];
  let lastDate = '';

  for (const item of exportItems) {
    if (item.type === 'date') {
      lastDate = item.text;
      lines.push('## ' + item.text, '');
      continue;
    }

    if (item.type === 'media') {
      const label = item.mediaType === 'reel'
        ? t('reelLabel')
        : item.mediaType === 'audio'
            ? t('audioLabel')
            : t('imageLabel');
      lines.push('- **' + t('standaloneMedia') + '** [' + label + '](' + (item.url || '#') + ')');
      continue;
    }

    if (item.type !== 'message') continue;

    if (item.dateText && item.dateText !== lastDate) {
      lastDate = item.dateText;
      lines.push('## ' + item.dateText, '');
    }

    const direction = getSenderLabel(item);
    lines.push('- **' + direction + '** ' + (item.text || t('attachmentOnly')));
    if (item.timestampLabel) lines.push('  - ' + t('exportTimeLabel') + ': ' + item.timestampLabel);
    if (item.liked) lines.push('  - ' + t('likeBadge') + ': ' + item.liked);
    (item.images || []).forEach(image => lines.push('  - ' + t('exportImageLabel') + ': ' + image.url));
    (item.audio || []).forEach(audio => { if (audio.url) lines.push('  - ' + t('exportAudioLabel') + ': ' + audio.url); });
    (item.links || []).forEach(link => {
      if (link.kind === 'reel') {
        lines.push('  - ' + t('reelLabel') + ': ' + link.url);
        const meta = state.reelMeta.get(link.url);
        if (meta && meta.videoUrl) lines.push('  - ' + t('exportReelVideoLabel') + ': ' + meta.videoUrl);
      } else {
        lines.push('  - ' + t('exportLinkLabel') + ': ' + link.url);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

async function exportJson() {
  const items = getExportItems();
  if (!items.length) {
    setStatus(t('statusNoData'), 'warn');
    return;
  }

  const blob = new Blob([JSON.stringify(buildExportPayload(items), null, 2)], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, sanitizeFileName(state.conversationTitle || t('threadFallback')) + '-' + nowStamp() + '.json');
}

async function exportTxt() {
  const items = getExportItems();
  if (!items.length) {
    setStatus(t('statusNoData'), 'warn');
    return;
  }

  const includeLinks = window.confirm(t('txtPrompt'));
  const blob = new Blob([buildTextExport(items, { includeLinks })], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, sanitizeFileName(state.conversationTitle || t('threadFallback')) + '-' + nowStamp() + '.txt');
}

async function exportMd() {
  const items = getExportItems();
  if (!items.length) {
    setStatus(t('statusNoData'), 'warn');
    return;
  }

  const blob = new Blob([buildMarkdownExport(items)], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, sanitizeFileName(state.conversationTitle || t('threadFallback')) + '-' + nowStamp() + '.md');
}

async function exportZip() {
  const items = getExportItems();
  if (!items.length) {
    setStatus(t('statusNoData'), 'warn');
    return;
  }

  setStatus(t('statusZip'), 'info');
  const baseName = sanitizeFileName(state.conversationTitle || 'instagram-dm');
  const payload = buildExportPayload(items);
  const imageUrls = state.scanOptions.includeImages ? getImageUrlsFromItems(items) : [];
  const audioResources = state.scanOptions.includeAudio ? getAudioResourcesFromItems(items) : [];
  const reelUrls = state.scanOptions.includeReels ? getReelUrlsFromItems(items) : [];
  const zipEntries = [
    { name: 'conversation.json', data: textToBytes(JSON.stringify(payload, null, 2)) },
    { name: 'conversation.txt', data: textToBytes(buildTextExport(items, { includeLinks: true })) },
    { name: 'conversation.md', data: textToBytes(buildMarkdownExport(items)) },
    {
      name: 'links/reels.txt',
      data: textToBytes(reelUrls.map(url => {
        const meta = state.reelMeta.get(url);
        return meta && meta.videoUrl ? url + '\n' + meta.videoUrl : url;
      }).join('\n\n'))
    }
  ];

  if (state.scanOptions.includeBinaryMedia) {
    const binaryTargets = [];

    imageUrls.forEach(url => {
      binaryTargets.push({
        folder: 'media/images',
        resource: { url, mime: '', key: url, kind: 'image' }
      });
    });

    audioResources.forEach(item => {
      binaryTargets.push({
        folder: 'media/audio',
        resource: item
      });
    });

    reelUrls.forEach(url => {
      const meta = state.reelMeta.get(url);
      if (meta && meta.videoUrl) {
        binaryTargets.push({
          folder: 'media/reels',
          resource: { url: meta.videoUrl, mime: 'video/mp4', key: meta.videoUrl, kind: 'reel' }
        });
      }
    });

    for (let i = 0; i < binaryTargets.length; i++) {
      const target = binaryTargets[i];
      const progress = 35 + Math.round((i / Math.max(binaryTargets.length, 1)) * 60);
      setProgress(progress);
      setStatus(t('statusZipFetch') + ' (' + (i + 1) + '/' + binaryTargets.length + ')', 'info');

      try {
        const bytes = await resourceToBytes(target.resource);
        if (!bytes) continue;
        const mime = target.resource.mime || '';
        const fallbackExt = target.resource.kind === 'audio' ? '.m4a' : (target.resource.kind === 'reel' || target.resource.kind === 'video' ? '.mp4' : '.jpg');
        const ext = getExtFromMime(mime) || getExtFromUrl(target.resource.url, fallbackExt) || '';
        const filename = sanitizeFileName(target.resource.kind + '-' + String(i + 1).padStart(3, '0')) + ext;
        zipEntries.push({ name: target.folder + '/' + filename, data: bytes });
      } catch (error) {
        console.warn('Skipped ZIP binary:', target.resource.url, error);
      }
    }
  }

  const blob = buildStoredZip(zipEntries);
  downloadBlob(blob, baseName + '-' + nowStamp() + '.zip');
  setProgress(100);
  setStatus(t('statusZipReady'), 'success');
}
