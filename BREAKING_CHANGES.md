# Transloco v9

Most of the changes below are applied automatically:

```bash
ng update @jsverse/transloco   # Angular CLI
nx migrate @jsverse/transloco  # Nx
```

## Transloco

- Removed the deprecated `translocoRead` input, use `translocoPrefix` instead. In the structural form the `read` microsyntax key becomes `prefix`.
- `translate()` and `translateObject()` now require `provideGlobalTranslateFn()` in the providers. Without it they return `''` / `[]` and warn in dev mode. `ng update` adds `provideGlobalTranslateFn()` to the providers of every application whose code imports `translate()` or `translateObject()`. On the server it does nothing, so `translate()` returns `''` while rendering there, and an SSR application keeps it for the browser. In a multi-instance micro-frontend setup, where several application instances share the one module-level service and the last one wins, remove it by hand after the update and inject `TranslocoService` instead.
- `@angular/core` peer dependency is now `>=v20`.
- `rxjs` peer dependency is now `^6.5.3 || ^7.4.0`.
- `marker`, which marks a key for extraction, is now exported by `@jsverse/transloco`. It used to come from `@jsverse/transloco-keys-manager/marker`, which was removed (see Transloco Keys Manager below).
- `@jsverse/transloco` no longer depends on `@jsverse/transloco-utils`. The `TranslocoGlobalConfig` type is now exported by `@jsverse/transloco`, and `getGlobalConfig` by `@jsverse/transloco-cli`. `ng update` rewrites these imports, and adds `@jsverse/transloco-cli` to `devDependencies` when it starts importing it. The config the `ng-add` schematic generates imports the type from `@jsverse/transloco`. Namespace imports and `require()` calls of `@jsverse/transloco-utils` are not rewritten, the migration reports them with a warning: rewrite them, or keep the package as described below.
- `@jsverse/transloco-utils` is superseded and keeps working, unchanged. It will be deprecated on npm in Transloco v10. The doc comments of both of its exports name what replaces them. It is no longer installed through `@jsverse/transloco`, so a project that still imports or requires it, in a script for instance, has to list it in its own `package.json`, or the import fails with `MODULE_NOT_FOUND`. `ng update` reports the files that do.

## Transloco Locale & Messageformat

- `@angular/core` peer dependency is now `>=v20`.
- `rxjs` peer dependency is now `^6.5.3 || ^7.4.0`.

## Transloco Persist Lang, Persist Translations & Preload Langs

- `@angular/core` peer dependency is now `>=v20`.

## Transloco Keys Manager

- The package moved into the main repo and joined the shared version line, so it jumps from `8.1.1` to `9.0.0`.
- `@angular/compiler` peer dependency is now `>=v20` and `typescript` is now `>=5.8`.
- Removed `@jsverse/transloco-keys-manager/marker`: `marker` is now exported by `@jsverse/transloco`. The package root `@jsverse/transloco-keys-manager` has no entry point anymore either, so the package exports nothing but its bin. The extractor only reads the keys of a `marker` imported from `@jsverse/transloco`. `ng update` rewrites the `marker` imports from both old paths, adding `marker` to an existing `@jsverse/transloco` import when the file has one.
- `extract` writes to the translations folder of the Transloco config when neither `--output` nor `keysManager.output` is set, that is `rootTranslationsPath`, or `keysManager.translationsPath` when set, which is the folder `find` reads, where the keys manager always wrote to `<source root>/assets/i18n` and ignored both. A project whose config sets `rootTranslationsPath` to another folder and no output gets its translation files there now, so after `ng add` the extracted files are the ones the application loads. Set `keysManager.output`, or pass `--output`, to keep writing to the old folder. It goes for `transloco-keys-manager extract` too. `ng update` reports it when the old folder holds translation files and the config points `rootTranslationsPath` elsewhere.
- On Angular 20, `extract` now finds the keys that sit in the expressions of a template, which the 8.x Keys Manager silently missed there: in an Angular 20 project it found only the static `transloco="key"` attributes of templates, not the `| transloco` pipes, the `[transloco]` bindings, the `t('key')` calls of `*transloco` and `<ng-template transloco>` and the same constructs in inline templates. The first `extract` after the upgrade adds those keys to the translation files, and until it has run, `find` reports them as missing.
- Removed `TranslocoExtractKeysWebpackPlugin`, the other export of the package root, since Angular's default builder no longer uses webpack. There is no replacement that watches: `transloco extract` has no `--watch` option, it extracts once and exits. Install `@jsverse/transloco-cli` for the `transloco` bin, and run it before your dev server starts, as in `"start": "transloco extract && ng serve"`, and again whenever the keys should be refreshed. `ng update` lists the files that still reference the plugin.
- `extract --project` still writes to `<source root>/assets/i18n` of the project when its folder doesn't hold `rootTranslationsPath`, as with the second project of a workspace whose one config at the root `ng add` wrote for the first, so that its keys don't land in the translations of another project. `extract` says so on stderr.

