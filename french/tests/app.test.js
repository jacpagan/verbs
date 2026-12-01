const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadApp() {
  const elements = {};
  for (const id of ['verb-search', 'roots', 'level-filter', 'translation', 'results-meta', 'conjugations']) {
    elements[id] = {
      value: '', innerHTML: '', textContent: '', disabled: false, listeners: {},
      addEventListener(name, fn) { this.listeners[name] = fn; }
    };
  }
  const context = vm.createContext({ document: {
    getElementById: id => elements[id],
    addEventListener: (_, fn) => fn()
  }});
  for (const file of ['verbs.js', 'definitions.js', 'levels.js', 'config.js', '../../js/script.js']) {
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
  assert.equal(Object.keys(verbs).length, 524);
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
  assert.equal(verbs.agir.P[0], 'j’agis');
  assert.equal(verbs.habiller.P[0], 'j’habille');
  assert.equal(verbs.intervenir.PC[0], 'je suis intervenu(e)');
  assert.equal(verbs.parvenir.PC[5], 'ils/elles sont parvenu(e)s');
  assert.equal(verbs.repartir.PC[0], 'je suis reparti(e)');
  assert.equal(verbs['résoudre'].K[0], 'résolu');
  assert.equal(verbs['résoudre'].PC[0], 'j’ai résolu');
  assert.equal(verbs['résoudre'].SP[0], 'que j’aie résolu');
});

test('French vocabulary levels preserve source estimates and combine with search', () => {
  const { context: { cefrData, verbs }, elements, search } = loadApp();
  assert.equal(cefrData.verbs['être'].level, 'A1');
  assert.equal(cefrData.verbs.abaisser.level, 'B2');
  assert.equal(cefrData.verbs['télécharger'].level, null);
  assert.deepEqual(Object.keys(cefrData.verbs).sort(), Object.keys(verbs).sort());
  const level = elements['level-filter'];
  level.value = 'B2';
  level.listeners.change();
  assert.match(elements.roots.innerHTML, /abaisser · B2/);
  assert.doesNotMatch(elements.roots.innerHTML, /être/);
  search('etre');
  assert.equal(elements.roots.disabled, true);
  level.value = 'A1';
  level.listeners.change();
  assert.equal(elements.roots.value, 'être');
  assert.match(elements.translation.innerHTML, /level-badge[^>]*>A1/);
  search('');
  level.value = 'unrated';
  level.listeners.change();
  assert.match(elements.roots.innerHTML, /télécharger · Not rated/);
  assert.doesNotMatch(elements.roots.innerHTML, / · C2/);
  level.value = 'C2';
  level.listeners.change();
  assert.equal(elements.roots.disabled, true);
  level.value = '';
  level.listeners.change();
  assert.equal(elements.roots.disabled, false);
  assert.match(elements['results-meta'].textContent, /524 verbs/);
});

test('first result renders and search supports accents and English', () => {
  const { elements, search } = loadApp();
  assert.match(elements.translation.innerHTML, /abaisser/);
  assert.match(elements['results-meta'].textContent, /524 verbs/);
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
  assert.equal(elements.roots.value, 'abaisser');
});
