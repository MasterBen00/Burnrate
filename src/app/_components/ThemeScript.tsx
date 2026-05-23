export function ThemeScript() {
  const script = `
(function() {
  try {
    var s = localStorage.getItem('burnrate-settings');
    var settings = s ? JSON.parse(s) : null;
    var theme = settings && settings.state && settings.state.theme ? settings.state.theme : 'system';
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`.trim();

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
