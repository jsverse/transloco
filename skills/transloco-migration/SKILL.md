---
name: transloco-migration
description: Guides migrating an Angular project to Transloco from ngx-translate or Angular's built-in i18n with the `transloco migrate` CLI commands, and upgrading between Transloco major versions (including the v8-to-v9 breaking changes and the move from the older tooling packages to the `transloco` CLI). Trigger when the user mentions ngx-translate, @angular/localize / i18n attributes, upgrading @jsverse/transloco, ng update for Transloco, or breaking changes / deprecated Transloco APIs.
license: MIT
metadata:
  author: Transloco maintainers
  version: '1.0'
---

# Transloco Migration

Use this skill for one-time transitional work, not everyday Transloco usage (see **transloco-core** for that).

## 1. Confirm the starting point

Check `package.json` for `@ngx-translate/core`, `@angular/localize`, `@ngneat/transloco*` and `@jsverse/transloco*`, and for the Angular version, then pick the Transloco major from the compatibility table in **transloco-core**. Transloco v8 is the stable line and works on Angular 20 and later too; v9 is a prerelease (`next`) and needs Angular 20 or later. Use v9 only when the project has it or the user asks for it.

For the unmaintained `@ngneat/transloco*` scope, replace the packages and imports with `@jsverse/transloco*`, then apply the [breaking changes](https://github.com/jsverse/transloco/blob/master/BREAKING_CHANGES.md) of every major crossed. It isn't only a rename: v7 also changed the transpiler and `setTranslationKey` signatures.

## 2. Migrating from ngx-translate or Angular i18n

Both migrations rewrite files in place and don't set Transloco up, so follow this order.

1. Commit all work.
2. Set up Transloco. This writes the providers, the loader, the translation files and `transloco.config.ts`:

   ```bash
   ng add @jsverse/transloco --langs en,es --skip-confirmation      # v8, stable
   ng add @jsverse/transloco@next --langs en,es --skip-confirmation # v9
   ```

   Without a terminal `ng add` fails unless `--skip-confirmation` is passed. Pass `--ssr` for an SSR app, and `--project` in a workspace with several projects. For Nx, install the package and run `nx g @jsverse/transloco:ng-add --project <name>`. Make sure the generated loader and `rootTranslationsPath` point to the folder that holds the app's translation files.

3. Install the CLI: `npm install -D @jsverse/transloco-cli@next`. It needs Node.js `^22.18.0 || >=24`.
4. Run the migration (below) and go through everything it printed. It lists what it left alone with file and line.
5. Review the diff, build, run the tests, and only then remove the old library, its providers and its loader.

Don't rewrite files by hand or with find/replace before running the command. Use the commands below in place of the `ngx-migrate` and `ng-migrate` schematics, which are superseded.

**Angular below 20:** `migrate ngx-translate` runs there, but npm refuses to install the CLI next to an older `@angular/compiler`. Run it without installing: `npx @jsverse/transloco-cli@next migrate ngx-translate`. `migrate angular-i18n` parses templates with `@angular/compiler`, and the CLI only supports versions 20 to 22 of it, so upgrade Angular first.

### ngx-translate

```bash
npx transloco migrate ngx-translate --input src/app
```

It migrates templates (inline ones too), imports, injections and service calls. Check by hand:

- Members without a counterpart stay in place and are reported: `set()`, `addLangs()`, `getLangs()`, `reloadLang()`, `resetLang()`, `currentLoader` and others. `set(key, value, lang)` is not `setTranslation(translation, lang)`; the closest call is `setTranslationKey(key, value, { lang })`. `getBrowserLang()` and `getBrowserCultureLang()` are functions exported by `@jsverse/transloco`, not service methods.
- `getTranslation()` and `setTranslation()` exist in both libraries with different arguments, and are **not** reported.
- `onLangChange` becomes `langChanges$`, which emits the language string, not an event. Handlers that read more than `event.lang` are reported.
- Service calls in spec files are not migrated, only their imports and injections.

[Guide](https://jsverse.gitbook.io/transloco/migration-guides/migrate-from-ngx-translate)

### Angular i18n

```bash
npx transloco migrate angular-i18n --input src/app --langs en es
```

It replaces marked texts in `.html` templates with the `transloco` pipe and adds them to one file per language. Existing keys in those files are kept.

- The key is the custom id as written, otherwise the text in kebab-case (`My sample string` gives `my-sample-string`).
- A meaning (before the `|`) becomes the parent object, and a description becomes a `<key>.comment` entry next to the key, a note for translators that never needs to ship. `i18n="ctx|desc@@myId"` gives `{ "ctx": { "myId": "...", "myId.comment": "desc" } }`, read as `'ctx.myId' | transloco`.
- Every language file gets the source text. The other languages still have to be translated, or filled from existing XLIFF files.
- Add `TranslocoPipe` to the `imports` of every component whose template changed. The command doesn't touch TypeScript, so inline templates and `$localize` calls are left to you as well.
- Marks it can't convert (nested elements, interpolations, ICU without an id) are reported.

[Guide](https://jsverse.gitbook.io/transloco/migration-guides/migrate-from-angulars-i18n)

## 3. Upgrading Transloco v8 to v9

v9 is a prerelease on the `next` tag, so confirm that the user wants it. Upgrade Angular to 20 or later first, and commit.

```bash
ng update @jsverse/transloco --next
```

Don't use `nx migrate` for the prereleases: it silently skips the migration until 9.0.0 is stable. In an Nx workspace, wait for the stable release or apply the changes below by hand.

**Applied automatically**

- `translocoRead` becomes `translocoPrefix`, and the `read` microsyntax key becomes `prefix`, in external and inline templates.
- `provideGlobalTranslateFn()` is added to applications that import the standalone `translate()` or `translateObject()`.
- `marker` and `TranslocoGlobalConfig` are imported from `@jsverse/transloco`, `getGlobalConfig` from `@jsverse/transloco-cli`.
- npm scripts that ran the older tools run `transloco extract`, `find`, `validate`, `optimize` or `scoped-libs`, and `@jsverse/transloco-cli` is added to `devDependencies`.

**Reported, needs a follow-up by hand**

- Templates that can't be parsed (skipped), and elements that set both `translocoRead` and a dynamic prefix: the read is **dropped**, so check that the prefix is never empty.
- npm scripts it can't translate safely, and CI pipelines, git hooks, lint-staged configs, Dockerfiles, `project.json` and `angular.json` that run the older tools. These are never edited.
- Superseded packages. They stay in `package.json`: remove them once nothing uses them.
- References to the removed webpack plugins. Run `transloco extract` before the dev server, or `transloco scoped-libs --watch` next to it.
- `extract` now writes to `rootTranslationsPath` instead of `<source root>/assets/i18n`, when the project has files in the old folder.
- A Node.js version outside `^22.18.0 || >=24`, which the CLI needs.

**Not handled by the migration**

- **SSR:** keep `provideGlobalTranslateFn()`. It does nothing on the server, where `translate()` returns `''`, so use `TranslocoService` for text rendered there.
- **Multi-instance micro-frontends:** remove `provideGlobalTranslateFn()` and inject `TranslocoService`. The function is shared, so the last application to start wins.
- **Peer dependencies:** Angular 20 or later and rxjs `^6.5.3 || ^7.4.0`. `ng update` stops when they aren't met.

[Migrate to v9](https://jsverse.gitbook.io/transloco/migration-guides/migrate-to-v9) · [Breaking changes](https://github.com/jsverse/transloco/blob/master/BREAKING_CHANGES.md), which wins if this file disagrees.
