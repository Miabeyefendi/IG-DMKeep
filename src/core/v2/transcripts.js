function collectLeafTexts(scope) {
  const out = [];
  scope.querySelectorAll('div, span, p').forEach(node => {
    if (node.closest('#' + APP_ID)) return;
    if (node.children && node.children.length) return;
    const text = safeText(node.textContent);
    if (!text) return;
    out.push(text);
  });
  return uniqBy(out, item => item);
}

function getVisibleTranscriptGroups(container) {
  return Array.from(container.querySelectorAll('[role="group"]')).filter(group => {
    if (group.closest('#' + APP_ID)) return false;
    const rect = group.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return false;
    return isTranscriptTriggerText(group.textContent || '');
  });
}

function getTranscriptButton(group) {
  return Array.from(group.querySelectorAll('button, [role="button"]')).find(node => {
    const label = node.getAttribute('aria-label') || node.textContent || '';
    return isTranscriptTriggerText(label);
  }) || null;
}

function buildTranscriptEntry(group, containerRect, transcriptText) {
  const bubble = group.querySelector(bubbleSel) || group;
  const durationMatch = safeText(group.textContent || '').match(/\b\d{1,2}:\d{2}\b/);
  return {
    direction: getDirectionLabel(detectIsSent(bubble, containerRect)),
    timestamp: extractTimestampNearBubble(bubble),
    duration: durationMatch ? durationMatch[0] : '',
    text: safeText(transcriptText)
  };
}

function buildTranscriptExport(entries) {
  const lines = [
    (state.conversationTitle || t('threadFallback')),
    '',
    t('exportedAtLabel') + ': ' + new Date().toISOString(),
    ''
  ];

  entries.forEach((entry, index) => {
    let line = String(index + 1) + '. ' + entry.direction;
    if (entry.duration) line += ' [' + entry.duration + ']';
    if (entry.timestamp) line += ' [' + entry.timestamp + ']';
    lines.push(line);
    lines.push(entry.text);
    lines.push('');
  });

  return lines.join('\n');
}

async function exportTranscripts() {
  if (state.scanning) return;

  const container = findContainer();
  if (!container) {
    setStatus(t('statusNoContainer'), 'error');
    return;
  }

  readThreadMeta();
  installPopupObserver();

  const shouldRestoreAfterRun = !state.minimized;
  const containerRect = container.getBoundingClientRect();
  const entries = [];
  const seenGroups = new WeakSet();
  const attemptCounts = new WeakMap();

  setScanning(true);
  setMinimized(true);
  setProgress(0);
  setStatus(t('statusTranscript'), 'info');

  try {
    let problem = await scrollToOldest(container) ? '' : 'statusIncompleteTop';
    const viewHeight = container.clientHeight;
    const blankRows = new WeakSet();
    let noChangeCount = 0;

    while (!state.stopRequested) {
      if (await waitForRows(container, blankRows) && !problem) problem = 'statusIncompleteBlank';
      const groups = getVisibleTranscriptGroups(container);
      let processedVisibleGroup = false;

      for (const group of groups) {
        if (seenGroups.has(group)) continue;
        if ((attemptCounts.get(group) || 0) >= 3) continue;

        const button = getTranscriptButton(group);
        if (!button) {
          seenGroups.add(group);
          continue;
        }

        processedVisibleGroup = true;

        const transcriptScope = group.parentElement || group;
        const beforeTexts = collectLeafTexts(transcriptScope);
        button.click();
        await sleep(10000);
        let afterTexts = collectLeafTexts(transcriptScope);
        const beforeSet = new Set(beforeTexts.map(item => safeText(item)));
        let transcriptParts = afterTexts.filter(text => {
          const clean = safeText(text);
          if (!clean) return false;
          if (beforeSet.has(clean)) return false;
          if (isTranscriptTriggerText(clean)) return false;
          if (/^\d{1,2}:\d{2}$/.test(clean)) return false;
          if (/^(play|oynat|pause|duraklat)$/i.test(clean)) return false;
          if (/^https?:\/\//i.test(clean)) return false;
          return clean.length >= 8;
        });

        if (!transcriptParts.length) {
          await sleep(2000);
          afterTexts = collectLeafTexts(transcriptScope);
          transcriptParts = afterTexts.filter(text => {
            const clean = safeText(text);
            if (!clean) return false;
            if (beforeSet.has(clean)) return false;
            if (isTranscriptTriggerText(clean)) return false;
            if (/^\d{1,2}:\d{2}$/.test(clean)) return false;
            if (/^(play|oynat|pause|duraklat)$/i.test(clean)) return false;
            if (/^https?:\/\//i.test(clean)) return false;
            return clean.length >= 8;
          });
        }

        const transcriptText = uniqBy(transcriptParts, item => item).join(' ');
        if (transcriptText) {
          entries.push(buildTranscriptEntry(group, containerRect, transcriptText));
          seenGroups.add(group);
        } else {
          attemptCounts.set(group, (attemptCounts.get(group) || 0) + 1);
        }
        break;
      }

      if (processedVisibleGroup) {
        continue;
      }

      setProgress(10 + 85 * scanPosition(container));

      const oldScrollTop = container.scrollTop;
      container.scrollTop = oldScrollTop + Math.floor(viewHeight * 0.5);
      let waited = 0;
      while (waited < 4000) {
        await sleep(400);
        waited += 400;
        if (container.scrollTop !== oldScrollTop) break;
      }

      if (container.scrollTop === oldScrollTop) {
        noChangeCount++;
        if (noChangeCount >= 6) {
          if (!isAtNewest(container)) problem = 'statusIncompleteStuck';
          break;
        }
      } else {
        noChangeCount = 0;
      }
    }
    if (state.stopRequested) problem = 'statusStopped';

    if (!entries.length) {
      setStatus(t('statusTranscriptNone'), 'warn');
      return;
    }

    const blob = new Blob([buildTranscriptExport(entries)], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, sanitizeFileName(state.conversationTitle || t('threadFallback')) + '-transcripts-' + nowStamp() + '.txt');
    setProgress(100);
    setStatus(t('statusTranscriptDone') + (problem ? ' ' + t(problem) : ''), problem ? 'warn' : 'success');
  } catch (error) {
    console.error('InstaDM transcript export failed:', error);
    setStatus(String(error && error.message ? error.message : error), 'error');
  } finally {
    setScanning(false);
    if (shouldRestoreAfterRun) setMinimized(false);
  }
}
