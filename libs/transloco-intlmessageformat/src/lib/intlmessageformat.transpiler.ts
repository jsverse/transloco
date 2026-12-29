import { Injectable } from '@angular/core';
import {
  DefaultTranspiler,
  getValue,
  TranspileParams,
} from '@jsverse/transloco';
import { isDefined, isObject, isString } from '@jsverse/utils';
import { Formats, Options } from 'intl-messageformat';

import {
  IMFLocale,
  injectIntlMessageFormatConfig,
} from './intlmessageformat.config';
import {
  cachedFactory,
  defaultFactory,
  IMFCompiler,
  IMFFactory,
} from './intlmessageformat.factory';
import {
  placeholderMarker,
  placeholderName,
} from './intlmessageformat.placeholders';

@Injectable()
export class IntlMessageFormatTranspiler extends DefaultTranspiler {
  private readonly imfConfigInput = injectIntlMessageFormatConfig();
  private compile: IMFCompiler;
  private readonly formats?: Partial<Formats>;
  private readonly opts: Options;
  private readonly imfFactory: IMFFactory;

  constructor() {
    super();
    const {
      locales = this.config.defaultLang,
      formats,
      opts,
      enableCache = true,
    } = { ...this.imfConfigInput };
    this.formats = formats;
    this.opts = { ignoreTag: true, ...opts };
    this.imfFactory = enableCache ? cachedFactory : defaultFactory;
    this.compile = this.createCompiler(locales);
  }

  transpile({ value, params = {}, translation, key }: TranspileParams): any {
    if (!value) {
      return value;
    }

    if (Array.isArray(value)) {
      return this.handleArray({ value, params, translation, key });
    }

    if (isObject(value)) {
      if (!params) {
        return value;
      }

      return this.handleObject({
        value: value as Record<string, unknown>,
        params,
        translation,
        key,
      });
    }

    if (isString(value)) {
      return this.format({ value, params, translation, key });
    }

    return value;
  }

  onLangChanged(lang: string) {
    this.setLocale(lang);
  }

  setLocale(locale: IMFLocale) {
    this.compile = this.createCompiler(locale);
  }

  private createCompiler(locale: IMFLocale) {
    return this.imfFactory(toBcp47(locale), this.formats, this.opts);
  }

  private format({
    value,
    params = {},
    translation,
    key,
  }: TranspileParams<string>) {
    const values: Record<string, unknown> = { ...params };
    let index = 0;
    const message = value.replace(
      this.interpolationMatcher,
      (_placeholder, path: string) => {
        const name = path.trim();
        const param = getValue(params, name);
        const referenced = translation[name];
        const resolved = isDefined(param)
          ? param
          : isDefined(referenced)
            ? this.transpile({ value: referenced, params, translation, key })
            : '';
        values[placeholderName(index)] = String(resolved);

        return placeholderMarker(index++);
      },
    );

    // FormatJS renders `false` as an empty string.
    for (const [name, param] of Object.entries(values)) {
      if (param === false) {
        values[name] = 'false';
      }
    }

    const formatted = this.compile(message).format(values);

    // Params such as booleans and dates are returned as separate parts.
    return Array.isArray(formatted) ? formatted.join('') : String(formatted);
  }
}

/** Language ids such as `en_US` are common, but `Intl` rejects them. */
function toBcp47(locale: IMFLocale): IMFLocale {
  return isString(locale)
    ? locale.replaceAll('_', '-')
    : locale?.map((item) => item.replaceAll('_', '-'));
}
