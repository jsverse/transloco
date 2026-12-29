---
name: transloco-keys-manager
description: Manages Transloco translation keys and files with the unified `transloco` CLI (`@jsverse/transloco-cli`) - extracting keys from code and templates into translation files, finding missing or unused keys, marking dynamic keys, joining and splitting scope files, and configuring transloco.config.ts. Trigger when the user wants to install or run the Transloco CLI, run `transloco extract`, `transloco find`, `transloco join`, `transloco split` or `transloco init`, generate translation JSON from source, find missing or unused translation keys, edit transloco.config.ts, or replace the older transloco-keys-manager package.
license: MIT
metadata:
  author: Transloco maintainers
  version: '1.0'
---

# Transloco CLI and Keys Management

`@jsverse/transloco-cli` provides one `transloco` command for all of Transloco's tooling. This skill covers its key-related commands and the shared config file. For `validate`, `optimize` and `scoped-libs` see **transloco-plugins**, for `migrate` see **transloco-migration**.

## Setup

```bash
npm install -D @jsverse/transloco-cli@next # @next while v9 is a prerelease, `latest` is older
npx transloco init                         # config, translation files and npm scripts
```

- Requires Node.js `^22.18.0 || >=24`. `extract` and `find` also need `@angular/compiler >=20 <23` and `typescript >=5.8 <7`, so Angular 20 or later.
- Install the package before using `npx transloco`: no npm package is called `transloco`.
- `init` needs a terminal. Run it as an agent with `npx transloco init --yes --langs en es`, plus `--translations-path` when the default folder is not the one the loader reads. It refuses to overwrite an existing config, so after `ng add @jsverse/transloco`, which writes one, only add the scripts:

```json
"scripts": {
  "i18n:extract": "transloco extract",
  "i18n:find": "transloco find"
}
```

- Run `npx transloco <command> --help` for the flags instead of guessing them. The CLI is strict: flags are kebab-case, unknown flags fail, and languages are separated by spaces (`--langs en es`, not `en,es`).
- If a project uses `transloco-keys-manager extract` / `find`, replace them with `transloco extract` / `transloco find`. If it uses the `join`, `split` or `keys-manager` schematics, use `transloco join`, `transloco split` or `transloco init`.

**Projects still on Transloco v8:** with Angular 20 or later the CLI works, but v8 has no `marker` export the CLI can read, so mark keys with comments (below), and the config type comes from `@jsverse/transloco-utils`. With Angular below 20, `extract` and `find` can't run: keep the installed `@jsverse/transloco-keys-manager` 8.x until the upgrade.

## Global config (`transloco.config.ts`)

Read by the CLI only. It is separate from the runtime `provideTransloco({ config })`: setting an option in one has no effect on the other.

```typescript
import type { TranslocoGlobalConfig } from '@jsverse/transloco';

const config: TranslocoGlobalConfig = {
  rootTranslationsPath: 'public/i18n',
  langs: ['en', 'es'],
  scopePathMap: { feature: 'src/app/feature/i18n' },
  scopedLibs: ['projects/core'],
  keysManager: { sort: true },
};

export default config;
```

- `rootTranslationsPath`: the folder of the main translation files. The default folder for `extract`, `find`, `join`, `split` and string entries of `scopedLibs`. Set it to the folder the runtime loader reads.
- `langs`: the languages `extract` generates.
- `defaultLang`: the language `transloco join` leaves out by default.
- `scopePathMap`: scope name to folder, for scopes that don't live in `<rootTranslationsPath>/<scope>`, such as those with an inline loader. Once it is set, `join` and `split` only process the mapped scopes and the folders nested in them.
- `scopedLibs`: libraries whose translations `transloco scoped-libs` copies.
- `keysManager`: defaults for `extract` and `find`, in camelCase (`defaultValue`, `unflat`, `addMissingKeys`, ...).

Gotchas:

