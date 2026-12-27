// ---- Scrolling ----
// Most layouts count upwards from the newest message (scrollTop is negative),
// some scroll like an ordinary page.
function isAtNewest(container) {
  if (state.scrollReversed) return container.scrollTop >= -5;
  return container.scrollTop >= container.scrollHeight - container.clientHeight - 5;
}

function scanPosition(container) {
  const length = container.scrollHeight - container.clientHeight;
  if (length <= 0) return 1;
  return clamp((state.scrollReversed ? length + container.scrollTop : container.scrollTop) / length, 0, 1);
}

function isLoadingOlder(container) {
  return Array.from(container.querySelectorAll('[role="progressbar"], [data-visualcompletion="loading-state"]'))
    .some(node => !node.closest(bubbleSel) && node.getBoundingClientRect().height > 0);
}

// Returns false when Instagram was still loading after a minute of no change.
async function scrollToOldest(container) {
  let previousHeight = -1;
  let stable = 0;
  let waiting = 0;
  while (stable < 5 && !state.stopRequested) {
    container.scrollTop = -container.scrollHeight * 2;
    await sleep(1500);
    if (container.scrollHeight !== previousHeight) {
      stable = 0;
      waiting = 0;
    } else if (isLoadingOlder(container) && waiting < 40) {
      waiting++;
    } else {
      stable++;
    }
    previousHeight = container.scrollHeight;
  }
  state.scrollReversed = container.scrollTop < -5 || window.getComputedStyle(container).flexDirection === 'column-reverse';
  return !isLoadingOlder(container);
}

// Rows outside the screen are kept as empty, transparent blocks and filled when
// they come into view. Reading before that skips messages.
async function waitForRows(container, ignored) {
  const findBlank = () => Array.from(container.querySelectorAll('[style*="opacity: 0"]')).filter(node => {
    if (node.childElementCount || ignored.has(node)) return false;
    const rect = node.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    return rect.height > 0 && rect.top < box.bottom && rect.bottom > box.top;
  });
  for (let waited = 0; waited < 5000; waited += 100) {
    if (!findBlank().length) return 0;
    await sleep(100);
  }
  const blank = findBlank();
  blank.forEach(node => ignored.add(node));
  return blank.length;
}
