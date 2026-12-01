"""Compare every displayed form with independent, pinned references.

Run fetch_audit_references.py first. This is a morphological comparison, not
an assertion that every possible sense, regional variant or sentence is covered.
"""
import argparse
import collections
import csv
import json
from pathlib import Path
import re
import subprocess
import unicodedata
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ES_TENSES = {
    'presentIndicative': ('Indicativo', 'Presente'),
    'preteritIndicative': ('Indicativo', 'PreteritoIndefinido'),
    'imperfectIndicative': ('Indicativo', 'PreteritoImperfecto'),
    'futureIndicative': ('Indicativo', 'FuturoImperfecto'),
    'conditionalIndicative': ('Indicativo', 'CondicionalSimple'),
    'presentPerfect': ('Indicativo', 'PreteritoPerfecto'),
    'pastPerfect': ('Indicativo', 'PreteritoPluscuamperfecto'),
    'preteritPerfect': ('Indicativo', 'PreteritoAnterior'),
    'futurePerfect': ('Indicativo', 'FuturoPerfecto'),
    'conditionalPerfect': ('Indicativo', 'CondicionalCompuesto'),
    'presentSubjunctive': ('Subjuntivo', 'Presente'),
    'imperfectSubjunctive': ('Subjuntivo', 'PreteritoImperfectoRa'),
    'imperfectSubjunctive2': ('Subjuntivo', 'PreteritoImperfectoSe'),
    'futureSubjunctive': ('Subjuntivo', 'FuturoImperfecto'),
    'presentPerfectSubjunctive': ('Subjuntivo', 'PreteritoPerfecto'),
    'pastPerfectSubjunctive': ('Subjuntivo', 'PreteritoPluscuamperfectoRa'),
    'futurePerfectSubjunctive': ('Subjuntivo', 'FuturoPerfecto'),
}
CONTINUOUS = {'presentContinuous': 'Presente', 'preteritContinuous': 'PreteritoIndefinido',
              'imperfectContinuous': 'PreteritoImperfecto', 'futureContinuous': 'FuturoImperfecto',
              'conditionalContinuous': 'CondicionalSimple'}
FR_TENSES = {'P': 'indicative/present', 'I': 'indicative/imperfect', 'J': 'indicative/simple-past',
             'F': 'indicative/future', 'C': 'conditional/present', 'S': 'subjunctive/present',
             'T': 'subjunctive/imperfect', 'Y': 'imperative/imperative-present',
             'G': 'participle/present-participle', 'K': 'participle/past-participle'}
FR_COMPOUND = {'PC': 'P', 'PQP': 'I', 'PA': 'J', 'FA': 'F', 'CP': 'C', 'SP': 'S', 'SQP': 'T'}
ETRE = set('aller arriver descendre devenir entrer intervenir monter mourir naître parvenir partir repartir rentrer rester retourner revenir sortir tomber venir'.split())
REGIONAL_PP = {'describir': ('descrito', 'descripto'), 'inscribir': ('inscrito', 'inscripto'),
               'subscribir': ('subscrito', 'subscripto')}


def data(path, name):
    return json.loads(path.read_text().split('var ' + name + ' = ', 1)[1].strip().rstrip(';'))


def alternatives(text):
    return {unicodedata.normalize('NFC', value.strip()) for value in re.split(r',| / ', text or '')
            if value.strip() and value.strip() not in ('-', 'NA')}


def spanish_reference(reference_dir, verbs):
    node = r'''
const fs = require('fs');
const {Conjugator} = require(process.argv[1]);
const c = new Conjugator();
const names = JSON.parse(fs.readFileSync(0, 'utf8'));
const refs = {};
for (const verb of new Set([...names, ...names.filter(v => v.endsWith('se')).map(v => v.slice(0, -2)), 'estar'])) {
 refs[verb] = {};
 for (const region of ['castellano', 'formal']) {
  let result = c.conjugateSync(verb === 'subscribir' ? 'suscribir' : verb, region);
  if (verb === 'subscribir') result = JSON.parse(JSON.stringify(result).replaceAll('suscri', 'subscri'));
  refs[verb][region] = result;
 }
}
process.stdout.write(JSON.stringify(refs));
'''
    result = subprocess.run(['node', '-e', node, str(reference_dir / 'conjugate-esp/package')],
                            input=json.dumps(list(verbs)), text=True, capture_output=True, check=True)
    return json.loads(result.stdout)


