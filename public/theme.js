// Keep only reading preferences on this device. Never store documents or AI consent.
(() => {
  const byId = id => document.getElementById(id);
  const theme = byId('theme');
  const size = byId('size');
  const spacing = byId('spacing');
  const contrast = byId('contrast');
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const key = 'clearcue.reading.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Private browsing */ }
  if (['1', '1.15', '1.3'].includes(saved?.size)) size.value = saved.size;
  spacing.checked = saved?.spacing === true;
  contrast.checked = saved?.contrast === true;
  let dark = typeof saved?.dark === 'boolean' ? saved.dark : null;

  function apply() {
    const enabled = dark ?? scheme.matches;
    const {body} = document;
    body.classList.toggle('dark', enabled);
    body.classList.toggle('high', contrast.checked);
    body.classList.toggle('spaced', spacing.checked);
    body.style.setProperty('--scale', size.value);
    theme.setAttribute('aria-pressed', String(enabled));
    theme.setAttribute('aria-label', 'Dark mode');
    theme.title = enabled ? 'Switch to light mode' : 'Switch to dark mode';
    const shape = enabled
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
      : '<path d="M21 14a9 9 0 1 1-11-11 9 9 0 0 0 11 11Z"/>';
    theme.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">' + shape + '</svg>';
  }
  function save() {
    apply();
    try {
      localStorage.setItem(key, JSON.stringify({
        size: size.value, spacing: spacing.checked, contrast: contrast.checked, dark
      }));
    } catch { /* The choices still work for this session. */ }
  }
  theme.onclick = () => {
    dark = !(dark ?? scheme.matches);
    save();
  };
  for (const control of [size, spacing, contrast]) control.onchange = save;
  scheme.addEventListener('change', apply);
  apply();
})();
