# Conjugatronix — Spanish and French

A free static verb lookup for Spanish (477 verbs) and French (524 verbs).
Production domain: `https://verbs.jpagan.com`.

## Usage

1. Open `index.html` in your browser and choose Spanish or French.
2. Filter verbs by root or meaning.
3. Select a verb to view its conjugations instantly.
4. Tap a speaker to hear an infinitive, conjugated form, or native tense name.
   Listen plays the selected item, Repeat replays the last item, Slower toggles
   the pace, and Stop ends speech. Selection never autoplays. Use ordinary
   Tab navigation and Enter/Space to activate buttons.

Tense and mood labels show English alongside Spanish or French. Speech uses
available device/browser voices; pronunciation quality and availability vary.
No paid speech API is used. A row with alternatives speaks one model example,
not every variant. No single-letter shortcuts intercept typing.

The December 2026 conjugation audit checks 115,979 displayed cells across both
languages, with a second lexical comparison and dictionary review of exceptions.
It repaired wrong-root tables, empty tables, reflexive senses, participles and
defective/impersonal scope. See [audit scope, sources and results](data/audit/README.md).

Both editions share `css/style.css` and `js/script.js`; language-specific
configuration and data keep their grammar separate. Search ignores accents
and prioritizes an exact verb match. Spanish forms show their person labels.
Both apps label verbs and filter by vocabulary level. French uses published
FLELex/Beacco estimates (522 of 524 verbs); Spanish reports the first observed
ELELex learning-material level (451 of 477 verbs), not an expert difficulty rating.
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

- Source: `04c4f84523115f9e82fe8d76485ceb0b16a73108`.
- Successful deployment: [run 46761749753](https://github.com/jacpagan/practica/actions/runs/46761749753).
- Operational changes: [draft PR #43](https://github.com/jacpagan/practica/pull/43).
- The home, Spanish, French and health pages pass HTTPS verification; HTTP
  redirects to HTTPS. All 20 deployed assets match their source SHA-256 hashes.
- All 16 automated tests pass. The full conjugation audit checks 115,979
  displayed cells with no unresolved differences for the documented senses.
- Browser checks cover French/Spanish speech events, native tense-name audio,
  slower playback, corrected French compounds and Spanish impersonal forms,
  bilingual labels, mobile width and clearing audio when no results remain.
  Changing speed stops playback; the next deliberate Listen uses the new speed.
- Pronunciation follows the relevant Xbox Accessibility Guidelines for
  [consistent navigation](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/112)
  and [clear context](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/114):
  ordinary labeled controls in consistent order, visible focus, 44-pixel minimum
  speaker targets, explicit playback/speed states, and reduced-motion support.
  These are design references, not a claim of full XAG conformance. There are
  no controller features, controller-letter badges or gamepad input handlers.
  Browser speech checks do not independently certify voice quality.

This checkout retains the original Spanish repository as `origin`. The
`verbs` remote stores this combined edition: `git push verbs HEAD:main`.
Production updates also require updating the pinned source commit and hashes
in the hosting branch and dispatching its workflow; pushing source alone does
not update the shared host.

## License

Application code: MIT. French verb data: LGPLLR, with the full license and
transformation source bundled under `french/`. CEFRLex source extracts and
derived vocabulary-level data: CC BY-NC-SA 4.0, documented under `data/cefr/`.