- Use `import type`. Node strips the types when it loads the file, and a plain `import { TranslocoGlobalConfig }` (which v8's `ng add` generated) stops the CLI with "does not provide an export named".
- A flag on the command line wins over the config.
- Keep the file at the workspace root. For another project of the workspace pass `--project <name>`; when `rootTranslationsPath` is outside that project, the CLI uses `<source root>/assets/i18n` of the project instead and says so on stderr.

## `transloco extract`

Adds the keys used in the sources to the translation files. By default it merges: existing translations stay and new keys get a placeholder value (`Missing value for '<key>'`).

It understands scopes from `provideTranslocoScope(...)` when a template key starts with the namespace (`t('admin.title')` goes to the scope's folder), the `prefix` input (`prefix: 'dashboard'` with `t('title')` gives `dashboard.title`), aliases and static ternaries (`(cond ? 'a' : 'b') | transloco`).

Two kinds of calls it gets wrong:

- `translateSignal('title')` under a provided scope is written to the **root** file, and so is one that gets a scope object (`{ scope: 'todos' }`), although both read `todos.title` at runtime. Pass the scope as a string, which works for both: `translateSignal('title', {}, 'todos')`. The same goes for `selectTranslate()`. When the scope has an inline loader, the string would bypass it, so keep the call and add a comment marker with the namespace, `t(todos.title)`.
- `translateObjectSignal()`, `translateObject()` and `selectTranslateObject()` are not extracted. List the keys inside the object in a comment marker.

- `--replace` discards existing translations. Never use it on files that hold real translations.
- `--remove-extra-keys` deletes every key that isn't found in the sources: keys built at runtime, keys read as an object, and scoped keys read with `translateSignal()` without a string scope (see above). Mark those first, and check `transloco find` before running it.
- Params passed as a variable don't prevent extraction: `translate('key', this.params)` still extracts `key`. Only the param names are unknown, which matters just for `{{params}}` in `--default-value`.
- It runs once and exits. To refresh keys during development, run it again, e.g. `"start": "transloco extract && ng serve"`.

### Keys the extractor can't see

A key built at runtime needs a comment listing the possible values. `t` is the default comment marker (`--marker` changes it):

```typescript
/** t(status.open, status.closed) */
getLabel(status: 'open' | 'closed') {
  return this.transloco.translate(`status.${status}`);
}
```

```html
<!-- t(status.open, status.closed) -->
```

- An HTML comment may hold nothing but markers, otherwise it is ignored.
- An HTML comment inside a block with a `prefix` inherits the prefix.

A static string that isn't passed to a translate call can be wrapped in `marker()` (v9), which returns the key unchanged:

```typescript
import { marker } from '@jsverse/transloco';

const titles = { username: marker('auth.username') };
```

`marker()` is recognised by its import from `@jsverse/transloco`, also under an alias. It has nothing to do with the `--marker` flag.

## `transloco find`

Compares the translation files with the sources and reports, per file, missing keys (used in code, absent from the file) and extra keys (in the file, not used in code).

- Exits with `1` when keys are missing, so it works as a CI check as it is. Add `--emit-error-on-extra-keys` to exit with `2` on extra keys as well.
- `--add-missing-keys` writes the missing keys instead of failing.
- An "extra" key may still be in use: built at runtime, read as an object, or read by a scoped `translateSignal()`. Look for that before deleting it.

## `transloco join` / `transloco split`

`join` merges the files of all scopes into one file per language, for a translation service for example, and `split` puts the translated files back. `join` empties its output folder first, and `split` only writes to files that exist, so create the scope files of a new language beforehand.

## Anti-patterns

- Don't add or remove keys by hand in every language file. Run `extract` and `find`.
- Don't pass a computed key to `marker()`. Only string literals are extracted; use a comment for the others.
- Don't look for a webpack plugin: v9 removed them.

## Docs

[Transloco CLI](https://jsverse.gitbook.io/transloco/developer-tools/transloco-cli) · [Global config](https://jsverse.gitbook.io/transloco/developer-tools/global-config) · [Keys extractor](https://jsverse.gitbook.io/transloco/developer-tools/keys-manager-tkm/keys-extractor)
