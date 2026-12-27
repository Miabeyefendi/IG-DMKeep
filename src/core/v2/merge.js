function imagePath(item) {
  const url = item.images && item.images[0] ? item.images[0].url : '';
  // Instagram signs photo addresses anew, the path stays the same.
  return /^https?:/i.test(url) ? url.split('?')[0] : url;
}

function describeContent(item) {
  if (item.type === 'date') return 'D|' + item.text;
  if (item.type === 'media') return 'V|' + (item.key || item.url || '');
  return ['M', item.isSent ? '1' : '0', item.timestampLabel || '', item.text || '', imagePath(item), (item.audio || []).length].join('|');
}

function isSameItem(known, item) {
  if (known.type !== item.type) return false;
  if (item.type !== 'message') return describeContent(known) === describeContent(item);
  if (known.text && item.text && known.text !== item.text) return false;
  return !imagePath(known) || !imagePath(item) || imagePath(known) === imagePath(item);
}

// A photo or a reaction may load after the message was first read.
function completeItem(known, item) {
  if (item.type !== 'message') return;
  ['text', 'previewText', 'liked', 'timestampLabel', 'senderName'].forEach(field => {
    if (item[field] && (!known[field] || field === 'liked')) known[field] = item[field];
  });
  if (item.text) known.previewText = item.text;
  ['images', 'links', 'audio', 'nameHints'].forEach(field => {
    if ((item[field] || []).length > (known[field] || []).length) known[field] = item[field];
  });
}

function createScan() {
  return { items: [], known: new WeakMap(), previous: [], urls: new Set() };
}

// Adds one screenful to the scan. Neighbouring screens overlap, so what was
// already read is recognised by its element, never by its text: people repeat
// themselves. If the page redrew the rows, the order of the screen decides.
function mergeScreen(scan, screenItems) {
  const entries = [];
  screenItems.forEach(item => {
    const node = item.node;
    delete item.node;
    if (!node) {
      // Reel addresses found by opening the player have no element of their own.
      if (!item.url || scan.urls.has(item.url)) return;
      scan.urls.add(item.url);
      entries.push({ node: null, key: describeContent(item), item, known: null });
      return;
    }
    if (item.type === 'media' && item.url) scan.urls.add(item.url);
    const known = scan.known.get(node);
    entries.push({ node, key: describeContent(item), item, known: known && isSameItem(known, item) ? known : null });
  });

  const claimed = new Set(entries.map(entry => entry.known).filter(Boolean));
  const lost = scan.previous.filter(entry => entry.node && !entry.node.isConnected && !claimed.has(entry.item));
  if (!claimed.size) {
    const before = scan.previous.filter(entry => entry.node);
    for (let size = Math.min(before.length, entries.length); size > 0; size--) {
      const tail = before.slice(-size);
      if (!tail.every((entry, i) => entry.key === entries[i].key)) continue;
      tail.forEach((entry, i) => { entries[i].known = entry.item; });
      break;
    }
  } else if (lost.length) {
    // Only rows above a recognised one can be old: new ones enter at the bottom.
    let last = entries.length - 1;
    while (!entries[last].known) last--;
    let from = 0;
    entries.slice(0, last).forEach(entry => {
      if (entry.known) return;
      const at = lost.findIndex((old, i) => i >= from && old.key === entry.key);
      if (at < 0) return;
      entry.known = lost[at].item;
      from = at + 1;
    });
  }

  let added = 0;
  entries.forEach((entry, index) => {
    if (entry.known) {
      completeItem(entry.known, entry.item);
      entry.item = entry.known;
    } else {
      const next = entries.slice(index + 1).find(later => later.known);
      if (next) scan.items.splice(scan.items.lastIndexOf(next.known), 0, entry.item);
      else scan.items.push(entry.item);
      added++;
    }
    if (entry.node) scan.known.set(entry.node, entry.item);
  });
  if (entries.length) scan.previous = entries;
  return added;
}
