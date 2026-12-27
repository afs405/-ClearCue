// This component is only for the static browser build. The desktop server runs independently.
(() => {
  const install = document.getElementById('install');
  if (!install || !document.documentElement.hasAttribute('data-demo')) return;
  const strip = document.createElement('div');
  strip.className = 'install-strip';
  const status = document.createElement('span');
  status.id = 'offline-status';
  status.setAttribute('role', 'status');
  install.replaceWith(strip);
  strip.append(install, status);

  let promptEvent = null;
  const standalone = matchMedia('(display-mode: standalone)');
  function showInstalledState() {
    install.hidden = standalone.matches || navigator.standalone === true;
  }
  showInstalledState();
  standalone.addEventListener('change', showInstalledState);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    install.hidden = true;
  });

  function showHelp() {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/.test(navigator.userAgent);
    const steps = ios ? [
      'Open ClearCue in Safari and tap Share.',
      'Choose Add to Home Screen. Scroll down if needed.',
      'If shown, enable Open as Web App. Tap Add.'
    ] : android ? [
      'Open ClearCue in Chrome and tap the three dots.',
      'Choose Add to Home screen, then Install or Create shortcut.',
      'Confirm and open ClearCue from your home screen.'
    ] : [
      'Open ClearCue in Chrome or Edge.',
      'Look for the install icon in the address bar or the install option in the browser menu.',
      'Choose Install. If the option is missing, check your apps or bookmark this page.'
    ];
    const dialog = document.createElement('dialog');
    dialog.id = 'install-help';
    dialog.setAttribute('aria-labelledby', 'install-title');
    const close = document.createElement('button');
    close.className = 'close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';
    close.onclick = () => dialog.close();
    const title = document.createElement('h3');
    title.id = 'install-title';
    title.textContent = 'Install ClearCue';
    const list = document.createElement('ol');
    for (const step of steps) {
      const item = document.createElement('li');
      item.textContent = step;
      list.append(item);
    }
    const help = document.createElement('p');
    help.textContent = 'For offline use, open the installed app once while online and wait for “Ready offline”. Only app files and reading settings are kept.';
    dialog.append(close, title, list, help);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }

  install.onclick = async () => {
    if (!promptEvent) return showHelp();
    const event = promptEvent;
    promptEvent = null;
    try {
      await event.prompt();
      await event.userChoice;
    } catch {
      showHelp();
    }
  };

  if (!window.isSecureContext || !('serviceWorker' in navigator) ||
      !/^https?:$/.test(location.protocol)) {
    status.textContent = 'Open the HTTPS site to install';
    install.hidden = true;
    return;
  }
  status.textContent = 'Preparing offline tools…';
  const unavailable = () => {
    if (!status.hasAttribute('data-ready')) status.textContent = 'Offline setup incomplete. Reload when online.';
  };
  const timer = setTimeout(unavailable, 60000);
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'})
    .then(registration => {
      if (registration.installing) {
        const worker = registration.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'redundant') unavailable();
        });
      }
      return navigator.serviceWorker.ready;
    })
    .then(registration => {
      if (registration.scope !== new URL('./', location.href).href) return unavailable();
      clearTimeout(timer);
      status.textContent = 'Ready offline';
      status.setAttribute('data-ready', '');
    })
    .catch(unavailable);
})();
