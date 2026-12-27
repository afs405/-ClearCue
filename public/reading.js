// Reading preferences are device-local. Document text never enters this storage key.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const settings = byId('settings');
  const listen = byId('listen');
  const key = 'clearcue.assist.v1';
  const synth = window.speechSynthesis;
  let prefs;
  try { prefs = JSON.parse(localStorage.getItem(key)); } catch {}
  settings.querySelector('label').insertAdjacentHTML('afterend', `
    <label>Reading font<select id="readerFont">
      <option value="default">Default</option><option value="wide">Verdana</option>
      <option value="serif">Georgia</option><option value="mono">Monospace</option>
    </select></label>
    <label>Page tint<select id="readerTint">
      <option value="default">Default</option><option value="cream">Cream</option>
      <option value="blue">Blue</option><option value="green">Green</option>
    </select></label>
    <label>Reading speed<select id="readerSpeed">
      <option value="0.6">Very slow</option><option value="0.8">Slow</option>
      <option value="1" selected>Normal</option><option value="1.2">Fast</option>
      <option value="1.5">Very fast</option>
    </select></label>`);
  settings.insertAdjacentHTML('beforeend', `
    <label><input type="checkbox" id="ruler" aria-describedby="rulerHelp"> Reading ruler</label>
    <p id="rulerHelp">Move your pointer or tap to guide the line. On a keyboard, use Alt + ↑ or ↓.</p>
    <button class="primary" id="readerDone">Done</button>`);
  byId('readerDone').onclick = () => settings.close();
  const selectIds = ['readerFont', 'readerTint', 'readerSpeed'];
  const ruler = byId('ruler');
  for (const id of selectIds) {
    const field = byId(id);
    if ([...field.options].some(o => o.value === prefs?.[id])) field.value = prefs[id];
  }
  ruler.checked = prefs?.ruler === true;
  document.body.insertAdjacentHTML('beforeend', `
    <div id="readerGuide" hidden aria-hidden="true"></div>
    <aside id="readerPlayer" hidden aria-label="Reading progress">
      <div id="readerLine" aria-live="off"></div>
      <button id="readerStop" type="button">Stop</button>
    </aside>`);
  const guide = byId('readerGuide');
  const player = byId('readerPlayer');
  const line = byId('readerLine');
  const speed = () => Number(byId('readerSpeed').value);
  let y = innerHeight / 2;
  function position(next) {
    y = Math.max(24, Math.min(innerHeight - 24, next));
    guide.style.top = y + 'px';
  }
  function apply() {
    document.body.dataset.font = byId('readerFont').value;
    document.body.dataset.tint = byId('readerTint').value;
    byId('readerTint').disabled = byId('contrast').checked;
    byId('readerTint').title = byId('contrast').checked ? 'Turn off high contrast to use tints' : '';
    guide.hidden = !ruler.checked;
    byId('rulerHelp').hidden = !ruler.checked;
    position(y);
  }
  for (const field of [...selectIds.map(byId), ruler]) {
    field.addEventListener('change', () => {
      apply();
      const choices = Object.fromEntries(selectIds.map(id => [id, byId(id).value]));
      try { localStorage.setItem(key, JSON.stringify({...choices, ruler: ruler.checked})); } catch {}
    });
  }
  byId('contrast').addEventListener('change', apply);
  apply();
  function track(event) {
    if (ruler.checked && !document.querySelector('dialog[open]')) position(event.clientY);
  }
  document.addEventListener('pointermove', track, {passive:true});
  document.addEventListener('pointerdown', track, {passive:true});
  window.addEventListener('resize', () => position(y));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !player.hidden && !document.querySelector('dialog[open]')) stop();
    if (!ruler.checked || !event.altKey || !['ArrowUp','ArrowDown'].includes(event.key)
        || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    position(y + (event.key === 'ArrowUp' ? -28 : 28));
  });

  // Keep the active phrase visible without scrolling away from the user's position.
  byId('method').insertAdjacentHTML('afterend', `
    <button type="button" id="wordFocus" aria-pressed="false">Follow words silently</button>
    <p id="readerMessage" role="status"></p>`);
  const silent = byId('wordFocus');
  const message = byId('readerMessage');
  const normalLabel = listen.innerHTML;
  let timer, session = 0, mode = null;
  function stop() {
    session++;
    clearTimeout(timer);
    if (mode === 'voice') synth?.cancel();
    mode = null;
    player.hidden = true;
    line.replaceChildren();
    message.textContent = '';
    listen.innerHTML = normalLabel;
    silent.setAttribute('aria-pressed','false');
    silent.textContent = 'Follow words silently';
    document.body.classList.remove('reader-active');
  }
  function finish() {
    const returnTo = mode === 'voice' ? listen : silent;
    const focused = player.contains(document.activeElement);
    stop();
    if (focused) returnTo.focus({preventScroll:true});
  }
  function show(text, offset) {
    // Some system voices never emit word boundaries. Show the whole phrase then.
    if (offset == null) { line.textContent = text; return; }
    const start = text.lastIndexOf(' ', offset - 1) + 1;
    const space = text.indexOf(' ', offset);
    const end = space === -1 ? text.length : space;
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    line.replaceChildren(text.slice(0, start), mark, text.slice(end));
    line.scrollTop = Math.max(0, mark.offsetTop - line.clientHeight/2);
  }
  function start(nextMode) {
    const previous = mode;
    stop();
    if (previous === nextMode) return;
    const voices = synth?.getVoices().filter(v => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
    const voice = voices?.find(v => v.lang === 'en-GB') || voices?.[0];
    if (nextMode === 'voice' && (!voice || !window.SpeechSynthesisUtterance)) {
      message.textContent = 'No local English voice is ready. Try again, install a voice on your device, or choose “Follow words silently”.';
      return;
    }
    const phrases = [...document.querySelectorAll('#report h3,#report p,#report li,#answer')]
      .flatMap(el => el.textContent.trim().replace(/\s+/g, ' ').match(/.{1,110}(?:\s|$)|.{1,110}/g) || [])
      .map(text => text.trim()).filter(Boolean);
    if (!phrases.length) return;
    mode = nextMode;
    const id = session;
    player.hidden = false;
    document.body.classList.add('reader-active');
    if (mode === 'voice') listen.textContent = 'Stop reading';
    else {
      silent.setAttribute('aria-pressed','true');
      silent.textContent = 'Stop highlighting';
    }
    let i = 0;
    function next() {
      if (id !== session) return;
      if (i === phrases.length) { finish(); return; }
      const text = phrases[i++];
      if (mode === 'silent') {
        let offset = 0;
        function step() {
          if (id !== session) return;
          show(text, offset);
          const end = text.indexOf(' ', offset);
          offset = end + 1;
          timer = setTimeout(end < 0 ? next : step, (end < 0 ? 640 : 400) / speed());
        }
        step();
        return;
      }
      const speech = new SpeechSynthesisUtterance(text);
      speech.voice = voice;
      speech.lang = voice.lang;
      speech.rate = speed();
      speech.onboundary = event => {
        if (id === session && event.name !== 'sentence' && event.charIndex < text.length)
          show(text, event.charIndex);
      };
      speech.onend = next;
      speech.onerror = () => {
        if (id !== session) return;
        finish();
        message.textContent = 'Your device could not read this aloud. Try “Follow words silently”.';
      };
      show(text);
      synth.speak(speech);
    }
    next();
  }
  synth?.getVoices();
  listen.onclick = () => start('voice');
  silent.onclick = () => start('silent');
  byId('readerStop').onclick = finish;
  byId('ask').addEventListener('submit', stop, true);
  window.addEventListener('pagehide', stop);
  window.ClearCueReading = Object.freeze({stop});
})();
