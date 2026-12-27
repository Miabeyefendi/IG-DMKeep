// Newer layouts wrap every message, photos included, in a described article.
// The description itself is translated, so only its presence is checked.
// Older ones have [role="presentation"] bubbles or plain articles.
const BUBBLE_SELECTORS = ['[role="article"][aria-roledescription]', '[role="presentation"]', '[role="article"]'];
let bubbleSel = BUBBLE_SELECTORS[0];

function findContainerFor(selector) {
  let best = null;
  let bestDepth = -1;
  // Short threads fit on one screen and never overflow, so also remember the
  // deepest scroll-styled div as a fallback for when nothing overflows.
  let fallback = null;
  let fallbackDepth = -1;

  document.querySelectorAll('div').forEach(div => {
    if (!div || !div.querySelector) return;
    if (div.closest('#' + APP_ID)) return;
    // The inbox column has a notes tray that also carries role="presentation".
    if (div.closest('[role="navigation"]')) return;

    const style = window.getComputedStyle(div);
    if (style.position === 'fixed') return;
    const overflows = div.scrollHeight > div.clientHeight + 200;
    const scrollable = (style.overflowY === 'auto' || style.overflowY === 'scroll') && div.clientHeight > 100;
    if (!overflows && !scrollable) return;
    if (!div.querySelector(selector)) return;

    let depth = 0;
    let node = div;
    while (node.parentElement) {
      depth++;
      node = node.parentElement;
    }

    if (overflows && depth > bestDepth) {
      bestDepth = depth;
      best = div;
    } else if (!overflows && depth > fallbackDepth) {
      fallbackDepth = depth;
      fallback = div;
    }
  });

  return best || fallback;
}

function findContainer() {
  messageList = locateContainer();
  return messageList;
}

function locateContainer() {
  const selectors = (learned.message ? [learned.message] : []).concat(BUBBLE_SELECTORS);
  const list = learned.list ? queryPage(document, learned.list)[0] : null;
  if (list) {
    const inside = selectors.find(selector => list.querySelector(selector));
    if (inside) {
      bubbleSel = inside;
      return list;
    }
  }
  for (const selector of selectors) {
    const found = findContainerFor(selector);
    if (found) {
      bubbleSel = selector;
      return found;
    }
  }
  return null;
}

function getVisibleBubbleTexts(container) {
  const texts = new Set();
  container.querySelectorAll(bubbleSel).forEach(bubble => {
    const rect = bubble.getBoundingClientRect();
    if (!rect.height || rect.top > window.innerHeight || rect.bottom < 0) return;
    bubble.querySelectorAll('div[dir="auto"], span[dir="auto"]').forEach(node => {
      if (node.querySelector('div[dir="auto"], span[dir="auto"]')) return;
      const text = safeText(node.textContent);
      if (text) texts.add(text.slice(0, 120));
    });
    if (learned.message) plainBubbleTexts(bubble).forEach(text => texts.add(text.slice(0, 120)));
  });
  return texts;
}

function readThreadMeta() {
  let username = '';

  // Try to extract @username from profile links in the header
  document.querySelectorAll('header a[href], [role="banner"] a[href]').forEach(node => {
    if (username) return;
    if (node.closest('#' + APP_ID)) return;
    const href = node.getAttribute('href') || '';
    // Instagram profile links: /username/ (exclude system paths)
    const match = href.match(/^\/([a-zA-Z0-9._]+)\/?$/);
    if (!match) return;
    const candidate = match[1].toLowerCase();
    if (/^(direct|explore|reels|stories|accounts|p|reel|share|about|legal|privacy|terms|emails|session|challenge)$/i.test(candidate)) return;
    username = '@' + candidate;
  });

  // Fallback: try to find profile link near the conversation container
  if (!username) {
    const container = findContainer();
    if (container) {
      let headerArea = container.previousElementSibling;
      if (!headerArea) headerArea = container.parentElement;
      if (headerArea) {
        headerArea.querySelectorAll('a[href]').forEach(node => {
          if (username) return;
          if (node.closest('#' + APP_ID)) return;
          if (node.closest(bubbleSel)) return;
          const href = node.getAttribute('href') || '';
          const match = href.match(/^\/([a-zA-Z0-9._]+)\/?$/);
          if (!match) return;
          const candidate = match[1].toLowerCase();
          if (/^(direct|explore|reels|stories|accounts|p|reel|share|about|legal|privacy|terms|emails|session|challenge)$/i.test(candidate)) return;
          username = '@' + candidate;
        });
      }
    }
  }

  if (username) {
    state.conversationTitle = username;
  } else {
    // Final fallback: use display name from header text
    const titleCandidates = [];
    const excludePattern = /^(instagram|search|notifications|active now|aktif|online|audio call|voice call|video call|arama|direct|direkt|mesaj|message|home|explore|reels|shop|g[o\u00f6]r[u\u00fc]nt[u\u00fc]l[u\u00fc])$/i;
    document.querySelectorAll('header h1, header h2, header span, header a').forEach(node => {
      if (node.closest('#' + APP_ID)) return;
      const text = safeText(node.textContent);
      if (!text || text.length > 80 || text.length < 2) return;
      if (excludePattern.test(text)) return;
      if (/^\d+$/.test(text)) return;
      titleCandidates.push(text);
    });
    state.conversationTitle = titleCandidates[0] || state.conversationTitle || t('threadFallback');
  }

  const avatar = Array.from(document.querySelectorAll('header img, [role="banner"] img')).find(node => !node.closest('#' + APP_ID));
  state.headerAvatar = avatar ? absoluteUrl(avatar.currentSrc || avatar.src || '') : state.headerAvatar;
}
