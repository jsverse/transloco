import { isDefined } from '@jsverse/utils';

export function hasOwn(obj: unknown, prop: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(obj, prop);
}

export function getValue<T>(obj: T, path: keyof T) {
  if (!obj) {
    return obj;
  }

  /* For cases where the key is like: 'general.something.thing' */
  if (hasOwn(obj, path)) {
    return obj[path];
  }

  return (path as string)
    .split('.')
    .reduce((p, c) => getMember(p, c), obj as any);
}

/** Reads a member, ignoring the ones every object has, such as `constructor`. */
function getMember(obj: any, prop: string) {
  const isBuiltIn = prop in Object.prototype;

  return isDefined(obj) && (!isBuiltIn || hasOwn(obj, prop))
    ? obj[prop]
    : undefined;
}

export function setValue(obj: any, prop: string, val: any) {
  obj = { ...obj };

  const split = prop.split('.');
  const lastIndex = split.length - 1;

  split.reduce((acc, part, index) => {
    if (index === lastIndex) {
      acc[part] = val;
    } else {
      acc[part] = Array.isArray(acc[part])
        ? acc[part].slice()
        : { ...acc[part] };
    }

    return acc && acc[part];
  }, obj);

  return obj;
}
