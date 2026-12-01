"""Apply the documented December 2026 linguistic audit corrections idempotently."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def read_js(path, name):
    return json.loads(path.read_text().split('var ' + name + ' = ', 1)[1].strip().rstrip(';'))


def main():
    verbs = read_js(ROOT / 'js/verbs.js', 'verbs')
    definitions = read_js(ROOT / 'js/definitions.js', 'definitions')
    patch = json.loads((ROOT / 'data/audit/spanish-corrections.json').read_text())
    for old, new in patch['renames'].items():
        verbs.pop(old, None)
        if old in definitions:
            definitions[new] = definitions.pop(old)
    verbs.update(patch['tables'])
    definitions.update({
        'desperezar': 'to stretch the limbs, to loosen up',
        'enfadar': 'to anger, to annoy', 'enojar': 'to anger, to annoy',
        'equivocar': 'to confuse, to mistake', 'fijar': 'to fix, to set',
        'interesar': 'to interest', 'preocupar': 'to worry, to concern',
        'llover': 'to rain (impersonal weather sense)',
        'nevar': 'to snow (impersonal weather sense)',
    })
    for verb, key, person, value in [
        ('criar', 'preteritIndicative', 0, 'crie'),
        ('criar', 'preteritIndicative', 2, 'crio'),
        ('guiar', 'preteritIndicative', 0, 'guie'),
        ('freír', 'preteritIndicative', 2, 'frio'),
        ('reír', 'preteritIndicative', 2, 'rio'),
        ('haber', 'presentIndicative', 2, 'ha'),
    ]:
        verbs[verb][key][person] = value
    participles = {
        'apagar': ['apagado'], 'bendecir': ['bendecido'], 'confesar': ['confesado'],
        'convertir': ['convertido'], 'describir': ['descrito', 'descripto'],
        'elegir': ['elegido'], 'escribir': ['escrito'], 'expresar': ['expresado'],
        'freír': ['frito', 'freído'], 'imprimir': ['imprimido', 'impreso'],
        'incluir': ['incluido'], 'inscribir': ['inscrito', 'inscripto'],
        'maldecir': ['maldecido'], 'nacer': ['nacido'], 'pagar': ['pagado'],
        'poseer': ['poseído'], 'subscribir': ['subscrito', 'subscripto'],
    }
    compound = {
        'presentPerfect': 'presentIndicative', 'pastPerfect': 'imperfectIndicative',
        'preteritPerfect': 'preteritIndicative', 'futurePerfect': 'futureIndicative',
        'conditionalPerfect': 'conditionalIndicative',
        'presentPerfectSubjunctive': 'presentSubjunctive',
        'pastPerfectSubjunctive': 'imperfectSubjunctive',
        'futurePerfectSubjunctive': 'futureSubjunctive',
    }
    for verb, choices in participles.items():
        for target, auxiliary in compound.items():
            verbs[verb][target] = [' / '.join(aux + ' ' + pp for pp in choices)
                                    for aux in verbs['haber'][auxiliary]]
    # An alternative must include its own negation or auxiliary, rather than
    # leaving a bare participle or an accidentally positive imperative.
    for table in verbs.values():
        for key, forms in table.items():
            for i, form in enumerate(forms):
                if not form:
                    continue
                alternatives = re.split(r'\s*(?:,| / )\s*', form)
                prefix = alternatives[0].rsplit(' ', 1)[0] if ' ' in alternatives[0] else ''
                alternatives = [prefix + ' ' + alt if prefix and ' ' not in alt else alt
                                for alt in alternatives]
                forms[i] = ' / '.join(dict.fromkeys(alternatives))
    # Preserve person positions using nulls; the renderer skips unavailable
    # persons without assigning the remaining form to the first-person label.
    for verb in ('llover', 'nevar'):
        verbs[verb] = {key: [None, None, forms[2], None, None, None]
                       for key, forms in verbs[verb].items()
                       if key not in ('imperative', 'negativeImperative')}
    allowed = {'presentIndicative', 'imperfectIndicative', 'presentSubjunctive',
               'imperfectSubjunctive', 'imperfectSubjunctive2', 'presentPerfect',
               'pastPerfect', 'presentPerfectSubjunctive', 'pastPerfectSubjunctive'}
    verbs['soler'] = {key: forms for key, forms in verbs['soler'].items() if key in allowed}
    for name, data in [('verbs', verbs), ('definitions', definitions)]:
        (ROOT / f'js/{name}.js').write_text(
            '// Audited corrections: see data/audit/README.md.\nvar ' + name + ' = '
            + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'Applied audited Spanish corrections to {len(verbs)} verbs.')


if __name__ == '__main__':
    main()
