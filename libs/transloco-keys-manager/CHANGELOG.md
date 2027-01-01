## 9.0.0-alpha.8 (2027-01-01)

This was a version bump only for transloco-keys-manager to align it with other projects, there were no code changes.

## 9.0.0-alpha.7 (2026-12-13)

### 🩹 Fixes

- **cli:** fail fast on old Node and fix langChange migration ([#1071](https://github.com/jsverse/transloco/pull/1071))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.6 (2026-12-12)

### 🚀 Features

- ⚠️  **transloco:** move marker to @jsverse/transloco ([#1047](https://github.com/jsverse/transloco/pull/1047))
- ⚠️  **transloco:** move config type to core, supersede utils ([#1046](https://github.com/jsverse/transloco/pull/1046))
- **cli:** point the legacy tool bins at the transloco CLI ([#1045](https://github.com/jsverse/transloco/pull/1045))

### 🩹 Fixes

- **cli:** harden init and the config lookup errors ([#1054](https://github.com/jsverse/transloco/pull/1054))

### ⚠️  Breaking Changes

- **transloco:** move marker to @jsverse/transloco  ([#1047](https://github.com/jsverse/transloco/pull/1047))
- **transloco:** move config type to core, supersede utils  ([#1046](https://github.com/jsverse/transloco/pull/1046))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.5 (2026-12-12)

### 🚀 Features

- ⚠️  ship the CLI tool packages as ESM ([#1043](https://github.com/jsverse/transloco/pull/1043))

### 🩹 Fixes

- declare missing package deps and lint manifests ([#1033](https://github.com/jsverse/transloco/pull/1033))

### 🔥 Performance

- ⚠️  **cli:** replace chalk, ora and fs-extra ([#1044](https://github.com/jsverse/transloco/pull/1044))

### ⚠️  Breaking Changes

- **cli:** replace chalk, ora and fs-extra  ([#1044](https://github.com/jsverse/transloco/pull/1044))
- ship the CLI tool packages as ESM  ([#1043](https://github.com/jsverse/transloco/pull/1043))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.4 (2026-09-26)

### 🚀 Features

- ⚠️  **keys-manager:** drop @ngneat import compatibility ([#1029](https://github.com/jsverse/transloco/pull/1029))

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

- **keys-manager:** support @boundary/@error error-boundary block ([#1016](https://github.com/jsverse/transloco/pull/1016))
- **transloco:** add TranslocoTitleStrategy to translate and reactively update router titles ([#1021](https://github.com/jsverse/transloco/pull/1021))
- ⚠️  **keys-manager:** remove the webpack plugin ([#1024](https://github.com/jsverse/transloco/pull/1024))

### 🩹 Fixes

- **keys-manager:** honor the sort option for pot output ([#1026](https://github.com/jsverse/transloco/pull/1026), [#958](https://github.com/jsverse/transloco/issues/958))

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

- **transloco:** strip a leading BOM in keys-manager and optimize ([#1002](https://github.com/jsverse/transloco/pull/1002))
- **transloco:** include LICENSE in all published packages ([#996](https://github.com/jsverse/transloco/pull/996))

### ❤️ Thank You

- Mohamed Ben Makhlouf @medbenmakhlouf
- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.1 (2026-08-19)

This was a version bump only for transloco-keys-manager to align it with other projects, there were no code changes.

## 9.0.0-alpha.0 (2026-08-19)

### 🚀 Features

- ⚠️  **transloco:** v9 deprecation removal, ng update migration and keys-manager Angular 20+ support ([#983](https://github.com/jsverse/transloco/pull/983))
- **keys-manager:** migrate the `transloco-keys-manager` engine into the monorepo ([#943](https://github.com/jsverse/transloco/pull/943), [#229](https://github.com/jsverse/transloco/issues/229), [#250](https://github.com/jsverse/transloco/issues/250))
- **transloco-keys-manager:** scaffold `transloco-keys-manager` library in the monorepo ([#942](https://github.com/jsverse/transloco/pull/942))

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

### ❤️ Thank You

- austinw-fineart @austinw-fineart
- HermannBjorgvin @HermannBjorgvin
- Mohamed Ben Makhlouf @medbenmakhlouf
- Shahar Kazaz @shaharkazaz

# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [8.1.1](https://github.com/jsverse/transloco-keys-manager/compare/v8.1.0...v8.1.1) (2026-07-24)

### Bug Fixes

- 🐛 pin cli-table3 to 0.6.1 to fix find hang on large key sets ([#248](https://github.com/jsverse/transloco-keys-manager/issues/248)) ([#256](https://github.com/jsverse/transloco-keys-manager/issues/256)) ([58a35ed](https://github.com/jsverse/transloco-keys-manager/commit/58a35ed49ab38b1372fc224a7d63b50548f03bc5)), closes [#196](https://github.com/jsverse/transloco-keys-manager/issues/196) [#199](https://github.com/jsverse/transloco-keys-manager/issues/199)

## [8.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v8.0.0...v8.1.0) (2026-01-23)

### Features

- 🎸 allow scope in marker function ([#238](https://github.com/jsverse/transloco-keys-manager/issues/238)) ([19e5471](https://github.com/jsverse/transloco-keys-manager/commit/19e5471dfbbe81dd8f277b394ab7ba0a8aadd9dd)), closes [#132](https://github.com/jsverse/transloco-keys-manager/issues/132) [#178](https://github.com/jsverse/transloco-keys-manager/issues/178)

## [8.0.0](https://github.com/jsverse/transloco-keys-manager/compare/v7.1.0...v8.0.0) (2026-01-23)

### ⚠ BREAKING CHANGES

- 🧨 Minimum Angular version is 21.1

### Features

- 🎸 Support angular 21.1 ([#247](https://github.com/jsverse/transloco-keys-manager/issues/247)) ([772f7dc](https://github.com/jsverse/transloco-keys-manager/commit/772f7dca4e2a515de2b38b670db154ccb9a47cd2))
- add ${sourceRoot} variable interpolation for NX workspaces ([#244](https://github.com/jsverse/transloco-keys-manager/issues/244)) ([257b91c](https://github.com/jsverse/transloco-keys-manager/commit/257b91c543b2f168e4072004259c31047f53172c)), closes [#220](https://github.com/jsverse/transloco-keys-manager/issues/220)

## [7.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v7.0.2...v7.1.0) (2025-12-02)

### Features

- 🎸 support angular v21 ([#239](https://github.com/jsverse/transloco-keys-manager/issues/239)) ([b0f4b82](https://github.com/jsverse/transloco-keys-manager/commit/b0f4b8268d0deda0e4174d3a070ad9d5cf6db812))

### [7.0.2](https://github.com/jsverse/transloco-keys-manager/compare/v7.0.1...v7.0.2) (2025-07-20)

### Bug Fixes

- 🐛 angular-utils breaking TKM ([e82bdb6](https://github.com/jsverse/transloco-keys-manager/commit/e82bdb6b65eeda86c075243abaa0bd5119a4e108)), closes [#231](https://github.com/jsverse/transloco-keys-manager/issues/231)

### [7.0.1](https://github.com/jsverse/transloco-keys-manager/compare/v7.0.0...v7.0.1) (2025-07-18)

## [7.0.0](https://github.com/jsverse/transloco-keys-manager/compare/v6.2.2...v7.0.0) (2025-06-23)

### ⚠ BREAKING CHANGES

- 🧨 Minimum Angular version is 20 + Minimum node version is 20.19.0

This reverts commit fb965a6dc6e1429f3991e2a7bf53d55801821c47.

### Features

- 🎸 Support angular 20 ([#225](https://github.com/jsverse/transloco-keys-manager/issues/225)) ([26162b9](https://github.com/jsverse/transloco-keys-manager/commit/26162b91d17bbf35cdb6b220f2d482aba5fc3786))

### [6.2.2](https://github.com/jsverse/transloco-keys-manager/compare/v6.2.1...v6.2.2) (2025-06-23)

### [6.2.1](https://github.com/jsverse/transloco-keys-manager/compare/v6.2.0...v6.2.1) (2025-06-23)

## [6.2.0](https://github.com/jsverse/transloco-keys-manager/compare/v6.1.0...v6.2.0) (2025-06-19)

### Features

- 🎸 Support angular 20 ([#225](https://github.com/jsverse/transloco-keys-manager/issues/225)) ([6c121df](https://github.com/jsverse/transloco-keys-manager/commit/6c121df159ffa32bcec7e8987d58dd495da8516b))
- 🎸 support signal-based API ([#223](https://github.com/jsverse/transloco-keys-manager/issues/223)) ([a0d75c3](https://github.com/jsverse/transloco-keys-manager/commit/a0d75c3c32fabee5a23ea05d274dbc9ffe10de1f))

## [6.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v6.0.0...v6.1.0) (2024-12-19)

### Features

- 🎸 support angular v19([#209](https://github.com/jsverse/transloco-keys-manager/issues/209)) ([f11ffff](https://github.com/jsverse/transloco-keys-manager/commit/f11ffff4d40418ff454210b7c0c58630f7aed5e2))

## [6.0.0](https://github.com/jsverse/transloco-keys-manager/compare/v5.1.0...v6.0.0) (2024-10-30)

### ⚠ BREAKING CHANGES

- 🧨 The keys manager debug spaces are now perfixed with tkm

### Features

- 🎸 support [@let](https://github.com/let) control flow syntax ([dc2005b](https://github.com/jsverse/transloco-keys-manager/commit/dc2005b2e96b81e06c605f31ee9c323b5b449305)), closes [#202](https://github.com/jsverse/transloco-keys-manager/issues/202)

- 💡 prefix debug namespaces with tkm ([c039711](https://github.com/jsverse/transloco-keys-manager/commit/c0397114ea4cf33c8cb698e9a4a4feb1bf9d1ee0))

## [5.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v5.0.0...v5.1.0) (2024-08-06)

### Features

- 🎸 support params in pipe and directive ([020e6bc](https://github.com/jsverse/transloco-keys-manager/commit/020e6bc65033897152ad824f1e654313c1ca1948)), closes [#153](https://github.com/jsverse/transloco-keys-manager/issues/153)
- 🎸 support pipe params extraction ([d867d5c](https://github.com/jsverse/transloco-keys-manager/commit/d867d5c588ac5058de4905ce1567e8b34f21dfa0))
- 🎸 support structural directive params extraction ([5e11689](https://github.com/jsverse/transloco-keys-manager/commit/5e116895cd7e6cc766ca208f9fd1fecb7c3de39d)), closes [#153](https://github.com/jsverse/transloco-keys-manager/issues/153)
- 🎸 support ts params extraction ([0ccbe95](https://github.com/jsverse/transloco-keys-manager/commit/0ccbe9545712599c3c178d169c5ad51031bbb147)), closes [#153](https://github.com/jsverse/transloco-keys-manager/issues/153)

## [5.0.0](https://github.com/jsverse/transloco-keys-manager/compare/v4.2.4...v5.0.0) (2024-07-26)

### ⚠ BREAKING CHANGES

- 🧨 The source root won't be automatically prefixed to the `input`,
  `output`and `translationsPath` anymore. for more inforamtion see the
  BREAKING_CHANGES.md file.

### Features

- 🎸 Support scanning arbitrary folders ([4979e83](https://github.com/jsverse/transloco-keys-manager/commit/4979e83aeb9cc8852d9a5221bdc7bd6eb351c511)), closes [#160](https://github.com/jsverse/transloco-keys-manager/issues/160)

### [4.2.4](https://github.com/jsverse/transloco-keys-manager/compare/v4.2.3...v4.2.4) (2024-07-18)

### Bug Fixes

- 🐛 support inject assignment to a variable ([a326b78](https://github.com/jsverse/transloco-keys-manager/commit/a326b78b481b5c23778a0b72548968f512b48b03)), closes [#141](https://github.com/jsverse/transloco-keys-manager/issues/141)

### [4.2.3](https://github.com/jsverse/transloco-keys-manager/compare/v4.2.2...v4.2.3) (2024-07-18)

### Bug Fixes

- 🐛 find throws Translations path missing ([12fbadd](https://github.com/jsverse/transloco-keys-manager/commit/12fbadd6f824ea1d4f5064793e2ee92f862ed4c6)), closes [#163](https://github.com/jsverse/transloco-keys-manager/issues/163)

### [4.2.2](https://github.com/jsverse/transloco-keys-manager/compare/v4.2.1...v4.2.2) (2024-06-14)

### Bug Fixes

- 🐛 comments with prefix not extracted ([#197](https://github.com/jsverse/transloco-keys-manager/issues/197)) ([#198](https://github.com/jsverse/transloco-keys-manager/issues/198)) ([0106b9e](https://github.com/jsverse/transloco-keys-manager/commit/0106b9e9c2fa08458763e11c830b9c78b8465dc7))
- 🐛 table generation stuck (downgrade cli-table3) ([#196](https://github.com/jsverse/transloco-keys-manager/issues/196)) ([#199](https://github.com/jsverse/transloco-keys-manager/issues/199)) ([03f6d4f](https://github.com/jsverse/transloco-keys-manager/commit/03f6d4f60914d6529a56f4074d6f4de62b898603))

### [4.2.1](https://github.com/jsverse/transloco-keys-manager/compare/v4.2.0...v4.2.1) (2024-06-13)

### Bug Fixes

- 🐛 keys detective should respect the unflat option ([21e02ed](https://github.com/jsverse/transloco-keys-manager/commit/21e02edc9d5490e0b23e8d5bcc5c1f255e0ebd35)), closes [#195](https://github.com/jsverse/transloco-keys-manager/issues/195)

## [4.2.0](https://github.com/jsverse/transloco-keys-manager/compare/v4.1.1...v4.2.0) (2024-04-29)

### Features

- 🎸 Add support for prefix attribute and providers array ([df064eb](https://github.com/jsverse/transloco-keys-manager/commit/df064ebc6541a11b13c7b55b702a140b7d859b3c))
- 🎸 add support of provideTranslocoScope ([#190](https://github.com/jsverse/transloco-keys-manager/issues/190)) ([5f59487](https://github.com/jsverse/transloco-keys-manager/commit/5f59487cd205ba5ddc50c214ae798ba5b08ba91b))

### [4.1.1](https://github.com/jsverse/transloco-keys-manager/compare/v4.1.0...v4.1.1) (2024-04-19)

### Bug Fixes

- 🐛 TypeScript prefix cast operator ast issue ([1cf3ab8](https://github.com/jsverse/transloco-keys-manager/commit/1cf3ab8a1700fd17523fc39b30ec27b2b4d1a258)), closes [#192](https://github.com/jsverse/transloco-keys-manager/issues/192)

## [4.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v4.0.1...v4.1.0) (2024-04-01)

### Features

- 🎸 handle private class field ([#187](https://github.com/jsverse/transloco-keys-manager/issues/187)) ([595138b](https://github.com/jsverse/transloco-keys-manager/commit/595138bf16c839e8aed4d7019c251dea7b0937f2)), closes [#166](https://github.com/jsverse/transloco-keys-manager/issues/166)

### Bug Fixes

- 🐛 use @jsverse/transloco-utils ([#186](https://github.com/jsverse/transloco-keys-manager/issues/186)) ([3a433ee](https://github.com/jsverse/transloco-keys-manager/commit/3a433eed572c529af9e616913bb85c60b4123a2e))

### [4.0.1](https://github.com/jsverse/transloco-keys-manager/compare/v4.0.0...v4.0.1) (2024-03-26)

### Bug Fixes

- 🐛 jsverse import resolution ([#182](https://github.com/jsverse/transloco-keys-manager/issues/182)) ([ba1285a](https://github.com/jsverse/transloco-keys-manager/commit/ba1285a803364e8bb21afd093079a7d95d9935a7))
- 🐛 package exports ([770a3d9](https://github.com/jsverse/transloco-keys-manager/commit/770a3d9db3e7012975abcd64c2839dd3b023cad3)), closes [#181](https://github.com/jsverse/transloco-keys-manager/issues/181)

## [4.0.0](https://github.com/ngneat/transloco-keys-manager/compare/v3.8.0...v4.0.0) (2024-03-23)

### ⚠ BREAKING CHANGES

- 🧨 Imports path changes to @jsverse/transloco-keys-manager
- 🧨 The lib is now ESM

### Features

- 🎸 Add support for self closing tag and control flow ([#180](https://github.com/ngneat/transloco-keys-manager/issues/180)) ([0e3ab54](https://github.com/ngneat/transloco-keys-manager/commit/0e3ab54b7ff7017aeffde07f398794c1fe1456b3))

- 🤖 change package scope to jsverse ([0be3a4d](https://github.com/ngneat/transloco-keys-manager/commit/0be3a4de5fd84c278f361a12f1f968e616e799b7))
- 🤖 migrate to esm ([#177](https://github.com/ngneat/transloco-keys-manager/issues/177)) ([ac283b7](https://github.com/ngneat/transloco-keys-manager/commit/ac283b78a60a9f1ad6b3a09e682712e6e41a144f))

## [3.8.0](https://github.com/ngneat/transloco-keys-manager/compare/v3.7.0...v3.8.0) (2024-03-15)

### Features

- 🎸 Add support for angular 14 inject() ([#142](https://github.com/ngneat/transloco-keys-manager/issues/142)) ([0d69c07](https://github.com/ngneat/transloco-keys-manager/commit/0d69c07c344231b4797dd56319303e2241c7715f))

### Bug Fixes

- only seach ts files for scopes ([#164](https://github.com/ngneat/transloco-keys-manager/issues/164)) ([d3e583f](https://github.com/ngneat/transloco-keys-manager/commit/d3e583fd15ee20cd072e865501e5c5da2724103a))
- writeFileSync expects encoding to be in lowercase ([#157](https://github.com/ngneat/transloco-keys-manager/issues/157)) ([9ba5f61](https://github.com/ngneat/transloco-keys-manager/commit/9ba5f618a8d08dac3c009adb87261f90ea352505))

## [3.8.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.7.0...v3.8.0) (2023-08-13)

### Features

- 🎸 Add support for angular 14 inject() ([#142](https://github.com/jsverse/transloco-keys-manager/issues/142)) ([0d69c07](https://github.com/jsverse/transloco-keys-manager/commit/0d69c07c344231b4797dd56319303e2241c7715f))

### Bug Fixes

- only search ts files for scopes ([#164](https://github.com/jsverse/transloco-keys-manager/issues/164)) ([d3e583f](https://github.com/jsverse/transloco-keys-manager/commit/d3e583fd15ee20cd072e865501e5c5da2724103a))
- writeFileSync expects encoding to be in lowercase ([#157](https://github.com/jsverse/transloco-keys-manager/issues/157)) ([9ba5f61](https://github.com/jsverse/transloco-keys-manager/commit/9ba5f618a8d08dac3c009adb87261f90ea352505))

## [3.7.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.6.2...v3.7.0) (2023-03-25)

### Features

- 🎸 add option to delete missing keys ([e19baa9](https://github.com/jsverse/transloco-keys-manager/commit/e19baa95baf66674cb6a993913766f5230106f55))

### [3.6.2](https://github.com/jsverse/transloco-keys-manager/compare/v3.6.1...v3.6.2) (2023-03-05)

### Bug Fixes

- 🐛 normalized glob.sync calls ([#152](https://github.com/jsverse/transloco-keys-manager/issues/152)) ([1ec3d1b](https://github.com/jsverse/transloco-keys-manager/commit/1ec3d1b99dac584fa2cdc96637a57295d87c7e99))

### [3.6.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.6.0...v3.6.1) (2023-03-04)

### Bug Fixes

- added a glob ignore to the `resolveProjectBasePath` ([#150](https://github.com/jsverse/transloco-keys-manager/issues/150)) ([111bc3f](https://github.com/jsverse/transloco-keys-manager/commit/111bc3f991f998f0b99c464778c61a1235fdbc5c))

## [3.6.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.5.0...v3.6.0) (2023-03-04)

### Features

- 🎸 support workspaces without root configs ([2a8bbe8](https://github.com/jsverse/transloco-keys-manager/commit/2a8bbe8ee98b1492a189858838abcef897571194)), closes [#149](https://github.com/jsverse/transloco-keys-manager/issues/149)

## [3.5.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.4.2...v3.5.0) (2022-12-16)

### Features

- 🎸 use jsonc-parser to parse configs ([#147](https://github.com/jsverse/transloco-keys-manager/issues/147)) ([66a5cde](https://github.com/jsverse/transloco-keys-manager/commit/66a5cde716139f01ce38ab7dd88a26ba68aa3e14))

### [3.4.2](https://github.com/jsverse/transloco-keys-manager/compare/v3.4.1...v3.4.2) (2022-08-19)

### Bug Fixes

- 🐛 scope mapping throws an error ([c696694](https://github.com/jsverse/transloco-keys-manager/commit/c69669416574bc35db8f3935261846a87f1577f1)), closes [#136](https://github.com/jsverse/transloco-keys-manager/issues/136)

### [3.4.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.4.0...v3.4.1) (2022-04-08)

### Bug Fixes

- 🐛 support scopes with array as value ([425f34c](https://github.com/jsverse/transloco-keys-manager/commit/425f34c9b08ac50d1c493ab83ebec8b9de773a98)), closes [#128](https://github.com/jsverse/transloco-keys-manager/issues/128)

## [3.4.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.6...v3.4.0) (2022-04-08)

### Features

- support pot format for the translation files ([#124](https://github.com/jsverse/transloco-keys-manager/issues/124)) ([658c4b0](https://github.com/jsverse/transloco-keys-manager/commit/658c4b005eaf5b5d8212844ac5abe111e7b09123)), closes [#45](https://github.com/jsverse/transloco-keys-manager/issues/45)

### [3.3.6](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.5...v3.3.6) (2022-04-05)

### [3.3.5](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.4...v3.3.5) (2022-03-31)

### [3.3.4](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.3...v3.3.4) (2022-03-31)

### [3.3.3](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.2...v3.3.3) (2022-01-23)

### Bug Fixes

- 🐛 update vulnerable deps ([de2e4a3](https://github.com/jsverse/transloco-keys-manager/commit/de2e4a3061b4b118080290e55f7f93072a404c0a)), closes [#123](https://github.com/jsverse/transloco-keys-manager/issues/123)

### [3.3.2](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.1...v3.3.2) (2022-01-22)

### Bug Fixes

- 🐛 extract keys from template attrs ([e27d750](https://github.com/jsverse/transloco-keys-manager/commit/e27d75096303bc5fc7fc787566fd591ed58b5e0d)), closes [#119](https://github.com/jsverse/transloco-keys-manager/issues/119)

### [3.3.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.3.0...v3.3.1) (2022-01-21)

### Bug Fixes

- 🐛 take first project from config if no default ([0c8f1bb](https://github.com/jsverse/transloco-keys-manager/commit/0c8f1bbcfeca3ca5a8a9133d2f82042316eb0637))

## [3.3.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.2.1...v3.3.0) (2022-01-21)

### Features

- 🎸 support project level config ([0cb4bbd](https://github.com/jsverse/transloco-keys-manager/commit/0cb4bbd55b456f500a5ef7cb2e28c67f216dec68)), closes [#116](https://github.com/jsverse/transloco-keys-manager/issues/116)

### [3.2.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.2.0...v3.2.1) (2022-01-10)

### Bug Fixes

- 🐛 update buggy dep ([a028b0c](https://github.com/jsverse/transloco-keys-manager/commit/a028b0cbde413d5df8dd8d9a50550dcf400bead7)), closes [#121](https://github.com/jsverse/transloco-keys-manager/issues/121)

## [3.2.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.1.1...v3.2.0) (2021-11-17)

### Features

- 🎸 detect keys in pipes args ([#115](https://github.com/jsverse/transloco-keys-manager/issues/115)) ([063c39f](https://github.com/jsverse/transloco-keys-manager/commit/063c39fd06586b29afe85664efb1f3859065e399)), closes [#114](https://github.com/jsverse/transloco-keys-manager/issues/114)

### [3.1.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.1.0...v3.1.1) (2021-11-04)

### Bug Fixes

- 🐛 import for @jsverse/transloco-utils ([#113](https://github.com/jsverse/transloco-keys-manager/issues/113)) ([e8ee33b](https://github.com/jsverse/transloco-keys-manager/commit/e8ee33bf6063fcf8e80a909d0fa279729704d920))

## [3.1.0](https://github.com/jsverse/transloco-keys-manager/compare/v3.0.4...v3.1.0) (2021-10-31)

### Features

- 🎸 support workspace.json configs ([953deaa](https://github.com/jsverse/transloco-keys-manager/commit/953deaa90a4a96b009f024124b182271ce6af86a)), closes [#72](https://github.com/jsverse/transloco-keys-manager/issues/72)

### [3.0.4](https://github.com/jsverse/transloco-keys-manager/compare/v3.0.3...v3.0.4) (2021-10-28)

### Bug Fixes

- 🐛 bad import ([dfbda7e](https://github.com/jsverse/transloco-keys-manager/commit/dfbda7e285cb1d1b3c04a60a4699ca197a20f03a))

### [3.0.3](https://github.com/jsverse/transloco-keys-manager/compare/v3.0.2...v3.0.3) (2021-10-28)

### [3.0.2](https://github.com/jsverse/transloco-keys-manager/compare/v3.0.1...v3.0.2) (2021-10-07)

### Bug Fixes

- 🐛 Keys Extractor does not extract key arrays ([#112](https://github.com/jsverse/transloco-keys-manager/issues/112)) ([852ccee](https://github.com/jsverse/transloco-keys-manager/commit/852ccee9a8ffda5dd71657649c9a93be79b9facf))

### [3.0.1](https://github.com/jsverse/transloco-keys-manager/compare/v3.0.0...v3.0.1) (2021-09-28)

### Bug Fixes

- 🐛 handle pipes in interpolation ([#111](https://github.com/jsverse/transloco-keys-manager/issues/111)) ([bfbfec3](https://github.com/jsverse/transloco-keys-manager/commit/bfbfec376f8f4dbff707ae0164bbf5d5e28648e8)), closes [#109](https://github.com/jsverse/transloco-keys-manager/issues/109) [#109](https://github.com/jsverse/transloco-keys-manager/issues/109)

## [3.0.0](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.5...v3.0.0) (2021-09-27)

### Features

- 🎸 run prettier on generated files ([6386b09](https://github.com/jsverse/transloco-keys-manager/commit/6386b092fb833752ffe1a898424290f2fe4c0f4f)), closes [#79](https://github.com/jsverse/transloco-keys-manager/issues/79)
- 🎸 support inline templates ([a0b9eaa](https://github.com/jsverse/transloco-keys-manager/commit/a0b9eaa55bb0de94c587d6b0689fb2bd3e203d1a)), closes [#83](https://github.com/jsverse/transloco-keys-manager/issues/83)

### [2.7.5](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.4...v2.7.5) (2021-09-13)

### Bug Fixes

- 🐛 false positive of prefix+marker(keys) inside comments ([#104](https://github.com/jsverse/transloco-keys-manager/issues/104)) ([eb71f58](https://github.com/jsverse/transloco-keys-manager/commit/eb71f58d53d0719a5f27e2c95d41feae68df748f))

### [2.7.4](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.3...v2.7.4) (2021-07-15)

### Bug Fixes

- 🐛 cli messages ([2997755](https://github.com/jsverse/transloco-keys-manager/commit/2997755b3a6b93ed2d4a21d14853a87a3b8a7f56)), closes [#95](https://github.com/jsverse/transloco-keys-manager/issues/95)

### [2.7.3](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.2...v2.7.3) (2021-07-13)

### Bug Fixes

- 🐛 use webpack 5's modified file list when available ([#99](https://github.com/jsverse/transloco-keys-manager/issues/99)) ([6466972](https://github.com/jsverse/transloco-keys-manager/commit/6466972a30724d942745547c6e61b9de679de2eb)), closes [#98](https://github.com/jsverse/transloco-keys-manager/issues/98)

### [2.7.2](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.1...v2.7.2) (2021-04-17)

### [2.7.1](https://github.com/jsverse/transloco-keys-manager/compare/v2.7.0...v2.7.1) (2020-12-12)

### Bug Fixes

- 🐛 templateKey regex ([d5c5485](https://github.com/jsverse/transloco-keys-manager/commit/d5c54858bf6311f52bc715f9df21042a44085232)), closes [#70](https://github.com/jsverse/transloco-keys-manager/issues/70)

## [2.7.0](https://github.com/jsverse/transloco-keys-manager/compare/v2.6.0...v2.7.0) (2020-10-31)

### Features

- 🎸 extend the default value replaceable options ([4f6cdbc](https://github.com/jsverse/transloco-keys-manager/commit/4f6cdbcae77eab35024272c413b0aed40674b688))

## [2.6.0](https://github.com/jsverse/transloco-keys-manager/compare/v2.5.0...v2.6.0) (2020-09-20)

### Features

- 🎸 support library extraction ([3d6c287](https://github.com/jsverse/transloco-keys-manager/commit/3d6c287c0e6ce81f4379be5b727d55b8c2b90508)), closes [#54](https://github.com/jsverse/transloco-keys-manager/issues/54)

## [2.5.0](https://github.com/jsverse/transloco-keys-manager/compare/v2.4.2...v2.5.0) (2020-09-20)

### Features

- 🎸 exclude comments as extra keys in detective ([6bef047](https://github.com/jsverse/transloco-keys-manager/commit/6bef047683f437c2de0a1f710f7e3d1fc105ecb0)), closes [#56](https://github.com/jsverse/transloco-keys-manager/issues/56)

### [2.4.2](https://github.com/jsverse/transloco-keys-manager/compare/v2.4.1...v2.4.2) (2020-09-19)

### Bug Fixes

- 🐛 webpack wrong extraction when unflat with several langs ([33cb1cb](https://github.com/jsverse/transloco-keys-manager/commit/33cb1cbb7b475a6e4f3f38f5b148932e6b3a88b4)), closes [#46](https://github.com/ngneat/transloco-keys-manager/issues/46)

### [2.4.1](https://github.com/ngneat/transloco-keys-manager/compare/v2.4.0...v2.4.1) (2020-09-19)

### Bug Fixes

- 🐛 fix pipe regex ([8efc008](https://github.com/ngneat/transloco-keys-manager/commit/8efc0087e74a77637da6f3c4070639aaabca5c67)), closes [#43](https://github.com/ngneat/transloco-keys-manager/issues/43)

## [2.4.0](https://github.com/ngneat/transloco-keys-manager/compare/v2.3.2...v2.4.0) (2020-09-19)

### Features

- 🎸 support ternary operator in structural directive ([#47](https://github.com/ngneat/transloco-keys-manager/issues/47)) ([440d8d3](https://github.com/ngneat/transloco-keys-manager/commit/440d8d3c2b842ae911c91f8827b98d4dd631adba))

### [2.3.2](https://github.com/ngneat/transloco-keys-manager/compare/v2.3.1...v2.3.2) (2020-09-19)

### [2.3.1](https://github.com/ngneat/transloco-keys-manager/compare/v2.3.0...v2.3.1) (2020-09-12)

### Bug Fixes

- 🐛 scoped comments were added on a global level ([f2b00be](https://github.com/ngneat/transloco-keys-manager/commit/f2b00be)), closes [#50](https://github.com/ngneat/transloco-keys-manager/issues/50)

### Tests

- 💍 rename specs ([edb1291](https://github.com/ngneat/transloco-keys-manager/commit/edb1291))

## [2.3.0](https://github.com/ngneat/transloco-keys-manager/compare/v2.2.1...v2.3.0) (2020-09-12)

### Features

- 🎸 add support for function marker, not in a comment ([#60](https://github.com/ngneat/transloco-keys-manager/issues/60)) ([7c8636a](https://github.com/ngneat/transloco-keys-manager/commit/7c8636a452bc116e911e1c33db48bcd442bba2da)), closes [#59](https://github.com/ngneat/transloco-keys-manager/issues/59) [#59](https://github.com/ngneat/transloco-keys-manager/issues/59) [#59](https://github.com/ngneat/transloco-keys-manager/issues/59) [#59](https://github.com/ngneat/transloco-keys-manager/issues/59) [#59](https://github.com/ngneat/transloco-keys-manager/issues/59)

### [2.2.1](https://github.com/ngneat/transloco-keys-manager/compare/v2.2.0...v2.2.1) (2020-06-22)

### Bug Fixes

- 🐛 add polyfill to support older node versions ([57a3e8d](https://github.com/ngneat/transloco-keys-manager/commit/57a3e8d))

## [2.2.0](https://github.com/ngneat/transloco-keys-manager/compare/v2.1.0...v2.2.0) (2020-06-21)

### Features

- 🎸 support multiple input paths ([f6f21ab](https://github.com/ngneat/transloco-keys-manager/commit/f6f21ab)), closes [#40](https://github.com/ngneat/transloco-keys-manager/issues/40)

## [2.1.0](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.7...v2.1.0) (2020-06-10)

### Features

- 🎸 exit code 2 if extra keys found ([#39](https://github.com/ngneat/transloco-keys-manager/issues/39)) ([3f8602c](https://github.com/ngneat/transloco-keys-manager/commit/3f8602c)), closes [#34](https://github.com/ngneat/transloco-keys-manager/issues/34) [#34](https://github.com/ngneat/transloco-keys-manager/issues/34) [#34](https://github.com/ngneat/transloco-keys-manager/issues/34) [#34](https://github.com/ngneat/transloco-keys-manager/issues/34)

### [2.0.7](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.6...v2.0.7) (2020-05-16)

### Bug Fixes

- 🐛 scopes map taken from the wrong config ([1a2c7e2](https://github.com/ngneat/transloco-keys-manager/commit/1a2c7e2)), closes [#37](https://github.com/ngneat/transloco-keys-manager/issues/37)

### [2.0.6](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.5...v2.0.6) (2020-04-29)

### Bug Fixes

- 🐛 wrong pipe extraction ([7d1d848](https://github.com/ngneat/transloco-keys-manager/commit/7d1d848)), closes [#32](https://github.com/ngneat/transloco-keys-manager/issues/32)

### [2.0.5](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.4...v2.0.5) (2020-04-28)

### [2.0.4](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.3...v2.0.4) (2020-04-28)

### Bug Fixes

- 🐛 handle empty keys ([71655e4](https://github.com/ngneat/transloco-keys-manager/commit/71655e4)), closes [#30](https://github.com/ngneat/transloco-keys-manager/issues/30)
- 🐛 support empty string as default value ([0f80435](https://github.com/ngneat/transloco-keys-manager/commit/0f80435)), closes [#31](https://github.com/ngneat/transloco-keys-manager/issues/31)

### [2.0.3](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.2...v2.0.3) (2020-03-14)

### [2.0.2](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.1...v2.0.2) (2020-02-03)

### Bug Fixes

- 🐛 extraction remove spaces from keys ([6cd78ce](https://github.com/ngneat/transloco-keys-manager/commit/6cd78ce)), closes [#26](https://github.com/ngneat/transloco-keys-manager/issues/26)

### [2.0.1](https://github.com/ngneat/transloco-keys-manager/compare/v2.0.0...v2.0.1) (2020-02-02)

### Bug Fixes

- 🐛 exit the process when missing keys ([4029ad2](https://github.com/ngneat/transloco-keys-manager/commit/4029ad2))

## [2.0.0](https://github.com/ngneat/transloco-keys-manager/compare/v1.3.2...v2.0.0) (2020-02-02)

### Bug Fixes

- 🐛 sort on all levels if using unflat ([#22](https://github.com/ngneat/transloco-keys-manager/issues/22)) ([bab0a57](https://github.com/ngneat/transloco-keys-manager/commit/bab0a57))
- 🐛 validate directory paths ([d936b01](https://github.com/ngneat/transloco-keys-manager/commit/d936b01)), closes [#21](https://github.com/ngneat/transloco-keys-manager/issues/21)

### Features

- 🎸 add support for read in comments ([9b6093a](https://github.com/ngneat/transloco-keys-manager/commit/9b6093a))

### refactor

- 💡 change base path default value and behavior ([3f7729f](https://github.com/ngneat/transloco-keys-manager/commit/3f7729f))

### Tests

- 💍 add config specs ([5cf747c](https://github.com/ngneat/transloco-keys-manager/commit/5cf747c))

### BREAKING CHANGES

- comments inside a container with read will be prefixed with the read's
  value
- changed config.

### [1.3.2](https://github.com/ngneat/transloco-keys-manager/compare/v1.3.1...v1.3.2) (2020-01-13)

### Bug Fixes

- 🐛 fix paths and angular.json file read ([b3f41c3](https://github.com/ngneat/transloco-keys-manager/commit/b3f41c3))

### [1.3.1](https://github.com/ngneat/transloco-keys-manager/compare/v1.3.0...v1.3.1) (2020-01-13)

### Bug Fixes

- 🐛 cli options invalid alias ([c43a439](https://github.com/ngneat/transloco-keys-manager/commit/c43a439)), closes [#19](https://github.com/ngneat/transloco-keys-manager/issues/19)
- 🐛 regex should look for full word template key only ([#18](https://github.com/ngneat/transloco-keys-manager/issues/18)) ([9d8cb86](https://github.com/ngneat/transloco-keys-manager/commit/9d8cb86))

## [1.3.0](https://github.com/ngneat/transloco-keys-manager/compare/v1.2.6...v1.3.0) (2020-01-13)

### Bug Fixes

- 🐛 unflatten with number as last key ([#16](https://github.com/ngneat/transloco-keys-manager/issues/16)) ([cb2cf07](https://github.com/ngneat/transloco-keys-manager/commit/cb2cf07))

### Features

- 🎸 add config & project options ([000aff5](https://github.com/ngneat/transloco-keys-manager/commit/000aff5)), closes [#17](https://github.com/ngneat/transloco-keys-manager/issues/17)

### [1.2.6](https://github.com/ngneat/transloco-keys-manager/compare/v1.2.4...v1.2.6) (2019-12-17)

### Bug Fixes

- 🐛 add fs-extra as a dependency ([7b58b6d](https://github.com/ngneat/transloco-keys-manager/commit/7b58b6d)), closes [#13](https://github.com/ngneat/transloco-keys-manager/issues/13)
- 🐛 keys detective flatten files before comparing ([f87b128](https://github.com/ngneat/transloco-keys-manager/commit/f87b128))

### [1.2.4](https://github.com/ngneat/transloco-keys-manager/compare/v1.2.3...v1.2.4) (2019-12-03)

### Bug Fixes

- 🐛 keys detective should find global keys ([2e38f8c](https://github.com/ngneat/transloco-keys-manager/commit/2e38f8c)), closes [#12](https://github.com/ngneat/transloco-keys-manager/issues/12)
- 🐛 should ignore unrelated methods ([b4ae85a](https://github.com/ngneat/transloco-keys-manager/commit/b4ae85a))

### [1.2.2](https://github.com/ngneat/transloco-keys-manager/compare/v1.2.1...v1.2.2) (2019-11-25)

### Bug Fixes

- 🐛 ts keys extraction ([97a786d](https://github.com/ngneat/transloco-keys-manager/commit/97a786d)), closes [#11](https://github.com/ngneat/transloco-keys-manager/issues/11)

### [1.2.1](https://github.com/ngneat/transloco-keys-manager/compare/v1.2.0...v1.2.1) (2019-11-24)

### Bug Fixes

- 🐛 fix PC directory path conflict ([#9](https://github.com/ngneat/transloco-keys-manager/issues/9)) ([3e01c08](https://github.com/ngneat/transloco-keys-manager/commit/3e01c08))
- 🐛 include only marking comments in the template ([8883135](https://github.com/ngneat/transloco-keys-manager/commit/8883135)), closes [#10](https://github.com/ngneat/transloco-keys-manager/issues/10)

## [1.2.0](https://github.com/ngneat/transloco-keys-manager/compare/v1.1.0...v1.2.0) (2019-11-19)

### Bug Fixes

- 🐛 remove legacy code which changed extracted keys ([ee46e00](https://github.com/ngneat/transloco-keys-manager/commit/ee46e00)), closes [#7](https://github.com/ngneat/transloco-keys-manager/issues/7)
- 🐛 respect the langs in webpack plugin ([10891ee](https://github.com/ngneat/transloco-keys-manager/commit/10891ee)), closes [#5](https://github.com/ngneat/transloco-keys-manager/issues/5)

### Features

- 🎸 support key injection in custom default value ([581d933](https://github.com/ngneat/transloco-keys-manager/commit/581d933)), closes [#8](https://github.com/ngneat/transloco-keys-manager/issues/8)

## [1.1.0](https://github.com/ngneat/transloco-keys-manager/compare/v1.0.1...v1.1.0) (2019-11-12)

### Features

- 🎸 support inline loaders and add nested option ([080a318](https://github.com/ngneat/transloco-keys-manager/commit/080a318))

### [1.0.1](https://github.com/ngneat/transloco-keys-manager/compare/v1.0.0...v1.0.1) (2019-11-06)

## 1.1.0 (2019-11-06)

### Bug Fixes

- 🐛 comments extractions and pipe ([3f8414b](https://github.com/ngneat/transloco-keys-manager/commit/3f8414b))
- 🐛 pipe and sort keys when creating file ([d411550](https://github.com/ngneat/transloco-keys-manager/commit/d411550))
- 🐛 should not override the existing keys ([268644d](https://github.com/ngneat/transloco-keys-manager/commit/268644d)), closes [#1](https://github.com/ngneat/transloco-keys-manager/issues/1)

## 1.0.0 (2019-10-25)

### Bug Fixes

- 🐛 fix issues found in tests ([ebe5711](https://github.com/ngneat/transloco-keys-manager/commit/ebe5711))
- 🐛 fix scope mapping ([84e0e20](https://github.com/ngneat/transloco-keys-manager/commit/84e0e20))
- 🐛 fix scope mapping ([1d7e94e](https://github.com/ngneat/transloco-keys-manager/commit/1d7e94e))
- 🐛 fix scope mapping ([3cd9921](https://github.com/ngneat/transloco-keys-manager/commit/3cd9921))

### Features

- 🎸 support marker ([06d47bc](https://github.com/ngneat/transloco-keys-manager/commit/06d47bc))
- 🎸 update script to work with transloco v2 ([1db6527](https://github.com/ngneat/transloco-keys-manager/commit/1db6527))

### Tests

- 💍 Add testing playground ([555191a](https://github.com/ngneat/transloco-keys-manager/commit/555191a))

## 1.0.0 (2019-11-05)

### Bug Fixes

- 🐛 fix issues found in tests ([ebe5711](https://github.com/ngneat/transloco-keys-manager/commit/ebe5711))

### Features

- 🎸 update script to work with transloco v2 ([1db6527](https://github.com/ngneat/transloco-keys-manager/commit/1db6527))

### Tests

- 💍 Add testing playground ([555191a](https://github.com/ngneat/transloco-keys-manager/commit/555191a))
