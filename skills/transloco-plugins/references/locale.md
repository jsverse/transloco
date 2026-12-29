# Locale (`@jsverse/transloco-locale`)

Formats dates, numbers, currencies and percentages for the active locale with the native `Intl` APIs. Every option: [Locale L10N](https://jsverse.gitbook.io/transloco/plugins-and-extensions/locale-l10n).

## Setup

```typescript
import { provideTranslocoLocale } from '@jsverse/transloco-locale';

// root providers, next to provideTransloco()
provideTranslocoLocale({
  langToLocaleMapping: { en: 'en-US', es: 'es-ES' },
});
```

Import the pipe (`TranslocoDatePipe`, `TranslocoCurrencyPipe`, `TranslocoDecimalPipe`, `TranslocoPercentPipe`) in each standalone component that uses it. In an NgModule app, import `TranslocoLocaleModule` in **every module that uses the pipes**. It only re-exports them, so importing it in `TranslocoRootModule` alone doesn't make them available elsewhere.

## Pipes

```html
<span>{{ date | translocoDate: { dateStyle: 'medium', timeStyle: 'short' } }}</span>
<span>{{ total | translocoDecimal: { maximumFractionDigits: 1 } }}</span>
<span>{{ ratio | translocoPercent }}</span>

<!-- display : Intl options : currency code -->
<span>{{ price | translocoCurrency: 'symbol' : {} : 'EUR' }}</span>
```

In TypeScript, inject `TranslocoLocaleService` and use `localizeDate()` / `localizeNumber()`.

## Rules

- **Map plain language codes to a region.** The locale follows the active language. `en` alone is accepted but has no region, so the date format is whatever `Intl` picks and the currency falls back to `defaultCurrency`. Use `langToLocaleMapping`, or languages that are locales already (`en-US.json`).
- **Pass the currency code for real amounts.** Without one, `translocoCurrency` takes the currency of the current locale, so switching language turns 10 USD into 10 EUR without converting it.
- `setLocale()` lasts until the next language change, when a language that resolves to a locale takes over again. Call it for a locale the user picked separately from the language, and call it again after each change.
- `localeConfig` sets default `Intl` options, `global` or `localeBased`. `localizeDate()` doesn't apply its date defaults, unlike the `translocoDate` pipe, so pass the options explicitly.

## Overriding the format in one component

Provide the token. `provideTranslocoLocaleConfig()` returns environment providers, which a component's `providers` doesn't accept.

```typescript
import { TRANSLOCO_LOCALE_CONFIG } from '@jsverse/transloco-locale';

@Component({
  providers: [
    {
      provide: TRANSLOCO_LOCALE_CONFIG,
      useValue: { global: { date: { dateStyle: 'long' } } },
    },
  ],
})
```

This replaces the root `localeConfig` instead of merging with it, and affects only the pipes. `TranslocoLocaleService` is a root service and keeps the root config.

## Custom transformers

To change the formatting itself, extend `DefaultDateTransformer` / `DefaultNumberTransformer` and register the class with `provideTranslocoDateTransformer()` / `provideTranslocoNumberTransformer()`, after `provideTranslocoLocale()`, which registers the defaults.

Anti-pattern: `DatePipe`, `CurrencyPipe` or raw `Intl` calls next to this plugin. They don't follow Transloco's active language.
