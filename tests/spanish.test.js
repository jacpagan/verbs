const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function app() {
  const nodes = Object.fromEntries(['verb-search', 'roots', 'translation', 'results-meta', 'conjugations'].map(id => [id, {
    value: '', innerHTML: '', textContent: '', listeners: {},
    addEventListener(name, fn) { this.listeners[name] = fn; }
  }]));
  const context = vm.createContext({ document: {
    getElementById: id => nodes[id], addEventListener: (_, callback) => callback()
  }});
  for (const file of ['verbs.js', 'definitions.js', 'spanish-config.js', 'script.js']) {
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
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(page), match[1])), `${page}: ${match[1]}`);
    }
  }
});
