## 9.0.0-alpha.8 (2027-01-01)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 9.0.0-alpha.7 (2026-12-13)

### 🩹 Fixes

- **cli:** fail fast on old Node and fix langChange migration ([#1071](https://github.com/jsverse/transloco/pull/1071))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.6 (2026-12-12)

### 🚀 Features

- **cli:** point the legacy tool bins at the transloco CLI ([#1045](https://github.com/jsverse/transloco/pull/1045))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.5 (2026-12-12)

### 🚀 Features

- ⚠️  ship the CLI tool packages as ESM ([#1043](https://github.com/jsverse/transloco/pull/1043))
- ⚠️  **scoped-libs:** remove the webpack plugin ([#1042](https://github.com/jsverse/transloco/pull/1042))

### 🩹 Fixes

- declare missing package deps and lint manifests ([#1033](https://github.com/jsverse/transloco/pull/1033))

### 🔥 Performance

- ⚠️  **cli:** replace chalk, ora and fs-extra ([#1044](https://github.com/jsverse/transloco/pull/1044))

### ⚠️  Breaking Changes

- **cli:** replace chalk, ora and fs-extra  ([#1044](https://github.com/jsverse/transloco/pull/1044))
- ship the CLI tool packages as ESM  ([#1043](https://github.com/jsverse/transloco/pull/1043))
- **scoped-libs:** remove the webpack plugin  ([#1042](https://github.com/jsverse/transloco/pull/1042))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.4 (2026-09-26)

### 📦 Build

- ⚠️  **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))

### ⚠️  Breaking Changes

- **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))
  - TS configs (`transloco.config.ts`) are now loaded with Node's type stripping. Type imports must use `import type { TranslocoGlobalConfig }`; `ng update` migrates this automatically. Syntax that needs compiling, such as `enum` and `namespace`, is no longer supported in a config.
  - `@jsverse/transloco-utils`, `@jsverse/transloco-keys-manager` and `@jsverse/transloco-scoped-libs` now require Node `^22.18.0 || >=24`.

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.3 (2026-09-25)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 9.0.0-alpha.2 (2026-09-09)

### 🩹 Fixes

- **transloco:** include LICENSE in all published packages ([#996](https://github.com/jsverse/transloco/pull/996))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.1 (2026-08-19)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 9.0.0-alpha.0 (2026-08-19)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 8.4.0 (2026-06-13)


### 🩹 Fixes

- **transloco-scoped-libs:** multi-scope i18n with join strategy


### ❤️  Thank You

- Ilshat Khamitov

## 8.3.0 (2026-04-05)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 8.2.1 (2026-01-19)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 8.2.0 (2025-11-15)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 8.1.0 (2025-10-11)


### 🩹 Fixes

- **scoped-libs:** 🐛 gracefully handle missing file ([cd8bb789](https://github.com/jsverse/transloco/commit/cd8bb789))

- **scoped-libs:** 🐛 add Windows path support for glob patterns ([d462998d](https://github.com/jsverse/transloco/commit/d462998d))


### ❤️  Thank You

- Shahar Kazaz @shaharkazaz

## 8.0.2 (2025-09-26)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

## 8.0.1 (2025-09-26)

This was a version bump only for transloco-scoped-libs to align it with other projects, there were no code changes.

# 8.0.0 (2025-09-14)

### 💡 Refactor

- **scoped-libs:** 💡 update node version ([a9f6bc24](https://github.com/jsverse/transloco/commit/a9f6bc24))

### ⚠ BREAKING CHANGES

- **scoped-libs:** 🧨 Minimum node version is now 18

### ❤️ Thank You

- chaitanay94
- Shahar Kazaz

## [7.0.1](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-7.0.0...transloco-scoped-libs-7.0.1) (2024-05-31)

# [7.0.0](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-6.0.0...transloco-scoped-libs-7.0.0) (2024-03-23)

### chore

- **scoped-libs:** 🤖 update package scope ([2b5ae85](https://github.com/jsverse/transloco/commit/2b5ae85323cb13c70e3cff69a70ccf43200037f2))

### BREAKING CHANGES

- **scoped-libs:** 🧨 The package is now published under the jsverse scope

# [6.0.0](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-5.0.3...transloco-scoped-libs-6.0.0) (2024-03-23)

## [5.0.3](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-5.0.2...transloco-scoped-libs-5.0.3) (2023-08-05)

### Bug Fixes

- **scoped-libs:** 🐛 utils dependency version ([cded54b](https://github.com/jsverse/transloco/commit/cded54bb9a17ca9460577036d01018ebdef1abd7)), closes [#681](https://github.com/jsverse/transloco/issues/681)

## [5.0.2](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-5.0.1...transloco-scoped-libs-5.0.2) (2023-08-04)

## [5.0.1](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-5.0.0...transloco-scoped-libs-5.0.1) (2023-08-01)

### Bug Fixes

- 🐛 Add skipGitIgnoreUpdate to watch mode options. ([#605](https://github.com/jsverse/transloco/issues/605)) ([781a6d3](https://github.com/jsverse/transloco/commit/781a6d349c3d5f12d7a01b21fa912ade2b6cd7f2)), closes [#604](https://github.com/jsverse/transloco/issues/604)

# [5.0.0](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-4.0.0...transloco-scoped-libs-5.0.0) (2023-07-30)

### Bug Fixes

- **transloco-scoped-libs:** 🐛 remove unwanted peerDependencies ([#668](https://github.com/jsverse/transloco/issues/668)) ([8a05565](https://github.com/jsverse/transloco/commit/8a0556516c58bd39469964744dd4d79b776ce862))

# [4.0.0](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.5...transloco-scoped-libs-4.0.0) (2023-06-17)

### chore

- 🤖 upgrade to angular v16 ([#661](https://github.com/jsverse/transloco/issues/661)) ([08db7e7](https://github.com/jsverse/transloco/commit/08db7e7d1f64846fa0b07123dee8ff5bff20b4f0))
- **scoped-libs:** 🤖 min node version is 16 ([42ffd32](https://github.com/jsverse/transloco/commit/42ffd329226bf59677b853845ddd51550f45e316))

### BREAKING CHANGES

- **scoped-libs:** 🧨 min node version is 16
- 🧨 Angular 16

## [3.0.5](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.4...transloco-scoped-libs-3.0.5) (2023-05-18)

## [3.0.4](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.3...transloco-scoped-libs-3.0.4) (2022-01-15)

### Bug Fixes

- **scoped-libs:** remove typo in the main property ([#540](https://github.com/jsverse/transloco/issues/540)) ([71a2823](https://github.com/jsverse/transloco/commit/71a28232c3567cd7933950c9ac49b2e32465d1af))

## [3.0.3](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.2...transloco-scoped-libs-3.0.3) (2021-10-28)

### Bug Fixes

- **scoped-libs:** 🐛 resolve scoped libs path ([c7a701f](https://github.com/jsverse/transloco/commit/c7a701feebb6a27b35bbc982ee37f80e1204efe1))

## [3.0.2](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.1...transloco-scoped-libs-3.0.2) (2021-10-28)

## [3.0.1](https://github.com/jsverse/transloco/compare/transloco-scoped-libs-3.0.0...transloco-scoped-libs-3.0.1) (2021-10-25)

### Bug Fixes

- **scoped-libs:** 🐛 bad import crash ([80b91cc](https://github.com/jsverse/transloco/commit/80b91cce5bc389b3a701d3af44d76e43012cd169)), closes [#515](https://github.com/jsverse/transloco/issues/515)
