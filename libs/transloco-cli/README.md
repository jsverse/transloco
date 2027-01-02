# Transloco CLI

The unified `transloco` command line for Transloco's tooling. Discover more in the [official Transloco documentation](https://jsverse.gitbook.io/transloco/).

## Usage

```bash
npm install --save-dev @jsverse/transloco-cli
npx transloco --help
```

`ng add @jsverse/transloco` does not install the CLI, so a project that was set up with it has to add it with the command above (`yarn add --dev @jsverse/transloco-cli` with Yarn).

Every command has its own `--help`.

It needs Node.js `^22.18.0 || >=24`. On any other version, every command (`--help` and `--version` included) and the bins of the tools it supersedes print one line saying so on stderr and exit with code `1`, before anything else runs.

### Strict by design

A command line either runs with everything that was typed or it is rejected with exit code 1 before anything is written. It never runs with a value that went somewhere else.

- A command rejects the options it doesn't read, so a typo or a flag of another command fails the run instead of being ignored. That only goes for the command line: a `transloco.config` file may hold the options of every command.
- An option taking a single value can be given once. Several source directories go into one `--input`, separated by commas.
- A value can't be empty or blank. `--default-value` is the exception: an empty default value is a valid choice.
- An option that needs a value doesn't take another option for it: `--config --sort` reports the value of `--config` as missing. To pass a value that really starts with a dash, attach it with `=`: `--default-value=-R`.
- A short option is one dash and one letter. When it takes a value, the value is the next argument (`-c path`); `=` goes with the long form (`--config=path`). Several letters behind one dash are flags and nothing else (`-su`), so a value glued to its option (`-cpath`, `-c=path`), an option taking a value inside a cluster (`-sc path`) and a long option written with one dash (`-output`) are all rejected.
- A `--config` path has to exist. It may be a directory, which is then searched for a config and has to hold one, the command exits with `1` otherwise.
- A `--project` has to be a project of the workspace: a project of `angular.json`, `.angular.json` or `workspace.json`, or a `project.json` that has its name or is in a folder of that name. The error lists the projects there are.

Asking for the help is the one thing that comes before all of it. A help request anywhere before `--` prints the help and exits with code 0, ahead of the version and of any other argument error, and nothing runs: `transloco extract --frobnicate -h` and `transloco -V -h` both print the help. A request is `--help`, `-h`, or the letter among flags behind one dash (`-sh`), and it gets the help of the command it follows. That is the program when it stands before the command, or when what precedes it doesn't name one (`transloco translate -h`, `transloco --frobnicate extract -h`). What only looks like one stays what it is: the value in `--default-value=-h`, whatever comes after `--`, and the letter next to anything but flags (`-hc`, `-h=1`). The same goes one level down: `transloco migrate ngx-translate -h` and `transloco help migrate ngx-translate` print the help of `ngx-translate`, while `transloco migrate -h ngx-translate` prints the one of `migrate`.

| Command                         | What it does                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `transloco extract`             | Extracts the translation keys of the sources into the translation files.             |
| `transloco find`                | Reports the keys missing from the translation files and the extra ones in them.      |
| `transloco validate <files...>` | Checks JSON and duplicate keys; optionally checks braces with `--check-braces`.      |
| `transloco optimize [dist]`     | Flattens and minifies the built translation files, dropping the translator comments. |
| `transloco scoped-libs`         | Copies the translation files of scoped libraries into the application.               |
| `transloco join`                | Joins the translation files of all scopes into one file per language.                |
| `transloco split`               | Splits joined translation files back into the scope folders.                         |
| `transloco migrate`             | Migrates a project to Transloco, from `ngx-translate` or from the Angular `i18n`.    |
| `transloco init`                | Prepares a project for the CLI: the config, the translation files and the scripts.   |

### extract

```bash
transloco extract --input src/app --output src/assets/i18n --langs en es
```

The languages are separate arguments, `--langs en es`. A comma inside a value (`--langs en,es`) is rejected with exit code `1`, as it would be one language named `en,es` and write a file of that name. Only what is typed on the command line is checked: `langs` in the config file is taken as it is.

Set `NO_COLOR` (including an empty value) for plain keys-manager output in `extract`, `find` and the legacy `transloco-keys-manager` bin. It takes precedence over `FORCE_COLOR` for their own styling, disables animated spinners and omits decorative emoji while preserving reported paths, translation keys and the uncoloured progress check mark.

