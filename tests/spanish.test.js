const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function app() {
  const nodes = Object.fromEntries(['verb-search', 'roots', 'level-filter', 'translation', 'results-meta', 'conjugations'].map(id => [id, {
    value: '', innerHTML: '', textContent: '', listeners: {},
    addEventListener(name, fn) { this.listeners[name] = fn; }
  }]));
  const context = vm.createContext({ document: {
    getElementById: id => nodes[id], addEventListener: (_, callback) => callback()
  }});
  for (const file of ['verbs.js', 'definitions.js', 'spanish-levels.js', 'spanish-config.js', 'script.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', file), 'utf8'), context);
  }
  return { context, nodes, search(query) {
    nodes['verb-search'].value = query;
    nodes['verb-search'].listeners.input();
  }};
}

test('Spanish data has meanings and the repaired nonreflexive senses', () => {
  const { context: { verbs, definitions } } = app();
  assert.equal(Object.keys(verbs).length, 477);
  assert.ok(Object.keys(verbs).every(v => definitions[v]));
  assert.equal(definitions.lavar, 'to wash');
  assert.equal(definitions.llamar, 'to call, to name');
  assert.equal(definitions.ir, 'to go');
  assert.equal(definitions.poner, 'to put, to place');
});

test('Spanish exact search includes person labels and imperative person order', () => {
  const { search, nodes } = app();
  search('hablar');
  assert.equal(nodes.roots.value, 'hablar');
  const html = nodes.conjugations.innerHTML;
  assert.match(html, /yo · hablo/);
  assert.match(html, /él\/ella\/usted · habla/);
  assert.match(html, /tú · habla<\/span>/);
  assert.match(html, /usted · hable<\/span>/);
  assert.match(html, /vosotros\/as · hablad<\/span>/);
  search('oir');
  assert.equal(nodes.roots.value, 'oír');
  search('to wash');
  assert.match(nodes.roots.innerHTML, /lavar/);
  search('<script>');
  assert.equal(nodes.roots.disabled, true);
  assert.match(nodes.translation.innerHTML, /&lt;script&gt;/);
  search('');
  assert.equal(nodes.roots.disabled, false);
});

test('all HTML asset and navigation references resolve locally', () => {
  const root = path.join(__dirname, '..');
  for (const page of ['index.html', 'spanish/index.html', 'french/index.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (/^https?:/.test(match[1])) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(page), match[1].split("?")[0])), `${page}: ${match[1]}`);
    }
  }
});

test('Spanish labels use observed levels, retain unlisted verbs, and do not invent C2', () => {
  const { context: { cefrData, verbs }, nodes, search } = app();
  assert.equal(cefrData.source.method, 'First observed CEFR level');
  assert.equal(cefrData.verbs.hablar.level, 'A1');
  assert.equal(cefrData.verbs.absolver.level, 'B2');
  assert.equal(cefrData.verbs.zurcir.level, null);
  assert.deepEqual(Object.keys(cefrData.verbs).sort(), Object.keys(verbs).sort());
  assert.doesNotMatch(nodes['level-filter'].innerHTML, /value="C2"/);
  nodes['level-filter'].value = 'B2';
  nodes['level-filter'].listeners.change();
  search('absolver');
  assert.equal(nodes.roots.value, 'absolver');
  assert.match(nodes.translation.innerHTML, /level-badge[^>]*>B2/);
  search('hablar');
  assert.equal(nodes.roots.disabled, true);
  nodes['level-filter'].value = 'A1';
  nodes['level-filter'].listeners.change();
  assert.equal(nodes.roots.value, 'hablar');
  nodes['level-filter'].value = 'unrated';
  search('zurcir');
  assert.equal(nodes.roots.value, 'zurcir');
  assert.match(nodes.translation.innerHTML, /Not rated/);
});

test('linguistic audit repairs wrong roots, empty tables and pronominal forms', () => {
  const { context: { verbs }, nodes, search } = app();
  assert.equal(verbs['bañar'].presentIndicative[0], 'baño');
  assert.equal(verbs['soñar'].presentIndicative[0], 'sueño');
  assert.equal(verbs['reñir'].presentIndicative[0], 'riño');
  assert.equal(verbs['tañer'].presentContinuous[0], 'estoy tañendo');
  assert.equal(verbs.desperezar.presentIndicative[0], 'desperezo');
  assert.equal(verbs.abstener, undefined);
  assert.equal(verbs.abstenerse.presentIndicative[0], 'me abstengo');
  assert.equal(verbs.atenerse.presentIndicative[0], 'me atengo');
  assert.equal(verbs.atenerse.imperative[0], 'atente');
  assert.equal(verbs.quejarse.presentContinuous[0], 'me estoy quejando');
  assert.equal(verbs.atreverse.imperative[0], 'atrévete');
  assert.equal(verbs.atreverse.imperative[1], 'atrévase');
  search('atreverse');
  assert.match(nodes.conjugations.innerHTML, /yo · me atrevo/);
  assert.match(nodes.conjugations.innerHTML, /usted · atrévase/);
  assert.ok(Object.values(verbs).every(table => Object.keys(table).length > 0));
});

test('compound alternatives, modern spelling, weather and defective verb scope', () => {
  const { context: { verbs }, nodes, search } = app();
  assert.equal(verbs.bendecir.presentPerfect[0], 'he bendecido');
  assert.equal(verbs.expresar.presentPerfect[0], 'he expresado');
  assert.equal(verbs['freír'].presentPerfect[0], 'he frito / he freído');
  assert.equal(verbs.describir.presentPerfect[0], 'he descrito / he descripto');
  assert.equal(verbs.escribir.presentPerfect[0], 'he escrito');
  assert.equal(verbs.erguir.negativeImperative[0], 'no yergas / no irgas');
  assert.equal(verbs['reír'].preteritIndicative[2], 'rio');
  assert.equal(verbs['freír'].preteritIndicative[2], 'frio');
  assert.equal(verbs.criar.preteritIndicative[0], 'crie');
  assert.equal(verbs.haber.presentIndicative[2], 'ha');
  assert.equal(verbs.soler.futureIndicative, undefined);
  assert.equal(verbs.soler.imperative, undefined);
  assert.equal(verbs.llover.presentIndicative[0], null);
  assert.equal(verbs.llover.presentIndicative[2], 'llueve');
  search('llover');
  assert.match(nodes.conjugations.innerHTML, /Impersonal · llueve/);
  assert.doesNotMatch(nodes.conjugations.innerHTML, /yo ·|null|tú ·/);
  assert.doesNotMatch(nodes.conjugations.innerHTML, /Affirmative imperative/);
});
