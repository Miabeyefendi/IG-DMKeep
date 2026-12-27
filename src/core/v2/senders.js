// ---- Who wrote it ----
// The buttons beside a message name its sender in the page's language:
// "Reply to message from NAME". User names are plain ASCII in all of them.
function readNameHints(bubble) {
  const row = messageRow(bubble);
  const words = value => (value.match(/[A-Za-z0-9._]+/g) || []).map(word => word.replace(/\.+$/, '')).filter(Boolean);
  const hints = [];
  const link = Array.from(row.querySelectorAll('a[href]')).find(node => !bubble.contains(node) && /^\/[A-Za-z0-9._]+\/?$/.test(node.getAttribute('href')));
  if (link) hints.push('@' + link.getAttribute('href').replace(/\//g, ''));
  const labels = Array.from(row.querySelectorAll('[role="button"][aria-label], button[aria-label]'))
    .filter(node => !bubble.contains(node)).map(node => words(node.getAttribute('aria-label')));
  if (labels.length > 1) hints.push(...labels[0].filter(word => labels.every(label => label.includes(word))));
  return Array.from(new Set(hints));
}

// Works on the whole chat: a word that stands beside every message belongs to
// the sentence, a word that changes with the writer is the name.
function resolveSenders(items) {
  const messages = items.filter(item => item.type === 'message');
  const profiles = new Set();
  const uses = new Map();
  let labelled = 0;
  messages.forEach(item => {
    const words = (item.nameHints || []).filter(hint => hint[0] !== '@');
    (item.nameHints || []).forEach(hint => { if (hint[0] === '@') profiles.add(hint.slice(1)); });
    if (words.length) labelled++;
    words.forEach(word => uses.set(word, (uses.get(word) || 0) + 1));
  });

  const sides = new Map();
  messages.forEach(item => {
    const hints = item.nameHints || [];
    delete item.nameHints;
    const words = hints.filter(hint => hint[0] !== '@');
    const changing = words.filter(word => uses.get(word) < labelled);
    const link = hints.find(hint => hint[0] === '@');
    const name = words.find(word => profiles.has(word)) || (link ? link.slice(1) : '') || (changing.length === 1 ? changing[0] : '');
    if (!name) return;
    item.username = name;
    const side = sides.get(name) || { sent: 0, received: 0 };
    side[item.isSent ? 'sent' : 'received']++;
    sides.set(name, side);
  });

  // One wide bubble can look as if it came from the other side, a person's
  // messages together do not.
  messages.forEach(item => {
    const side = sides.get(item.username);
    if (side && side.sent !== side.received) item.isSent = side.sent > side.received;
  });
  const others = new Set(messages.filter(item => item.username && !item.isSent).map(item => item.username));
  if (others.size > 1) messages.forEach(item => { if (!item.isSent && !item.senderName) item.senderName = item.username || ''; });
}

function getDirectionLabel(isSent) {
  return isSent ? t('msgSent') : t('msgReceived');
}

function getSenderLabel(item) {
  return item.senderName || getDirectionLabel(item.isSent);
}
