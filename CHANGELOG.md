## 9.0.0-alpha.8 (2027-01-01)

### 🚀 Features

- **cli:** check for unbalanced curly braces in validator ([#1074](https://github.com/jsverse/transloco/pull/1074))

### 🩹 Fixes

- **cli:** extract translation keys from @let initializers ([#1075](https://github.com/jsverse/transloco/pull/1075))
- **cli:** skip template calls no transloco container encloses ([#1076](https://github.com/jsverse/transloco/pull/1076))
- **cli:** let a host's signal handler finish its cleanup ([#1073](https://github.com/jsverse/transloco/pull/1073))
- **cli:** skip __proto__ keys when merging translations ([#1063](https://github.com/jsverse/transloco/pull/1063), [#978](https://github.com/jsverse/transloco/issues/978))
- **transloco:** render param values literally ([#1092](https://github.com/jsverse/transloco/pull/1092))
- **transloco:** guard transpiler against circular references ([#1034](https://github.com/jsverse/transloco/pull/1034))

### ❤️ Thank You

- Hossein Rahimi @HoosseinRahimi
- Roman Claudiu (ClaW) @RClaudiuM
- Shahar Kazaz @shaharkazaz
- 小卡塔克 @Goldloli

## 9.0.0-alpha.7 (2026-12-13)

### 🩹 Fixes

- upgrade glob and clear the audit findings ([#1070](https://github.com/jsverse/transloco/pull/1070))
- **cli:** fail fast on old Node and fix langChange migration ([#1071](https://github.com/jsverse/transloco/pull/1071))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.6 (2026-12-12)

### 🚀 Features

- **cli:** point the legacy tool bins at the transloco CLI ([#1045](https://github.com/jsverse/transloco/pull/1045))
- **cli:** add join and split commands ([#1048](https://github.com/jsverse/transloco/pull/1048))
- **cli:** add migrate commands ([#1049](https://github.com/jsverse/transloco/pull/1049))
- **cli:** add interactive init command ([#1050](https://github.com/jsverse/transloco/pull/1050))
- ⚠️  **transloco:** move config type to core, supersede utils ([#1046](https://github.com/jsverse/transloco/pull/1046))
- ⚠️  **transloco:** move marker to @jsverse/transloco ([#1047](https://github.com/jsverse/transloco/pull/1047))
- **transloco:** migrate scripts to the transloco CLI ([#1052](https://github.com/jsverse/transloco/pull/1052))

### 🩹 Fixes

- **cli:** find the config in the workspace root ([#1051](https://github.com/jsverse/transloco/pull/1051))
- **cli:** harden init and the config lookup errors ([#1054](https://github.com/jsverse/transloco/pull/1054))
- ⚠️  **cli:** write extracted files to the config's folder ([#1056](https://github.com/jsverse/transloco/pull/1056))
- **transloco:** add the CLI dependency without reformatting ([#1057](https://github.com/jsverse/transloco/pull/1057))
- **transloco:** close gaps in the ngx and i18n migrations ([#1069](https://github.com/jsverse/transloco/pull/1069))

### ⚠️  Breaking Changes

- **cli:** write extracted files to the config's folder  ([#1056](https://github.com/jsverse/transloco/pull/1056))
- **transloco:** move marker to @jsverse/transloco  ([#1047](https://github.com/jsverse/transloco/pull/1047))
- **transloco:** move config type to core, supersede utils  ([#1046](https://github.com/jsverse/transloco/pull/1046))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.5 (2026-12-12)

### 🚀 Features

- ⚠️  ship the CLI tool packages as ESM ([#1043](https://github.com/jsverse/transloco/pull/1043))
- **cli:** add unified transloco CLI ([#1041](https://github.com/jsverse/transloco/pull/1041))
- ⚠️  **scoped-libs:** remove the webpack plugin ([#1042](https://github.com/jsverse/transloco/pull/1042))

### 🩹 Fixes

- declare missing package deps and lint manifests ([#1033](https://github.com/jsverse/transloco/pull/1033))
- **keys-manager:** resolve scope alias prefix in ts keys ([#1035](https://github.com/jsverse/transloco/pull/1035))
- **keys-manager:** resolve shadowed t() to the innermost block ([#1036](https://github.com/jsverse/transloco/pull/1036))
- **transloco:** prevent prototype pollution in translateObject ([#1068](https://github.com/jsverse/transloco/pull/1068))

### 🔥 Performance

- ⚠️  **cli:** replace chalk, ora and fs-extra ([#1044](https://github.com/jsverse/transloco/pull/1044))

### ⚠️  Breaking Changes

- **cli:** replace chalk, ora and fs-extra  ([#1044](https://github.com/jsverse/transloco/pull/1044))
- ship the CLI tool packages as ESM  ([#1043](https://github.com/jsverse/transloco/pull/1043))
- **scoped-libs:** remove the webpack plugin  ([#1042](https://github.com/jsverse/transloco/pull/1042))

### ❤️ Thank You

- Hermann Björgvin
- pkurcx
- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.4 (2026-09-26)

### 🚀 Features

- ⚠️  **keys-manager:** drop @ngneat import compatibility ([#1029](https://github.com/jsverse/transloco/pull/1029))

### 🩹 Fixes

- **utils:** load config when --config points to a file ([#1030](https://github.com/jsverse/transloco/pull/1030))

### 🔥 Performance

- **keys-manager:** single-pass TS extraction without tsquery ([#1012](https://github.com/jsverse/transloco/pull/1012), [#1011](https://github.com/jsverse/transloco/issues/1011))

### 📦 Build

- ⚠️  **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))

### ⚠️  Breaking Changes

- **keys-manager:** drop @ngneat import compatibility  ([#1029](https://github.com/jsverse/transloco/pull/1029))
- **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))
  - TS configs (`transloco.config.ts`) are now loaded with Node's type stripping. Type imports must use `import type { TranslocoGlobalConfig }`; `ng update` migrates this automatically. Syntax that needs compiling, such as `enum` and `namespace`, is no longer supported in a config.
  - `@jsverse/transloco-utils`, `@jsverse/transloco-keys-manager` and `@jsverse/transloco-scoped-libs` now require Node `^22.18.0 || >=24`.

### ❤️ Thank You

- pkurcx
- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.3 (2026-09-25)

### 🚀 Features

- ⚠️  **keys-manager:** remove the webpack plugin ([#1024](https://github.com/jsverse/transloco/pull/1024))
- **keys-manager:** support @boundary/@error error-boundary block ([#1016](https://github.com/jsverse/transloco/pull/1016))
- **transloco:** add TranslocoTitleStrategy to translate and reactively update router titles ([#1021](https://github.com/jsverse/transloco/pull/1021))

### 🩹 Fixes

- **keys-manager:** honor the sort option for pot output ([#1026](https://github.com/jsverse/transloco/pull/1026), [#958](https://github.com/jsverse/transloco/issues/958))
- **preload-langs:** drop window polyfill and skip preload on SSR ([#1022](https://github.com/jsverse/transloco/pull/1022))
- **transloco:** unify TranslocoPipe/TranslocoDirective translation resolution and fix lang precedence bugs ([#1019](https://github.com/jsverse/transloco/pull/1019))

### ⚠️  Breaking Changes

- **keys-manager:** remove the webpack plugin  ([#1024](https://github.com/jsverse/transloco/pull/1024))

### ❤️ Thank You

- drakeo338
- Mohamed Ben Makhlouf @medbenmakhlouf
- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.2 (2026-09-09)

### 🚀 Features

- **keys-manager:** publish marker as an ESM-only subpath export ([#1010](https://github.com/jsverse/transloco/pull/1010))

### 🩹 Fixes

- **transloco:** include LICENSE in all published packages ([#996](https://github.com/jsverse/transloco/pull/996))
- **transloco:** strip a leading BOM in keys-manager and optimize ([#1002](https://github.com/jsverse/transloco/pull/1002))
- **validator:** support UTF-8 BOM in translation files ([#1000](https://github.com/jsverse/transloco/pull/1000), [#609](https://github.com/jsverse/transloco/issues/609))

### ❤️ Thank You

- Artur @arturovt
- Mohamed Ben Makhlouf @medbenmakhlouf
- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.1 (2026-08-19)

This was a version bump only, there were no code changes.

## 9.0.0-alpha.0 (2026-08-19)

### 🚀 Features

- **keys-manager:** migrate the `transloco-keys-manager` engine into the monorepo ([#943](https://github.com/jsverse/transloco/pull/943), [#229](https://github.com/jsverse/transloco/issues/229), [#250](https://github.com/jsverse/transloco/issues/250))
- ⚠️  **transloco:** introduce provideGlobalTranslateFn() ([#881](https://github.com/jsverse/transloco/pull/881))
- ⚠️  **transloco:** v9 deprecation removal, ng update migration and keys-manager Angular 20+ support ([#983](https://github.com/jsverse/transloco/pull/983))
- **transloco-keys-manager:** scaffold `transloco-keys-manager` library in the monorepo ([#942](https://github.com/jsverse/transloco/pull/942))

### 🩹 Fixes

- add @swc/core dep so Nx graph builds in CI ([#935](https://github.com/jsverse/transloco/pull/935))
- **locale:** respect currency in numberFormatOptions ([#940](https://github.com/jsverse/transloco/pull/940))
- **transloco:** stop the schematics build writing into transloco-utils sources ([#984](https://github.com/jsverse/transloco/pull/984))

### ⚠️  Breaking Changes

- **transloco:** v9 deprecation removal, ng update migration and keys-manager Angular 20+ support  ([#983](https://github.com/jsverse/transloco/pull/983))
  the translocoRead input and the `read` microsyntax
  key are removed, use translocoPrefix / `prefix` instead.
  * feat(transloco): add ng update migration to v9
  * ci(keys-manager): verify angular and typescript ranges
  * docs: document the v9 breaking changes
  * fix(transloco): parse templates in the v9 read migration
  * fix(keys-manager): avoid angular 21.1-only compat typings
  * ci(keys-manager): assert exact keys and restrict token
  * docs: include keys-manager in the node 22 requirement
  * fix(keys-manager): keep literal map keys aligned across spreads
  * fix(transloco): handle masked prefixes in the v9 read migration
- **transloco:** introduce provideGlobalTranslateFn()  ([#881](https://github.com/jsverse/transloco/pull/881))
  translate() and translateObject() now require
  provideGlobalTranslateFn() in the application providers. Without it
  they return '' / [] and emit a dev-mode warning.

### ❤️ Thank You

- Artur @arturovt
- austinw-fineart @austinw-fineart
- Cole Munz @munzzyy
- HermannBjorgvin @HermannBjorgvin
- Mohamed Ben Makhlouf @medbenmakhlouf
- Shahar Kazaz @shaharkazaz

## 8.4.0 (2026-06-13)


### 🚀 Features

- **transloco:** transpile function arguments in FunctionalTranspiler

### 🩹 Fixes

- translateSignal utility missing injector for toSignal
- **transloco-scoped-libs:** multi-scope i18n with join strategy

### ❤️  Thank You

- Dafnik
- f-aubert
- Ilshat Khamitov

## 8.3.0 (2026-04-05)

### 🚀 Features

- **transloco:** add TranslationLoadError class for translation load failures
- **transloco:** expose activeLang signal on TranslocoService

### 🩹 Fixes

- **transloco:** 🐛 grammar fix misspelled scope hint error message
- **transloco:** correct TRANSLOCO_MISSING_HANDLER token generic type
- **transloco:** prevent loading translations when injector is destroyed
- **transloco:** take the last provided scope selecting a translation
- **transloco-locale:** complete subject when root injector is destroyed
- **transloco-locale:** fix isLocaleFormat to correctly validate BCP 47 tags

### ❤️ Thank You

- Artur
- Mateo Tibaquirá
- Michael Benz
- Shahar Kazaz

## 8.2.1 (2026-01-19)


### 🩹 Fixes

- **transloco:** 🐛 Avoid toObservable on signal API + string key ([#895](https://github.com/jsverse/transloco/pull/895))

### ❤️  Thank You

- Andrew Steel

## 8.2.0 (2025-11-15)


### 🚀 Features

- **transloco:** 🎸 Add config option for scope auto prefixing ([#868](https://github.com/jsverse/transloco/pull/868))

### ❤️  Thank You

- Baptiste Moreau @FU856BMO

## 8.1.0 (2025-10-11)


### 🚀 Features

- **locale:** 🎸 add getDefaultLocale ([a468a2fc](https://github.com/jsverse/transloco/commit/a468a2fc))
- **transloco:** 🎸 auto-detect public folder in ng-add ([#879](https://github.com/jsverse/transloco/pull/879))

### 🩹 Fixes

- **scoped-libs:** 🐛 gracefully handle missing file ([cd8bb789](https://github.com/jsverse/transloco/commit/cd8bb789))
- **scoped-libs:** 🐛 add Windows path support for glob patterns ([d462998d](https://github.com/jsverse/transloco/commit/d462998d))
- **transloco:** 🐛 expose TranslocoLoaderData ([7c5b19ad](https://github.com/jsverse/transloco/commit/7c5b19ad))

### ❤️  Thank You

- Shahar Kazaz @shaharkazaz

## 8.0.2 (2025-09-26)

### 🩹 Fixes

- **transloco:** 🐛 expose TranslocoLoaderData ([7c5b19ad](https://github.com/jsverse/transloco/commit/7c5b19ad))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 8.0.1 (2025-09-26)

### 🩹 Fixes

- **transloco:** 🐛 add utils and transloco-utils as dependencies ([#872](https://github.com/jsverse/transloco/pull/872))

### ❤️ Thank You

- Cédric Exbrayat @cexbrayat

# 8.0.0 (2025-09-14)

### 🚀 Features

- **locale:** 🎸 improve locale detection logic in locale service ([73d21aa0](https://github.com/jsverse/transloco/commit/73d21aa0))
- **schematics:** 🎸 Introduce new schematics-core library for shared utilities ([053a4fa8](https://github.com/jsverse/transloco/commit/053a4fa8))

### 🩹 Fixes

- **transloco:** 🐛 fix wrong import ([e65f9f28](https://github.com/jsverse/transloco/commit/e65f9f28))

### 🤖 Chore

- **transloco:** 🤖 move to @jsverse/utils ([aae425b6](https://github.com/jsverse/transloco/commit/aae425b6))
- **transloco:** 🤖 Add package optimizations ([0fad5d06](https://github.com/jsverse/transloco/commit/0fad5d06))
- **locale:** 🤖 Add package optimizations ([2bc8485c](https://github.com/jsverse/transloco/commit/2bc8485c))
- **messageformat:** 🤖 Add package optimizations ([24d82d4a](https://github.com/jsverse/transloco/commit/24d82d4a))
- **persist-lang:** 🤖 update persist-lang to correct utils version ([e435e9b3](https://github.com/jsverse/transloco/commit/e435e9b3))

### 💡 Refactor

- **transloco:** 💡 Remove all the schematics but init ([6cd2f3e2](https://github.com/jsverse/transloco/commit/6cd2f3e2))
- **transloco:** 💡 set tslib as dependency ([e76cb87a](https://github.com/jsverse/transloco/commit/e76cb87a))
- **transloco:** 💡 remove flat from transloco's API ([1d241984](https://github.com/jsverse/transloco/commit/1d241984))
- **schematics:** 💡 restructure schematics codebase ([0f8dc12b](https://github.com/jsverse/transloco/commit/0f8dc12b))
- **schematics:** 💡 remove format from split and join ([053a4fa8](https://github.com/jsverse/transloco/commit/053a4fa8))
- **persist-lang:** 💡 Add package optimizations ([d82c4bd5](https://github.com/jsverse/transloco/commit/d82c4bd5))
- **persist-translations:** 💡 Add package optimizations ([b3933185](https://github.com/jsverse/transloco/commit/b3933185))
- **preload-langs:** 💡 Add package optimizations ([5069fa48](https://github.com/jsverse/transloco/commit/5069fa48))
- **optimize:** 💡 update node version ([d4d275ba](https://github.com/jsverse/transloco/commit/d4d275ba))
- **scoped-libs:** 💡 update node version ([a9f6bc24](https://github.com/jsverse/transloco/commit/a9f6bc24))
- **utils:** 💡 update node version ([a1f5b097](https://github.com/jsverse/transloco/commit/a1f5b097))
- **validator:** 💡 update node version ([1ea9bf2f](https://github.com/jsverse/transloco/commit/1ea9bf2f))

### 💍 Tests

- **transloco:** 💍 silent console errors in fallback specs ([8e27859a](https://github.com/jsverse/transloco/commit/8e27859a))
- **messageformat:** 💍 fix test ([4edf9afc](https://github.com/jsverse/transloco/commit/4edf9afc))

### ✏️ Docs

- **transloco:** ✏️ update breaking changes file ([5435da74](https://github.com/jsverse/transloco/commit/5435da74))

### ⚠ BREAKING CHANGES

- **All packages:** 🧨 Minimum Node.js version is now 18
- **transloco:** 🧨 ng-add is the only available schematic in @jsverse/transloco now - other schematics moved to @jsverse/transloco-schematics
- **transloco:** 🧨 Some utility functions are no longer part of Transloco's public API - moved to @jsverse/utils
- **schematics:** 🧨 Remove the format option from the split & join schematics commands
- **schematics:** 🧨 Removed component and upgrade schematics
- **schematics:** 🧨 Renamed migrate directory to ngx-migrate for clarity

### ❤️ Thank You

- chaitanay94 @chaitanay94
- Shahar Kazaz @shaharkazaz
