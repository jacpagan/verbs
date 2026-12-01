# Vocabulary levels: CEFRLex

These are vocabulary-level guides, not proficiency certificates or ratings of
every meaning, construction, or conjugated tense. A familiar A1 verb can still
have advanced uses. Missing entries are marked **Not rated**, never C2.

## French

`fr.tsv` preserves all verb rows (`VER`) from **FLELex / Beacco**, TreeTagger
version, retrieved December 1, 2026:
https://cental.uclouvain.be/cefrlex/static/resources/fr/FleLex_TT_Beacco.tsv

Original download SHA-256: `e0cbdb672fa4f83155acec4c8f01f179b30be08cb3d2d6cf0d9f25042b01e3d4`.

`french/js/levels.js` uses the resource's published `level` field for an exact
infinitive match. These are **estimated vocabulary levels**, combining expert
reference descriptions and corpus frequencies; this app does not assign them.

Citation: Pintard, A. and François, T. (2020). Combining expert knowledge with
frequency information to infer CEFR levels for words. READI, pp. 85–92.
https://aclanthology.org/2020.readi-1.13/

Also: François, T., Gala, N., Watrin, P. and Fairon, C. (2014). FLELex: a graded
lexical resource for French foreign learners. LREC 2014.
https://cental.uclouvain.be/cefrlex/flelex/download/

## Spanish

`es.tsv` preserves all verb rows (FreeLing tags starting with `V`) from
**ELELex**, retrieved December 1, 2026:
https://cental.uclouvain.be/cefrlex/static/resources/es/ELELex.tsv

Original download SHA-256: `87a28dc6d3c5c2344883698f7bc77e259bd42212446ac2b52761a3fc8f5f26cf`.

ELELex supplies observed frequencies, not a single official level per word.
`js/spanish-levels.js` therefore reports the **first observed CEFR level**:
the earliest A1–C1 column with frequency greater than zero, matching the exact
infinitive. Multiple verb rows use the earliest observed level. This is a
transparent descriptive corpus measure, not an expert difficulty rating.
The source does not cover C2; an unlisted verb is not evidence of C2 difficulty.
Resource attribution: Centre de traitement automatique du langage (CENTAL),
Université catholique de Louvain, CEFRLex project. The resource page lists its
reference article as forthcoming.
https://cental.uclouvain.be/cefrlex/elelex/download/

## License and reproduction

The original resources, bundled verb-row extracts, and derived level data are
licensed **Creative Commons Attribution–NonCommercial–ShareAlike 4.0**:
https://creativecommons.org/licenses/by-nc-sa/4.0/

Changes: selected verb rows; matched app infinitives; extracted French levels
and computed earliest Spanish observations; converted app matches to JavaScript.
The license applies to this dataset and its derivatives, separately from the
application code's MIT license and French conjugation data's LGPLLR license.

Regenerate runtime labels offline with `python3 tools/build_cefr.py`.
