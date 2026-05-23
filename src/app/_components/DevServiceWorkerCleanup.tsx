export function DevServiceWorkerCleanup() {
  if (process.env.NODE_ENV !== 'development') return null;

  const script = `
(function() {
  try {
    if (!('serviceWorker' in navigator)) return;
    var key = 'burnrate-dev-sw-cleaned';
    Promise.all([
      navigator.serviceWorker.getRegistrations().then(function(regs) {
        return Promise.all(regs.map(function(reg) { return reg.unregister(); })).then(function() {
          return regs.length;
        });
      }),
      'caches' in window
        ? caches.keys().then(function(keys) {
            return Promise.all(keys.map(function(name) { return caches.delete(name); }));
          })
        : Promise.resolve([])
    ]).then(function(results) {
      var removed = results[0] || 0;
      if (removed > 0 && sessionStorage.getItem(key) !== '1') {
        sessionStorage.setItem(key, '1');
        window.location.reload();
      }
    }).catch(function() {});
  } catch (e) {}
})();
`.trim();

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
