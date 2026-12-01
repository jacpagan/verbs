# Conjugatronix — French

A French equivalent of the Spanish verb lookup. Open `index.html` directly
in a browser with the full project folder present; shared CSS and interaction
code live in the parent folder. No installation, build, or API key is required for lookup. Pronunciation uses
available device/browser French voices; some voices may require a network.

Search by French infinitive or English meaning. Accents are optional when
searching (`etre` finds `être`). The first matching verb loads automatically.
Expand tense groups to see indicative, compound, conditional, subjunctive,
imperative, infinitive, and participle forms, with French person labels.

The curated glossary covers 524 French verbs, including irregulars and
spelling changes. English and French tense names appear together, with speakers for both forms
and French tense names. Literary tenses are labeled. Defective verbs omit unavailable
forms; weather `pleuvoir` and impersonal `falloir` show only `il` forms. Reflexive
verbs are outside this edition's glossary.
The source supplies one standard variant per form; alternative accepted
spellings and conjugations are not exhaustively listed.

Vocabulary badges and a CEFR level filter use published **FLELex / Beacco**
estimates. 522 verbs have a matching level; two remain **Not rated**. These
labels describe vocabulary, not every meaning or conjugated tense. The source
covers A1–C2; this everyday-verb selection currently has matches through C1.
See [the data notes](../data/cefr/README.md) for the methodology and separate
CC BY-NC-SA 4.0 license.

With être, `(e)` marks feminine agreement and `s` marks plural agreement;
`vous` forms show plural agreement (singular polite vous takes singular
agreement). Compound tenses show subject agreement; agreement with a preceding
direct object depends on sentence context. Verbs such as sortir, monter,
descendre, entrer, rentrer, and retourner use their intransitive être sense.
Their transitive uses take avoir. Passer shows its transitive avoir sense.

To regenerate the bundled browser data:

```sh
python3 tools/build_data.py
```

Run the data and interaction checks with `node --test tests/*.test.js`.
See [THIRD_PARTY.md](THIRD_PARTY.md) for data provenance and licensing.
