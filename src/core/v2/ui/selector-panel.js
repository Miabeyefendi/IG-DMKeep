function renderSelectors() {
  if (!els.selectorRows) return;
  els.selectorTitle.textContent = t('selectorTitle');
  els.selectorNote.textContent = t('selectorNote');
  els.selectorCopy.textContent = t('selectorCopy');
  els.selectorPaste.textContent = t('selectorPaste');
  els.selectorCopy.disabled = !Object.keys(learned).length;
  els.selectorRows.innerHTML = SELECTOR_ROLES.map(role => {
    const count = selectorCount(role);
    const name = escapeHtml(t('role_' + role));
    return '<div class="idm-sel-row" data-role="' + role + '">' +
      ICONS[{ message: 'chat' }[role] || role] +
      '<span class="idm-sel-name">' + name + '</span>' +
      '<span class="idm-sel-count' + (count === 0 ? ' is-missing' : '') + '">' + escapeHtml(count === null ? t('selectorAuto') : String(count)) + '</span>' +
      '<button class="idm-btn idm-sel-pick"' + (state.scanning ? ' disabled' : '') + '>' + escapeHtml(t('selectorPick')) + '</button>' +
      (learned[role]
        ? '<input class="idm-input idm-sel-input" type="text" spellcheck="false" aria-label="' + name + '" value="' + escapeHtml(learned[role]) + '">' +
          '<button class="idm-btn is-danger idm-sel-clear">' + escapeHtml(t('selectorClear')) + '</button>'
        : '') +
      '</div>';
  }).join('');
}

function importSelectors() {
  const text = window.prompt(t('selectorPastePrompt'));
  if (!text) return;
  let incoming = {};
  try {
    incoming = cleanSelectors(JSON.parse(text).selectors);
  } catch (error) {
  }
  if (!Object.keys(incoming).length) {
    setStatus(t('selectorPasteBad'), 'error');
    return;
  }
  Object.assign(learned, incoming);
  storeLearnedSelectors();
  setStatus(t('selectorPasteDone'), 'success');
}

function bindSelectorPanel() {
  els.selectorRows.addEventListener('click', event => {
    const row = event.target.closest('.idm-sel-row');
    if (!row) return;
    if (event.target.closest('.idm-sel-pick')) startPicking(row.dataset.role);
    else if (event.target.closest('.idm-sel-clear')) setLearnedSelector(row.dataset.role, '');
  });
  els.selectorRows.addEventListener('change', event => {
    const role = event.target.closest('.idm-sel-row').dataset.role;
    const value = event.target.value.trim();
    if (value && !isValidSelector(value)) {
      setStatus(t('selectorBad') + ' ' + value, 'error');
      renderSelectors();
      return;
    }
    setLearnedSelector(role, value);
  });
  els.selectorCopy.addEventListener('click', async () => {
    if (!await copyText(serializeSelectors())) return;
    els.selectorCopy.textContent = t('copyDone');
    setTimeout(renderSelectors, 1200);
  });
  els.selectorPaste.addEventListener('click', importSelectors);
}
