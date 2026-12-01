const { test } = require('node:test');
const assert = require('node:assert/strict');
const audio = require('../js/pronunciation.js');

test('spoken model examples remove chart notation and preserve grammar', () => {
  assert.equal(audio.cleanSpeech('ils/elles sont allé(e)s'), 'ils sont allés');
  assert.equal(audio.cleanSpeech('qu’il/elle/on soit allé(e)'), 'qu’il soit allé');
  assert.equal(audio.cleanSpeech('he frito / he freído'), 'he frito');
  assert.equal(audio.formSpeech('me abstengo', 'es', 'presentIndicative', 0, false), 'yo me abstengo');
  assert.equal(audio.formSpeech('llueva', 'es', 'presentSubjunctive', 2, true), 'que llueva');
  assert.equal(audio.formSpeech('atrévase', 'es', 'imperative', 1, false), 'atrévase');
  assert.equal(audio.formSpeech('no yergas / no irgas', 'es', 'negativeImperative', 0, false), 'no yergas');
  assert.equal(audio.cleanSpeech('Pretérito imperfecto de subjuntivo (-ra)'), 'Pretérito imperfecto de subjuntivo en ra');
});

test('voice selection stays in the target language and prefers local voices', () => {
  const english = { name: 'English', lang: 'en-US', localService: true, default: true };
  const remote = { name: 'Remote French', lang: 'fr-FR', localService: false };
  const local = { name: 'Local French', lang: 'fr-CA', localService: true };
  assert.equal(audio.chooseVoice([english, remote, local], 'fr'), local);
  assert.equal(audio.chooseVoice([english], 'fr'), null);
  assert.equal(audio.chooseVoice([{ name: 'Español', lang: 'es_ES', localService: true }], 'es').name, 'Español');
});

test('standard Xbox buttons, D-pad and stick use the documented actions once per press', () => {
  const pad = { mapping: 'standard', buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0] };
  const expected = { 0: 'listen', 1: 'stop', 2: 'repeat', 3: 'slow', 4: 'previousVerb', 5: 'nextVerb',
    12: 'previousItem', 13: 'nextItem', 14: 'previousVerb', 15: 'nextVerb' };
  for (const [index, action] of Object.entries(expected)) {
    pad.buttons[index].pressed = true;
    assert.deepEqual(audio.controllerActions(pad), [action]);
    assert.deepEqual(audio.risingActions([action], [action]), []);
    pad.buttons[index].pressed = false;
  }
  pad.axes = [0.7, -0.7];
  assert.deepEqual(audio.controllerActions(pad), ['previousItem', 'nextVerb']);
  pad.buttons[15].pressed = true;
  assert.equal(audio.controllerActions(pad).filter(value => value === 'nextVerb').length, 1);
  assert.deepEqual(audio.controllerActions({ ...pad, mapping: '' }), []);
});

function player({ available = true, voices = [{ lang: 'fr-FR', localService: true }] } = {}) {
  const nodes = {};
  const docEvents = {};
  const ids = ['listen-panel', 'listen-word', 'listen-context', 'listen-status', 'controller-status',
    'controller-toggle', 'audio-listen', 'audio-stop', 'audio-repeat', 'audio-slow', 'audio-previous', 'audio-next'];
  for (const id of ids) nodes[id] = { textContent: '', disabled: false, events: {}, attributes: {},
    classList: { toggle() {} }, addEventListener(name, fn) { this.events[name] = fn; },
    setAttribute(name, value) { this.attributes[name] = value; } };
  const synth = { spoken: [], cancelled: 0, getVoices: () => voices, cancel() { this.cancelled += 1; },
    speak(utterance) { this.spoken.push(utterance); utterance.onstart(); }, addEventListener() {} };
  const win = {
    document: { hidden: false, getElementById: id => nodes[id], querySelectorAll: () => [], querySelector: () => null,
      addEventListener(name, fn) { docEvents[name] = fn; } },
    speechSynthesis: available ? synth : undefined,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    localStorage: { getItem: () => null, setItem() {} }, navigator: { getGamepads: () => [] },
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, addEventListener() {},
    matchMedia: () => ({ matches: false })
  };
  audio.mount(win);
  audio.setItems([
    { id: 'infinitive', display: 'résoudre', spoken: 'résoudre', context: 'Infinitive · Infinitif' },
    { id: 'PC:0', display: 'j’ai résolu', spoken: 'j’ai résolu', context: 'Compound past · Passé composé' }
  ], { locale: 'fr', verb: 'résoudre', navigateVerb() {} });
  return { nodes, synth, docEvents, click(name) { nodes['audio-' + name].events.click(); } };
}

test('player listens, changes speed, navigates without autoplay, repeats and stops without stale events', () => {
  const { nodes, synth, click } = player();
  assert.equal(synth.spoken.length, 0);
  click('listen');
  assert.equal(synth.spoken.at(-1).text, 'résoudre');
  assert.equal(synth.spoken.at(-1).lang, 'fr-FR');
  assert.equal(synth.spoken.at(-1).rate, 1);
  assert.equal(nodes['audio-stop'].disabled, false);
  const beforeSpeedChange = synth.spoken.length;
  click('slow');
  assert.equal(synth.spoken.length, beforeSpeedChange);
  assert.equal(nodes['audio-stop'].disabled, true);
  click('listen');
  assert.equal(synth.spoken.at(-1).rate, 0.72);
  const count = synth.spoken.length;
  click('next');
  assert.equal(synth.spoken.length, count);
  assert.equal(nodes['listen-word'].textContent, 'j’ai résolu');
  click('listen');
  assert.equal(synth.spoken.at(-1).text, 'j’ai résolu');
  click('previous');
  click('repeat');
  assert.equal(nodes['listen-word'].textContent, 'j’ai résolu');
  assert.equal(synth.spoken.at(-1).text, 'j’ai résolu');
  const old = synth.spoken.at(-1);
  click('stop');
  old.onend();
  assert.match(nodes['listen-status'].textContent, /Stopped/);
  assert.equal(nodes['audio-stop'].disabled, true);
  audio.clear();
  assert.equal(nodes['audio-listen'].disabled, true);
  assert.equal(nodes['audio-repeat'].disabled, true);
});

test('audio shortcuts leave typing alone and missing voices fail clearly', () => {
  const { nodes, synth, docEvents, click } = player({ voices: [{ lang: 'en-US', localService: true }] });
  docEvents.keydown({ key: 'a', target: { tagName: 'INPUT' }, preventDefault() { throw Error('typing was intercepted'); } });
  assert.equal(synth.spoken.length, 0);
  click('listen');
  assert.equal(synth.spoken.length, 0);
  assert.match(nodes['listen-status'].textContent, /No French voice/);
  const unsupported = player({ available: false });
  assert.equal(unsupported.nodes['audio-listen'].disabled, true);
  assert.match(unsupported.nodes['listen-status'].textContent, /Speech is unavailable/);
});
