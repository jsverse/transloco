## 9.0.0-alpha.8 (2027-01-01)

### 🚀 Features

- **cli:** check for unbalanced curly braces in validator ([#1074](https://github.com/jsverse/transloco/pull/1074))

### 🩹 Fixes

- **cli:** skip __proto__ keys when merging translations ([#1063](https://github.com/jsverse/transloco/pull/1063), [#978](https://github.com/jsverse/transloco/issues/978))
- **cli:** let a host's signal handler finish its cleanup ([#1073](https://github.com/jsverse/transloco/pull/1073))
- **cli:** skip template calls no transloco container encloses ([#1076](https://github.com/jsverse/transloco/pull/1076))
- **cli:** extract translation keys from @let initializers ([#1075](https://github.com/jsverse/transloco/pull/1075))

### ❤️ Thank You

- Hossein Rahimi @HoosseinRahimi
- Roman Claudiu (ClaW) @RClaudiuM
- Shahar Kazaz @shaharkazaz
- 小卡塔克 @Goldloli

## 9.0.0-alpha.7 (2026-12-13)

### 🩹 Fixes

- **cli:** fail fast on old Node and fix langChange migration ([#1071](https://github.com/jsverse/transloco/pull/1071))
- upgrade glob and clear the audit findings ([#1070](https://github.com/jsverse/transloco/pull/1070))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz

## 9.0.0-alpha.6 (2026-12-12)

### 🚀 Features

- **transloco:** migrate scripts to the transloco CLI ([#1052](https://github.com/jsverse/transloco/pull/1052))
- **cli:** add interactive init command ([#1050](https://github.com/jsverse/transloco/pull/1050))
- **cli:** add migrate commands ([#1049](https://github.com/jsverse/transloco/pull/1049))
- **cli:** add join and split commands ([#1048](https://github.com/jsverse/transloco/pull/1048))
- ⚠️  **transloco:** move marker to @jsverse/transloco ([#1047](https://github.com/jsverse/transloco/pull/1047))
- ⚠️  **transloco:** move config type to core, supersede utils ([#1046](https://github.com/jsverse/transloco/pull/1046))
- **cli:** point the legacy tool bins at the transloco CLI ([#1045](https://github.com/jsverse/transloco/pull/1045))

### 🩹 Fixes

- **transloco:** close gaps in the ngx and i18n migrations ([#1069](https://github.com/jsverse/transloco/pull/1069))
- **transloco:** add the CLI dependency without reformatting ([#1057](https://github.com/jsverse/transloco/pull/1057))
- ⚠️  **cli:** write extracted files to the config's folder ([#1056](https://github.com/jsverse/transloco/pull/1056))
- **cli:** harden init and the config lookup errors ([#1054](https://github.com/jsverse/transloco/pull/1054))
- **cli:** find the config in the workspace root ([#1051](https://github.com/jsverse/transloco/pull/1051))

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

### 🔥 Performance

- ⚠️  **cli:** replace chalk, ora and fs-extra ([#1044](https://github.com/jsverse/transloco/pull/1044))

### ⚠️  Breaking Changes

- **cli:** replace chalk, ora and fs-extra  ([#1044](https://github.com/jsverse/transloco/pull/1044))
- ship the CLI tool packages as ESM  ([#1043](https://github.com/jsverse/transloco/pull/1043))

### ❤️ Thank You

- Shahar Kazaz @shaharkazaz