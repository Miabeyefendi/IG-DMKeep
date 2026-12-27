function pickTarget(role, event) {
  const stack = document.elementsFromPoint(event.clientX, event.clientY).filter(node => !isOwnUi(node));
  if (role === 'image') {
    const image = stack.find(node => node.localName === 'img');
    if (image) return image;
  }
  return event.target.nodeType === 1 && !isOwnUi(event.target) ? event.target : stack[0];
}

function startPicking(role) {
  if (state.scanning || picker) return;
  const layer = document.createElement('div');
  layer.id = APP_ID + '-picker';
  layer.innerHTML =
    '<div class="idm-pick-boxes"></div>' +
    '<div class="idm-pick-bar" role="dialog" aria-live="polite">' +
    '<div class="idm-pick-text"></div>' +
    '<code class="idm-pick-code"></code>' +
    '<div class="idm-pick-actions">' +
    '<button class="idm-pick-accept">' + escapeHtml(t('pickAccept')) + '</button>' +
    '<button class="idm-pick-next">' + escapeHtml(t('pickNext')) + '</button>' +
    '<button class="idm-pick-cancel">' + escapeHtml(t('pickCancel')) + '</button>' +
    '</div></div>';
  document.body.appendChild(layer);
  els.root.style.display = 'none';

  picker = { role, layer, examples: [], options: [], index: 0, hover: null, failed: false, frame: 0 };
  PICK_EVENTS.forEach(type => window.addEventListener(type, onPickEvent, true));
  window.addEventListener('keydown', onPickKey, true);
  layer.querySelector('.idm-pick-accept').addEventListener('click', () => {
    const option = picker.options[picker.index];
    stopPicking();
    if (option) setLearnedSelector(role, option.selector);
  });
  layer.querySelector('.idm-pick-next').addEventListener('click', () => {
    picker.index = (picker.index + 1) % picker.options.length;
    renderPickBar();
  });
  layer.querySelector('.idm-pick-cancel').addEventListener('click', stopPicking);
  renderPickBar();
  drawPickBoxes();
}

function stopPicking() {
  if (!picker) return;
  PICK_EVENTS.forEach(type => window.removeEventListener(type, onPickEvent, true));
  window.removeEventListener('keydown', onPickKey, true);
  cancelAnimationFrame(picker.frame);
  picker.layer.remove();
  picker = null;
  els.root.style.display = '';
  renderSelectors();
}

const PICK_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'mousemove'];

function onPickEvent(event) {
  if (isOwnUi(event.target)) return;
  if (event.type === 'mousemove') {
    picker.hover = pickTarget(picker.role, event);
    return;
  }
  // Nothing the user clicks while picking may open a photo or a profile.
  // Touch is only hidden from the page: cancelling it would cancel the click.
  if (!event.type.startsWith('touch')) event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type !== 'click') return;

  const target = pickTarget(picker.role, event);
  if (!target) return;
  let examples = picker.examples.concat(target);
  let options = suggestSelectors(picker.role, examples);
  if (!options.length && picker.examples.length) {
    examples = [target];
    options = suggestSelectors(picker.role, examples);
  }
  picker.failed = !options.length;
  picker.examples = options.length ? examples : [];
  picker.options = options;
  picker.index = 0;
  renderPickBar();
}

function onPickKey(event) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  stopPicking();
}

function renderPickBar() {
  const option = picker.options[picker.index];
  const text = picker.layer.querySelector('.idm-pick-text');
  const count = option ? '<strong class="idm-pick-count">' + option.nodes.length + '</strong> ' : '';
  const message = option
    ? t(picker.role === 'list' ? 'pickReviewList' : 'pickReview')
    : (picker.failed ? t('pickFailed') + ' ' : '') + t('pickHint_' + picker.role);
  text.innerHTML = count + escapeHtml(message);
  picker.layer.querySelector('.idm-pick-code').textContent = option ? option.selector : '';
  picker.layer.querySelector('.idm-pick-accept').hidden = !option;
  picker.layer.querySelector('.idm-pick-next').hidden = picker.options.length < 2;
}

// Boxes are drawn in our own layer, the page's elements are not touched.
function drawPickBoxes() {
  if (!picker) return;
  const option = picker.options[picker.index];
  const nodes = option ? option.nodes : (picker.hover ? [picker.hover] : []);
  const holder = picker.layer.querySelector('.idm-pick-boxes');
  const visible = nodes.map(node => node.getBoundingClientRect())
    .filter(rect => rect.width && rect.height && rect.bottom > 0 && rect.top < window.innerHeight);
  while (holder.children.length < visible.length) holder.appendChild(document.createElement('div'));
  while (holder.children.length > visible.length) holder.lastChild.remove();
  visible.forEach((rect, index) => {
    const box = holder.children[index];
    box.className = option ? 'is-match' : '';
    box.style.cssText = 'left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px';
  });
  picker.frame = requestAnimationFrame(drawPickBoxes);
}
