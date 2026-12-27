// ---- Taught selectors ----
// Instagram does not serve one markup to everyone, so the user can click a
// message, a name, a date... and the script works out a selector from it.
// Taught selectors win over the automatic search and stay in this browser.
const SELECTOR_STORE = 'ig-dmkeep-selectors';
const SELECTOR_ROLES = ['list', 'message', 'sender', 'date', 'image', 'audio'];
const PLAIN_TAGS = new Set(('a b button canvas center div em figure font footer form h1 h2 h3 h4 h5 h6 header i iframe img input label li main nav ol p ' +
  'path picture pre rect s section small source span strong svg table tbody td title tr u ul').split(' '));
let learned = loadLearnedSelectors();
let messageList = null;
let picker = null;

function isOwnUi(node) {
  return !!(node && node.closest && node.closest('[id^="' + APP_ID + '"]'));
}

function isValidSelector(selector) {
  if (typeof selector !== 'string' || !selector.trim() || selector.length > 600) return false;
  try {
    document.querySelector(selector);
    return true;
  } catch (error) {
    return false;
  }
}

function cleanSelectors(source) {
  const out = {};
  SELECTOR_ROLES.forEach(role => {
    if (source && isValidSelector(source[role])) out[role] = source[role].trim();
  });
  return out;
}

function loadLearnedSelectors() {
  try {
    return cleanSelectors((JSON.parse(localStorage.getItem(SELECTOR_STORE)) || {}).selectors);
  } catch (error) {
    return {};
  }
}

function serializeSelectors() {
  return JSON.stringify({ format: 1, selectors: learned });
}

function setLearnedSelector(role, selector) {
  if (selector) learned[role] = selector;
  else delete learned[role];
  storeLearnedSelectors();
}

function storeLearnedSelectors() {
  try {
    localStorage.setItem(SELECTOR_STORE, serializeSelectors());
  } catch (error) {
    console.warn('IG-DMKeep: selectors could not be saved in this browser.', error);
  }
  renderSelectors();
}

function queryPage(scope, selector) {
  return Array.from(scope.querySelectorAll(selector)).filter(node => !isOwnUi(node));
}

function learnedNodes(role, scope) {
  if (!learned[role]) return [];
  const nodes = queryPage(scope, learned[role]);
  if (scope.matches && scope.matches(learned[role])) nodes.unshift(scope);
  return nodes;
}

function isLearnedPart(node, roles) {
  return roles.some(role => learned[role] && node.closest(learned[role]));
}

// The widest ancestor that still holds only this one message. Names, avatars
// and times usually sit there, next to the bubble.
function messageRow(bubble) {
  let row = bubble;
  while (row.parentElement && row.parentElement !== messageList && row.parentElement !== document.body &&
    row.parentElement.querySelectorAll(bubbleSel).length === 1) {
    row = row.parentElement;
  }
  return row;
}

function readSenderName(node) {
  const link = node.closest('a[href]') || node.querySelector('a[href]');
  const profile = link && (link.getAttribute('href') || '').match(/^\/([a-zA-Z0-9._]+)\/?$/);
  if (profile) return profile[1];
  const image = node.matches('img') ? node : node.querySelector('img');
  const name = safeText(node.textContent) || safeText(node.getAttribute('aria-label')) || safeText(image && image.alt);
  return name.length <= 80 ? name : '';
}

function learnedSender(bubble) {
  if (!learned.sender) return '';
  for (const node of learnedNodes('sender', messageRow(bubble))) {
    const name = readSenderName(node);
    if (name) return name;
  }
  return '';
}

function learnedTime(bubble) {
  if (!learned.date) return '';
  // A date line above the first message of the day shares its row, so only
  // a date inside the bubble or beside it counts as this message's time.
  const box = bubble.getBoundingClientRect();
  const node = learnedNodes('date', messageRow(bubble)).find(item => {
    const rect = item.getBoundingClientRect();
    return bubble.contains(item) || (rect.height && rect.top < box.bottom && rect.bottom > box.top);
  });
  return node ? getTimeElementLabel(node) || safeText(node.textContent) : '';
}

function readImageUrl(node) {
  const image = node.matches('img') ? node : node.querySelector('img');
  if (image) return absoluteUrl(image.currentSrc || image.src || '');
  const background = window.getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  return background ? absoluteUrl(background[1]) : '';
}

function learnedImages(bubble) {
  return learnedNodes('image', messageRow(bubble)).map(node => {
    const url = readImageUrl(node);
    if (url) registerResource(url, 'dom-image', { hint: 'image' });
    const image = node.matches('img') ? node : node.querySelector('img');
    return {
      kind: 'image',
      url,
      alt: safeText(image && image.alt),
      width: image ? image.naturalWidth : 0,
      height: image ? image.naturalHeight : 0
    };
  }).filter(image => image.url);
}

function learnedAudio(bubble) {
  return learnedNodes('audio', messageRow(bubble)).map(node => {
    const media = node.matches('audio, video') ? node : node.querySelector('audio, video');
    const url = media ? absoluteUrl(media.currentSrc || media.src || '') : '';
    if (url) registerResource(url, 'dom-audio', { hint: 'audio' });
    const duration = safeText(node.textContent).match(/\b\d{1,2}:\d{2}\b/);
    return { kind: url ? 'audio' : 'audio-control', url, label: duration ? duration[0] : 'audio' };
  });
}

// Bubbles taught by hand may not mark their text with dir="auto".
function plainBubbleTexts(bubble) {
  const texts = [];
  const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    const text = safeText(walker.currentNode.nodeValue);
    if (!text || isLearnedPart(parent, ['sender', 'date', 'audio'])) continue;
    const control = parent.closest('button, [role="button"], svg, style, script, time');
    if (control && bubble.contains(control) && control !== bubble) continue;
    texts.push(text);
  }
  return texts;
}

function selectorCount(role) {
  if (learned[role]) return queryPage(document, learned[role]).filter(node => node.getBoundingClientRect().height > 0).length;
  const list = findContainer();
  if (role === 'list') return list ? 1 : 0;
  if (role === 'message') return list ? list.querySelectorAll(bubbleSel).length : 0;
  return null;
}
