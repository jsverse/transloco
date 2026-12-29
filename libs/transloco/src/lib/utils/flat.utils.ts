import { isObject } from '@jsverse/utils';

import { Translation } from '../transloco.types';

export function flatten(obj: Translation): Translation {
  const result: Record<string, unknown> = {};

  function recurse(curr: unknown, prop: string) {
    if (curr === null) {
      result[prop] = null;
    } else if (isObject(curr)) {
      for (const [key, value] of Object.entries(curr)) {
        recurse(value, prop ? `${prop}.${key}` : key);
      }
    } else {
      result[prop] = curr;
    }
  }

  recurse(obj, '');
  return result;
}

const hasOwn = Object.prototype.hasOwnProperty;

export function unflatten(obj: Translation): Translation {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const keys = key.split('.');

    // Assigning to `__proto__` replaces the prototype instead of adding a key
    if (keys.includes('__proto__')) {
      continue;
    }

    let current = result;

    keys.forEach((key, i) => {
      if (i === keys.length - 1) {
        current[key] = value;
      } else {
        // Only walk into own properties: inherited ones (`constructor`,
        // `toString`...) lead to objects that every other object shares.
        if (!hasOwn.call(current, key) || current[key] == null) {
          current[key] = {};
        }
        current = current[key] as Record<string, unknown>;
      }
    });
  }

  return result;
}