`extract` and `find` need `@angular/compiler` and `typescript`, and `migrate angular-i18n` needs `@angular/compiler`, which every Angular project has. They are optional peer dependencies, so the other commands run without them.

Without `--project`, the default project of the workspace gives the source root, or else its first one, and `src` when the workspace configs have none, as in an Nx workspace without a root project. When the sources aren't found there, the error lists the projects of the workspace to pick from with `--project`.

Without `--config`, `extract` and `find` look for the config in the source root of the project first, then in each parent directory up to the working directory, and use the first one they find, so the `transloco.config.ts` that `ng add` and `transloco init` write to the workspace root is found. A source root outside of the working directory is followed by the working directory. When the working directory has no `package.json`, as with `--cwd apps/shop`, the search goes on upward to the first directory that has one, which is the root of the repository, and stops there. The relative paths of a config found above the working directory are taken from the folder of the config, so the root config, whose paths start at the root, works from `--cwd apps/shop` as well. The paths of any other config, and of every config named with `--config`, are relative to the working directory, as they were in v8. Without a `package.json` above, or when the working directory has its own, nothing above the working directory is searched. `--config` names the one file, or the one directory, to read, and nothing else is searched. A config that fails to load (a syntax error, an exception when it is imported) stops the command with `1` and one line naming the file and the reason, whether it was found or named with `--config`. The other commands that read the config (`scoped-libs`, `join`, `split` and `migrate angular-i18n`) look for it in the working directory alone, and `--config` names the file, or the directory, to read instead.

An option that is not on the command line is taken from the config (the `keysManager` block, `langs`, and `rootTranslationsPath`, which gives `--output` of `extract` and `--translations-path` of `find` their default) and else from its default. Without an output from the command line or `keysManager.output`, `extract` writes to the translations folder of the config, `rootTranslationsPath` or `keysManager.translationsPath` when that is set, which is the folder `find` reads, and to `<source root>/assets/i18n` only when the config has none:

| Option                        | Meaning                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--project <name>`            | The project whose source root and type give the defaults below. Defaults to the default project, or else the first one, of `angular.json` (or `.angular.json`), `workspace.json` or `project.json`, and to a source root of `src` without any. A name that is in none of them exits with `1` and lists the projects. |
| `-c, --config <path>`         | A config file, or a folder to search for one, instead of the lookup above. It has to exist.                                                                                                                                                                                                                          |
| `-i, --input <paths>`         | The folders holding the sources, several separated by commas. Defaults to `<source root>/app`, and `<source root>/lib` for a library.                                                                                                                                                                                |
| `-o, --output <path>`         | The folder the translation files are written to. Defaults to `keysManager.output` of the config, then to the translations folder of the config (`rootTranslationsPath`, or `keysManager.translationsPath` when set), then to `<source root>/assets/i18n`.                                                            |
| `-l, --langs <langs...>`      | The languages to generate, as separate arguments. Defaults to `en`.                                                                                                                                                                                                                                                  |
| `-f, --file-format <format>`  | The format of the translation files, `json` or `pot`. Defaults to `json`.                                                                                                                                                                                                                                            |
| `-m, --marker <name>`         | The marker sign for dynamic values. Defaults to `t`.                                                                                                                                                                                                                                                                 |
| `-s, --sort`                  | Sorts the keys. Off by default.                                                                                                                                                                                                                                                                                      |
| `-u, --unflat`                | Writes the translation files unflattened. Off by default.                                                                                                                                                                                                                                                            |
| `-d, --default-value <value>` | The value of a new key, where `{{key}}`, `{{keyWithoutScope}}`, `{{params}}` and `{{scope}}` are replaced. Each placeholder is replaced only at its first occurrence. Defaults to `Missing value for '<key>'`.                                                                                                       |
| `-r, --replace`               | Replaces the content of an existing translation file with the extracted keys instead of merging them. Off by default.                                                                                                                                                                                                |
| `-R, --remove-extra-keys`     | Removes the keys that are no longer in the sources from the existing translation files. Off by default.                                                                                                                                                                                                              |

A `--project` whose folder doesn't hold `rootTranslationsPath` is the exception to that default, which is what one config at the workspace root holds for the other projects, as `ng add` writes it for the first one alone. So as not to write into the translations of another project, `extract` writes to `<source root>/assets/i18n` of the project then, and says so on stderr. `find --project` takes the same folder, so that it reads what `extract` wrote, and says so on stderr. A `rootTranslationsPath` that doesn't exist yet is pointed out on stderr as well, along with the folder its path is relative to: the working directory, or the folder of a config found above it.

### find

```bash
transloco find --translations-path src/assets/i18n --emit-error-on-extra-keys
```

Exits with `1` when keys are missing, unless `--add-missing-keys` adds them, and with `2` when `--emit-error-on-extra-keys` is set and extra keys were found.

`find` takes `--project`, `--config`, `--input`, `--file-format`, `--marker`, `--sort`, `--unflat` and `--default-value` like `extract` does, with the same defaults, and the config is looked up the same way. `--sort` and `--default-value` change what `--add-missing-keys` writes. `find` reads `json` translation files only, so `--file-format pot` (or `pot` in the config) stops it with `1` and a message saying so. Its own options:

| Option                           | Meaning                                                                                                                                                               |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-p, --translations-path <path>` | The folder of the main translation files. Defaults to `keysManager.translationsPath` of the config, then `rootTranslationsPath`, then to `<source root>/assets/i18n`. |
| `-a, --add-missing-keys`         | Adds the missing keys to the translation files. Off by default.                                                                                                       |
| `-e, --emit-error-on-extra-keys` | Exits with `2` when extra keys were found. Off by default.                                                                                                            |

