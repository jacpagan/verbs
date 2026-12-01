# Conjugatronix — Spanish and French

A free static verb lookup for Spanish (477 verbs) and French (524 verbs).
Production domain: `https://verbs.jpagan.com`.

## Usage

1. Open `index.html` in your browser and choose Spanish or French.
2. Filter verbs by root or meaning.
3. Select a verb to view its conjugations instantly.

Both editions share `css/style.css` and `js/script.js`; language-specific
configuration and data keep their grammar separate. Search ignores accents
and prioritizes an exact verb match. Spanish forms show their person labels.
Both apps label verbs and filter by vocabulary level. French uses published
FLELex/Beacco estimates (522 of 524 verbs); Spanish reports the first observed
ELELex learning-material level (454 of 477 verbs), not an expert difficulty rating.
Unmatched entries remain **Not rated**. Spanish's source does not cover C2.
See [CEFR data sources and methodology](data/cefr/README.md).

French data credits, licenses, limitations and regeneration instructions are in
[french/README.md](french/README.md) and [french/THIRD_PARTY.md](french/THIRD_PARTY.md).

## Checks

```sh
node --test tests/*.test.js french/tests/*.test.js
python3 french/tools/build_data.py
python3 tools/build_cefr.py
```

## Hosting

Production serves static files through a dedicated nginx virtual host on the
existing shared AWS server, alongside the Puerto Rico and songwriting sites.
GitHub Pages certificate issuance stalled despite valid DNS, so production
uses the established shared-host deployment route and its own Let's Encrypt
certificate instead. No new instance, container, database, or paid API is used.

The Route 53 record is `verbs` / `A` / the existing shared server address /
TTL 300. Other domains' DNS and application configurations remain independent.
Do not recreate the earlier GitHub Pages CNAME for the production hostname.

AWS access uses the existing production GitHub Actions OIDC role in
`jacpagan/practica`, even when local AWS CLI credentials are invalid. The
isolated `codex/verbs-hosting` operational branch contains the installer,
checksum manifest, DNS guard, and registered debug workflow override. It
fetches the pinned public source, verifies every asset hash, validates nginx
before reloading, and creates a separate automatically renewed certificate.
Releases live under `/opt/verbs/releases/<source-commit>` with an atomic
`current` symlink; `/health.json` reports the deployed source commit.
Do not merge this branch-specific workflow over Practica's general debug
workflow. The earlier CNAME-only operation in PR #42 is superseded.

Verified production release on December 1, 2026:

- Source: `ad80115afc19005c4a18875bb75739594693229a`.
- Successful deployment: [run 46754343447](https://github.com/jacpagan/practica/actions/runs/46754343447).
- Operational changes: [draft PR #43](https://github.com/jacpagan/practica/pull/43).
- The home, Spanish, French and health pages pass HTTPS verification; HTTP
  redirects to HTTPS. All 16 deployed files match their source SHA-256 hashes.
- Browser checks passed for language navigation, Spanish person labels and
  definitions, accent-insensitive French search, English-meaning search,
  expandable compound tenses and the empty state. The latest update passed
  nine automated checks plus live French/Spanish level-filter and unrated-entry
  browser checks. French now contains 524 verbs and sourced vocabulary labels.
- The homepage, Practica, Puerto Rico, songwriting, Quote Speak and the
  languages alias all returned HTTP 200 after deployment.

This checkout retains the original Spanish repository as `origin`. The
`verbs` remote stores this combined edition: `git push verbs HEAD:main`.
Production updates also require updating the pinned source commit and hashes
in the hosting branch and dispatching its workflow; pushing source alone does
not update the shared host.

## License

Application code: MIT. French verb data: LGPLLR, with the full license and
transformation source bundled under `french/`. CEFRLex source extracts and
derived vocabulary-level data: CC BY-NC-SA 4.0, documented under `data/cefr/`.

