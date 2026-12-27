async function scanConversation() {
  if (state.scanning) return;
  const shouldRestoreAfterScan = !state.minimized;

  readThreadMeta();
  installResourceHooks();
  state.resources.clear();
  try {
    for (const entry of performance.getEntriesByType('resource')) {
      if (entry && entry.name) registerResource(entry.name, 'performance-reset', { hint: 'performance-reset' });
    }
  } catch (error) {
  }

  const container = findContainer();
  if (!container) {
    setStatus(t('statusNoContainer'), 'error');
    return;
  }

  setScanning(true);
  state.timeline = [];
  state.selectedKeys.clear();
  state.reelMeta.clear();
  state.pendingReelAssignments = [];
  state.finishedAt = '';
  setProgress(0);
  setStatus(t('statusPreparing'), 'info');
  setMinimized(true);
  updateStatsUi();
  renderTimeline();

  try {
    console.log('InstaDM-Scraper v2 by @miabeyefendi');
    console.log(GITHUB_URL);

    setStatus(t('statusTop'), 'info');
    // Set when the result may have gaps, so the end never just says "complete".
    let problem = await scrollToOldest(container) ? '' : 'statusIncompleteTop';
    if (!state.stopRequested) await sleep(3000);
    setProgress(12);
    setStatus(t('statusScanning'), 'info');

    const scan = createScan();
    const handledReelTriggers = new Set();
    const blankRows = new WeakSet();
    let settled = 0;
    let stalled = 0;

    while (!state.stopRequested) {
      if (await waitForRows(container, blankRows) && !problem) problem = 'statusIncompleteBlank';
      const beforeTexts = getVisibleBubbleTexts(container);
      const added = mergeScreen(scan, scrapeScreen(container));

      if (state.scanOptions.includeReels) {
        const reelCaptured = await openVisibleReelAndCapture(container, handledReelTriggers);
        if (reelCaptured) {
          // The next pass over this same screen places the reel beside its message.
          continue;
        }
      }

      setProgress(12 + 85 * scanPosition(container));
      setStatus(t('statusScanning') + ' ' + scan.items.length + ' | +' + added, 'info');

      // A few passes at the bottom, late rows and photos still arrive there.
      if (isAtNewest(container)) {
        if (++settled >= 3) break;
        container.scrollTop = state.scrollReversed ? 0 : container.scrollHeight;
        await sleep(1000);
        continue;
      }
      settled = 0;

      const oldScrollTop = container.scrollTop;
      container.scrollTop = oldScrollTop + Math.max(40, Math.floor(container.clientHeight * 0.5));

      let waited = 0;
      while (waited < 5000 && !state.stopRequested) {
        await sleep(300);
        waited += 300;

        let hasNew = false;
        for (const text of getVisibleBubbleTexts(container)) {
          if (!beforeTexts.has(text)) {
            hasNew = true;
            break;
          }
        }

        if (hasNew || isAtNewest(container)) break;
        if (container.scrollTop === oldScrollTop && waited > 1000) break;
      }
      await sleep(500);

      if (container.scrollTop !== oldScrollTop) stalled = 0;
      else if (++stalled >= 5) {
        problem = 'statusIncompleteStuck';
        break;
      }
    }

    if (state.stopRequested) problem = 'statusStopped';
    resolveSenders(scan.items);
    state.timeline = scan.items;
    refreshTimelineFromResources();

    if (!state.stopRequested) {
      setStatus(t('statusScanning') + ' reels...', 'info');
      await resolveKnownReels();
      renderTimeline();
    }

    state.finishedAt = new Date().toISOString();
    setProgress(100);
    setStatus(t(problem || 'statusDone'), problem ? 'warn' : 'success');
  } catch (error) {
    console.error('InstaDM scan failed:', error);
    setStatus(String(error && error.message ? error.message : error), 'error');
  } finally {
    setScanning(false);
    if (shouldRestoreAfterScan) setMinimized(false);
    else renderSelectors();
  }
}
