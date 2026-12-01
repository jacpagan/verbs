# French verb data

The bundled `data/lefff-conjugations.json` is the unmodified conjugation resource
from `french-verbs-lefff` 3.4.0, packaged by Ludan Stoecklé (copyright 2019).
It was downloaded from the npm release archive:
https://registry.npmjs.org/french-verbs-lefff/-/french-verbs-lefff-3.4.0.tgz

Upstream: https://github.com/RosaeNLG/rosaenlg/tree/master/packages/french-verbs-lefff

The underlying Lefff (Lexique des Formes Fléchies du Français) lexicon is
distributed under the Lesser General Public License for Linguistic Resources
(LGPLLR). That license also applies to the extracted resource and its derived
conjugation data in `js/verbs.js`. The complete resource license is included in
`data/LICENSE-LGPLLR.txt`. Lefff: https://inria.hal.science/inria-00521242

`tools/build_data.py` is the transformation source. It selects the glossary verbs,
adds person labels, combines auxiliary forms and past participles, and marks
subject agreement for verbs using être. `data/meanings.json` contains the
English glossary written for this edition. No third-party JavaScript library
is required in the browser.

The generator overrides the ordinary “solve” sense of résoudre to use résolu
and its agreements, rather than the rare résous participle from the raw table.
The raw resource remains unchanged. See [audit notes](../data/audit/README.md).