## Transloco Scoped Libs

- Removed `TranslocoScopedLibsWebpackPlugin` (`@jsverse/transloco-scoped-libs/webpack.plugin`, documented as `/webpack`), since Angular's default builder no longer uses webpack. `ng update` lists the files that still reference it. All the plugin did was start the watcher, so drop it from your webpack config and run `transloco scoped-libs --watch` of `@jsverse/transloco-cli` yourself instead, in a second terminal or through a parallel script runner, so that it keeps running at the same time as your dev server:

  ```json
  "scripts": {
    "start": "ng serve",
    "transloco:extract-scoped-libs": "transloco scoped-libs --watch"
  }
  ```

- A misconfigured library no longer stops the copy: the libraries listed after it are copied too, where they used to be skipped. `transloco-scoped-libs` still prints the problem on stdout and exits with 0, while `transloco scoped-libs` reports each problem on stderr and exits with 1, as it does for a config without `scopedLibs`. A library without a `package.json`, or with one that is not valid JSON, is reported as such, not as one missing the `i18n` entry.

## Transloco Keys Manager, Optimize, Scoped Libs, Utils & Validator

- Node.js `^22.18.0 || >=24` is now required. `ng update` warns when it runs on a Node.js version outside that range. The `transloco` bin, and the bins of the packages it supersedes, print one line saying so on stderr and exit with code `1` on a Node.js version outside that range, without running anything. `@jsverse/transloco-schematics` reads the Transloco config through `@jsverse/transloco-cli` and now needs the same Node versions.
- The watcher of Transloco Scoped Libs moved from `chokidar` 3 to 5, which is ESM-only. It now comes with `@jsverse/transloco-cli`, which Scoped Libs runs on.

## Transloco Schematics

- The `join` and `split` schematics are superseded by `transloco join` and `transloco split` of `@jsverse/transloco-cli`. They keep working, and will be deprecated in Transloco v10; they log a notice saying so. They now ignore the files that are not `.json` in the translations root and in the source folder, which used to fail the run, and a root or source file has to be named exactly `<lang>.json`: one such as `es.vendor.json` is no longer processed as the language `es`, and `split` skips a root file whose language has no joined file instead of writing `undefined` into it. `split` also restores a scope folder nested in another one from the dotted key `join` stores it under, such as `admin.users`; before, the nested folder was left stale and the next `join` failed with a duplicate key.
- The `ngx-migrate` and `ng-migrate` schematics are superseded by `transloco migrate ngx-translate` and `transloco migrate angular-i18n` of `@jsverse/transloco-cli`. They keep working, and will be deprecated in Transloco v10; they log a notice saying so. Files are now processed in path order, so the result no longer depends on the order the file system lists them in: when two Angular i18n templates define the same key with different texts, the one that comes first in path order supplies the text and the other is printed with its file and line. They run the code of those commands, so they also skip `node_modules`, `dist` and the other build folders and symlinks pointing outside the input, and `ng-migrate` binds a marked attribute to the pipe (`[title]="'key' | transloco"`) and leaves a mark it can't convert (no text, nested elements, an interpolation) in place with a warning, where it used to write broken HTML or throw halfway. `ng-migrate` keeps a custom id as the key as it's written (`@@myId` was `my-id`), reads a key below a meaning by its path (`'meaning.key' | transloco`, the key alone found nothing), adds the texts to translation files that exist instead of replacing them, and writes no file when it finds no mark. `ngx-migrate` also migrates `[translate]="'KEY'"`, the inline templates of the components and the service given by `inject()`, turns `get()` into `selectTranslate().pipe(take(1))` and prints what it leaves with its file and line, `set()` among them, which it used to turn into a `setTranslation()` that takes other arguments.

## Transloco Keys Manager, Optimize, Scoped Libs & Validator

