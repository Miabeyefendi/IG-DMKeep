const PANEL_HTML = `
  <div class="idm-shell">
    <nav class="idm-rail">
      <button data-view="chat">${ICONS.chat}<span></span></button>
      <button data-view="selectors">${ICONS.selectors}<span></span></button>
      <button data-view="export">${ICONS.export}<span></span></button>
      <button data-view="settings">${ICONS.settings}<span></span></button>
    </nav>
    <header class="idm-header">
      <div class="idm-hero">
        <h1></h1>
        <p class="idm-status"><span class="idm-status-badge" data-tone="idle"></span><span class="idm-status-text" role="status"></span></p>
      </div>
      <div class="idm-header-actions">
        <button class="idm-btn is-primary idm-scan-btn">${ICONS.play}<span></span></button>
        <button class="idm-btn is-danger" data-action="stop" hidden>${ICONS.stop}<span></span></button>
        <button class="idm-btn" data-action="minimize"></button>
        <button class="idm-btn" data-action="close"></button>
      </div>
      <div class="idm-progress"><div></div></div>
    </header>
    <main class="idm-main">
      <section class="idm-view is-chat" data-view="chat">
        <div class="idm-stats-grid idm-box"></div>
        <div class="idm-filters">
          <input class="idm-input idm-search-input" type="search">
          <select class="idm-input idm-filter-select">
            <option value="ALL"></option>
            <option value="MESSAGES"></option>
            <option value="IMAGES"></option>
            <option value="AUDIO"></option>
            <option value="REELS"></option>
          </select>
        </div>
        <div class="idm-box idm-content">
          <div class="idm-content-header">
            <div>
              <h2 class="idm-content-title"></h2>
              <p class="idm-note"><span class="idm-thread-label"></span>: <span class="idm-thread-name">Instagram Direct</span></p>
            </div>
            <span class="idm-list-count">0</span>
            <label class="idm-check"><input class="idm-select-all-input" type="checkbox"><span class="idm-select-all-text"></span></label>
          </div>
          <div class="idm-timeline"></div>
        </div>
      </section>
      <section class="idm-view" data-view="selectors" hidden>
        <div class="idm-box">
          <h2 class="idm-sel-title"></h2>
          <p class="idm-note idm-sel-note"></p>
          <div class="idm-sel-rows"></div>
          <div class="idm-actions">
            <button class="idm-btn idm-sel-copy"></button>
            <button class="idm-btn idm-sel-paste"></button>
          </div>
        </div>
      </section>
      <section class="idm-view" data-view="export" hidden>
        <div class="idm-box">
          <h2 class="idm-export-title"></h2>
          <div class="idm-downloads">
            <button class="idm-btn idm-export-json">${ICONS.file}<span></span></button>
            <button class="idm-btn idm-export-txt">${ICONS.file}<span></span></button>
            <button class="idm-btn idm-export-md">${ICONS.file}<span></span></button>
            <button class="idm-btn idm-export-zip">${ICONS.folder}<span></span></button>
            <button class="idm-btn idm-export-transcript">${ICONS.audio}<span></span></button>
          </div>
        </div>
        <div class="idm-box">
          <h2 class="idm-options-title"></h2>
          <label class="idm-check"><input class="idm-opt-images" type="checkbox" checked><span class="idm-opt-images-text"></span></label>
          <label class="idm-check"><input class="idm-opt-audio" type="checkbox" checked><span class="idm-opt-audio-text"></span></label>
          <label class="idm-check"><input class="idm-opt-reels" type="checkbox" checked><span class="idm-opt-reels-text"></span></label>
          <label class="idm-check"><input class="idm-opt-binary" type="checkbox" checked><span class="idm-opt-binary-text"></span></label>
          <p class="idm-note idm-beta-note"></p>
        </div>
      </section>
      <section class="idm-view" data-view="settings" hidden>
        <div class="idm-box">
          <h2 class="idm-lang-title"></h2>
          <div class="idm-actions">
            <button class="idm-btn idm-lang-btn" data-lang="tr" aria-pressed="false">Türkçe</button>
            <button class="idm-btn idm-lang-btn" data-lang="en" aria-pressed="false">English</button>
            <button class="idm-btn idm-lang-btn" data-lang="es" aria-pressed="false">Español</button>
          </div>
        </div>
        <div class="idm-box">
          <h2 class="idm-about-title"></h2>
          <p class="idm-about-text"></p>
          <p class="idm-note idm-live-capture"></p>
          <div class="idm-actions">
            <a class="idm-btn idm-dev-link" href="${CREATOR_URL}" target="_blank" rel="noopener noreferrer"></a>
            <a class="idm-btn idm-gh-link" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer"></a>
          </div>
        </div>
      </section>
    </main>
  </div>
`;
