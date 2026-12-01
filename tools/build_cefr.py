"""Build source-backed vocabulary labels from bundled CEFRLex verb rows.

Data and derived labels: CC BY-NC-SA 4.0. See data/cefr/README.md.
French: published FLELex/Beacco level. Spanish: earliest observed ELELex level.
A missing match is left unrated; it is never assigned an invented advanced level.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']


def javascript_data(path, name):
    text = path.read_text()
    return json.loads(text.split('var ' + name + ' = ', 1)[1].strip().rstrip(';'))


def build(language):
    french = language == 'fr'
    if french:
        names = json.loads((ROOT / 'french/data/meanings.json').read_text())
    else:
        names = javascript_data(ROOT / 'js/verbs.js', 'verbs')
    rows = list(csv.DictReader((ROOT / f'data/cefr/{language}.tsv').open(), delimiter='\t'))
    matched = {}
    for row in rows:
        verb = row['word']
        if verb not in names:
            continue
        if french:
            level = row['level'] if row['level'] in LEVELS else None
        else:
            level = next((level for level in LEVELS[:5]
                          if float(row['level_freq@' + level.lower()]) > 0), None)
        if level and (verb not in matched or LEVELS.index(level) < LEVELS.index(matched[verb]['level'])):
            matched[verb] = {'level': level}
    data = {
        'source': {
            'name': 'FLELex / Beacco' if french else 'ELELex',
            'url': f'https://cental.uclouvain.be/cefrlex/{"flelex" if french else "elelex"}/download/',
            'method': 'Estimated vocabulary level' if french else 'First observed CEFR level',
            'availableLevels': LEVELS if french else LEVELS[:5],
        },
        'verbs': {name: matched.get(name, {'level': None}) for name in sorted(names)},
    }
    target = ROOT / ('french/js/levels.js' if french else 'js/spanish-levels.js')
    target.write_text('// Derived CEFRLex data: CC BY-NC-SA 4.0. See data/cefr/README.md.\n'
                      + 'var cefrData = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{language}: {len(matched)}/{len(names)} verbs have source-backed levels.')


if __name__ == '__main__':
    for language in ('fr', 'es'):
        build(language)