### validate

```bash
transloco validate src/assets/i18n/en.json src/assets/i18n/es.json
```

Prints one line per invalid file and exits with `1` when there is any. A path that does not exist or is a folder is reported on its line like an invalid file, and the other files are still checked.

Add `--check-braces` to report unbalanced curly braces in translation strings by key and file. This check skips keys ending in `.comment` and is off by default because braces can be literal text. It checks balance, not the full ICU grammar.

```bash
transloco validate --check-braces src/assets/i18n/en.json
```

### optimize

```bash
transloco optimize dist/my-app/browser/i18n --comments-key note
```

The folder is resolved against the working directory, and every `.json` file below it, at any depth, is optimized in place. Point it at the translations folder inside the build output, `dist/<project>/browser/i18n` when `rootTranslationsPath` is `public/i18n`, as any other JSON file below the folder is rewritten as well. Exits with `1` when there is nothing to optimize or a file can't be processed.

| Option                        | Meaning                                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `[dist]`, `-d, --dist <path>` | The folder holding the built translation files. One of the two is required, and both is an error.                         |
| `-k, --comments-key <key>`    | The key the translator comments are kept under in the translation files, so that they are dropped. Defaults to `comment`. |

### scoped-libs

```bash
transloco scoped-libs --watch --config configs/transloco.config.js
```

Reads `rootTranslationsPath` and `scopedLibs` of the config, and the `i18n` entry of the `package.json` of each library.

`scopedLibs` lists the libraries, each one either a string, which is copied to the folder `rootTranslationsPath` names, or an object with the library in `src` and the folders to copy to in `dist`. A library is the folder of a workspace project, relative to the working directory, or the name of a package in `node_modules`, and it has to hold a `package.json`:

```ts
// transloco.config.ts
export default {
  rootTranslationsPath: 'src/assets/i18n',
  scopedLibs: [
    // copied to rootTranslationsPath
    '@acme/shared-ui',
    // copied to every folder of dist
    {
      src: 'projects/core',
      dist: ['projects/shop/src/assets/i18n', 'src/assets/i18n'],
    },
  ],
};
```

The `i18n` entry of the `package.json` of a library lists its scopes: the `scope` name and the `path` of the folder holding its translation files, relative to the `package.json`. Every `.json` file below the folder is copied, and the language is the part of its name before the first dot. Without a `strategy` a scope is copied to a folder of its own, `<dist>/<scope>/<lang>.json`. With `"strategy": "join"` the scopes of all the libraries are merged, each one under the key of its scope, into one `<dist>/<lang>.vendor.json` per language.

```json
{
  "name": "@acme/core",
  "i18n": [
    { "scope": "core", "path": "src/lib/i18n" },
    { "scope": "core-admin", "path": "src/lib/admin/i18n", "strategy": "join" }
  ]
}
```

