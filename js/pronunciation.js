(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (!root.document) return;
  root.VerbAudio = api;
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', () => api.mount(root));
  else api.mount(root);
})(typeof globalThis === 'object' ? globalThis : this, function () {
  function cleanSpeech(text) {
    return String(text).split(/\s+\/\s+|,/)[0]
      .replace(/ils\/elles/g, 'ils').replace(/il\/elle\/on/g, 'il')
      .replace(/\(e\)/g, '').replace(/\(s\)/g, '').replace(/[·]/g, ' ')
      .replace(/\(-([a-z]+)\)/g, 'en $1').replace(/\s+/g, ' ').trim();
  }

  function formSpeech(form, locale, key, person, impersonal) {
    const text = cleanSpeech(form);
    if (locale !== 'es' || key === 'imperative' || key === 'negativeImperative') return text;
    const prefix = key.includes('Subjunctive') ? 'que ' : '';
    return prefix + (impersonal ? '' : ['yo ', 'tú ', 'él ', 'nosotros ', 'vosotros ', 'ellos '][person]) + text;
  }

  function chooseVoice(voices, locale) {
    const matches = voices.filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === locale);
    return matches.sort((a, b) => {
      const score = voice => (voice.localService ? 4 : 0) + (voice.lang.toLowerCase() === (locale === 'fr' ? 'fr-fr' : 'es-es') ? 2 : 0) + (voice.default ? 1 : 0);
      return score(b) - score(a);
    })[0] || null;
  }

  function controllerActions(pad) {
    if (!pad || pad.mapping !== 'standard') return [];
    const map = { 0: 'listen', 1: 'stop', 2: 'repeat', 3: 'slow',
      4: 'previousVerb', 5: 'nextVerb', 12: 'previousItem', 13: 'nextItem',
      14: 'previousVerb', 15: 'nextVerb' };
    const actions = new Set();
    for (const [index, action] of Object.entries(map)) {
      const button = pad.buttons[Number(index)];
      if (button && (button.pressed || button.value > 0.5)) actions.add(action);
    }
    if (pad.axes?.[1] < -0.6) actions.add('previousItem');
    if (pad.axes?.[1] > 0.6) actions.add('nextItem');
    if (pad.axes?.[0] < -0.6) actions.add('previousVerb');
    if (pad.axes?.[0] > 0.6) actions.add('nextVerb');
    return [...actions];
  }

  function risingActions(current, previous) {
    return current.filter(action => !previous.includes(action));
  }

  const api = { cleanSpeech, formSpeech, chooseVoice, controllerActions, risingActions };

  api.mount = function (win) {
    const doc = win.document;
    const panel = doc.getElementById('listen-panel');
    if (!panel) return;
    const synth = win.speechSynthesis;
    const supported = !!(synth && win.SpeechSynthesisUtterance);
    const title = doc.getElementById('listen-word');
    const context = doc.getElementById('listen-context');
    const status = doc.getElementById('listen-status');
    const controllerStatus = doc.getElementById('controller-status');
    const controllerToggle = doc.getElementById('controller-toggle');
    const buttons = Object.fromEntries(['listen', 'stop', 'repeat', 'slow'].map(name => [name, doc.getElementById('audio-' + name)]));
    let items = [], active = 0, locale = 'fr', verb = '', navigateVerb = null;
    let last = null, speaking = false, utterance = null, generation = 0;
    let slow = false, enabled = false, frame = null, previous = [], connected = false;
    try { slow = win.localStorage.getItem('verbs-slow-speech') === 'true'; } catch (_) { /* Storage is optional. */ }

    function message(text) { status.textContent = text; }
    function voices() { return supported ? synth.getVoices() : []; }
    function updateControls() {
      buttons.listen.disabled = !supported || !items.length;
      buttons.repeat.disabled = !supported || !last;
      buttons.stop.disabled = !speaking;
      buttons.slow.disabled = !supported;
      buttons.slow.setAttribute('aria-pressed', String(slow));
      panel.classList.toggle('is-speaking', speaking);
      for (const button of doc.querySelectorAll('[data-voice-index]')) button.disabled = !supported;
    }
    function stop(announce = true) {
      generation += 1;
      if (supported) synth.cancel();
      utterance = null;
      speaking = false;
      if (announce) message('Stopped. Ready when you are.');
      updateControls();
    }
    function select(index, reveal = false) {
      if (!items.length) return;
      stop(false);
      active = (index + items.length) % items.length;
      const item = items[active];
      title.textContent = item.display;
      title.lang = locale;
      context.textContent = item.context;
      doc.querySelectorAll('.is-audio-selected').forEach(node => node.classList.remove('is-audio-selected'));
      const row = doc.querySelector(`[data-voice-row="${active}"]`);
      if (row) {
        row.classList.add('is-audio-selected');
        if (reveal) {
          const group = row.closest('details');
          if (group) group.open = true;
          row.scrollIntoView({ block: 'nearest', behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
      }
      message('Ready. Listen, then say it back.');
      updateControls();
    }
    function speak(item) {
      if (!supported || !item) return;
      stop(false);
      const available = voices();
      const voice = chooseVoice(available, locale);
      if (available.length && !voice) {
        message(`No ${locale === 'fr' ? 'French' : 'Spanish'} voice is available. Add one in your device's speech settings or try another browser.`);
        return;
      }
      const token = generation;
      utterance = new win.SpeechSynthesisUtterance(item.spoken);
      utterance.lang = voice?.lang || (locale === 'fr' ? 'fr-FR' : 'es-ES');
      if (voice) utterance.voice = voice;
      utterance.rate = slow ? 0.72 : 1;
      utterance.pitch = 1;
      utterance.onstart = function () {
        if (token !== generation) return;
        speaking = true;
        message(slow ? 'Listening slowly…' : 'Listening…');
        updateControls();
      };
      utterance.onend = function () {
        if (token !== generation) return;
        speaking = false;
        utterance = null;
        message('Your turn. Say it back, or press X to hear it again.');
        updateControls();
      };
      utterance.onerror = function (event) {
        if (token !== generation) return;
        speaking = false;
        utterance = null;
        message(event.error === 'not-allowed' ? 'Click Listen once to enable audio in this browser.'
          : event.error === 'language-unavailable' || event.error === 'voice-unavailable'
            ? 'This language voice is unavailable. Add a voice in your device’s speech settings.'
            : 'Audio could not play. Try Listen again or use another browser.');
        updateControls();
      };
      last = { ...item };
      speaking = true;
      message('Starting the voice…');
      updateControls();
      try { synth.speak(utterance); } catch (_) {
        speaking = false;
        message('Audio could not start. Try another browser.');
        updateControls();
      }
    }
    function action(name) {
      if (name === 'listen') speak(items[active]);
      else if (name === 'repeat') {
        if (last) {
          const replay = last;
          const index = items.findIndex(item => item.id === replay.id);
          if (index >= 0) select(index, true);
          speak(replay);
        }
      }
      else if (name === 'stop') stop();
      else if (name === 'slow') {
        const wasSpeaking = speaking;
        slow = !slow;
        try { win.localStorage.setItem('verbs-slow-speech', String(slow)); } catch (_) { /* Optional. */ }
        updateControls();
        message(slow ? 'Slow voice on.' : 'Normal speed.');
        if (wasSpeaking) speak(last || items[active]);
      } else if (name === 'previousItem') select(active - 1, true);
      else if (name === 'nextItem') select(active + 1, true);
      else if (name === 'previousVerb' || name === 'nextVerb') {
        stop(false);
        navigateVerb?.(name === 'previousVerb' ? -1 : 1);
      }
    }
    for (const [name, button] of Object.entries(buttons)) button.addEventListener('click', () => action(name));
    doc.getElementById('audio-previous').addEventListener('click', () => action('previousItem'));
    doc.getElementById('audio-next').addEventListener('click', () => action('nextItem'));
    doc.addEventListener('click', event => {
      const button = event.target.closest?.('[data-voice-index]');
      if (!button) return;
      select(Number(button.dataset.voiceIndex));
      speak(items[active]);
    });
    doc.addEventListener('keydown', event => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey
          || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName) || event.target.isContentEditable) return;
      const name = { a: 'listen', b: 'stop', x: 'repeat', y: 'slow', Escape: 'stop' }[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!name) return;
      event.preventDefault();
      action(name);
    });

    function poll() {
      if (!enabled) return;
      let pads;
      try { pads = [...win.navigator.getGamepads()].filter(Boolean); } catch (_) {
        controllerStatus.textContent = 'Controller input is unavailable in this browser.';
        enabled = false;
        controllerToggle.setAttribute('aria-pressed', 'false');
        return;
      }
      const pad = pads.find(value => value.mapping === 'standard');
      if (!pad) {
        previous = [];
        if (connected) stop(false);
        connected = false;
        controllerStatus.textContent = pads.length ? 'This controller needs a standard mapping. Tap controls still work.' : 'Press a button on your connected controller.';
      } else {
        connected = true;
        controllerStatus.textContent = 'Controller ready · D-pad up/down: forms · left/right: verbs';
        const current = controllerActions(pad);
        if (!doc.hidden) for (const name of risingActions(current, previous)) action(name);
        previous = current;
      }
      frame = win.requestAnimationFrame(poll);
    }
    controllerToggle.addEventListener('click', () => {
      if (!win.navigator.getGamepads) {
        controllerStatus.textContent = 'This browser does not support controllers. Tap controls still work.';
        return;
      }
      enabled = !enabled;
      controllerToggle.setAttribute('aria-pressed', String(enabled));
      controllerToggle.textContent = enabled ? 'Controller on' : 'Use Xbox controller';
      previous = [];
      if (enabled) poll();
      else {
        win.cancelAnimationFrame(frame);
        controllerStatus.textContent = 'Controller off.';
      }
    });
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) stop(false); });
    win.addEventListener('pagehide', () => { enabled = false; win.cancelAnimationFrame(frame); stop(false); });
    if (supported) synth.addEventListener('voiceschanged', updateControls);

    api.setItems = function (nextItems, options) {
      const same = options.verb === verb;
      const priorId = same ? items[active]?.id : null;
      if (!same) { stop(false); last = null; }
      items = nextItems;
      locale = options.locale;
      verb = options.verb;
      navigateVerb = options.navigateVerb;
      const index = priorId ? items.findIndex(item => item.id === priorId) : 0;
      select(index < 0 ? 0 : index);
      if (!supported) message('Speech is unavailable in this browser. Try Safari, Chrome or Edge.');
    };
    api.clear = function () {
      stop(false);
      items = [];
      last = null;
      title.textContent = 'Choose a verb';
      context.textContent = 'Pronunciation practice';
      message('Change the filters to find a verb.');
      updateControls();
    };
    updateControls();
  };
  return api;
});
