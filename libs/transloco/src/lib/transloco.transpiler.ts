import { inject, Injectable, InjectionToken, Injector } from '@angular/core';
import { isDefined, isObject, isString } from '@jsverse/utils';

import { Translation } from './transloco.types';
import { injectTranslocoConfig, TranslocoConfig } from './transloco.config';
import { HashMap } from './utils/type.utils';
import { getValue, hasOwn, setValue } from './utils/object.utils';
import {
  formatTranslocoError,
  TranslocoErrorCode,
} from './transloco-error-code';

export const TRANSLOCO_TRANSPILER =
  /* @__PURE__ */ new InjectionToken<TranslocoTranspiler>(
    typeof ngDevMode !== 'undefined' && ngDevMode ? 'TRANSLOCO_TRANSPILER' : '',
  );

/** Resolves the provided `TRANSLOCO_TRANSPILER`. */
export function injectTranspiler(): TranslocoTranspiler {
  return inject(TRANSLOCO_TRANSPILER);
}

export interface TranslocoTranspiler {
  transpile(params: TranspileParams): any;

  onLangChanged?(lang: string): void;
}

export interface TranspileParams<V = unknown> {
  value: V;
  params?: HashMap;
  translation: Translation;
  key: string;
}

@Injectable()
export class DefaultTranspiler implements TranslocoTranspiler {
  protected config = injectTranslocoConfig();

  protected get interpolationMatcher() {
    return resolveMatcher(this.config);
  }

  transpile({ value, params = {}, translation, key }: TranspileParams): any {
    if (isString(value)) {
      const matcher = this.interpolationMatcher;
      let parsedValue = value;
      // Same length as `parsedValue`, with all inserted text blanked out. Matching
      // on it keeps inserted text literal, while a placeholder that encloses it
      // (a dynamic key such as `{{ a{{ b }} }}`) is still found.
      let mask = value;
      let paramMatch: RegExpExecArray | null;

      while ((paramMatch = execFromStart(matcher, mask)) !== null) {
        const [match, maskedName] = paramMatch;
        const start = paramMatch.index;
        const end = start + match.length;
        const nameStart = start + match.indexOf(maskedName);
        const name = parsedValue
          .slice(nameStart, nameStart + maskedName.length)
          .trim();

        let replacement = getValue(params, name);
        if (!isDefined(replacement)) {
          replacement =
            hasOwn(translation, name) && isDefined(translation[name])
              ? this.transpile({
                  params,
                  translation,
                  key,
                  value: translation[name],
                })
              : '';
        }

        const text = `${replacement}`;
        parsedValue =
          parsedValue.slice(0, start) + text + parsedValue.slice(end);
        mask =
          mask.slice(0, start) + '\0'.repeat(text.length) + mask.slice(end);
      }

      return parsedValue;
    } else if (params) {
      if (isObject(value)) {
        value = this.handleObject({
          value,
          params,
          translation,
          key,
        });
      } else if (Array.isArray(value)) {
        value = this.handleArray({ value, params, translation, key });
      }
    }

    return value;
  }

  /**
   *
   * @example
   *
   * const en = {
   *  a: {
   *    b: {
   *      c: "Hello {{ value }}"
   *    }
   *  }
   * }
   *
   * const params =  {
   *  "b.c": { value: "Transloco "}
   * }
   *
   * service.selectTranslate('a', params);
   *
   * // the first param will be the result of `en.a`.
   * // the second param will be `params`.
   * parser.transpile(value, params, {});
   *
   *
   */
  protected handleObject({
    value,
    params = {},
    translation,
    key,
  }: TranspileParams<Record<any, any>>) {
    let result = value;

    Object.keys(params).forEach((p) => {
      // transpile the value => "Hello Transloco"
      const transpiled = this.transpile({
        // get the value of "b.c" inside "a" => "Hello {{ value }}"
        value: getValue(result, p),
        // get the params of "b.c" => { value: "Transloco" }
        params: getValue(params, p),
        translation,
        key,
      });

      // set "b.c" to `transpiled`
      result = setValue(result, p, transpiled);
    });

    return result;
  }

  protected handleArray({ value, ...rest }: TranspileParams<unknown[]>) {
    return value.map((v) =>
      this.transpile({
        value: v,
        ...rest,
      }),
    );
  }
}

/** A custom matcher may be a shared global RegExp, which keeps its `lastIndex`. */
function execFromStart(matcher: RegExp, text: string): RegExpExecArray | null {
  matcher.lastIndex = 0;

  return matcher.exec(text);
}

function resolveMatcher(config: TranslocoConfig): RegExp {
  const [start, end] = config.interpolation;

  return new RegExp(`${start}([^${start}${end}]*?)${end}`, 'g');
}

export interface TranslocoTranspilerFunction {
  transpile(...args: string[]): any;
}

export function getFunctionArgs(argsString: string): string[] {
  const splitted = argsString ? argsString.split(',') : [];
  const args = [];
  for (let i = 0; i < splitted.length; i++) {
    let value = splitted[i].trim();
    while (value[value.length - 1] === '\\') {
      i++;
      value = value.replace('\\', ',') + splitted[i];
    }
    args.push(value);
  }

  return args;
}

const functionalCallRegExp = /\[\[\s*(\w+)\((.*?)\)\s*]]/g;

@Injectable()
export class FunctionalTranspiler
  extends DefaultTranspiler
  implements TranslocoTranspiler
{
  protected injector = inject(Injector);

  transpile({ value, ...rest }: TranspileParams) {
    let transpiled = value;
    if (isString(value)) {
      transpiled = value.replace(
        functionalCallRegExp,
        (match: string, functionName: string, args: string) => {
          try {
            const func: TranslocoTranspilerFunction =
              this.injector.get(functionName);

            const transpiledArgs = this.transpile({
              value: getFunctionArgs(args),
              ...rest,
            });
            return func.transpile(...transpiledArgs);
          } catch (e: unknown) {
            let message: string;
            if (typeof ngDevMode !== 'undefined' && ngDevMode) {
              message = `There is an error in: '${value}'. 
                          Check that the you used the right syntax in your translation and that the implementation of ${functionName} is correct.`;
              if ((e as Error).message.includes('NullInjectorError')) {
                message = `You are using the '${functionName}' function in your translation but no provider was found!`;
              }
            } else {
              message = formatTranslocoError(
                TranslocoErrorCode.FunctionalTranspilerInvalidSyntax,
              );
            }

            throw new Error(message, { cause: e });
          }
        },
      );
    }

    return super.transpile({ value: transpiled, ...rest });
  }
}
