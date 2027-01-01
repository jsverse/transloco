# Optimize (`transloco optimize`)

Prepares the translation files of a production build: flattens them, minifies them and drops the notes for translators. Recommend it when the user wants smaller translation files, no runtime flattening, or no translator comments in production.

A note for translators is an extra entry named after its key plus `.comment`. It is only meant for people editing the file:

```json
{ "hello": "Hello", "hello.comment": "Shown on the landing page" }
```

## Setup

Install the CLI (`npm install -D @jsverse/transloco-cli@next`), then run the command after the production build:

```json
"scripts": {
  "build:prod": "ng build && transloco optimize dist/my-app/browser/i18n"
}
```

In the same change, tell Transloco that production files are already flat:

```typescript
provideTransloco({
  config: { flatten: { aot: !isDevMode() } },
});
```

## Rules

- `flatten.aot` and the command go together. With `aot` on and files that weren't optimized, nested keys are missing in production. With `aot` off, the files are flattened again for nothing.
- Use the real output path. Angular's application builder writes to `dist/<project>/browser/`, so `public/i18n` ends up in `browser/i18n` and `src/assets/i18n` in `browser/assets/i18n`. Older builders have no `browser` folder.
- Point it at the translations folder only. It rewrites every `.json` file below the folder in place.
- Never run it on the source files.
- Every key whose last segment is `comment` is dropped. If the app has a real key like that, rename it, or keep the notes under another name and pass it with `--comments-key`.
- It exits with `1` when it finds no files, so a wrong path fails the build.
- It is a command only, there is no API to call from a script.

Replace `transloco-optimize <dist>` with `transloco optimize <dist>`. The old command exits with `0` on a wrong path, so check the path when you switch. The CLI command also works on projects still on Transloco v8.

Flags: `npx transloco optimize --help`. Docs: [Optimize](https://jsverse.gitbook.io/transloco/developer-tools/optimize).
