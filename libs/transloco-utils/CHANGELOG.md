## 9.0.0-alpha.8 (2027-01-01)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 9.0.0-alpha.7 (2026-12-13)

### 🩹 Fixes

- upgrade glob and clear the audit findings ([#1070](https://github.com/jsverse/transloco/pull/1070))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.6 (2026-12-12)

### 🚀 Features

- ⚠️  **transloco:** move config type to core, supersede utils ([#1046](https://github.com/jsverse/transloco/pull/1046))

### ⚠️  Breaking Changes

- **transloco:** move config type to core, supersede utils  ([#1046](https://github.com/jsverse/transloco/pull/1046))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.5 (2026-12-12)

### 🩹 Fixes

- declare missing package deps and lint manifests ([#1033](https://github.com/jsverse/transloco/pull/1033))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.4 (2026-09-26)

### 🩹 Fixes

- **utils:** load config when --config points to a file ([#1030](https://github.com/jsverse/transloco/pull/1030))

### 📦 Build

- ⚠️  **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))

### ⚠️  Breaking Changes

- **utils:** upgrade cosmiconfig to v10 ([#1031](https://github.com/jsverse/transloco/pull/1031))
  - TS configs (`transloco.config.ts`) are now loaded with Node's type stripping. Type imports must use `import type { TranslocoGlobalConfig }`; `ng update` migrates this automatically. Syntax that needs compiling, such as `enum` and `namespace`, is no longer supported in a config.
  - `@jsverse/transloco-utils`, `@jsverse/transloco-keys-manager` and `@jsverse/transloco-scoped-libs` now require Node `^22.18.0 || >=24`.

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.3 (2026-09-25)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 9.0.0-alpha.2 (2026-09-09)

### 🩹 Fixes

- **transloco:** include LICENSE in all published packages ([#996](https://github.com/jsverse/transloco/pull/996))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.1 (2026-08-19)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 9.0.0-alpha.0 (2026-08-19)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.4.0 (2026-06-13)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.3.0 (2026-04-05)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.2.1 (2026-01-19)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.2.0 (2025-11-15)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.1.0 (2025-10-11)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.0.2 (2025-09-26)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

## 8.0.1 (2025-09-26)

This was a version bump only for transloco-utils to align it with other projects, there were no code changes.

# 8.0.0 (2025-09-14)

### 💡 Refactor

- **utils:** 💡 update node version ([a1f5b097](https://github.com/jsverse/transloco/commit/a1f5b097))

### ⚠ BREAKING CHANGES

- **utils:** 🧨 Minimum node version is now 18

### ❤️ Thank You

- chaitanay94
- Shahar Kazaz

## 7.0.2 (2024-07-26)

### 🩹 Fixes

- **utils:** 🐛 update the global config types

## [7.0.1](https://github.com/jsverse/transloco/compare/transloco-utils-7.0.0...transloco-utils-7.0.1) (2024-05-31)

# [7.0.0](https://github.com/jsverse/transloco/compare/transloco-utils-6.0.0...transloco-utils-7.0.0) (2024-03-23)

### chore

- **utils:** 🤖 update scope to jsverse ([89662d0](https://github.com/jsverse/transloco/commit/89662d0d950d233bed5502fa7a182f42cdad2838))

### BREAKING CHANGES

- **utils:** 🧨 The package is noe published under the jsverse scope

# [6.0.0](https://github.com/jsverse/transloco/compare/transloco-utils-5.0.0...transloco-utils-6.0.0) (2024-03-23)

# [5.0.0](https://github.com/jsverse/transloco/compare/transloco-utils-4.0.0...transloco-utils-5.0.0) (2023-07-30)

# [4.0.0](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.5...transloco-utils-4.0.0) (2023-06-17)

### chore

- 🤖 upgrade to angular v16 ([#661](https://github.com/jsverse/transloco/issues/661)) ([08db7e7](https://github.com/jsverse/transloco/commit/08db7e7d1f64846fa0b07123dee8ff5bff20b4f0))
- **utils:** 🤖 min node version is 16 ([4c31b86](https://github.com/jsverse/transloco/commit/4c31b865ec57786ea961a414ef07510532afcddc))

### BREAKING CHANGES

- **utils:** 🧨 min node version is 16
- 🧨 Angular 16

## [3.0.5](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.4...transloco-utils-3.0.5) (2023-05-18)

## [3.0.4](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.3...transloco-utils-3.0.4) (2022-07-19)

### Bug Fixes

- **utils:** 🐛 remove peer dependencies ([39b46e8](https://github.com/jsverse/transloco/commit/39b46e871ddf73ac8e23ce3e169ba9c09c8c9f97))

## [3.0.3](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.2...transloco-utils-3.0.3) (2022-07-19)

### Bug Fixes

- **utils:** 🐛 add missing declaration files ([b7c4c23](https://github.com/jsverse/transloco/commit/b7c4c23ba2c9b337615166f94106b416a4ed0377))

## [3.0.2](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.1...transloco-utils-3.0.2) (2021-10-28)

### Bug Fixes

- **utils:** 🐛 global config scoped libs type ([65359bb](https://github.com/jsverse/transloco/commit/65359bb503a94dea9ff24b16fe2e06a3bb15cffc))

## [3.0.1](https://github.com/jsverse/transloco/compare/transloco-utils-3.0.0...transloco-utils-3.0.1) (2021-10-28)

### Bug Fixes

- **utils:** 🐛 wrong config search ([29afbf9](https://github.com/jsverse/transloco/commit/29afbf9164607c7e941451031a8f6bf426ff3a6d))
