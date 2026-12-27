function createStatBlock(labelKey, className) {
  const stat = document.createElement('div');
  stat.className = 'idm-stat';

  const label = document.createElement('span');
  label.className = 'idm-stat-label';
  label.textContent = t(labelKey);
  stat.appendChild(label);

  const value = document.createElement('strong');
  value.className = 'idm-stat-value';
  value.textContent = '0';
  stat.appendChild(value);

  els[className + 'Label'] = label;
  els[className] = value;

  return stat;
}

function buildUi() {
  loadFonts();
  const style = document.createElement('style');
  style.id = APP_ID + '-style';
  style.textContent = PANEL_CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = APP_ID;
  root.innerHTML = PANEL_HTML;

  document.body.appendChild(root);

  els.root = root;
  els.navButtons = Array.from(root.querySelectorAll('.idm-rail button'));
  els.views = Array.from(root.querySelectorAll('.idm-view'));
  els.appTitle = root.querySelector('h1');
  els.langTitle = root.querySelector('.idm-lang-title');
  els.aboutTitle = root.querySelector('.idm-about-title');
  els.aboutText = root.querySelector('.idm-about-text');
  els.devLink = root.querySelector('.idm-dev-link');
  els.githubLink = root.querySelector('.idm-gh-link');
  els.statusBadge = root.querySelector('.idm-status-badge');
  els.statusText = root.querySelector('.idm-status-text');
  els.progressBar = root.querySelector('.idm-progress > div');
  els.scanBtn = root.querySelector('.idm-scan-btn');
  els.filterSelect = root.querySelector('.idm-filter-select');
  els.searchInput = root.querySelector('.idm-search-input');
  els.selectorTitle = root.querySelector('.idm-sel-title');
  els.selectorRows = root.querySelector('.idm-sel-rows');
  els.selectorCopy = root.querySelector('.idm-sel-copy');
  els.selectorPaste = root.querySelector('.idm-sel-paste');
  els.selectorNote = root.querySelector('.idm-sel-note');
  bindSelectorPanel();
  els.optionsTitle = root.querySelector('.idm-options-title');
  els.exportTitle = root.querySelector('.idm-export-title');
  els.contentTitle = root.querySelector('.idm-content-title');
  els.threadLabel = root.querySelector('.idm-thread-label');
  els.threadName = root.querySelector('.idm-thread-name');
  els.timeline = root.querySelector('.idm-timeline');
  els.exportJson = root.querySelector('.idm-export-json');
  els.exportTxt = root.querySelector('.idm-export-txt');
  els.exportMd = root.querySelector('.idm-export-md');
  els.exportZip = root.querySelector('.idm-export-zip');
  els.exportTranscript = root.querySelector('.idm-export-transcript');
  els.optImages = root.querySelector('.idm-opt-images');
  els.optAudio = root.querySelector('.idm-opt-audio');
  els.optReels = root.querySelector('.idm-opt-reels');
  els.optBinary = root.querySelector('.idm-opt-binary');
  els.optImagesText = root.querySelector('.idm-opt-images-text');
  els.optAudioText = root.querySelector('.idm-opt-audio-text');
  els.optReelsText = root.querySelector('.idm-opt-reels-text');
  els.optBinaryText = root.querySelector('.idm-opt-binary-text');
  els.liveCapture = root.querySelector('.idm-live-capture');
  els.betaNote = root.querySelector('.idm-beta-note');
  els.stopBtn = root.querySelector('[data-action="stop"]');
  els.minimizeBtn = root.querySelector('[data-action="minimize"]');
  els.closeBtn = root.querySelector('[data-action="close"]');
  els.listCount = root.querySelector('.idm-list-count');
  els.selectAll = root.querySelector('.idm-select-all-input');
  els.selectAllText = root.querySelector('.idm-select-all-text');

  const statsGrid = root.querySelector('.idm-stats-grid');
  statsGrid.appendChild(createStatBlock('statMessages', 'statMessages'));
  statsGrid.appendChild(createStatBlock('statSent', 'statSent'));
  statsGrid.appendChild(createStatBlock('statReceived', 'statReceived'));
  statsGrid.appendChild(createStatBlock('statAudio', 'statAudio'));
  statsGrid.appendChild(createStatBlock('statReels', 'statReels'));
  statsGrid.appendChild(createStatBlock('selectedStat', 'statSelected'));

  root.querySelectorAll('.idm-lang-btn').forEach(button => {
    button.addEventListener('click', () => {
      state.lang = button.dataset.lang || 'en';
      root.querySelectorAll('.idm-lang-btn').forEach(node => node.setAttribute('aria-pressed', String(node === button)));
      updateTranslations();
    });
    button.setAttribute('aria-pressed', String(button.dataset.lang === state.lang));
  });

  els.navButtons.forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  els.scanBtn.addEventListener('click', scanConversation);
  els.exportJson.addEventListener('click', exportJson);
  els.exportTxt.addEventListener('click', exportTxt);
  els.exportMd.addEventListener('click', exportMd);
  els.exportZip.addEventListener('click', exportZip);
  els.exportTranscript.addEventListener('click', exportTranscripts);

  els.filterSelect.addEventListener('change', event => {
    state.filter = event.target.value;
    renderTimeline();
  });

  els.searchInput.addEventListener('input', event => {
    state.search = event.target.value || '';
    renderTimeline();
  });

  els.optImages.addEventListener('change', event => {
    state.scanOptions.includeImages = !!event.target.checked;
  });
  els.optAudio.addEventListener('change', event => {
    state.scanOptions.includeAudio = !!event.target.checked;
  });
  els.optReels.addEventListener('change', event => {
    state.scanOptions.includeReels = !!event.target.checked;
  });
  els.optBinary.addEventListener('change', event => {
    state.scanOptions.includeBinaryMedia = !!event.target.checked;
  });
  els.selectAll.addEventListener('change', event => {
    const visible = getSelectableFilteredTimeline();
    visible.forEach(item => {
      const key = buildTimelineKey(item);
      if (event.target.checked) state.selectedKeys.add(key);
      else state.selectedKeys.delete(key);
    });
    renderTimeline();
    if (els.statSelected) els.statSelected.textContent = String(state.selectedKeys.size);
  });

  els.root.addEventListener('click', async event => {
    const copyButton = event.target.closest('[data-copy]');
    if (copyButton) {
      const ok = await copyText(copyButton.getAttribute('data-copy') || '');
      if (ok) {
        const oldText = copyButton.textContent;
        copyButton.textContent = t('copyDone');
        setTimeout(() => {
          copyButton.textContent = oldText || t('copyLabel');
        }, 1200);
      }
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;

    const action = actionButton.getAttribute('data-action');
    if (action === 'close') {
      stopPicking();
      state.stopRequested = true;
      if (state.resourceObserver) {
        try {
          state.resourceObserver.disconnect();
        } catch (error) {
        }
      }
      if (state.dialogObserver) {
        try {
          state.dialogObserver.disconnect();
        } catch (error) {
        }
      }
      if (state.dialogCaptureTimer) {
        clearTimeout(state.dialogCaptureTimer);
        state.dialogCaptureTimer = null;
      }
      if (state.originalFetch) window.fetch = state.originalFetch;
      if (state.originalXhrOpen) XMLHttpRequest.prototype.open = state.originalXhrOpen;
      if (state.originalXhrSend) XMLHttpRequest.prototype.send = state.originalXhrSend;
      if (state.originalCreateObjectURL) URL.createObjectURL = state.originalCreateObjectURL;
      const styleNode = document.getElementById(APP_ID + '-style');
      if (styleNode) styleNode.remove();
      unloadFonts();
      root.remove();
    } else if (action === 'stop') {
      state.stopRequested = true;
      actionButton.disabled = true;
    } else if (action === 'minimize') {
      setMinimized(!state.minimized);
      updateTranslations();
    }
  });

  els.root.addEventListener('change', event => {
    const checkbox = event.target.closest('.idm-select-item');
    if (!checkbox) return;
    const key = checkbox.getAttribute('data-select');
    if (!key) return;
    if (checkbox.checked) state.selectedKeys.add(key);
    else state.selectedKeys.delete(key);
    if (els.statSelected) els.statSelected.textContent = String(state.selectedKeys.size);
    renderTimeline();
  });

  setView('chat');
  updateTranslations();
  updateStatsUi();
  setStatus(t('statusIdle'), 'idle');
  renderTimeline();
}
