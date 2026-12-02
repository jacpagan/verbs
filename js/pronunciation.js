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

  function tenseSpeech(forms, locale, key, impersonal) {
    return forms.flatMap((form, person) => {
      if (!form) return [];
      const spoken = formSpeech(form, locale, key, person, impersonal);
      if (locale !== 'es' || impersonal || key === 'imperative' || key === 'negativeImperative') return [spoken];
      if (person === 2) return [spoken, spoken.replace(/\bél /, 'usted ')];
      if (person === 5) return [spoken, spoken.replace(/\bellos /, 'ustedes ')];
      return [spoken];
    }).join('. ');
  }
  const api = { cleanSpeech, formSpeech, chooseVoice, tenseSpeech };

  api.mount = function(win) {
    const doc = win.document, status = doc.getElementById('speech-status');
    if (!status) return;
    const synth = win.speechSynthesis, choice = doc.getElementById('voice-choice');
    let items = [], locale = 'fr', active = null, token = 0;
    function stop() { token++; synth?.cancel(); active?.classList.remove('is-audio-selected'); active = null; }
    function voices() {
      const available = synth?.getVoices().filter(v => v.lang.toLowerCase().startsWith(locale)) || [];
      const saved = choice.value;
      available.sort((a,b) => Number(/enhanced|premium|natural|neural|online|google/i.test(b.name)) - Number(/enhanced|premium|natural|neural|online|google/i.test(a.name)));
      choice.replaceChildren();
      if (!available.length) choice.add(new win.Option('Device default', ''));
      for (const voice of available) choice.add(new win.Option(voice.name + ' · ' + voice.lang, voice.voiceURI));
      if (available.some(v => v.voiceURI === saved)) choice.value = saved;
    }
    doc.getElementById('stop-speech').addEventListener('click', () => { stop(); status.textContent = 'Audio stopped.'; });
    choice.addEventListener('change', () => { stop(); status.textContent = 'Voice selected. Tap a form to try it.'; });
    doc.addEventListener('click', event => {
      const button = event.target.closest?.('[data-voice-index]');
      if (!button) return;
      stop();
      const item = items[Number(button.dataset.voiceIndex)];
      if (!synth || !win.SpeechSynthesisUtterance) { status.textContent = 'Speech is unavailable in this browser.'; return; }
      if (!item) return;
      const utterance = new win.SpeechSynthesisUtterance(item.spoken);
      utterance.lang = locale === 'fr' ? 'fr-FR' : 'es-ES';
      const voice = synth.getVoices().find(v => v.voiceURI === choice.value);
      if (voice) utterance.voice = voice;
      const generation = token;
      active = button; active.classList.add('is-audio-selected');
      status.textContent = 'Playing: ' + item.display;
      utterance.onend = () => { if (generation === token) { status.textContent = 'Your turn. Say it back.'; active?.classList.remove('is-audio-selected'); } };
      utterance.onerror = () => { if (generation === token) status.textContent = 'Voice unavailable. Choose another voice or browser.'; };
      synth.speak(utterance);
    });
    api.setItems = (next, options) => { stop(); items = next; locale = options.locale; voices(); status.textContent = 'Tap any verb form to hear it.'; };
    api.clear = () => { stop(); items = []; };
    synth?.addEventListener('voiceschanged', voices);
    win.addEventListener('pagehide', stop);
    doc.addEventListener('visibilitychange', () => { if(doc.hidden) stop(); });
  };
  return api;
});
