import { unflatten } from './flat.utils';

const marker = 'translocoPolluted';

function cleanUp() {
  delete (Object.prototype as Record<string, unknown>)[marker];
  delete (Object as unknown as Record<string, unknown>)[marker];
  delete (Object.prototype.toString as unknown as Record<string, unknown>)[
    marker
  ];
}

describe('unflatten', () => {
  afterEach(cleanUp);

  it(`GIVEN a flat translation with dotted keys
      WHEN unflatten is called
      THEN returns the nested object`, () => {
    expect(unflatten({ 'a.b.c': 'value', 'a.d': 'other', e: 'top' })).toEqual({
      a: { b: { c: 'value' }, d: 'other' },
      e: 'top',
    });
  });

  it(`GIVEN a key whose path goes through __proto__
      WHEN unflatten is called
      THEN Object.prototype is not polluted and the key is dropped`, () => {
    const result = unflatten({ title: 'safe', [`__proto__.${marker}`]: 'x' });

    expect(({} as Record<string, unknown>)[marker]).toBeUndefined();
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result).toEqual({ title: 'safe' });
    expect(Object.keys(result)).toEqual(['title']);
  });

  it(`GIVEN a nested key whose path goes through __proto__
      WHEN unflatten is called
      THEN Object.prototype is not polluted and the key is dropped`, () => {
    const result = unflatten({ 'a.b': 'safe', [`a.__proto__.${marker}`]: 'x' });

    expect(({} as Record<string, unknown>)[marker]).toBeUndefined();
    expect(result).toEqual({ a: { b: 'safe' } });
    expect(Object.getPrototypeOf(result['a'])).toBe(Object.prototype);
  });

  it(`GIVEN a key that ends with __proto__
      WHEN unflatten is called
      THEN the prototype of the result is left untouched`, () => {
    const flat = JSON.parse('{"title":"safe","__proto__":"x","a.__proto__":1}');
    const result = unflatten(flat);

    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(Object.keys(result)).toEqual(['title']);
  });

  it(`GIVEN a key whose path goes through constructor.prototype
      WHEN unflatten is called
      THEN Object.prototype is not polluted and the path is kept as own data`, () => {
    const result = unflatten({
      title: 'safe',
      [`constructor.prototype.${marker}`]: 'x',
    });

    expect(({} as Record<string, unknown>)[marker]).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(result, 'constructor')).toBe(
      true,
    );
    expect(result['constructor']).toEqual({ prototype: { [marker]: 'x' } });
    expect(result['title']).toBe('safe');
  });

  it(`GIVEN a translation group that is legitimately named constructor
      WHEN unflatten is called
      THEN the group is returned and the Object constructor is not written to`, () => {
    const result = unflatten({ [`constructor.${marker}`]: 'Builder' });

    expect((Object as unknown as Record<string, unknown>)[marker]).toBe(
      undefined,
    );
    expect(result['constructor']).toEqual({ [marker]: 'Builder' });
  });

  it(`GIVEN a key whose path goes through an inherited method name
      WHEN unflatten is called
      THEN the inherited method is not written to`, () => {
    const result = unflatten({ [`toString.${marker}`]: 'x' });

    expect(
      (Object.prototype.toString as unknown as Record<string, unknown>)[marker],
    ).toBeUndefined();
    expect(result['toString']).toEqual({ [marker]: 'x' });
  });
});
