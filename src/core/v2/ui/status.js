function setStatus(text, tone) {
  state.statusText = text;
  state.statusTone = tone || 'info';
  if (els.statusText) els.statusText.textContent = text;
  if (els.statusBadge) els.statusBadge.dataset.tone = state.statusTone;
}

// The label of a button that also has an icon.
function setLabel(button, text) {
  button.querySelector('span').textContent = text;
}

function setView(name) {
  els.views.forEach(view => { view.hidden = view.dataset.view !== name; });
  els.navButtons.forEach(button => {
    if (button.dataset.view === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (name === 'selectors') renderSelectors();
}

function setScanning(active) {
  state.scanning = active;
  state.stopRequested = false;
  els.scanBtn.disabled = active;
  els.scanBtn.hidden = active;
  els.progressBar.parentNode.hidden = !active;
  setLabel(els.scanBtn, t(state.timeline.length ? 'rescanBtn' : 'scanBtn'));
  els.stopBtn.hidden = !active;
  els.stopBtn.disabled = false;
}

function setProgress(value) {
  state.progress = clamp(Math.round(value || 0), 0, 100);
  if (els.progressBar) els.progressBar.style.width = state.progress + '%';
}

function updateStatsUi() {
  if (!els.statMessages) return;
  els.statMessages.textContent = String(state.stats.messages);
  els.statSent.textContent = String(state.stats.sent);
  els.statReceived.textContent = String(state.stats.received);
  els.statAudio.textContent = String(state.stats.audio);
  els.statReels.textContent = String(state.stats.reels);
  if (els.statSelected) els.statSelected.textContent = String(state.selectedKeys.size);
  if (els.threadName) els.threadName.textContent = state.conversationTitle || t('threadFallback');
}

function updateTranslations() {
  if (!els.appTitle) return;

  els.root.lang = state.lang;
  els.appTitle.textContent = t('appTitle');
  els.navButtons.forEach(button => setLabel(button, t({ chat: 'navChat', selectors: 'selectorTitle', export: 'exportTitle', settings: 'navSettings' }[button.dataset.view])));
  els.langTitle.textContent = t('langTitle');
  els.aboutTitle.textContent = t('aboutTitle') + ' ' + VERSION;
  els.aboutText.textContent = t('appDesc');
  setLabel(els.stopBtn, t('stopBtn'));
  els.closeBtn.textContent = t('closeLabel');
  setLabel(els.scanBtn, t(state.timeline.length ? 'rescanBtn' : 'scanBtn'));
  els.filterSelect.setAttribute('aria-label', t('filterLabel'));
  els.searchInput.setAttribute('aria-label', t('searchLabel'));
  els.searchInput.placeholder = t('searchPlaceholder');
  els.exportTitle.textContent = t('exportTitle');
  els.contentTitle.textContent = t('contentTitle');
  els.devLink.textContent = t('creatorLabel');
  els.githubLink.textContent = t('githubLabel');
  els.liveCapture.textContent = t('liveCapture');
  els.betaNote.textContent = t('betaNote');
  els.optionsTitle.textContent = t('optionsTitle');
  els.threadLabel.textContent = t('threadLabel');

  els.filterSelect.options[0].textContent = t('filterAll');
  els.filterSelect.options[1].textContent = t('filterMessages');
  els.filterSelect.options[2].textContent = t('filterImages');
  els.filterSelect.options[3].textContent = t('filterAudio');
  els.filterSelect.options[4].textContent = t('filterReels');
  els.statMessagesLabel.textContent = t('statMessages');
  els.statSentLabel.textContent = t('statSent');
  els.statReceivedLabel.textContent = t('statReceived');
  els.statAudioLabel.textContent = t('statAudio');
  els.statReelsLabel.textContent = t('statReels');
  els.statSelectedLabel.textContent = t('selectedStat');

  setLabel(els.exportJson, t('exportJson'));
  setLabel(els.exportTxt, t('exportTxt'));
  setLabel(els.exportMd, t('exportMd'));
  setLabel(els.exportZip, t('exportZip'));
  setLabel(els.exportTranscript, t('exportTranscript'));
  els.optImagesText.textContent = t('optImages');
  els.optAudioText.textContent = t('optAudio');
  els.optReelsText.textContent = t('optReels');
  els.optBinaryText.textContent = t('optBinary');
  els.optImages.checked = !!state.scanOptions.includeImages;
  els.optAudio.checked = !!state.scanOptions.includeAudio;
  els.optReels.checked = !!state.scanOptions.includeReels;
  els.optBinary.checked = !!state.scanOptions.includeBinaryMedia;
  els.minimizeBtn.textContent = state.minimized ? t('restoreLabel') : t('minimizeLabel');

  if (!state.statusText) setStatus(t('statusIdle'), 'idle');
  renderTimeline();
  updateStatsUi();
  renderSelectors();
}

function setMinimized(minimized) {
  state.minimized = !!minimized;
  if (els.root) els.root.classList.toggle('is-minimized', state.minimized);
  if (els.minimizeBtn) els.minimizeBtn.textContent = state.minimized ? t('restoreLabel') : t('minimizeLabel');
  if (!state.minimized) renderSelectors();
}
