# Configuration

Every option and its default: [Config Options](https://jsverse.gitbook.io/transloco/getting-started/config-options). This page only covers what to choose.

## Minimal setup

```typescript
import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig } from '@angular/core';
import { provideTransloco } from '@jsverse/transloco';

import { TranslocoHttpLoader } from './transloco-loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideTransloco({
      config: {
        availableLangs: ['en', 'es'],
        defaultLang: 'en',
        // Only when users can switch language at runtime
        reRenderOnLangChange: true,
      },
      loader: TranslocoHttpLoader,
    }),
  ],
};
```

`ng add @jsverse/transloco` generates this setup and the loader. In an NgModule app the same `provideTransloco()` call goes in the providers of the root module.

## Rules for the base options

- **`availableLangs`**: list every language the app loads, including `defaultLang` and the fallback languages. A name that isn't listed is treated as a scope, so its keys resolve to nothing.
- **`reRenderOnLangChange`**: it decides whether the directives and the pipe follow a language change. Leave it off in an app that never switches language at runtime, so each view unsubscribes after the first render. `translateSignal()` and `selectTranslate()` follow the active language either way.

## Opt-in options

Add one of these only when the project needs it.

- **`fallbackLang`** alone covers a translation **file that fails to load**, and the language that loads instead becomes the active one. It does nothing for a single missing key.
- **`missingHandler.useFallbackTranslation: true`**, together with `fallbackLang`, covers **missing keys**. Only the first fallback language is used, and it is loaded along with the active one.
- **`missingHandler.allowEmpty: true`** accepts keys that exist with the value `''`. A key that is really missing still goes to the fallback or the missing handler.
- **`missingHandler.logMissingKey: false`** silences the missing-key warning. The warning is limited to dev mode already on 8.4+, so don't turn it off just for production.
- **`flatten.aot: true`** only when the production build also runs `transloco optimize` over the output (see the optimize reference of **transloco-plugins**). It makes the runtime skip flattening, so without that step every nested key such as `home.title` is missing. Tie it to the build that runs the step, usually with `!isDevMode()`.
- **`interpolation`** only when the translation files already use other markers. Changing it stops every `{{param}}` from resolving. The markers go into a regular expression unescaped, so avoid characters that are special there.
- **`scopes.keepCasing: true`** keeps the scope name as its namespace instead of camel-casing it. An `alias` takes precedence.
- **`scopes.autoPrefixKeys: false`** (8.2+) stops the service and the signals from prefixing keys with the scope they are called with. See [scopes-and-loaders.md](scopes-and-loaders.md).

Don't add `prodMode`. `ng add` still generates it, but nothing has read it since 8.4: the logs depend on Angular's dev mode instead. Leave an existing one alone in a project below 8.4, where it still silences the logs.
