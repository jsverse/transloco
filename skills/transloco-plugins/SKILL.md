---
name: transloco-plugins
description: Guides selection and setup of official @jsverse/transloco plugins and build tooling - locale/l10n formatting, ICU messageformat, persisting the active language or loaded translations, preloading languages, and the `transloco validate`, `transloco optimize` and `transloco scoped-libs` CLI commands. Trigger when the user needs date/number/currency formatting, plurals/gender rules, remembering the user's language across sessions, caching translation files, preloading languages, validating i18n JSON, shrinking translation bundles for production, or sharing translations from a publishable Angular library.
license: MIT
metadata:
  author: Transloco maintainers
  version: '1.0'
---

# Transloco Plugins and Build Tooling

Opt-in additions to core Transloco (see the **transloco-core** skill for the base API). Pick the one that matches the need, don't hand-roll what these already provide.

## Runtime plugins

| Need                                                     | Package                                   | Reference                                                                |
| -------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| Format dates/numbers/currency/percent per locale         | `@jsverse/transloco-locale`               | [references/locale.md](references/locale.md)                             |
| ICU plural/select/gender syntax in translations          | `@jsverse/transloco-messageformat`        | [references/messageformat.md](references/messageformat.md)               |
| Remember the user's active language across sessions      | `@jsverse/transloco-persist-lang`         | [references/persist-lang.md](references/persist-lang.md)                 |
| Cache loaded translation files (reduce network requests) | `@jsverse/transloco-persist-translations` | [references/persist-translations.md](references/persist-translations.md) |
| Eagerly preload languages during idle time               | `@jsverse/transloco-preload-langs`        | [references/preload-langs.md](references/preload-langs.md)               |

Install the same major as the project's `@jsverse/transloco`. It is not the Angular major: take it from the compatibility table in **transloco-core**. Use the `@next` tag only when the project is on Transloco v9, which is a prerelease.

## CLI commands

These come with `@jsverse/transloco-cli`, not with packages of their own.

| Need                                                       | Command                 | Reference                                              |
| ---------------------------------------------------------- | ----------------------- | ------------------------------------------------------ |
| Reject invalid JSON and duplicate keys (pre-commit, CI)    | `transloco validate`    | [references/validator.md](references/validator.md)     |
| Flatten and minify the translation files of a build        | `transloco optimize`    | [references/optimize.md](references/optimize.md)       |
| Copy the translations a library ships into the application | `transloco scoped-libs` | [references/scoped-libs.md](references/scoped-libs.md) |

- Install with `npm install -D @jsverse/transloco-cli@next` while v9 is a prerelease: the `latest` tag is older. It needs Node.js `^22.18.0 || >=24`.
- These three commands also work on projects still on Transloco v8. With Angular below 20, npm refuses to install the CLI next to the older `@angular/compiler`, so run them as `npx @jsverse/transloco-cli@next <command>`.
- Don't add `@jsverse/transloco-validator`, `@jsverse/transloco-optimize` or `@jsverse/transloco-scoped-libs`. They are superseded: where a project has them, replace their commands with the ones above.
- To extract keys or find missing ones, use the **transloco-keys-manager** skill.

## Anti-patterns

- Don't write custom `Intl.DateTimeFormat`/`Intl.NumberFormat` pipes when `transloco-locale` already provides `translocoDate`/`translocoCurrency`/`translocoDecimal`/`translocoPercent`.
- Don't build plural or gender logic with a functional transpiler, use `transloco-messageformat`.
- Don't write your own cache invalidation, use the `ttl` and `storageKey` options of `transloco-persist-translations`.
- Don't copy a library's translation files into the app by hand, run `transloco scoped-libs`.
