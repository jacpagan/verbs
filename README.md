# Conjugatronix — Spanish and French

A free static verb lookup for Spanish (477 verbs) and French (185 verbs).
Production domain: `https://verbs.jpagan.com`.

## Usage

1. Open `index.html` in your browser and choose Spanish or French.
2. Filter verbs by root or meaning.
3. Select a verb to view its conjugations instantly.

Both editions share `css/style.css` and `js/script.js`; language-specific
configuration and data keep their grammar separate. Search ignores accents
and prioritizes an exact verb match. Spanish forms show their person labels.

French data credits, licenses, limitations and regeneration instructions are in
[french/README.md](french/README.md) and [french/THIRD_PARTY.md](french/THIRD_PARTY.md).

## Checks

```sh
node --test tests/*.test.js french/tests/*.test.js
python3 french/tools/build_data.py
```

## Hosting

The public `jacpagan/verbs` repository is served by GitHub Pages from `main` at
the repository root. `.nojekyll` keeps publication buildless; `CNAME` records
the intended domain. No backend, paid API, or new AWS hosting is required.

Configure `verbs.jpagan.com` in GitHub Pages before creating its Route 53
record: `verbs` / `CNAME` / `jacpagan.github.io` / TTL 300. Enable Enforce HTTPS
after GitHub provisions the certificate. Existing `jpagan.com` and
`languages.jpagan.com` records are independent and should be preserved.

AWS access is available through the existing production GitHub Actions OIDC
role in `jacpagan/practica`, even when local AWS CLI credentials are invalid.
The isolated `codex/verbs-dns` operational branch and
[draft PR #42](https://github.com/jacpagan/practica/pull/42) record the exact
inspect/apply operation for this CNAME. It creates only an absent record and
refuses to overwrite a different target. It does not provision AWS hosting or
change the existing application servers. Do not merge the branch-specific
debug workflow over Practica's general debug workflow.

This checkout retains the original Spanish repository as `origin`. The
`verbs` remote publishes this combined edition: `git push verbs HEAD:main`.

## License

Application code: MIT. French verb data: LGPLLR, with the full license and
transformation source bundled under `french/`.

