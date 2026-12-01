const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadApp() {
  const elements = {};
  for (const id of ['verb-search', 'roots', 'translation', 'results-meta', 'conjugations']) {
    elements[id] = {
      value: '', innerHTML: '', textContent: '', disabled: false, listeners: {},
      addEventListener(name, fn) { this.listeners[name] = fn; }
    };
  }
  const context = vm.createContext({ document: {
    getElementById: id => elements[id],
    addEventListener: (_, fn) => fn()
  }});
  for (const file of ['verbs.js', 'definitions.js', 'config.js', '../../js/script.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', file), 'utf8'), context);
  }
  const search = value => {
    elements['verb-search'].value = value;
    elements['verb-search'].listeners.input();
  };
  return { context, elements, search };
}

test('curated verbs all have meanings and valid forms', () => {
  const { context: { verbs, definitions } } = loadApp();
  assert.equal(Object.keys(verbs).length, 185);
  assert.deepEqual(Object.keys(verbs).sort(), Object.keys(definitions).sort());
  for (const [verb, tenses] of Object.entries(verbs)) {
    assert.ok(definitions[verb].startsWith('to '), verb);
    for (const forms of Object.values(tenses)) {
      assert.ok(forms.length > 0);
      assert.ok(forms.every(form => typeof form === 'string' && !/\b(NA|null|undefined)\b/.test(form)), verb);
    }
  }
});

test('irregulars, elision, agreement and defective verbs', () => {
  const { context: { verbs } } = loadApp();
  assert.equal(verbs['être'].P[0], 'je suis');
  assert.equal(verbs.avoir.P[0], 'j’ai');
  assert.equal(verbs.aller.F[0], 'j’irai');
  assert.equal(verbs.manger.P[3], 'nous mangeons');
  assert.equal(verbs.commencer.P[3], 'nous commençons');
  assert.equal(verbs.parler.PC[0], 'j’ai parlé');
  assert.equal(verbs.aller.PC[0], 'je suis allé(e)');
  assert.equal(verbs.aller.PC[5], 'ils/elles sont allé(e)s');
  assert.equal(verbs['être'].PC[0], 'j’ai été');
  assert.equal(verbs.aimer.S[0], 'que j’aime');
  assert.equal(verbs.avoir.YN[0], 'n’aie pas');
  assert.equal(verbs.falloir.P.join(), 'il faut');
  assert.equal(verbs.falloir.SP.join(), 'qu’il ait fallu');
  assert.equal(verbs.pleuvoir.P.join(), 'il pleut');
  assert.equal(verbs.falloir.Y, undefined);
});

test('first result renders and search supports accents and English', () => {
  const { elements, search } = loadApp();
  assert.match(elements.translation.innerHTML, /accepter/);
  assert.match(elements['results-meta'].textContent, /185 verbs/);
  search('etre');
  assert.equal(elements.roots.value, 'être');
  assert.match(elements.conjugations.innerHTML, /je suis/);
  search('to speak');
  assert.equal(elements.roots.value, 'parler');
  search('  ÉCRIRE  ');
  assert.equal(elements.roots.value, 'écrire');
  assert.match(elements.conjugations.innerHTML, /j’écris/);
});

test('selection, no matches, escaping and clearing the filter', () => {
  const { elements, search } = loadApp();
  elements.roots.value = 'aller';
  elements.roots.listeners.change.call(elements.roots);
  assert.match(elements.translation.innerHTML, /aller/);
  search('');
  assert.equal(elements.roots.value, 'aller');
  search('<script>&"');
  assert.equal(elements.roots.disabled, true);
  assert.match(elements.translation.innerHTML, /&lt;script&gt;&amp;&quot;/);
  assert.doesNotMatch(elements.translation.innerHTML, /&amp;lt;/);
  assert.equal(elements['results-meta'].textContent, '0 matches');
  search('');
  assert.equal(elements.roots.disabled, false);
  assert.equal(elements.roots.value, 'accepter');
});