| Option                | Meaning                                                                         |
| --------------------- | ------------------------------------------------------------------------------- |
| `-w, --watch`         | Keeps running and copies the files as they change or are added. Off by default. |
| `--skip-gitignore`    | Doesn't add the copied translation files to `.gitignore`. Off by default.       |
| `-c, --config <path>` | A config file, or a folder to look for one in, which has to exist.              |

Every library is copied, also when one before it is misconfigured: without `src`, a `package.json` or an `i18n` entry in it, or a folder to copy to. Each problem is reported on stderr, and the command exits with 1 once the others are copied. With `--watch` it reports them and keeps watching the other libraries, and exits with 1 when none of them could be watched. A config without `scopedLibs`, or with an empty list, is an error too.

### join

```bash
transloco join --translations-path src/assets/i18n --default-lang en --out-dir dist-i18n
```

Merges the translation files of every scope into the root file of the same language and writes one file per language to the out folder, `dist-i18n` unless `--out-dir` says otherwise. A scope is a folder of the translations root, or, when the config has a non-empty `scopePathMap`, a folder of that map instead: then only the mapped folders and the folders nested in them are processed, the other folders of the translations root are left out, and every scope you need has to be mapped or nested in a mapped folder. A scope folder nested in another one is stored under a dotted key beside its parent, such as `admin.users` for `admin/users`, and `split` restores it. The default language is left out unless `--include-default-lang` is set, and the command stops with `1` when that leaves nothing to join, which is when only the default language is found. Without a default language, from the flag or the config, there is nothing to leave out and every language is joined, with or without `--include-default-lang`.

| Option                      | Meaning                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| `--translations-path <dir>` | The folder of the root translation files. Defaults to `rootTranslationsPath` of the config.  |
| `-o, --out-dir <dir>`       | The folder the joined files are written to, which is emptied first. Defaults to `dist-i18n`. |
| `--default-lang <lang>`     | The default language of the project. Defaults to `defaultLang` of the config.                |
| `--include-default-lang`    | Joins the default language as well, which then needs no default language. Off by default.    |
| `-c, --config <path>`       | A config file, or a folder to look for one in, which has to exist.                           |

The root is `--translations-path`, then `rootTranslationsPath` of the config, and the default language is `--default-lang`, then `defaultLang` of the config. The out folder is emptied first, so it has to be inside the working directory and not overlap the translations. It does not have to exist, it is created. The command refuses to run when it is the working directory or a folder above it, a folder outside of it, a symbolic link or a folder reached through one that leads out, a file, or the translations root or a scope folder, or a folder above or below one. Links are followed before any of this is judged, and nothing is changed when the folder is refused. Only `.json` files count as translations. Exits with `1` when the root doesn't exist or holds no translation file, when two files define the same key or a file it reads is not valid JSON, and nothing is written. The files of the default language are not read when it is left out, so an invalid one doesn't stop the command.

### split

```bash
transloco split --translations-path src/assets/i18n --source dist-i18n
```

Hands the translations of every scope in the joined files, `dist-i18n` unless `--source` says otherwise, back to the files of its folder, and what is left to the root file of the language. Only the files that exist are written, none is created, so the translations of a scope that has no file for a language are dropped from the root file: create the scope files of the language before splitting. The root comes from `--translations-path` or `rootTranslationsPath` of the config, and the scopes are found the way `join` finds them. A scope folder nested in another one, at any depth, gets back the dotted key `join` stored it under, such as `admin.users`, so that `join` followed by `split` leaves every file as it was. A file that already holds what `split` would write is not written, whatever its formatting (a final line break, a minified file, Windows line endings). A file that does change is written with two spaces of indentation and line feeds, and ends with a line break if it did before. Exits with `1` when the root or the source doesn't exist or holds no translation file, or a joined file is not valid JSON, and nothing is written.

| Option                      | Meaning                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| `--translations-path <dir>` | The folder of the root translation files. Defaults to `rootTranslationsPath` of the config. |
| `--source <dir>`            | The folder holding the joined translation files. Defaults to `dist-i18n`.                   |
| `-c, --config <path>`       | A config file, or a folder to look for one in, which has to exist.                          |

### migrate

`migrate` has one command per library to migrate from. Both rewrite the files of your project in place, so commit your work first. They leave out the folders of tools and builds below `--input` (`node_modules`, `dist`, `out-tsc`, `coverage`, `.angular`, `.nx` and hidden folders), and a symlink below it that points outside of it.