def audit_spanish(verbs, refs):
    errors = []
    checked = 0
    for verb, table in verbs.items():
        results = refs[verb]['castellano']
        if isinstance(results, str) or not table:
            errors.append({'verb': verb, 'reason': 'Missing independent reference or empty table'})
            continue
        for key, forms in table.items():
            required_length = 5 if key in ('imperative', 'negativeImperative') else 6
            if len(forms) != required_length:
                errors.append({'verb': verb, 'tense': key, 'reason': 'Incorrect person count'})
            for i, form in enumerate(forms):
                if not form:
                    continue
                checked += 1
                expected = set()
                if key in ES_TENSES:
                    mood, tense = ES_TENSES[key]
                    for result in results:
                        expected |= alternatives(result['conjugation'][mood][tense][i])
                    if verb in REGIONAL_PP and 'Perfect' in key:
                        for value in tuple(expected):
                            prefix = value.rsplit(' ', 1)[0]
                            expected |= {prefix + ' ' + pp for pp in REGIONAL_PP[verb]}
                elif key in ('imperative', 'negativeImperative'):
                    tense = 'Afirmativo' if key == 'imperative' else 'Negativo'
                    group = results if i in (0, 2, 3) else refs[verb]['formal']
                    for result in group:
                        expected |= alternatives(result['conjugation']['Imperativo'][tense][[1, 1, 3, 4, 4][i]])
                elif key in CONTINUOUS:
                    base = verb[:-2] if verb.endswith('se') else verb
                    gerunds = {result['conjugation']['Impersonal']['Gerundio']
                               for result in refs[base]['castellano']}
                    for auxiliary in refs['estar']['castellano']:
                        aux = auxiliary['conjugation']['Indicativo'][CONTINUOUS[key]][i]
                        prefix = ['me ', 'te ', 'se ', 'nos ', 'os ', 'se '][i] if verb.endswith('se') else ''
                        expected |= {prefix + aux + ' ' + gerund for gerund in gerunds if gerund != '-'}
                if alternatives(form) - expected:
                    errors.append({'verb': verb, 'tense': key, 'person': i,
                                   'actual': form, 'expected': sorted(expected)})
    return checked, errors


def french_reference(reference_dir):
    folder = reference_dir / 'verbiste/verbiste-0.1.49/data'
    models = {v.findtext('i'): v.findtext('t') for v in ET.parse(folder / 'verbs-fr.xml').getroot()}
    templates = {t.attrib['name']: t for t in ET.parse(folder / 'conjugation-fr.xml').getroot()}
    # Explicit regular/family models for the two lemmas absent from Verbiste's list.
    models['refaire'] = models['faire']
    models['télécharger'] = models['charger']

    def forms(verb, key):
        template = models[verb]
        ending = template.split(':')[1]
        stem = verb[:-len(ending)] if ending else verb
        result = [{stem + (variant.text or '') for variant in person.findall('i')}
                  for person in templates[template].findall(FR_TENSES[key] + '/p')]
        if verb == 'protéger' and key in ('F', 'C'):
            result = [values | {value.replace('protèg', 'protég') for value in values} for values in result]
        return result
    return forms


def french_phrase(form, person, subjunctive=False, impersonal=False):
    subject = ['je', 'tu', 'il/elle/on', 'nous', 'vous', 'ils/elles'][person]
    if impersonal:
        subject = 'il'
    if subject == 'je' and re.match(r'^[aeiouyàâäéèêëîïôöùûüœh]', form):
        text = 'j’' + form
    else:
        text = subject + ' ' + form
    if subjunctive:
        text = ('qu’' if text.startswith('il') else 'que ') + text
    return text


