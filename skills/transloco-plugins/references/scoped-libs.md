# Scoped libraries (`transloco scoped-libs`)

Copies the translation files that a library ships into the application that uses it, for monorepo libraries and for packages in `node_modules`. An app can only load translations from its own public folder, so the files have to be there.

## Setup

1. In the library, provide the scope and use it: `provideTranslocoScope('core')`, then `t('core.title')`.
2. In the library's `package.json`, list its scopes. `path` is relative to that file:

   ```json
   {
     "name": "@app/core",
     "i18n": [{ "scope": "core", "path": "src/lib/i18n" }]
   }
   ```

3. In the app's `transloco.config.ts` (see the global config section of the **transloco-keys-manager** skill), list the libraries:

   ```typescript
   import type { TranslocoGlobalConfig } from '@jsverse/transloco';

   const config: TranslocoGlobalConfig = {
     rootTranslationsPath: 'public/i18n',
     scopedLibs: ['projects/core', '@acme/ui'],
   };

   export default config;
   ```

   A string entry is copied to `rootTranslationsPath`, which has no default: without it the library is skipped and the command exits with `1`. To choose the folders, use objects for all entries: `{ src: 'projects/core', dist: ['projects/shop/public/i18n'] }`.

4. Install the CLI (`npm install -D @jsverse/transloco-cli@next`) and add a script:

   ```json
   "scripts": {
     "i18n:libs": "transloco scoped-libs"
   }
   ```

Run it before every build. During development run `transloco scoped-libs --watch` in a second terminal, next to the dev server.

## Rules

- Edit the files in the library, never the copies.
- The copies are added to `.gitignore`, but only when the working directory already has one. They are then missing from a fresh checkout, so CI has to run the command before building. Pass `--skip-gitignore` to commit them instead.

## Join strategy

By default each scope is copied to `<dist>/<scope>/<lang>.json`, which the usual loader finds. With `"strategy": "join"` in the library's `i18n` entry, the scopes of all libraries go to one `<dist>/<lang>.vendor.json` with a key per scope. This saves requests, but there is no file per scope anymore, so the loader has to handle it:

```typescript
getTranslation(lang: string, data?: TranslocoLoaderData) {
  if (!data?.scope) {
    return this.http.get<Translation>(`/i18n/${lang}.json`);
  }

  // A scoped request comes as "<scope>/<lang>", and a scope can contain slashes
  const realLang = lang.split('/').pop();

  return this.http
    .get<Record<string, Translation>>(`/i18n/${realLang}.vendor.json`)
    .pipe(map((vendor) => vendor[data.scope!]));
}
```

- Return `vendor[scope]` alone. Transloco adds the scope prefix itself, so returning `{ [scope]: ... }` gives `core.core.title`.
- This loader assumes that every scope is joined. If the app has scopes of its own, load `/i18n/${lang}.json` for those.

Replace the `transloco-scoped-libs` command with `transloco scoped-libs`, and its webpack plugin, which v9 removed, with `--watch`. The CLI command also works on projects still on Transloco v8, where the config type comes from `@jsverse/transloco-utils`.

Flags: `npx transloco scoped-libs --help`. Docs: [Scoped library extractor](https://jsverse.gitbook.io/transloco/developer-tools/scoped-library-extractor).