- The packages are ES modules now, and so is the new `@jsverse/transloco-cli`. Apart from what the entries below list, the commands, their flags, their output and their exit codes are unchanged, except for one exit code: `find` and `extract` exit with code `1` when a directory they are given does not exist or is not a directory (the input of both, and the translations path of `find`), where `transloco-keys-manager` 8.1.1 printed the same message, such as "Translations path provided doesn't exist!", and exited with `0`. The change came with the move of the Keys Manager into this repository and is in every 9.0.0 prerelease. A pipeline that went on after that message stops now. Also, the files are now read in name order, so the first extraction after upgrading may reorder the keys of an existing file once. With `--default-value` containing `{{params}}`, a key used with different params in several files takes its value from the file read last, so that value may change too: for new keys, and with `--replace` for existing ones. What Node.js itself prints when one of the old bins fails on an uncaught error is different: the stack trace, and its own "cannot find" message when `@angular/compiler` is not installed, whose code is now `ERR_MODULE_NOT_FOUND`.
- `require()` of the packages returns the module namespace object. Named exports and `.default` are read from it as before, but Optimize, which has named exports only, no longer carries `__esModule`.
- `import` of Validator and of Scoped Libs gives the function as the default export, it used to be an object holding the function in `default`. Optimize has named exports only, the default export holding all of them is gone.
- Keys Manager and Scoped Libs leave it to Node.js whether the messages they print are coloured, so `NO_COLOR` and `NODE_DISABLE_COLORS` are now honoured on a terminal too. Output that isn't a terminal stays plain as before, except on Azure Pipelines, where those messages used to carry colour codes and no longer do. A `FORCE_COLOR` value Node.js does not know, such as `4`, no longer forces colours.
- On a terminal, the control keys pressed while Keys Manager's `extract` shows its spinner are no longer swallowed. When Prettier formatting follows, Ctrl-C or Ctrl-\ ends the command as an interrupted one (exit code 130 or 131 in a shell) once the translation files are written, so before Prettier formats them and before `Done!` is printed. Ctrl-Z suspends the command. `find` is not affected.
- `ng update` moves the npm scripts that run these bins to the `transloco` bin, in every `package.json` outside `node_modules`, `dist` and the dot-folders, and adds `@jsverse/transloco-cli` to `devDependencies`. It reads the script as a shell command line, so `npx`, `pnpm exec`, `yarn`, `npm exec`, `bunx`, `cross-env`, `sudo`, `env`, `./node_modules/.bin/…`, `VAR=value` prefixes, chains, quotes and trailing redirections are fine (a redirection before the bin or between its arguments leaves the script as it is and lists it), and the rest of the script stays byte for byte. The options are respelled where they differ (`--commentsKey` of `transloco-optimize` becomes `--comments-key`, `-m` of `transloco-scoped-libs` becomes `--skip-gitignore`) and dropped where the old command ignored them (`--output`, `--langs`, `--replace` and `--remove-extra-keys` of `find`, `--translations-path`, `--add-missing-keys` and `--emit-error-on-extra-keys` of `extract`). A script with anything that can't be translated with the same meaning is left as it is and listed with the reason: an unknown option, a repeated or empty value, an attached value such as `-c=path` or `-cpath`, a `--config` path of `transloco-keys-manager extract` or `find` that does not exist, can't be looked up or is a folder with no Transloco config in it (`transloco extract` and `transloco find` stop when the `--config` path does not exist or holds no config, where the old bin ignores a missing path and goes on with the configuration it finds, as it still does), `$VAR`, `$(…)` or `{a,b}` in the command, a bin run from inside a quoted argument such as `concurrently "transloco-scoped-libs -w"`, a wrapper that names the package, as `npx @jsverse/transloco-keys-manager` and `pnpm dlx` do, or any other script that still names an old bin as a whole word, as `nodemon --exec transloco-optimize dist` does. CI pipelines (GitHub Actions, GitLab, Azure, CircleCI, Bitbucket, Jenkins), Makefiles, shell scripts, husky hooks, lint-staged configs, Dockerfiles, Docker Compose files, Taskfiles, justfiles, `project.json` and `angular.json` that run the old bins are listed and never edited. The old packages stay in `package.json`, remove them once nothing runs their bins.
- The `ng update` script migration reads only the script text in `package.json`. Options appended to a script, such as `npm run i18n:find -- --output path`, are not migrated, and once the script runs the `transloco` bin, it rejects any dropped option appended this way and exits with code 1. Remove those options from the callers.
- `transloco optimize` exits with code `1` when it fails, where `transloco-optimize` printed the error and exited with `0`. A pipeline that went on after a failed `transloco-optimize` stops now, once `ng update` has moved its script to the new bin. An error is also reported as one line by the `transloco` bin, where the old bins printed a stack trace. `transloco optimize` processes every `.json` file below the folder it is given, not only the translation files, so give it the folder that holds the translations and nothing else.

# Transloco v8

## Transloco

### Removed Utility Functions from Public API

**Commit**: `aae425b6` - "chore(transloco): 🤖 move to @jsverse/utils"

