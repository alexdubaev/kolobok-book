'use strict';

if (window.isSecureContext && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const offlineStatus = document.getElementById('offline-status');
  const showStatus = text => {
    offlineStatus.textContent = text;
    offlineStatus.hidden = false;
  };
  const ready = () => showStatus('Книга готова к чтению без интернета');
  const failed = () => showStatus('Для чтения без интернета откройте книгу ещё раз с подключением к сети');

  if (navigator.serviceWorker.controller) ready();
  else showStatus('Сохраняем книгу для чтения без интернета…');

  navigator.serviceWorker.register('./sw.js').then(registration => {
    if (registration.active) ready();
    const watchInstall = () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active) failed();
      });
    };
    watchInstall();
    registration.addEventListener('updatefound', watchInstall);
    return navigator.serviceWorker.ready;
  }).then(ready, () => {
    if (!navigator.serviceWorker.controller) failed();
  });
}
