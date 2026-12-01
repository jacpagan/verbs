# Conjugation audit — December 1, 2026

The audit covers all 1,001 glossary verbs: **67,406 Spanish and 48,573 French
nonempty displayed cells (115,979 total)**, including compounds, imperatives
and displayed progressive periphrases. The saved [results](latest-results.json)
have no unresolved differences within the documented models. This is a
morphological check for the documented senses, not certification of every
possible usage, regional form, agreement context or pronunciation.

## Three checks

1. Spanish forms are compared with the deterministic known-verb tables in
   [@jirimracek/conjugate-esp 2.3.6](https://www.npmjs.com/package/@jirimracek/conjugate-esp).
   Formal imperative persons, pronominal clitics and composed progressives
   are checked explicitly. The package is MIT; its [license](LICENSE-conjugate-esp.txt)
   accompanies the correction extract. No ML predictions are used.
2. French forms are independently generated from
   [Verbiste 0.1.49](https://distfiles.macports.org/verbiste/verbiste-0.1.49.tar.gz)
   (GPL-2.0 reference used only in the local audit, not shipped in the app).
   This includes subject elision, negation, auxiliary selection and marked
   agreement. 522 lemmas match directly; refaire uses the faire model and
   télécharger uses the charger model. Spanish subscribir is checked against
   the accepted suscribir spelling with its bs spelling restored.
3. A second comparison uses the pinned
   [Pattern lexical tables](https://github.com/clips/pattern/tree/af754685cca3713db0abc4f020f2e94467c19d85/pattern/text):
   14,283 Spanish and 21,714 French cells. Dictionary review resolves older
   spelling, accepted alternatives and errors in the references. There are
   9 Spanish and 93 French resolved differences, with none left unresolved.
   These sources are corroboration, not three fully independent linguistic
   authorities: lexical resources can share underlying material.

## Corrections

Spanish tables for atener, bañar, quejar, reñir, soñar and tañer contained forms
of other verbs; atrever and desperezar were empty. The modern senses shown
for abstenerse, atenerse, apoderarse, atreverse and quejarse now include their
pronominal spelling and clitics. Further corrections separate auxiliary ha
from existential hay, expand complete alternative phrases, use modern
one-syllable spelling, remove adjectival participles from compound tenses,
and restrict weather and soler forms to the documented usage. 2,322 previously
nonempty Spanish cells changed or were normalized across 39 verbs; this is
not a count of distinct grammatical errors. Unavailable cells were also removed.

French résoudre now uses résolu for “solve,” including its compound tenses:
43 cells changed. The raw Lefff data is retained unchanged. French source
and derived-resource licensing remain documented in
[THIRD_PARTY.md](../../french/THIRD_PARTY.md).

Dictionary decisions include RAE guidance for
[soler](https://www.rae.es/dpd/soler),
[bendecir](https://www.rae.es/dpd/bendecir),
[maldecir](https://www.rae.es/dpd/maldecir),
[freír](https://www.rae.es/dpd/fre%C3%ADr),
[describir](https://www.rae.es/dpd/describir),
[inscribir](https://www.rae.es/dpd/inscribir),
[reír](https://www.rae.es/dpd/re%C3%ADr) and
[atener](https://www.rae.es/dpd/atener); Larousse for
[résoudre](https://www.larousse.fr/conjugaison/francais/resoudre/8017),
[protéger](https://www.larousse.fr/conjugaison/francais/prot%C3%A9ger/7141),
[refaire](https://www.larousse.fr/conjugaison/francais/refaire/7608) and
[contredire](https://www.larousse.fr/conjugaison/francais/contredire/1935).
The audit script records accepted reference differences rather than changing
correct app forms to match outdated or incorrect references.

## Reproduce

From the repository root:

```sh
python3 tools/fetch_audit_references.py
python3 tools/apply_conjugation_corrections.py
python3 french/tools/build_data.py
python3 tools/build_cefr.py
python3 tools/audit_conjugations.py --output /tmp/verbs-linguistic-audit/results.json
node --test tests/*.test.js french/tests/*.test.js
```

The fetch script pins versions and checks integrity/hashes. Reference archives
are held outside the repository. The app bundles the minimal MIT Spanish
correction extract, not the GPL reference lexicons. Alternative spellings,
regional paradigms such as voseo, French reflexive verbs outside the glossary,
and sentence-dependent direct-object agreement are not exhaustively covered.
Audio speaks a single model example per row using an available device voice;
it is not a human recording or pronunciation assessment.