Many utility functions have been removed from `@jsverse/transloco`. some were moved to `@jsverse/utils` and some were internal only:

#### Moved to `@jsverse/utils`

- `isFunction()`, `isString()`, `isNumber()`, `isObject()`, `isNil()`, `isDefined()`
- `size()`, `isEmpty()` - Collection utilities
- `coerceArray()`, `toCamelCase()`, `toNumber()` - Conversion utilities

#### Internal Utilities - Removed from public API

- `shouldListenToLangChanges()`, `listenOrNotOperator()`, `resolveInlineLoader()`
- `getEventPayload()`, `isScopeObject()`, `hasInlineLoader()`
- `getPipeValue()`, `getLangFromScope()`, `getScopeFromLang()`
- `flatten()`, `unflatten()`

### Angular Schematics Updates

**Commit**: `6cd2f3e2` - "refactor(transloco): 💡 Remove all the schematics but init"

Removed schematics from `@jsverse/transloco`:

- `component` (alias: `c`) - Component generation
- `migrate` (alias: `m`) - Migration utilities
- `scope` (alias: `s`) - Scope generation
- `upgrade` (alias: `up`) - Upgrade utilities
- `keys-manager` (alias: `km`) - Keys manager
- `join` (alias: `build`) - Join translation files
- `split` (alias: `sp`) - Split translation files
- `ng-migrate` - Angular i18n migration

Only `ng-add` remains in the main package.

**Migration**: Install `@jsverse/transloco-schematics` for the moved schematics:

```bash
npm install @jsverse/transloco-schematics --save-dev
ng generate @jsverse/transloco-schematics:scope my-scope
```

## Transloco Locale

### Service Initialization Changes

**Commit**: `73d21aa0` - "feat(locale): improve locale detection logic in locale service (#862)"  
**File**: `libs/transloco-locale/src/lib/transloco-locale.service.ts`

The `TranslocoLocaleService` constructor now includes initialization logic that changes locale detection:

- Service now proactively detects locale in this order:
  1. Browser locale (via `getBrowserCultureLang()`)
  2. Active language from TranslocoService
  3. Default locale
- Locale is set during service construction rather than lazily

**Migration**: If you were setting locale immediately after service injection, review your initialization logic.

# Transloco v7

Packages were moved to the jsverse scope, the versioning continues from the last version of the previous scope.

## Transloco

- The package is now published under the `@jsverse` scope.
- The transpiler matching algorithm has changed, see this [key referencing discussion](https://github.com/jsverse/transloco/discussions/737).
- The transpiler `transpile` method signature has changed to an object.
- `setTranslationKey` method signature has changed, the `lang` parameter was moved to the config.

## Transloco Messageformat

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).
- Updated the transpile method usages.
- Minimum Transloco version is now `^7.0.0`.

## Transloco Locale

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Optimize

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Persist Lang

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Persist Translations

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Preload Langs

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Utils

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Scoped Libs

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

## Transloco Scoped Validator

- The package is now published under the `@jsverse` scope and aligned to the main package major version (v7).

# Transloco V5.0.8-10 & V6

Versions 5.0.8-10 also contains the breaking change in V6 but accidentally weren't marked correctly.

## Transloco

- Update `flat` package to v6 which is ESM

# Transloco V5

V5 was focused on a major infra upgrade to improve Transloco's maintainability also moving to new Angular features.
please take a look at the following:

## Transloco

- `@angular/core` peer dependency is now `>=v16`
- `TRANSLOCO_SCOPE` is now always provided as multi.
- Remove `PersistStorage` type.
- Pipes, directives and components are now standalone.
- Removed `forRoot` from `TranslocoModule`, use `provideTransloco` and other provider functions.

## Transloco Locale

- `@angular/core` peer dependency is now `>=v16`
- Pipes, directives and components are now standalone.
- Injection tokens are now prefixed with `TRANSLOCO_`
- Removed `forRoot` from `TranslocoLocaleModule`, use `provideTranslocoLocale` and other provider functions.

## Transloco Messageformat

- `@angular/core` peer dependency is now `>=v16`
- Removed `TranslocoMessageFormatModule`, use `provideTranslocoMessageformat`.

## Transloco Persist Lang

- `@angular/core` peer dependency is now `>=v16`
- Removed `TranslocoPersistLangModule`, use `provideTranslocoPersistLang`.

## Transloco Persist Translations

- `@angular/core` peer dependency is now `>=v16`
- Removed `TranslocoPersistTranslationsModule`, use `provideTranslocoPersistTranslations`.

## Transloco Preload Langs

