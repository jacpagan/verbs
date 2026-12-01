# Conjugatronix — French

A French equivalent of the Spanish verb lookup. Open `index.html` directly
in a browser with the full project folder present; shared CSS and interaction
code live in the parent folder. No installation, build, API key, or network is required.

Search by French infinitive or English meaning. Accents are optional when
searching (`etre` finds `être`). The first matching verb loads automatically.
Expand tense groups to see indicative, compound, conditional, subjunctive,
imperative, infinitive, and participle forms, with French person labels.

The curated glossary covers common French verbs, including irregulars and
spelling changes. Literary tenses are labeled. Defective verbs omit unavailable
forms; weather `pleuvoir` and impersonal `falloir` show only `il` forms. Reflexive
verbs are outside this edition's glossary.
The source supplies one standard variant per form; alternative accepted
spellings and conjugations are not exhaustively listed.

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
