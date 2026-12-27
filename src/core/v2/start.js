if (document.getElementById(APP_ID)) {
  console.warn('InstaDM-Scraper v2 is already running.');
  return;
}

if (!/instagram\.com$/i.test(window.location.hostname) || !window.location.pathname.includes('/direct')) {
  alert('Open an Instagram Direct conversation first.');
  return;
}