- `@angular/core` peer dependency is now `>=v16`
- Removed `TranslocoPreloadLangsModule`, use `provideTranslocoPreloadLangs`.

Other packages were bumped to keep alignment.

# Transloco V4

Transloco now requires `@angular/core` v13 and above:

## Transloco

- `@angular/core` peer dependency is now `>=v13`

## Transloco Locale

- `@angular/core` peer dependency is now `>=v13`

## Transloco Messageformat

- `@angular/core` peer dependency is now `>=v13`

## Transloco Persist Lang

- `@angular/core` peer dependency is now `>=v13`

## Transloco Persist Translations

- `@angular/core` peer dependency is now `>=v13`

## Transloco Preload Langs

- `@angular/core` peer dependency is now `>=v13`

Other packages were bumped to keep alignment.

# Transloco V3

V3 was focused on a major infra upgrade to improve Transloco's maintainability and the ability to create new features easily.
We have removed deprecated code and upgraded dependencies, please take a look at the following:

## Transloco

- `@angular/core` peer dependency is now `>=v12`
- Removed `scopeMapping` property from the `TranslocoConfig`, define the alias on the scope provider instead.
- Removed `provideTranslocoConfig` function.
- LoadedEvent - removed `lang` property.
- `TranslocoTestingModule` removed `withLangs` method, use `forRoot` instead.

## Transloco Locale

- `@angular/core` peer dependency is now `>=v12`
- `TranslocoLocaleModule` removed `init` method, use `forRoot` instead.

## Transloco Messageformat

- `@angular/core` peer dependency is now `>=v12`
- Upgraded `messageformat` from v2.3.0 to `@messageformat/core` v3.0.0, see [changelog](https://github.com/messageformat/messageformat/blob/master/packages/core/CHANGELOG.md#300-2021-05-13) for more information.
- `TranslocoMessageFormatModule` removed `init` method, use `forRoot` instead.

### Features

- Messageformat compiled messages are now cached by default see [#358](https://github.com/jsverse/transloco/issues/358) & [messageformat caching](https://jsverse.gitbook.io/transloco/plugins/message-format#caching-v3). Thank goes to [k3nsei](https://github.com/k3nsei).

## Transloco Persist Lang

- `@angular/core` peer dependency is now `>=v12`
- `TranslocoPersistLangModule` removed `init` method, use `forRoot` instead.

## Transloco Persist Translations

- `@angular/core` peer dependency is now `>=v12`
- `TranslocoPersistTranslationsModule` removed `init` method, use `forRoot` instead.

## Transloco Preload Langs

- `@angular/core` peer dependency is now `>=v12`
- `TranslocoPreloadLangsModule` removed `preload` method, use `forRoot` instead.

# Transloco V2

- Structural directive is now a **memoized** function:

```html
// before {{ t.a.b }} {{ t.hello }} {{ t.someKey | translocoParams: { value: 'value' } }}
```

After:

```html
{{ t('a.b') }} {{ t('hello') }} {{ t('someKey', { value: 'value' }) }}
```

- Dedicated method for when you need to query an object instead of a key:

```ts
// Before
service.translate('a.b', params);
service.selectTranslate('a.b', params);

// After
service.translateObject('a.b', params);
service.selectTranslateObject('a.b', params);
```

- `MissingHandler` interface: removes the second redundant `params` param. (only relevant if you implemented a custom handler)

We also made minor changes in `TranslocoConfig`:

- It's now required to set the available languages in your application:
- We have changed the `listenToLangChange` flag to a more clear `reRenderOnLangChange`:

```ts
{
  provide: TRANSLOCO_CONFIG,
  useValue: {
    availableLangs: ['en', 'es'],
    reRenderOnLangChange: true
  }
}
```

We also allow passing an `object` making it easier for you to use it in a languages dropdown:

`[{ id: 'en', label: 'English'}]`

We need this information to know whether we're dealing with a `language` or a `scope`.

- Change `config.listenToLangChange` to `config.reRenderOnLangChange` to make it more clear.
- Remove callback param support from `translate()`.
- Remove messageformat from the library in favor of the external library.

**We created a schematics command that'll do most of the work for you**

## Features

- Each translation file is now flatten in runtime. This change brings benefits such as lower memory consumption, and faster value accessor.
- Missing handler support for the structural directive.
- Transloco optimizes library which will minify the translation files, flatten AOT, and removes comments.
- Support a fallback language for missing translation value or key.
- Set a scope alias directly in `TRANSLOCO_SCOPE`.

## Coming Soon

A Transloco CLI tool that builds the translation files based on your code in development. Inform you about missing keys and extras. Stay tuned.
