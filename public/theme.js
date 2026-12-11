/* Runs before the first paint, so a dark-theme player never sees a light flash.
   It is a separate file because the Content-Security-Policy forbids inline scripts.
   Keep the rule in step with src/hooks/useTheme.js. */
(function () {
  var stored = null;
  try {
    stored = localStorage.getItem('keyquest_theme');
  } catch (e) {
    stored = null;
  }
  var dark = stored === 'dark' ||
    (stored !== 'light' && Boolean(window.matchMedia) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
})();
