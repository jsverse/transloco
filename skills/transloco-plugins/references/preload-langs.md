# Preload Languages (`@jsverse/transloco-preload-langs`)

Loads languages and scopes while the browser is idle, so that they're ready when the user switches language or opens a lazy route. More: [Preload Languages](https://jsverse.gitbook.io/transloco/plugins-and-extensions/preload-langs).

```typescript
import { provideTranslocoPreloadLangs } from '@jsverse/transloco-preload-langs';

// root providers, next to provideTransloco()
provideTranslocoPreloadLangs(['es', 'todos']);
```

`'es'` preloads a language. `'todos'` preloads that scope in the active language only; write `'todos/es'` for another one.

## Rules

- Preload only what the user is likely to need next. Every entry is downloaded on each visit, so listing all languages defeats lazy loading.
- Don't preload a scope that has an inline loader or an `alias`. Preloading goes through the main loader and stores the scope under its default namespace, so the keys aren't found under the alias later.
- With SSR, the plugin skips the server on v9. On v8 it uses `window` as soon as it's imported, so add it in the browser's `main.ts`, not in the config that the server shares.

Anti-pattern: importing or loading every language at startup so that switching is instant. That delays the first render, which this plugin doesn't.
