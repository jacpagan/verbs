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


test('tense audio reads forms in order, including usted and ustedes, and skips missing persons', () => {
  assert.equal(audio.tenseSpeech(['soy','eres','es','somos','sois','son'], 'es', 'presentIndicative', false), 'yo soy. tú eres. él es. usted es. nosotros somos. vosotros sois. ellos son. ustedes son');
  assert.equal(audio.tenseSpeech([null,null,'llueve',null,null,null], 'es', 'presentIndicative', true), 'llueve');
  assert.equal(audio.tenseSpeech(['je suis','tu es','il/elle/on est'], 'fr', 'P', false), 'je suis. tu es. il est');
});