```bash
transloco migrate ngx-translate --input src/app
```

Rewrites the HTML and TS files below `--input`, `src/app` unless it says otherwise: the `translate` directive (`[translate]="'KEY'"` and `[translateParams]` too) and pipe, in the template files and in the inline templates of the components, the `TranslateModule`, the `TranslateService` with its injection, by the constructor or by `inject()` under any name, and its calls, and the `TranslatePipe`, all for their Transloco counterparts. A `get()` becomes `selectTranslate().pipe(take(1))`, with `take` imported from `rxjs/operators`, which both rxjs 6 and 7 export. The ngx-translate imports become one `@jsverse/transloco` import, and a symbol without a counterpart, such as `LangChangeEvent`, keeps its ngx-translate import. Declaration files are left out. In spec files the imports and injections are migrated but the service calls are left as they are, so check them by hand. What it can't migrate is left as it is and printed with its file and line: a call of the service without a counterpart (`set()`, `addLangs()`, `getLangs()`, `onTranslationChange`…), a use of `LangChangeEvent`, and an `onLangChange` handler that reads more than the language (`onLangChange` becomes `langChanges$`, which emits the language string and no event: an inline `subscribe` or `next` handler that only reads `event.lang`, or destructures only `{ lang }`, is rewritten to take the language, and any other handler, such as a named one or one that reads `event.translations`, is printed to be adjusted by hand), a `translate` attribute without a value (`<span translate>KEY</span>`), and an inline template it can't read (an interpolation, a concatenation or a variable), for which the component keeps its ngx-translate pipe, directive and module so that it isn't half migrated. The pipes of the control flow blocks (`@if`, `@for`, `@switch`, `@case`, `@defer`) and of `@let` are migrated like the ones of a binding. A `translate` pipe the migration doesn't find, such as one in an interpolation that spans several lines, is left as it is and printed with its file and line, as the module is renamed and the template no longer compiles with it. See the [list of replacements](https://github.com/jsverse/transloco/blob/master/libs/transloco-schematics/src/ngx-migrate/ngx-translate-migration.md). Exits with `1` when the input doesn't exist or holds no `.html` or `.ts` file. Its only option is `-i, --input <dir>`, which defaults to `src/app`.

```bash
transloco migrate angular-i18n --input src/app --langs en es
```

Replaces the marked text of the HTML templates below `--input`, `src/app` unless it says otherwise, with the `transloco` pipe, and adds the texts to one translation file per language of `--langs`. The files go to `--translations-path`, which must lie inside the working directory, then `rootTranslationsPath` of the config (`--config` names another one), then the folder `transloco init` picks, for the project holding `--input`: `<project root>/public/i18n` when the project has a `public` folder, else `<source root>/assets/i18n` when that folder exists, else `public/i18n` from Angular 18 and `<source root>/assets/i18n` before. A folder it finds, as opposed to one that is given, has to be inside the working directory as well. A translation file that exists keeps its keys and their values, and gets the keys it lacks after them; one that isn't a JSON object stops the migration before anything is written, and no file is written when no mark is found. A key is the custom id of the mark as it's written (`@@myId` is `myId`). A mark without one gets a key made of its text: the camelCase words and the spaces and underscores become dashes, all in lower case, without the characters that can't stand in a template string (`'"` `` ` `` `\<>&{}`), and with no repeated, leading or trailing dash (`Hello World` is `hello-world`). A text left with nothing by that, such as `-`, gets `symbols_` and the hex code points of its characters (`symbols_2d`). A key with a meaning goes below it, and the template reads it as `meaning.key`, and a description is kept as the comment of the key (`key.comment`). When a key comes twice with different texts, the first in path order is kept and the other is printed with both files and lines. A marked attribute (`i18n-title`) is bound to the pipe: `[title]="'key' | transloco"`. A mark the migration can't convert is left in place and printed with its file and line: one on an element without a text, around other elements, with an interpolation, or with an ICU message and no custom id. The templates are parsed with `@angular/compiler`, which has to be installed. Exits with `1` when the input doesn't exist or holds no `.html` file.

`migrate ngx-translate` rewrites the templates and the TypeScript sources, while `migrate angular-i18n` only reads the `.html` templates, rewrites them, and writes or merges the translation files. A few steps are left to you afterwards:

- Set up Transloco: `provideTransloco()` (or `TranslocoModule` and its providers) with your languages, and a `TranslocoLoader` that loads the translation files, in place of `provideTranslateService()`, `TranslateModule.forRoot()` and their loader. `ng add @jsverse/transloco` writes both.
- Import `TranslocoPipe` or `TranslocoDirective` (or `TranslocoModule`) where a template uses them. `migrate ngx-translate` renames the ngx-translate imports it finds, while `migrate angular-i18n` adds no import, so every standalone component or module with a converted template needs `TranslocoPipe` added to its `imports`.
- Go through what the migration printed, and translate the texts it left by hand.

| Option                      | Meaning                                                                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-i, --input <dir>`         | The folder holding the templates to migrate. Defaults to `src/app`.                                                                                                                                                 |
| `-l, --langs <langs...>`    | The languages to create a translation file for, as separate arguments. Required, and a comma separated list is rejected.                                                                                            |
| `--translations-path <dir>` | The folder the translation files are written to. Defaults to `rootTranslationsPath` of the config, then the folder `transloco init` picks for the project holding `--input` (`public/i18n` with a `public` folder). |
| `-c, --config <path>`       | A config file, or a folder to look for one in, which has to exist.                                                                                                                                                  |

Both migrations only read the marks and the names they know, so go through the diff before you keep it. They replace the `ngx-migrate` and `ng-migrate` schematics of `@jsverse/transloco-schematics` (`ng g @jsverse/transloco-schematics:ngx-migrate`, `ng g @jsverse/transloco-schematics:ng-migrate`), which keep working and will be deprecated in Transloco v10.

### init

```bash
transloco init
```

Prepares a project for the CLI. It writes `transloco.config.ts` in the working directory, creates the translation files that don't exist yet and adds the `i18n:extract` and `i18n:find` scripts to `package.json`. It installs nothing and changes no source code. The config is the one `ng add @jsverse/transloco` generates, holding `rootTranslationsPath` and `langs`, and each translation file is `{}` until `transloco extract` fills it.

In a terminal it asks for what the options didn't give: the languages (separated by spaces or commas, `en` unless you type others), the translations folder (the one `ng add` picks, see below), whether to create the missing translation files and whether to add the scripts. Nothing is written before the last question is answered, and cancelling one with Ctrl-C or Esc writes nothing and exits with `130`.

```bash
transloco init --yes --langs en es --translations-path projects/shop/src/assets/i18n
```

`--yes` (`-y`) asks nothing and takes the defaults for what the options didn't give: `en`, the translations folder `ng add` picks, the missing translation files created and the scripts added. That folder is `public/i18n` when there is a `public` folder (the Angular 18+ layout), `<source root>/assets/i18n` when the source root of the default project has an `assets` folder, and else `public/i18n` from Angular 18 on, by the `@angular/core` version in `package.json`, and `<source root>/assets/i18n` before. When the workspace has several projects, or none that `extract` finds without `--project`, the closing line names them. Without a terminal and without `--yes` the command exits with `1`, as there is nobody to ask.

| Option                      | Meaning                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------ |
| `-l, --langs <langs...>`    | The languages, as separate arguments: `--langs en es`. A comma separated list is rejected. |
| `--translations-path <dir>` | The folder of the translation files, which has to be inside the working directory.         |
| `--no-scripts`              | Leaves `package.json` alone.                                                               |
| `-y, --yes`                 | Asks nothing and takes the defaults.                                                       |
| `--force`                   | Overwrites an existing `transloco.config.ts`.                                              |

An existing translation file is never touched, and neither is a script of the same name: both are kept and reported as such. `package.json` keeps its indentation, line endings, key order and final line break, and the command stops with `1`, before writing anything, when it is not valid JSON or cannot take a `scripts` object. A `package.json` that is a symbolic link gets the scripts through the link when it leads to a file inside the working directory, and is left alone, with a line saying so, when it leads anywhere else.

An existing `transloco.config.ts` is refused unless `--force` is passed. A Transloco config anywhere else (another file name, the `transloco` key of `package.json`) is always refused, as a second one would make it ambiguous which applies. That check is the search `extract` makes: the config files the CLI itself reads, in the source root of the project first (`src` unless the workspace says otherwise), then in each folder up to the working directory, and further up to the first folder with a `package.json` only when the working directory has none. A config in `src` therefore counts as an existing one, and a config above a folder with no `package.json` anywhere does not. A `transloco.config.ts` that is a symbolic link is written through when it leads to a file inside the working directory, and refused when it leads anywhere else. A file it can't read (a `package.json` that isn't valid JSON, or with a BOM, or that can't be opened, or a config that throws when it is loaded, except the `transloco.config.ts` that `--force` is replacing) stops the command with `1` and a line naming the file and the reason. So does a FIFO, a socket or a device where `package.json`, `transloco.config.ts` or a translation file goes, as opening one would wait forever.

Nothing is written unless everything can be: before the first file is written `init` checks that the translations folder is a folder, or can be made one, inside the working directory, and that every file it is about to create or change can be written, which is not the case for a read-only file or folder or a file standing where a folder should be. The command then stops with `1` and one line naming the file. In a terminal, the question about the folder rejects an answer that can't be used and asks again. Should the file system fail anyway while writing, `init` undoes what it did: the files and folders it created are removed (a folder only when it is empty), `package.json` and a `transloco.config.ts` replaced with `--force` are put back as they were, and the error names the file that failed and says nothing was changed. If the undoing fails as well, the error lists the paths that were left behind.

### marker

```ts
import { marker } from '@jsverse/transloco';

const key = marker('dashboard.title');
```

Marks a key for `extract` and `find` when it is not read by a translate call, and returns the key as it is. The optional second argument takes the place of the params of a translate call (`translate(key, params, lang)`), so that the scope of the key can be the third argument; the type allows `undefined` only, so pass that when you give a scope, as in `marker('key', undefined, 'admin')`. The third argument is the scope of the key. `@jsverse/transloco-keys-manager/marker` was removed in v9, and `ng update @jsverse/transloco` rewrites its imports to `@jsverse/transloco`. A re-export or a namespace import of it is left as it is and reported, so change those by hand.

### Replacing the old tools

`transloco` supersedes the tools below. `@jsverse/transloco-keys-manager`, `@jsverse/transloco-validator`, `@jsverse/transloco-optimize`, `@jsverse/transloco-scoped-libs` and `@jsverse/transloco-utils` keep working, and will be deprecated on npm in Transloco v10. Their bins print a notice saying so on stderr when they start, which `NODE_OPTIONS=--no-deprecation` silences. The `join`, `split`, `ngx-migrate` and `ng-migrate` schematics keep working too, will be deprecated in Transloco v10, and log a notice saying so through the Angular CLI logger. `@jsverse/transloco-keys-manager/marker` was removed in v9. `ng update @jsverse/transloco` moves the npm scripts that run the old bins to the `transloco` bin. A script it cannot translate safely, such as `transloco-keys-manager extract --help`, is left unchanged and reported for manual review, so check the migration report before removing the old packages.

| Old                                                                                                                                                                  | Use instead                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `transloco-keys-manager extract`                                                                                                                                     | `transloco extract`                                                    |
| `transloco-keys-manager find`                                                                                                                                        | `transloco find`                                                       |
| `transloco-validator`                                                                                                                                                | `transloco validate`                                                   |
| `transloco-optimize`                                                                                                                                                 | `transloco optimize`                                                   |
| `transloco-scoped-libs`                                                                                                                                              | `transloco scoped-libs`                                                |
| `join` and `split` schematics of `@jsverse/transloco-schematics`                                                                                                     | `transloco join` and `transloco split`                                 |
| `ngx-migrate` and `ng-migrate` schematics of `@jsverse/transloco-schematics`                                                                                         | `transloco migrate ngx-translate` and `transloco migrate angular-i18n` |
| `marker` of `@jsverse/transloco-keys-manager/marker` (removed in v9, `ng update` rewrites the import, and reports a re-export or namespace import to change by hand) | `marker` of `@jsverse/transloco`                                       |
| `getGlobalConfig` of `@jsverse/transloco-utils`                                                                                                                      | `getGlobalConfig` of `@jsverse/transloco-cli`                          |
| `TranslocoGlobalConfig` of `@jsverse/transloco-utils`                                                                                                                | `TranslocoGlobalConfig` of `@jsverse/transloco`                        |

### Running from another directory

`--cwd` (or `-C`) goes before the command and makes it run as if `transloco` was started in that directory:

```bash
transloco --cwd apps/shop extract
```