def audit_french(verbs, reference):
    errors = []
    checked = 0
    for verb, table in verbs.items():
        impersonal = verb in ('pleuvoir', 'falloir')
        persons = [2] if impersonal else list(range(6))
        for key, actual in table.items():
            expected = []
            if key in ('P', 'I', 'J', 'F', 'C', 'S', 'T'):
                for person in persons:
                    expected.append({french_phrase(form, person, key in ('S', 'T'), impersonal)
                                     for form in reference(verb, key)[person]})
            elif key in FR_COMPOUND:
                auxiliary = 'être' if verb in ETRE else 'avoir'
                participles = reference(verb, 'K')[0]
                for person in persons:
                    suffix = ('(e)' + ('s' if person >= 3 else '')) if verb in ETRE else ''
                    expected.append({french_phrase(aux + ' ' + pp + suffix, person,
                                                     key in ('SP', 'SQP'), impersonal)
                                     for aux in reference(auxiliary, FR_COMPOUND[key])[person]
                                     for pp in participles})
            elif key == 'W':
                expected = [{verb}]
            elif key in ('G', 'K', 'Y', 'YN'):
                rows = reference(verb, 'Y' if key == 'YN' else key)
                if key == 'K':
                    rows = rows[:1]
                for row in rows:
                    if not row:
                        continue
                    expected.append({('n’' if re.match(r'^[aeiouyàâäéèêëîïôöùûüœh]', form) else 'ne ') + form + ' pas'
                                     for form in row} if key == 'YN' else row)
            if len(actual) != len(expected):
                errors.append({'verb': verb, 'tense': key, 'reason': 'Incorrect person count',
                               'actual_count': len(actual), 'expected_count': len(expected)})
            for i, form in enumerate(actual):
                checked += 1
                if i >= len(expected) or form not in expected[i]:
                    errors.append({'verb': verb, 'tense': key, 'person': i, 'actual': form,
                                   'expected': sorted(expected[i]) if i < len(expected) else []})
    return checked, errors


def secondary_pattern(reference_dir, es, fr):
    result = {}
    mappings = {
        'es': {'presentIndicative': (1, 7), 'preteritIndicative': (8, 14),
               'imperfectIndicative': (15, 21), 'futureIndicative': (21, 27),
               'conditionalIndicative': (27, 33), 'presentSubjunctive': (35, 41),
               'imperfectSubjunctive': (41, 47)},
        'fr': {'P': (1, 7), 'I': (15, 21), 'J': (9, 15), 'F': (21, 27),
               'C': (27, 33), 'S': (36, 42), 'T': (42, 48)},
    }
    # Known differences independently resolved using DPD/Verbiste/Larousse.
    resolved = {'es': {'criar', 'guiar', 'huir', 'tropezar', 'haber'},
                'fr': {'asseoir', 'balayer', 'essayer', 'payer', 'pouvoir', 'interdire', 'contredire'}}
    for language, verbs in [('es', es), ('fr', fr)]:
        rows = {row[0]: row for row in csv.reader(line for line in
                (reference_dir / f'pattern-{language}.txt').read_text().splitlines()
                if line and not line.startswith(';;;'))}
        checked = 0
        differences = []
        for verb, table in verbs.items():
            if verb not in rows:
                continue
            for key, (start, stop) in mappings[language].items():
                forms = table.get(key, [])
                if language == 'fr' and verb in ('pleuvoir', 'falloir'):
                    continue
                for i, (actual, reference) in enumerate(zip(forms, rows[verb][start:stop])):
                    if not actual or not reference:
                        continue
                    checked += 1
                    if language == 'fr':
                        # Displayed French phrases have a subject and, for S/T, que.
                        actual = re.sub(r'^(?:que |qu’)?(?:je |j’|tu |il/elle/on |nous |vous |ils/elles )', '', actual)
                    if not alternatives(actual).intersection(alternatives(reference.replace('/', ' / '))):
                        differences.append({'verb': verb, 'tense': key, 'person': i,
                                            'actual': actual, 'reference': reference})
        unresolved = [item for item in differences if item['verb'] not in resolved[language]]
        result[language] = {'checked_cells': checked, 'resolved_variants_or_reference_errors': len(differences) - len(unresolved),
                            'unresolved': unresolved}
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--reference-dir', type=Path, default=Path('/tmp/verbs-linguistic-audit'))
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    es = data(ROOT / 'js/verbs.js', 'verbs')
    fr = data(ROOT / 'french/js/verbs.js', 'verbs')
    es_count, es_errors = audit_spanish(es, spanish_reference(args.reference_dir, es))
    fr_count, fr_errors = audit_french(fr, french_reference(args.reference_dir))
    secondary = secondary_pattern(args.reference_dir, es, fr)
    report = {'date': '2026-12-01', 'spanish': {'verbs': len(es), 'checked_cells': es_count, 'errors': es_errors},
              'french': {'verbs': len(fr), 'checked_cells': fr_count, 'errors': fr_errors},
              'secondary_pattern': secondary,
              'scope': 'Displayed forms and documented senses; accepted variants are not exhaustive. French has 522 direct Verbiste lemma lookups and two explicit family models.'}
    if args.output:
        args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if es_errors or fr_errors or any(value['unresolved'] for value in secondary.values()):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
