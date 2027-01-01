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

interface ResolvingKey {
  key: string;
  params: HashMap;
}

// The chain of keys currently being resolved per translation, used to detect circular key references
const resolvingKeysByTranslation = new WeakMap<Translation, ResolvingKey[]>();

class CircularKeyReferenceError extends Error {}

function getResolvingKeys(translation: Translation): ResolvingKey[] {
  let resolvingKeys = resolvingKeysByTranslation.get(translation);
  if (!resolvingKeys) {
    resolvingKeys = [];
    resolvingKeysByTranslation.set(translation, resolvingKeys);
  }

  return resolvingKeys;
}

function hasSameParams(a: HashMap, b: HashMap): boolean {
  const names = Object.keys(a);

  return (
    names.length === Object.keys(b).length &&
    names.every((name) => hasOwn(b, name) && Object.is(a[name], b[name]))
  );
}

/** Marks `key` as being resolved with `params` while `resolve` runs. */
function trackKey<T>(
  { translation, key, params }: Omit<TranspileParams, 'value'>,
  resolve: () => T,
): T {
  const resolvingKeys = getResolvingKeys(translation);
  resolvingKeys.push({ key, params: params ?? {} });
  try {
    return resolve();
  } finally {
    resolvingKeys.pop();
  }
}

/** Tracks `key` when `value` is its translation, so references back to it are detected. */
function trackEntryKey<T>(
  { value, ...entry }: TranspileParams<string>,
  resolve: () => T,
): T {
  const isEntryKey =
    isObject(entry.translation) && entry.translation[entry.key] === value;

  return isEntryKey ? trackKey(entry, resolve) : resolve();
}

function resolveKeyReference(
  referencedKey: string,
  { params, translation, key }: Omit<TranspileParams, 'value'>,
  transpile: (params: TranspileParams) => any,
): unknown {
  const resolvingKeys = getResolvingKeys(translation);
  // The same key with other params is a legitimate recursion, e.g. a function that translates it again
  const isCircular = resolvingKeys.some(
    (resolving) =>
      resolving.key === referencedKey &&
      hasSameParams(resolving.params, params ?? {}),
  );
  if (isCircular) {
    if (typeof ngDevMode !== 'undefined' && ngDevMode) {
      const path = [...resolvingKeys.map((k) => k.key), referencedKey].join(
        ' -> ',
      );
      throw new CircularKeyReferenceError(
        `Circular key reference detected: ${path}`,
      );
    }

    return '';
  }

  return trackKey({ translation, key: referencedKey, params }, () =>
    transpile({ params, translation, key, value: translation[referencedKey] }),
  );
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
      const entry = { value, params, translation, key };

      return trackEntryKey(entry, () =>
        interpolate(entry, entry.value, this.interpolationMatcher, (nested) =>
          this.transpile(nested),
        ),
      );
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

/**
 * Replaces the placeholders found in `mask`, which has the same length as `value`
 * with all inserted text blanked out. Matching on it keeps inserted text literal,
 * while a placeholder that encloses it (a dynamic key such as `{{ a{{ b }} }}`)
 * is still found.
 */
function interpolate(
  { value, params = {}, translation, key }: TranspileParams<string>,
  mask: string,
  matcher: RegExp,
  transpile: (params: TranspileParams) => any,
): string {
  let parsedValue = value;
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
          ? resolveKeyReference(name, { params, translation, key }, transpile)
          : '';
    }

    const text = `${replacement}`;
    parsedValue = parsedValue.slice(0, start) + text + parsedValue.slice(end);
    mask = mask.slice(0, start) + blank(text) + mask.slice(end);
  }

  return parsedValue;
}

function blank(text: string): string {
  return '\0'.repeat(text.length);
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

/**
 * Whether resolving `rawArgs` to `args` inserted delimiter characters, i.e. `args`
 * has more of them than the static text of `rawArgs`. The delimiters are read from
 * the matched placeholders, so an overridden matcher is covered as well.
 */
function hasInsertedDelimiters(
  rawArgs: string[],
  args: string[],
  matcher: RegExp,
): boolean {
  const delimiters = new Set<string>();
  const staticArgs = rawArgs.map((arg) => {
    let paramMatch: RegExpExecArray | null;
    while ((paramMatch = execFromStart(matcher, arg)) !== null) {
      const [match, name] = paramMatch;
      for (const char of match.replace(name, '').replace(/\s/g, '')) {
        delimiters.add(char);
      }
      arg =
        arg.slice(0, paramMatch.index) +
        arg.slice(paramMatch.index + match.length);
    }

    return arg;
  });
  const countDelimiters = (texts: string[]) =>
    [...texts.join('')].filter((char) => delimiters.has(char)).length;

  return countDelimiters(args) > countDelimiters(staticArgs);
}

const functionalCallRegExp = /\[\[\s*(\w+)\((.*?)\)\s*]]/g;

@Injectable()
export class FunctionalTranspiler
  extends DefaultTranspiler
  implements TranslocoTranspiler
{
  protected injector = inject(Injector);

  transpile({ value, ...rest }: TranspileParams) {
    if (isString(value)) {
      // Track the key before calling functions, so references back to it from their arguments are detected
      return trackEntryKey({ value, ...rest }, () => {
        let mask = '';
        let maskedUntil = 0;
        const transpiled = value.replace(
          functionalCallRegExp,
          (
            match: string,
            functionName: string,
            args: string,
            offset: number,
          ) => {
            let result: any;
            let isLiteral: boolean;
            try {
              const func: TranslocoTranspilerFunction =
                this.injector.get(functionName);

              const rawArgs = getFunctionArgs(args);
              const transpiledArgs = this.transpile({
                value: rawArgs,
                ...rest,
              });
              // Without params (`null`) the arguments are passed on as they are
              isLiteral =
                transpiledArgs !== rawArgs &&
                hasInsertedDelimiters(
                  rawArgs,
                  transpiledArgs,
                  this.interpolationMatcher,
                );
              result = func.transpile(...transpiledArgs);
            } catch (e: unknown) {
              // Circular references only throw in dev mode, guarding the check lets production builds drop the class
              if (
                typeof ngDevMode !== 'undefined' &&
                ngDevMode &&
                e instanceof CircularKeyReferenceError
              ) {
                throw e;
              }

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

            const text = `${result}`;
            mask +=
              value.slice(maskedUntil, offset) +
              (isLiteral ? blank(text) : text);
            maskedUntil = offset + match.length;

            return text;
          },
        );
        mask += value.slice(maskedUntil);

        return interpolate(
          { value: transpiled, ...rest },
          mask,
          this.interpolationMatcher,
          (nested) => this.transpile(nested),
        );
      });
    }

    return super.transpile({ value, ...rest });
  }
}
