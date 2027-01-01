# Message Format (`@jsverse/transloco-messageformat`)

Adds ICU messages (plural, select, gender) to translations through `@messageformat/core`. Every option: [Message Format](https://jsverse.gitbook.io/transloco/plugins-and-extensions/message-format).

## Setup

```typescript
import { provideTransloco } from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';

providers: [
  provideTransloco({ config, loader: TranslocoHttpLoader }),
  // After provideTransloco(), which registers the default transpiler
  provideTranslocoMessageformat({ locales: 'en' }), // the app's defaultLang
];
```

```json
{
  "items": "{count, plural, =0 {No items} one {1 item} other {# items}}",
  "invited": "{gender, select, female {She invited you} male {He invited you} other {They invited you}}"
}
```

Use it like any other translation: `t('items', { count: 3 })`.

## Rules

- **Order matters.** This plugin and `provideTransloco()` provide the same transpiler token, and the last one wins.
- **Set `locales` to the `defaultLang`** when that isn't English. The plugin follows the active language only from the first `setActiveLang()` call on, and starts with English plural rules, under which a case such as `few` is an error.
- Always include an `other` case, and use the plural categories of the language of the file, not those of English.
- `{{param}}` and key references keep working and are resolved before the ICU message is compiled. After that, a single `{` or `}` is ICU syntax, so check existing translations with literal braces when adding the plugin; quote a literal one as `'{'`.
- Compiled messages are cached. Leave `enableCache` on.

Anti-pattern: branching on a count in the component, gluing sentences together, or writing a plural function for the `FunctionalTranspiler`. Those bake one language's plural rules into the code.
