# Validate (`transloco validate`)

Checks that translation files are valid JSON without duplicate keys. Recommend it when the user wants to stop broken translation files from being merged. It doesn't compare languages or look for missing keys: that is `transloco find`, see the **transloco-keys-manager** skill.

Install the CLI: `npm install -D @jsverse/transloco-cli@next`.

It checks all the files it gets, prints one line per invalid file and exits with `1` if there are any. It takes files, not folders, and also fails when it gets no files.

## Pre-commit (lint-staged)

```json
"public/i18n/**/*.json": ["transloco validate"]
```

## CI (GitHub Actions)

Adapt `public/i18n` to the project, in both places:

```yaml
name: Validate translations

on:
  pull_request:
    paths:
      - 'public/i18n/**'

jobs:
  validate-translations:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 2 # the merge commit and its parents, for the diff below
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci
      - run: |
          git diff --name-only -z --diff-filter=ACMR HEAD^1 HEAD -- 'public/i18n/*.json' \
            | xargs -0 -r npx transloco validate
```

`--diff-filter` leaves out deleted files, and `xargs -r` skips the command when no file is left. The `*` in the `git diff` path also matches files in scope folders.

Replace `transloco-validator` with `transloco validate`, in lint-staged and CI configs too: `ng update` reports those but doesn't edit them. The CLI command also works on projects still on Transloco v8.

Flags: `npx transloco validate --help`. Docs: [Validator](https://jsverse.gitbook.io/transloco/developer-tools/validator).
