// "u" is a pixel that grows with the screen, 1px up to 1280 and 1.5px at 3840. The page
// owns the root font size, so rem cannot be used here.
const PANEL_CSS = `
  #${APP_ID}, #${APP_ID}-picker {
    --u: clamp(1px, 0.75px + 0.01875vw, 1.5px);
    --primary: #0d739e;
    --primary-hover: #03648b;
    --primary-soft: #143445;
    --primary-text: #7dc3ea;
    --secondary: #e3a0c2;
    --tertiary: #f3a257;
    --background: #171717;
    --box: #222222;
    --hover: #2c2c2c;
    --line: #353535;
    --line-strong: #6f6f6f;
    --text: #e4e4e4;
    --muted: #b4b4b4;
    --success: #7fc88f;
    --warning: #e3b667;
    --danger: #be433c;
    --danger-text: #ed8c81;
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 8px 24px rgba(0, 0, 0, 0.35);
    color-scheme: dark;
    position: fixed;
    z-index: 2147483647;
    color: var(--text);
    font: 400 14u/1.5 "IDM Text", Arial, sans-serif;
    text-align: left;
    overflow-wrap: anywhere;
    pointer-events: none;
  }
  @media (prefers-color-scheme: light) {
    #${APP_ID}, #${APP_ID}-picker {
      --primary: #096185;
      --primary-hover: #015272;
      --primary-soft: #d3ecfb;
      --primary-text: #025373;
      --secondary: #903269;
      --tertiary: #c7792a;
      --background: #f2f2f2;
      --box: #ffffff;
      --hover: #e9e9e9;
      --line: #dedede;
      --line-strong: #929292;
      --text: #262626;
      --muted: #606060;
      --success: #2b7440;
      --warning: #945f0e;
      --danger: #b93e38;
      --danger-text: #b02b27;
      --shadow: 0 1px 2px rgba(0, 0, 0, 0.09), 0 8px 24px rgba(0, 0, 0, 0.09);
      color-scheme: light;
    }
  }
  /* The page styles bare tags as well, everything starts from zero here. */
  #${APP_ID} *, #${APP_ID}-picker * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: normal;
    text-transform: none;
    text-decoration: none;
  }
  #${APP_ID} [hidden], #${APP_ID}-picker [hidden] { display: none !important; }
  #${APP_ID} :focus-visible, #${APP_ID}-picker :focus-visible { outline: 2px solid var(--primary-text); outline-offset: 2px; }
  #${APP_ID} svg { width: 20u; height: 20u; flex: none; display: block; }

  /* ---- Frame ---- */
  #${APP_ID} { inset: 16u; }
  #${APP_ID} .idm-shell {
    pointer-events: auto;
    height: 100%;
    display: grid;
    grid-template: auto minmax(0, 1fr) / auto minmax(0, 1fr);
    background: var(--background);
    border-radius: 10u;
    box-shadow: var(--shadow);
    overflow: hidden;
  }
  #${APP_ID} .idm-rail {
    grid-row: 1 / 3;
    width: 96u;
    padding: 16u 8u;
    display: flex;
    flex-direction: column;
    gap: 8u;
    border-right: 1px solid var(--line);
  }
  #${APP_ID} .idm-rail button {
    min-height: 64u;
    padding: 8u 4u;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4u;
    border-radius: 6u;
    color: var(--muted);
    font-size: 13u;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
    cursor: pointer;
    transition: background-color 180ms ease-out;
  }
  #${APP_ID} .idm-rail svg { width: 24u; height: 24u; color: var(--tertiary); }
  #${APP_ID} .idm-rail button:hover { background: var(--hover); }
  #${APP_ID} .idm-rail [aria-current] { background: var(--primary-soft); color: var(--primary-text); }
  #${APP_ID} .idm-rail [aria-current] svg { color: inherit; }
  #${APP_ID} .idm-header {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12u 24u;
    padding: 16u 24u;
    border-bottom: 1px solid var(--line);
  }
  #${APP_ID} .idm-hero { flex: 1 1 280u; min-width: 0; }
  #${APP_ID} h1 { font: 700 24u/1.15 "IDM Title", Arial, sans-serif; }
  #${APP_ID} h2 { font-size: 16u; font-weight: 700; line-height: 1.3; }
  #${APP_ID} .idm-status { margin-top: 4u; display: flex; gap: 8u; color: var(--muted); }
  #${APP_ID} .idm-status-badge {
    --tone: var(--muted);
    flex: none;
    width: 8u;
    height: 8u;
    margin-top: 6u;
    border-radius: 50%;
    background: var(--tone);
  }
  #${APP_ID} .idm-status-badge[data-tone="info"] { --tone: var(--tertiary); }
  #${APP_ID} .idm-status-badge[data-tone="success"] { --tone: var(--success); }
  #${APP_ID} .idm-status-badge[data-tone="warn"] { --tone: var(--warning); }
  #${APP_ID} .idm-status-badge[data-tone="error"] { --tone: var(--danger-text); }
  #${APP_ID} .idm-status-badge[data-tone="success"] + span { color: var(--success); }
  #${APP_ID} .idm-status-badge[data-tone="warn"] + span { color: var(--warning); }
  #${APP_ID} .idm-status-badge[data-tone="error"] + span { color: var(--danger-text); }
  #${APP_ID} .idm-header-actions, #${APP_ID} .idm-actions { display: flex; flex-wrap: wrap; gap: 8u; }
  #${APP_ID} .idm-progress { position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; }
  #${APP_ID} .idm-progress > div { width: 0; height: 100%; background: var(--primary-text); transition: width 180ms ease-out; }

  /* ---- Controls ---- */
  #${APP_ID} .idm-btn, #${APP_ID}-picker button {
    min-height: 40u;
    padding: 8u 16u;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8u;
    border: 1px solid var(--line-strong);
    border-radius: 6u;
    font-size: 14u;
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
    cursor: pointer;
    transition: background-color 180ms ease-out;
  }
  #${APP_ID} .idm-btn:hover, #${APP_ID}-picker button:hover { background: var(--hover); }
  #${APP_ID} .idm-btn:active, #${APP_ID}-picker button:active { background: var(--line); }
  #${APP_ID} .idm-btn.is-primary, #${APP_ID}-picker .idm-pick-accept { background: var(--primary); border-color: var(--primary); color: #ffffff; }
  #${APP_ID} .idm-btn.is-primary:is(:hover, :active), #${APP_ID}-picker .idm-pick-accept:is(:hover, :active) { background: var(--primary-hover); border-color: var(--primary-hover); }
  #${APP_ID} .idm-btn.is-danger { background: var(--danger); border-color: var(--danger); color: #ffffff; }
  #${APP_ID} .idm-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  #${APP_ID} .idm-btn[aria-pressed="true"] { background: var(--primary-soft); border-color: var(--primary-text); color: var(--primary-text); }
  #${APP_ID} .idm-input {
    min-width: 0;
    min-height: 40u;
    padding: 8u 12u;
    border: 1px solid var(--line-strong);
    border-radius: 6u;
    background: var(--box);
  }
  #${APP_ID} .idm-input::placeholder { color: var(--muted); opacity: 1; }
  #${APP_ID} .idm-check { display: flex; align-items: flex-start; gap: 8u; cursor: pointer; }
  #${APP_ID} input[type="checkbox"] {
    appearance: auto;
    flex: none;
    width: 16u;
    height: 16u;
    margin-top: 2.5u;
    accent-color: var(--primary);
    cursor: pointer;
  }

  /* ---- Screens ---- */
  #${APP_ID} .idm-main { min-height: 0; overflow: auto; }
  #${APP_ID} .idm-view {
    padding: 24u;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 360u), 1fr));
    align-items: start;
    gap: 16u;
    max-width: 1100u;
  }
  #${APP_ID} .idm-view.is-chat {
    grid-template: auto auto minmax(320u, 1fr) / minmax(0, 1fr);
    height: 100%;
    max-width: 1600u;
  }
  #${APP_ID} .idm-box {
    min-width: 0;
    padding: 20u;
    display: grid;
    gap: 12u;
    background: var(--box);
    border-radius: 10u;
    box-shadow: var(--shadow);
  }
  #${APP_ID} .idm-note { color: var(--muted); max-width: 65ch; }
  #${APP_ID} .idm-stats-grid { grid-template-columns: repeat(auto-fit, minmax(96u, 1fr)); padding: 16u 20u; }
  #${APP_ID} .idm-stat-label { display: block; color: var(--muted); font-size: 13u; }
  #${APP_ID} .idm-stat-value { color: var(--secondary); font-size: 24u; font-weight: 700; line-height: 1.15; }
  #${APP_ID} .idm-filters { display: flex; flex-wrap: wrap; gap: 8u; }
  #${APP_ID} .idm-search-input { flex: 1 1 128u; }
  #${APP_ID} .idm-filter-select { flex: 0 1 176u; }
  #${APP_ID} .idm-downloads { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 160u), 1fr)); gap: 8u; }
  #${APP_ID} .idm-downloads .idm-btn { justify-content: flex-start; text-align: left; }
  #${APP_ID} .idm-downloads svg { color: var(--tertiary); }

  /* ---- Messages ---- */
  #${APP_ID} .idm-content { height: 100%; padding: 0; gap: 0; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); overflow: hidden; }
  #${APP_ID} .idm-content-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8u 16u;
    padding: 12u 20u;
    border-bottom: 1px solid var(--line);
  }
  #${APP_ID} .idm-content-header > div { flex: 1 1 200u; min-width: 0; }
  #${APP_ID} .idm-list-count { color: var(--muted); }
  #${APP_ID} .idm-timeline { overflow: auto; padding: 0 20u; }
  #${APP_ID} .idm-date-pill { padding: 16u 0 4u; color: var(--muted); font-size: 13u; font-weight: 600; text-align: center; }
  #${APP_ID} .idm-message-card, #${APP_ID} .idm-media-card { position: relative; padding: 12u 32u 12u 0; border-bottom: 1px solid var(--line); }
  #${APP_ID} .idm-timeline > :last-child { border-bottom: 0; }
  #${APP_ID} .idm-message-card { display: grid; grid-template-columns: 40u minmax(0, 1fr); gap: 12u; }
  #${APP_ID} .idm-media-card { padding-left: 52u; }
  #${APP_ID} .idm-select-corner { position: absolute; top: 12u; right: 0; }
  #${APP_ID} .idm-avatar > * {
    width: 40u;
    height: 40u;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: var(--hover);
    object-fit: cover;
    font-weight: 700;
  }
  #${APP_ID} .idm-avatar > .is-sent { background: var(--primary-soft); color: var(--primary-text); }
  #${APP_ID} .idm-message-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12u; }
  #${APP_ID} .idm-message-head strong { font-weight: 700; }
  #${APP_ID} .is-sent .idm-message-head strong { color: var(--primary-text); }
  #${APP_ID} .idm-message-head span { color: var(--muted); font-size: 13u; }
  #${APP_ID} .idm-message-text { max-width: 80ch; white-space: pre-wrap; }
  #${APP_ID} .idm-chip-row { display: flex; flex-wrap: wrap; gap: 4u; margin: 4u 0; }
  #${APP_ID} .idm-chip { padding: 2u 8u; border-radius: 6u; background: var(--hover); color: var(--muted); font-size: 13u; font-weight: 600; }
  #${APP_ID} .idm-thumb-link { display: inline-block; margin-top: 8u; }
  #${APP_ID} .idm-thumb { display: block; width: 160u; max-width: 100%; border-radius: 6u; }
  #${APP_ID} .idm-link-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8u; margin-top: 8u; }
  #${APP_ID} .idm-link { flex: 0 1 auto; min-width: 0; color: var(--primary-text); }
  #${APP_ID} a.idm-link:hover { text-decoration: underline; }
  #${APP_ID} .idm-link.is-muted { color: var(--muted); }
  #${APP_ID} .idm-empty { height: 100%; min-height: 160u; display: grid; place-content: center; justify-items: center; gap: 8u; color: var(--muted); text-align: center; }
  #${APP_ID} .idm-empty svg { width: 32u; height: 32u; color: var(--tertiary); }

  /* ---- Selectors ---- */
  #${APP_ID} .idm-sel-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 8u 12u;
    padding: 8u 0;
    border-bottom: 1px solid var(--line);
  }
  #${APP_ID} .idm-sel-row > svg { color: var(--tertiary); }
  #${APP_ID} .idm-sel-name { font-weight: 600; }
  #${APP_ID} .idm-sel-count { color: var(--success); font-weight: 600; }
  #${APP_ID} .idm-sel-count.is-missing { color: var(--danger-text); }
  #${APP_ID} .idm-sel-input { grid-column: 1 / 4; font-family: ui-monospace, Consolas, monospace; font-size: 13u; }

  /* ---- Minimized ---- */
  #${APP_ID}.is-minimized { inset: auto 16u 96u auto; max-width: min(560u, calc(100vw - 32u)); }
  #${APP_ID}.is-minimized .idm-shell { display: block; height: auto; }
  #${APP_ID}.is-minimized :is(.idm-rail, .idm-main, .idm-scan-btn) { display: none; }
  #${APP_ID}.is-minimized .idm-header { padding: 12u 16u; border-bottom: 0; }
  #${APP_ID}.is-minimized .idm-progress { bottom: 0; }
  #${APP_ID}.is-minimized h1 { font-size: 16u; }

  /* ---- Picking a part in the page ---- */
  #${APP_ID}-picker { inset: 0; }
  #${APP_ID}-picker .idm-pick-boxes > div { position: fixed; border: 2px dashed var(--line-strong); border-radius: 6u; }
  #${APP_ID}-picker .idm-pick-boxes > .is-match { border: 2px solid #0d739e; background: rgba(13, 115, 158, 0.18); }
  #${APP_ID}-picker .idm-pick-bar {
    position: fixed;
    top: 16u;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: min(560u, calc(100vw - 32u));
    padding: 20u;
    border-radius: 10u;
    background: var(--box);
    box-shadow: var(--shadow);
    pointer-events: auto;
  }
  #${APP_ID}-picker .idm-pick-count { font-weight: 700; }
  #${APP_ID}-picker .idm-pick-code { display: block; margin-top: 8u; max-height: 4.5em; overflow: auto; color: var(--muted); font: 13u/1.5 ui-monospace, Consolas, monospace; }
  #${APP_ID}-picker .idm-pick-code:empty { display: none; }
  #${APP_ID}-picker .idm-pick-actions { display: flex; flex-wrap: wrap; gap: 8u; margin-top: 12u; }

  @media (max-width: 640px) {
    #${APP_ID} { inset: 8u; }
    #${APP_ID} .idm-btn, #${APP_ID} .idm-input, #${APP_ID}-picker button { min-height: 44u; }
    #${APP_ID} .idm-shell { grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); }
    #${APP_ID} .idm-rail { grid-row: 3; width: auto; flex-direction: row; padding: 4u; gap: 4u; border-right: 0; border-top: 1px solid var(--line); }
    #${APP_ID} .idm-rail button { flex: 1 1 0; min-width: 0; min-height: 56u; padding: 4u 0; }
    #${APP_ID} .idm-header { padding: 12u 16u; }
    #${APP_ID} .idm-hero { flex-basis: 100%; }
    #${APP_ID} h1 { font-size: 20u; }
    #${APP_ID} .idm-view { padding: 16u; }
    #${APP_ID} .idm-box { padding: 16u; }
    #${APP_ID} .idm-box.idm-content { padding: 0; }
    #${APP_ID} .idm-content-header { padding: 12u 16u; }
    #${APP_ID} .idm-timeline { padding: 0 16u; }
    #${APP_ID} .idm-filter-select { flex-basis: 128u; }
    #${APP_ID} .idm-stats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (prefers-reduced-motion: reduce) {
    #${APP_ID} * { transition: none; }
  }
`.replace(/(\d+(?:\.\d+)?)u\b/g, 'calc($1 * var(--u))');
