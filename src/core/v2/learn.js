function isScroller(node) {
  const overflow = window.getComputedStyle(node).overflowY;
  return node.clientHeight > 100 && (overflow === 'auto' || overflow === 'scroll');
}

function scrollerOf(node) {
  let overflowing = null;
  for (let el = node; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (isScroller(el)) return el;
    if (!overflowing && el.clientHeight > 100 && el.scrollHeight > el.clientHeight + 200) overflowing = el;
  }
  return overflowing;
}

// What can be said about one element, with how much to trust it. Names and
// attributes outlive class names, which Instagram regenerates.
function describeElement(el, role) {
  const out = [];
  const add = (selector, weight) => out.push({ selector, weight });
  const quote = value => '"' + CSS.escape(value).replace(/\\([^0-9a-f"\\])/gi, '$1') + '"';
  const tag = CSS.escape(el.localName);

  if (!PLAIN_TAGS.has(el.localName)) add(tag, 6);
  if (el.localName === 'img' && role === 'image') add('img', 2);
  if (el.localName === 'a' && role === 'sender' && /^\/[\w.]+\/?$/.test(el.getAttribute('href') || '')) add('a[href^="/"]', 2);

  Array.from(el.attributes).forEach(attribute => {
    if (!/^(role|aria-roledescription|itemprop|data-.+)$/.test(attribute.name)) return;
    const value = attribute.value;
    const name = CSS.escape(attribute.name);
    if (attribute.name.startsWith('data-')) add('[' + name + ']', 3);
    if (!value || value.length > 40 || /\d{4}/.test(value) || /[\\\n]/.test(value)) return;
    const weak = attribute.name === 'role' && /^(none|button|img|link)$/.test(value);
    add('[' + name + '=' + quote(value) + ']', attribute.name === 'aria-roledescription' ? 6 : weak ? 1 : 4);
  });

  // "Open the profile page of NAME": the part around the name is what repeats.
  const words = safeText(el.getAttribute('aria-label')).split(' ');
  if (role !== 'message' && role !== 'list' && words.length >= 3 && !/["\\]/.test(words.join(''))) {
    add(tag + '[aria-label^="' + words.slice(0, -1).join(' ') + '"]', 4);
    add(tag + '[aria-label$="' + words.slice(1).join(' ') + '"]', 4);
    add(tag + '[aria-label="' + words.join(' ') + '"]', 3);
  }

  const classes = Array.from(el.classList).slice(0, 60).map(name => '.' + CSS.escape(name));
  if (classes.length > 1) add(tag + classes.join(''), 1.5);
  classes.forEach(name => add(name, 1));
  return out.filter(item => item.selector.length <= 600);
}

// A path to exactly one element, for the message list.
function uniquePath(el) {
  const steps = [];
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    const own = describeElement(node, 'list')
      .filter(item => queryPage(document, item.selector).length === 1)
      .sort((a, b) => b.weight - a.weight)[0];
    if (own) return [own.selector].concat(steps).join(' > ');
    steps.unshift(CSS.escape(node.localName) + ':nth-child(' + (Array.from(node.parentElement.children).indexOf(node) + 1) + ')');
  }
  return ['body'].concat(steps).join(' > ');
}

function share(nodes, test) {
  return nodes.filter(test).length / nodes.length;
}

function rowCount(nodes) {
  return new Set(nodes.map(node => Math.round(node.getBoundingClientRect().top))).size;
}

function holdsMessage(node) {
  return !!learned.message && !!node.querySelector(learned.message);
}

// Returns a score, or null when the matches cannot be what the user meant.
function scoreCandidate(role, candidate, listWidth) {
  const nodes = candidate.nodes;
  const wide = node => node.getBoundingClientRect().width >= listWidth * 0.95;
  let score = candidate.weight * 10;

  if (role === 'message') {
    if (nodes.length > rowCount(nodes) * 1.2) return null;
    if (share(nodes, node => safeText(node.textContent) || node.matches('img, video') || node.querySelector('img, video, audio, canvas')) < 0.8) return null;
    if (share(nodes, wide) > 0.9) score -= 15;
    return score - candidate.level * 0.5;
  }

  if (nodes.some(holdsMessage)) return null;
  // A selector that catches the messages themselves says nothing about a part.
  const messages = learned.message ? document.querySelectorAll(learned.message).length : 0;
  if (messages > 1 && nodes.length > messages / 2 && nodes.every(node => node.matches(learned.message))) return null;
  score -= candidate.level * 6;
  if (role === 'sender') {
    if (share(nodes, readSenderName) < 0.9) return null;
  } else if (role === 'date') {
    if (share(nodes, node => { const text = safeText(node.textContent); return text && text.length < 60; }) < 0.9) return null;
    score += 10 * share(nodes, node => /\d/.test(node.textContent));
    if (messages && nodes.length > messages) score -= 20;
  } else if (role === 'image') {
    if (share(nodes, node => node.getBoundingClientRect().width >= 60 && readImageUrl(node)) < 0.9) return null;
  } else if (role === 'audio' && messages) {
    // Text bubbles share roles with voice bubbles, so the rarer match is the better guess.
    score -= 40 * Math.min(1, nodes.length / messages);
  }
  return score;
}

function suggestSelectors(role, examples) {
  const first = examples[0];
  if (role === 'list') {
    const scroller = scrollerOf(first);
    return scroller ? [{ selector: uniquePath(scroller), nodes: [scroller] }] : [];
  }

  const list = findContainer();
  const scope = (list && list.contains(first) ? list : scrollerOf(first)) || document.body;
  const candidates = [];
  const tried = new Set();
  let level = 0;
  for (let el = first; el && el !== scope && scope.contains(el); el = el.parentElement, level++) {
    describeElement(el, role).forEach(item => {
      if (tried.has(item.selector)) return;
      tried.add(item.selector);
      if (!examples.every(example => example.closest(item.selector))) return;
      const found = queryPage(scope, item.selector);
      if (found.some(node => node.parentElement.closest(item.selector))) return;
      const nodes = found.filter(node => node.getBoundingClientRect().height > 0);
      if (nodes.length) candidates.push(Object.assign({ nodes, level }, item));
    });
  }

  const width = scope.clientWidth || window.innerWidth;
  let scored = candidates.map(item => Object.assign(item, { score: scoreCandidate(role, item, width) })).filter(item => item.score !== null);
  if (role === 'message' && scored.length) {
    // Prefer what covers most messages: a text-only element misses photos.
    const most = Math.max(...scored.map(item => rowCount(item.nodes)));
    scored = scored.filter(item => rowCount(item.nodes) >= most * 0.25);
    scored.forEach(item => { item.score += 30 * rowCount(item.nodes) / most; });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.filter((item, index) => !scored.slice(0, index).some(better =>
    better.nodes.length === item.nodes.length && better.nodes.every((node, i) => node === item.nodes[i])));
}
