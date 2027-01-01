import { Injector, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  DefaultTranspiler,
  FunctionalTranspiler,
  getFunctionArgs,
  TRANSLOCO_TRANSPILER,
  TranslocoTranspiler,
  TranspileParams,
} from '../transloco.transpiler';
import {
  defaultConfig,
  TranslocoConfig,
  translocoConfig,
} from '../transloco.config';
import {
  provideTransloco,
  provideTranslocoTranspiler,
} from '../transloco.providers';
import { TranslocoService } from '../transloco.service';
import { flatten } from '../utils/flat.utils';

import { transpilerFunctions } from './mocks';

const injectorMock = {
  get: (key: keyof typeof transpilerFunctions) => transpilerFunctions[key],
};

function getTranspilerParams(
  value: unknown,
  overrides?: Partial<Omit<TranspileParams, 'value'>>,
): TranspileParams {
  return {
    value,
    key: 'key',
    translation: {},
    ...overrides,
  };
}

function transpilerFactory(config: TranslocoConfig = defaultConfig) {
  return function getTranspiler() {
    return TestBed.configureTestingModule({
      providers: [provideTransloco({ config })],
    }).inject(TRANSLOCO_TRANSPILER);
  };
}

function functionTranspilerFactory(
  config: TranslocoConfig = defaultConfig,
  transpiler: Type<TranslocoTranspiler> = FunctionalTranspiler,
) {
  return function getFunctionalTranspiler() {
    return TestBed.configureTestingModule({
      providers: [
        { provide: Injector, useValue: injectorMock },
        provideTransloco({ config }),
        provideTranslocoTranspiler(transpiler),
      ],
    }).inject(TRANSLOCO_TRANSPILER);
  };
}

describe('TranslocoTranspiler', () => {
  describe('DefaultTranspiler', () => {
    withDefaultBehaviorTests(transpilerFactory());
  });

  describe('DefaultTranspiler with custom interpolation', () => {
    const interpolation: [string, string] = ['<<', '>>'];
    withDefaultBehaviorTests(
      transpilerFactory(translocoConfig({ interpolation })),
      interpolation,
    );
  });

  describe('FunctionalTranspiler', () => {
    withDefaultBehaviorTests(functionTranspilerFactory());
  });

  describe('DefaultTranspiler with an overridden matcher', () => {
    it(`GIVEN a transpiler that reuses one global matcher
        WHEN transpiling a string with key references and params
        THEN should replace all placeholders`, () => {
      class CachedMatcherTranspiler extends DefaultTranspiler {
        private matcher = /{{([^{}]*?)}}/g;

        protected override get interpolationMatcher() {
          return this.matcher;
        }
      }
      const transpiler = TestBed.configureTestingModule({
        providers: [
          provideTransloco({ config: defaultConfig }),
          provideTranslocoTranspiler(CachedMatcherTranspiler),
        ],
      }).inject(TRANSLOCO_TRANSPILER);

      const parsed = transpiler.transpile(
        getTranspilerParams('{{ long }}{{ name }}{{ greeting }}{{ name }}', {
          params: { long: '', name: 'a' },
          translation: { greeting: ' {{ name }} ' },
        }),
      );
      expect(parsed).toEqual('a a a');
    });
  });

  describe('FunctionalTranspiler', () => {
    let transpiler: TranslocoTranspiler;
    const getFunctionalTranspiler = functionTranspilerFactory();

    beforeEach(() => {
      transpiler = getFunctionalTranspiler();
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN transpiling a value with a function call
        THEN should call the correct transpiler function and return the result`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('[[ upperCase(lowercase) ]]'),
      );
      expect(parsed).toEqual('LOWERCASE');
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN transpiling a value with multiple function calls
        THEN should process all function calls and return the combined result`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams(
          'first [[ upperCase(second) ]] third [[ upperCase(fourth) ]] fifth',
        ),
      );
      expect(parsed).toEqual('first SECOND third FOURTH fifth');
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN transpiling with function parameters
        THEN should pass the function parameters correctly to the transpiler function`, () => {
      const spy = vi.spyOn(transpilerFunctions['upperCase'], 'transpile');
      transpiler.transpile(getTranspilerParams('[[ upperCase(lowercase) ]]'));
      expect(spy).toHaveBeenCalledWith('lowercase');
      spy.mockClear();
      transpiler.transpile(
        getTranspilerParams(
          '[[ upperCase(lowercase, another one, many more) ]]',
        ),
      );
      expect(spy as any).toHaveBeenCalledWith(
        'lowercase',
        'another one',
        'many more',
      );
    });

    it('should transpile the function params', () => {
      const spy = vi.spyOn(transpilerFunctions['upperCase'], 'transpile');
      transpiler.transpile(getTranspilerParams('[[ upperCase(lowercase) ]]'));
      expect(spy).toHaveBeenCalledWith('lowercase');
      spy.mockClear();
      transpiler.transpile(
        getTranspilerParams(
          '[[ upperCase(lowercase, {{person}}, {{ anotherParson.name }}) ]]',
          {
            params: { person: 'Shahar', anotherParson: { name: 'Netanel' } },
          },
        ),
      );
      expect(spy as any).toHaveBeenCalledWith('lowercase', 'Shahar', 'Netanel');
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN transpiling with function calls and interpolation parameters
        THEN should combine function results with interpolated parameter values`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('[[ testParams(and {{anotherParson}}) ]]', {
          params: { person: 'Shahar', anotherParson: 'Netanel' },
        }),
      );
      expect(parsed).toEqual('Hello Shahar and Netanel');
    });

    it(`GIVEN a FunctionalTranspiler instance with translation keys available
        WHEN transpiling with function calls that reference other translation keys
        THEN should resolve the key references and return the referenced translation`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('[[ testKeyReference() ]]', {
          translation: { fromList: 'Hello' },
        }),
      );
      expect(parsed).toEqual('Hello');
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN transpiling with a function parameter that includes an escaped comma
        THEN should handle the escaped comma correctly and treat it as part of the parameter value`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('[[ returnSecondParam(noop, one\\, two, noop) ]]'),
      );
      expect(parsed).toEqual('one, two');
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN a function transpiler throws an error
        THEN the rethrown error should preserve the original error as its cause`, () => {
      const originalError = new Error('boom');
      const spy = vi
        .spyOn(transpilerFunctions['throwing'], 'transpile')
        .mockImplementation(() => {
          throw originalError;
        });

      try {
        let caughtError: unknown;
        try {
          transpiler.transpile(getTranspilerParams('[[ throwing() ]]'));
        } catch (e) {
          caughtError = e;
        }

        expect(caughtError).toBeInstanceOf(Error);
        expect((caughtError as Error).cause).toBe(originalError);
      } finally {
        spy.mockRestore();
      }
    });

    it(`GIVEN a FunctionalTranspiler instance
        WHEN the underlying transpiler function throws
        THEN should rethrow an Error whose cause is the original thrown value`, () => {
      const sentinel = new Error('boom');
      const spy = vi
        .spyOn(transpilerFunctions['upperCase'], 'transpile')
        .mockImplementation(() => {
          throw sentinel;
        });

      try {
        expect(() =>
          transpiler.transpile(
            getTranspilerParams('[[ upperCase(lowercase) ]]'),
          ),
        ).toThrowError(
          expect.objectContaining({
            cause: sentinel,
          }),
        );
      } finally {
        spy.mockRestore();
      }
    });

    it(`GIVEN a function argument with a param whose value is its own placeholder
        WHEN transpiling the function call
        THEN should render the param value literally`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('[[ returnSecondParam(noop, {{ value }}) ]]', {
          params: { value: '{{ value }}' },
        }),
      );
      expect(parsed).toEqual('{{ value }}');
    });

    describe('Function output', () => {
      const translation = { secret: 'TOP-SECRET', 'a.b': 'DYN' };

      it.each([
        [
          'a translation placeholder',
          '[[ identity({{ u }}) ]]',
          { u: '{{ secret }}' },
          '{{ secret }}',
        ],
        [
          'the placeholder of another param',
          '[[ identity({{ u }}) ]]',
          { u: '{{ other }}', other: 'OTHER' },
          '{{ other }}',
        ],
        [
          'delimiters that the function joins',
          '[[ join({{ a }}, {{ a }}, secret, {{ b }}, {{ b }}) ]]',
          { a: '{', b: '}' },
          '{{secret}}',
        ],
        [
          'a delimiter that the static arguments complete',
          '[[ join({, {{ a }}, secret, }}) ]]',
          { a: '{' },
          '{{secret}}',
        ],
        [
          'delimiters that the text around the call completes',
          '[[ identity({{ a }}) ]] secret }} {{ secret [[ identity({{ b }}) ]]',
          { a: '{{', b: '}}' },
          '{{ secret }} {{ secret }}',
        ],
        [
          'delimiters that another call completes',
          '[[ identity({{ a }}) ]][[ identity(secret) ]][[ identity({{ b }}) ]]',
          { a: '{{', b: '}}' },
          '{{secret}}',
        ],
      ])(
        `GIVEN a param whose value has %s
        WHEN transpiling a function call that returns it
        THEN should render the function output literally`,
        (_, value, params, expected) => {
          const parsed = transpiler.transpile(
            getTranspilerParams(value, { params, translation }),
          );
          expect(parsed).toEqual(expected);
        },
      );

      it(`GIVEN null params, such as an async pipe before its first value
          WHEN transpiling a function call that references a translation
          THEN should resolve the reference in the function output`, () => {
        const parsed = transpiler.transpile({
          ...getTranspilerParams('[[ identity({{ title }}) ]]', {
            translation: { title: 'Title' },
          }),
          params: null as any,
        });
        expect(parsed).toEqual('Title');
      });

      it(`GIVEN a referenced translation that uses a param containing a placeholder
          WHEN transpiling a function call that receives the translation
          THEN should render the function output literally`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams('[[ identity({{ greeting }}) ]]', {
            params: { u: '{{ secret }}' },
            translation: { ...translation, greeting: 'Hi {{ u }}' },
          }),
        );
        expect(parsed).toEqual('Hi {{ secret }}');
      });

      it.each([
        ['no arguments', '[[ template() ]]'],
        ['a static argument', '[[ template(static) ]]'],
        ['an ordinary param', '[[ template({{ name }}) ]]'],
        ['static delimiters', '[[ template({, }}, {{ name }}) ]]'],
      ])(
        `GIVEN a function that returns a template
        WHEN transpiling a call to it with %s
        THEN should resolve the returned template`,
        (_, value) => {
          const parsed = transpiler.transpile(
            getTranspilerParams(value, { params: { name: 'Bob' } }),
          );
          expect(parsed).toEqual('Hi Bob');
        },
      );

      it(`GIVEN a call with a placeholder param between calls that return a template
          WHEN transpiling the string
          THEN should keep only the output of that call literal`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams(
            '{{ name }}, [[ template() ]], [[ identity({{ u }}) ]], [[ template() ]], {{ name }}',
            { params: { name: 'Bob', u: '{{ secret }}' }, translation },
          ),
        );
        expect(parsed).toEqual('Bob, Hi Bob, {{ secret }}, Hi Bob, Bob');
      });

      it.each([
        ['a static argument', '{{ a.[[ identity(b) ]] }}', {}, 'DYN'],
        ['a param', '{{ a.[[ identity({{ p }}) ]] }}', { p: 'b' }, 'DYN'],
        [
          'a param with delimiters',
          '{{ a.[[ identity({{ p }}) ]] }}',
          { p: '{b}' },
          'LITERAL',
        ],
      ])(
        `GIVEN a placeholder that encloses a function call with %s
        WHEN transpiling the string
        THEN should resolve the dynamic key`,
        (_, value, params, expected) => {
          const parsed = transpiler.transpile(
            getTranspilerParams(value, {
              params,
              translation: { ...translation, 'a.{b}': 'LITERAL' },
            }),
          );
          expect(parsed).toEqual(expected);
        },
      );

      it.each([
        ['a number', 5, '5'],
        ['null', null, 'null'],
        ['undefined', undefined, 'undefined'],
        ['an array', ['a', 'b'], 'a,b'],
      ])(
        `GIVEN a function that returns %s
        WHEN transpiling a call to it
        THEN should render it as a string`,
        (_, returned, expected) => {
          const spy = vi
            .spyOn(transpilerFunctions['identity'], 'transpile')
            .mockReturnValue(returned);
          const parsed = transpiler.transpile(
            getTranspilerParams('Value: [[ identity({{ u }}) ]]!', {
              params: { u: '{' },
            }),
          );
          expect(parsed).toEqual(`Value: ${expected}!`);
          expect(spy).toHaveBeenCalledWith('{');
          spy.mockRestore();
        },
      );
    });

    describe('Function output with other delimiters', () => {
      const params = { u: '<% secret %>', name: 'Bob', t: '<', brace: '{' };
      const translation = { secret: 'TOP-SECRET' };

      class CustomMatcherTranspiler extends FunctionalTranspiler {
        private matcher = /<%([^<%>]*?)%>/g;

        protected override get interpolationMatcher() {
          return this.matcher;
        }
      }

      it.each([
        [
          'custom interpolation',
          functionTranspilerFactory(
            translocoConfig({ interpolation: ['<%', '%>'] }),
          ),
        ],
        [
          'an overridden matcher',
          functionTranspilerFactory(defaultConfig, CustomMatcherTranspiler),
        ],
      ])(
        `GIVEN a transpiler with %s
        WHEN transpiling function calls with params
        THEN should keep only inserted delimiters literal`,
        (_, getTranspiler) => {
          TestBed.resetTestingModule();
          const customTranspiler = getTranspiler();
          const transpile = (value: string) =>
            customTranspiler.transpile(
              getTranspilerParams(value, { params, translation }),
            );

          expect(transpile('[[ identity(<% u %>) ]]')).toEqual('<% secret %>');
          expect(transpile('[[ join(<% t %>, % secret %>) ]]')).toEqual(
            '<% secret %>',
          );
          expect(transpile('[[ join(<% brace %>, <, % name, %, >) ]]')).toEqual(
            '{Bob',
          );
        },
      );
    });

    describe('Circular key references', () => {
      afterEach(() => {
        vi.unstubAllGlobals();
      });

      it(`GIVEN a cycle that is reached through function arguments
          WHEN transpiling in dev mode
          THEN should throw the circular reference error with its path instead of a function error`, () => {
        const translation = {
          a: '[[ upperCase({{ b }}) ]]',
          b: '{{ a }}',
        };
        vi.stubGlobal('ngDevMode', true);

        expect(() =>
          transpiler.transpile(
            getTranspilerParams(translation.a, { key: 'a', translation }),
          ),
        ).toThrow('Circular key reference detected: a -> b -> a');
      });

      it(`GIVEN a translation that calls a function and references itself
          WHEN transpiling in production mode
          THEN should call the function once and resolve the circular reference to an empty string`, () => {
        const translation = { a: '[[ upperCase(x) ]] {{ a }}' };
        vi.stubGlobal('ngDevMode', false);

        expect(
          transpiler.transpile(
            getTranspilerParams(translation.a, { key: 'a', translation }),
          ),
        ).toEqual('X ');
      });

      describe('GIVEN a function that returns a template referencing the key being resolved', () => {
        const translation = { name: '[[ template() ]]' };
        const transpileName = (params?: any) =>
          transpiler.transpile({
            ...getTranspilerParams(translation.name, {
              key: 'name',
              translation,
            }),
            params,
          });

        it.each([
          ['no params', undefined],
          ['null params', null],
        ])(
          `WHEN transpiling in dev mode with %s
          THEN should throw the circular reference error with its path`,
          (_, params) => {
            vi.stubGlobal('ngDevMode', true);

            expect(() => transpileName(params)).toThrow(
              'Circular key reference detected: name -> name',
            );
          },
        );

        it(`WHEN transpiling in production mode
            THEN should resolve the circular reference to an empty string`, () => {
          vi.stubGlobal('ngDevMode', false);

          expect(transpileName()).toEqual('Hi ');
        });

        it(`WHEN transpiling with the referenced param after a circular reference was thrown
            THEN should resolve the template`, () => {
          vi.stubGlobal('ngDevMode', true);
          expect(() => transpileName()).toThrow();

          expect(transpileName({ name: 'Bob' })).toEqual('Hi Bob');
          expect(
            transpiler.transpile(
              getTranspilerParams('{{ name }}', { translation: { name: 'x' } }),
            ),
          ).toEqual('x');
        });
      });

      it(`GIVEN null params and a cycle that is reached through function arguments
          WHEN transpiling in dev mode
          THEN should throw the circular reference error with its path`, () => {
        const translation = { a: '[[ identity({{ b }}) ]]', b: '{{ a }}' };
        vi.stubGlobal('ngDevMode', true);

        expect(() =>
          transpiler.transpile({
            ...getTranspilerParams(translation.a, { key: 'a', translation }),
            params: null as any,
          }),
        ).toThrow('Circular key reference detected: a -> b -> a');
      });

      it(`GIVEN a param whose value is a placeholder of the key being resolved
          WHEN transpiling a function call that returns it
          THEN should render it literally without reporting a circular reference`, () => {
        const translation = { a: '[[ identity({{ u }}) ]]' };
        vi.stubGlobal('ngDevMode', true);

        expect(
          transpiler.transpile(
            getTranspilerParams(translation.a, {
              key: 'a',
              translation,
              params: { u: '{{ a }}' },
            }),
          ),
        ).toEqual('{{ a }}');
      });

      describe('Functions that translate through the service', () => {
        let service: TranslocoService;

        beforeEach(() => {
          TestBed.resetTestingModule();
          functionTranspilerFactory(
            translocoConfig({ availableLangs: ['en'] }),
          )();
          service = TestBed.inject(TranslocoService);
        });

        afterEach(() => {
          vi.restoreAllMocks();
        });

        function mockIdentity(transpile: (arg: string) => string) {
          vi.spyOn(
            transpilerFunctions['identity'],
            'transpile',
          ).mockImplementation(transpile);
        }

        describe.each([
          ['dev', true],
          ['production', false],
        ])('%s mode', (_, devMode) => {
          beforeEach(() => {
            vi.stubGlobal('ngDevMode', devMode);
          });

          it(`GIVEN a function that translates a key being resolved with decreasing params
              WHEN translating the key
              THEN should resolve every level of the recursion`, () => {
            service.setTranslation({
              tree: '({{ row }})',
              row: '{{ n }}[[ identity({{ n }}) ]]',
            });
            mockIdentity((n) =>
              +n > 0 ? service.translate('tree', { n: +n - 1 }) : '',
            );

            expect(service.translate('tree', { n: 2 })).toEqual('(2(1(0)))');
          });

          it(`GIVEN a function that translates a key being resolved once with other params
              WHEN translating the key
              THEN should resolve both levels`, () => {
            service.setTranslation({
              greet: 'Hi {{ who }}',
              who: '[[ identity({{ t }}) ]]',
            });
            mockIdentity((t) =>
              t === 'again' ? service.translate('greet', { t: 'bob' }) : t,
            );

            expect(service.translate('greet', { t: 'again' })).toEqual(
              'Hi Hi bob',
            );
          });
        });

        describe('GIVEN a cycle through a function that passes new but equal params', () => {
          beforeEach(() => {
            service.setTranslation({
              c1: 'C1 {{ c2 }}',
              c2: 'C2 [[ identity(x) ]]',
            });
          });

          it.each([
            ['empty params', {}],
            ['the same param values', { a: 1, b: NaN }],
          ])(
            `WHEN translating in dev mode with %s
            THEN should throw the circular reference error with its full path`,
            (_, params) => {
              vi.stubGlobal('ngDevMode', true);
              mockIdentity(() => service.translate('c1', { ...params }));

              expect(() => service.translate('c1', { ...params })).toThrow(
                'Circular key reference detected: c1 -> c2 -> c1 -> c2',
              );
            },
          );

          it(`WHEN translating in production mode
              THEN should resolve the circular reference to an empty string`, () => {
            vi.stubGlobal('ngDevMode', false);
            mockIdentity(() => service.translate('c1', {}));

            expect(service.translate('c1')).toEqual('C1 C2 C1 ');
          });
        });
      });

      it(`GIVEN a function that transpiles another translation map while a key is being resolved
          WHEN the inner translation references a key with the same name
          THEN should resolve it without reporting a circular reference`, () => {
        const outer = { start: '{{ a }}', a: 'A [[ upperCase(x) ]]' };
        const inner = { inner: 'Inner {{ a }}', a: 'fine' };
        const spy = vi
          .spyOn(transpilerFunctions['upperCase'], 'transpile')
          .mockImplementation(() =>
            transpiler.transpile(
              getTranspilerParams(inner.inner, {
                key: 'inner',
                translation: inner,
              }),
            ),
          );

        try {
          expect(
            transpiler.transpile(
              getTranspilerParams(outer.start, {
                key: 'start',
                translation: outer,
              }),
            ),
          ).toEqual('A Inner fine');
        } finally {
          spy.mockRestore();
        }
      });

      it(`GIVEN a function that transpiles a key of the same translation map
          WHEN that key references back a key that is being resolved
          THEN should throw the circular reference error with its path`, () => {
        const translation = { a: 'A [[ upperCase(x) ]]', x: 'X {{ a }}' };
        const spy = vi
          .spyOn(transpilerFunctions['upperCase'], 'transpile')
          .mockImplementation(() =>
            transpiler.transpile(
              getTranspilerParams(translation.x, { key: 'x', translation }),
            ),
          );

        try {
          expect(() =>
            transpiler.transpile(
              getTranspilerParams(translation.a, { key: 'a', translation }),
            ),
          ).toThrow('Circular key reference detected: a -> x -> a');
        } finally {
          spy.mockRestore();
        }
      });
    });

    describe('getFunctionArgs', () => {
      it(`GIVEN an empty string of raw arguments
          WHEN parsing the function arguments
          THEN should return an empty array`, () => {
        const rawArgs = '';
        expect(getFunctionArgs(rawArgs)).toEqual([]);
      });

      it(`GIVEN a comma-separated string with extra spaces
          WHEN parsing the function arguments
          THEN should split by comma and trim extra spaces from each argument`, () => {
        const rawArgs = ',one,    two, three, ,four and five';
        expect(getFunctionArgs(rawArgs)).toEqual([
          '',
          'one',
          'two',
          'three',
          '',
          'four and five',
        ]);
      });

      it(`GIVEN a string with escaped commas
          WHEN parsing the function arguments
          THEN should handle escaped commas as part of the argument value`, () => {
        const rawArgs = `Hi there\\, how are you?,   I'm ok`;
        expect(getFunctionArgs(rawArgs)).toEqual([
          'Hi there, how are you?',
          `I'm ok`,
        ]);
      });
    });
  });

  function withDefaultBehaviorTests(
    getTranspiler: () => TranslocoTranspiler,
    [start, end]: [string, string] = defaultConfig.interpolation,
  ) {
    function wrapParam(param: string) {
      return `${start} ${param} ${end}`;
    }

    describe('Default Transpiler Behavior', () => {
      let transpiler: TranslocoTranspiler;

      beforeEach(() => {
        transpiler = getTranspiler();
      });

      it(`GIVEN a transpiler instance with interpolation parameters
          WHEN transpiling a string with a single parameter placeholder
          THEN should replace the placeholder with the parameter value`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams(`Hello ${wrapParam('value')}`, {
            params: { value: 'World' },
          }),
        );
        expect(parsed).toEqual('Hello World');
      });

      it(`GIVEN a transpiler instance with multiple interpolation parameters
          WHEN transpiling a string with multiple parameter placeholders
          THEN should replace all placeholders with their respective parameter values`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams(
            `Hello ${wrapParam('from')} ${wrapParam('name')}`,
            {
              params: { name: 'Transloco', from: 'from' },
            },
          ),
        );
        expect(parsed).toEqual('Hello from Transloco');
      });

      it(`GIVEN a transpiler instance with translation keys available
          WHEN transpiling a string with a key reference from the translation
          THEN should replace the key reference with the translation value`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams(`Hello ${wrapParam('world')}`, {
            translation: flatten({ world: 'World' }),
          }),
        );
        expect(parsed).toEqual('Hello World');
      });

      it(`GIVEN a transpiler instance with translation keys including nested values
          WHEN transpiling a string with multiple key references from the translation
          THEN should replace all key references with their translation values including nested ones`, () => {
        const lang = flatten({
          withKeys: 'with keys',
          from: 'from',
          lang: 'lang',
          nes: { ted: 'supporting nested values!' },
        });
        const parsed = transpiler.transpile(
          getTranspilerParams(
            `Hello ${wrapParam('withKeys')} ${wrapParam('from')} ${wrapParam(
              'lang',
            )} ${wrapParam('nes.ted')}`,
            {
              translation: lang,
            },
          ),
        );
        expect(parsed).toEqual(
          'Hello with keys from lang supporting nested values!',
        );
      });

      it(`GIVEN a transpiler instance with translation keys that reference other keys
          WHEN transpiling with nested parameter references
          THEN should recursively resolve all key references with their parameter values`, () => {
        const lang = flatten({
          dear: `dear ${wrapParam('name')}`,
          hello: `Hello ${wrapParam('dear')}`,
        });
        const parsed = transpiler.transpile(
          getTranspilerParams(`${wrapParam('hello')}`, {
            translation: lang,
            params: { name: 'world' },
          }),
        );
        expect(parsed).toEqual('Hello dear world');
      });

      it(`GIVEN a transpiler instance with both parameters and translation keys
          WHEN transpiling a string with a mix of parameter and key references
          THEN should replace parameter references and key references with their respective values`, () => {
        const parsed = transpiler.transpile(
          getTranspilerParams(
            `Hello ${wrapParam('from')} ${wrapParam('name')}`,
            {
              params: { name: 'Transloco' },
              translation: flatten({ from: 'from' }),
            },
          ),
        );
        expect(parsed).toEqual('Hello from Transloco');
      });

      it(`GIVEN a transpiler instance with translation keys and parameters
          WHEN transpiling a string that combines key references with their own parameters and additional parameters
          THEN should resolve the key reference with its parameters and interpolate additional parameters`, () => {
        const lang = flatten({
          hello: `Hello ${wrapParam('name')}`,
        });
        const parsed = transpiler.transpile(
          getTranspilerParams(
            `${wrapParam('hello')}, good ${wrapParam('timeOfDay')}`,
            {
              params: { name: 'world', timeOfDay: 'morning' },
              translation: lang,
            },
          ),
        );
        expect(parsed).toEqual('Hello world, good morning');
      });

      it(`GIVEN a transpiler instance
          WHEN transpiling falsy values (empty string, null, undefined)
          THEN should return the falsy value as-is without modification`, () => {
        expect(transpiler.transpile(getTranspilerParams(''))).toEqual('');
        expect(transpiler.transpile(getTranspilerParams(null))).toEqual(null);
        expect(transpiler.transpile(getTranspilerParams(undefined))).toEqual(
          undefined,
        );
      });

      it(`GIVEN a transpiler instance with nested parameter objects
          WHEN transpiling a string with dot-notation parameter references
          THEN should resolve nested parameter values using dot notation`, () => {
        expect(
          transpiler.transpile(
            getTranspilerParams(
              `From ${wrapParam('range.start')} to ${wrapParam('range.end')}`,
              {
                params: {
                  range: {
                    start: 1,
                    end: 10,
                  },
                },
              },
            ),
          ),
        ).toEqual('From 1 to 10');
      });

      it(`GIVEN a transpiler instance with translation keys that reference other keys
          WHEN transpiling a key that references another key
          THEN should resolve the key reference and return the complete translated value`, () => {
        const lang = flatten({
          ab: `a b ${wrapParam('cd')}`,
          cd: `c d`,
        });
        expect(
          transpiler.transpile(
            getTranspilerParams(lang.ab, {
              translation: lang,
            }),
          ),
        ).toEqual('a b c d');
      });

      it(`GIVEN a transpiler instance with deeply nested key references
          WHEN transpiling keys with multiple levels of key references including parameters
          THEN should recursively resolve all nested key references with their parameters`, () => {
        const lang = flatten({
          ab: `a b ${wrapParam('cd')}`,
          cd: `c d`,
          reallyNested: `${wrapParam('ab')} e`,
          withParams: `Hello ${wrapParam(`a${wrapParam('name')}`)}`,
        });
        expect(
          transpiler.transpile(
            getTranspilerParams(lang.ab, {
              translation: lang,
            }),
          ),
        ).toEqual('a b c d');
        expect(
          transpiler.transpile(
            getTranspilerParams(lang.reallyNested, {
              translation: lang,
            }),
          ),
        ).toEqual('a b c d e');
        expect(
          transpiler.transpile(
            getTranspilerParams(lang.withParams, {
              translation: lang,
              params: { name: 'b' },
            }),
          ),
        ).toEqual('Hello a b c d');
      });

      describe('Literal param values', () => {
        const greeting = `Hello ${wrapParam('name')}`;

        it.each([
          ['its own placeholder', wrapParam('name'), wrapParam('name')],
          [
            'its own placeholder without spaces',
            `${start}name${end}`,
            `${start}name${end}`,
          ],
          [
            'an array holding its own placeholder',
            [wrapParam('name')],
            wrapParam('name'),
          ],
        ])(
          `GIVEN a param whose value is %s
          WHEN transpiling a string that uses the param
          THEN should render the value literally`,
          (_, name, expected) => {
            const parsed = transpiler.transpile(
              getTranspilerParams(greeting, { params: { name } }),
            );
            expect(parsed).toEqual(`Hello ${expected}`);
          },
        );

        it(`GIVEN two params whose values are each other's placeholder
          WHEN transpiling a string that uses both params
          THEN should render both values literally`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(`${wrapParam('a')} and ${wrapParam('b')}`, {
              params: { a: wrapParam('b'), b: wrapParam('a') },
            }),
          );
          expect(parsed).toEqual(`${wrapParam('b')} and ${wrapParam('a')}`);
        });

        it(`GIVEN a dynamic key whose inner param value is its own placeholder
          WHEN transpiling a string that uses the dynamic key
          THEN should look up the literal key and render an empty string`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(
              `Hello ${wrapParam(`a${wrapParam('name')}`)}!`,
              {
                params: { name: wrapParam('name') },
                translation: { a: 'A' },
              },
            ),
          );
          expect(parsed).toEqual('Hello !');
        });

        it.each([
          ['the placeholder of another key', wrapParam('other.key')],
          ['an unknown placeholder', `a ${wrapParam('nope')} b`],
          ['the placeholder of a built-in member', wrapParam('constructor')],
          ['a replacement pattern', "$& $1 $$ $` $'"],
        ])(
          `GIVEN a param whose value contains %s
          WHEN transpiling a string that uses the param
          THEN should render the value literally`,
          (_, name) => {
            const parsed = transpiler.transpile(
              getTranspilerParams(greeting, {
                params: { name },
                translation: { 'other.key': 'Other' },
              }),
            );
            expect(parsed).toEqual(`Hello ${name}`);
          },
        );

        it(`GIVEN a referenced translation that uses a param containing a placeholder
          WHEN transpiling a string that references the translation
          THEN should render the param value literally`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(`${wrapParam('greeting')}!`, {
              params: { name: wrapParam('other') },
              translation: { greeting, other: 'Other' },
            }),
          );
          expect(parsed).toEqual(`Hello ${wrapParam('other')}!`);
        });

        it(`GIVEN two params whose values form a placeholder when joined
          WHEN transpiling a string that uses them next to each other
          THEN should render both values literally`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(`${wrapParam('a')}${wrapParam('b')}`, {
              params: { a: `${start} na`, b: `me ${end}`, name: 'World' },
            }),
          );
          expect(parsed).toEqual(wrapParam('name'));
        });

        it(`GIVEN params whose values are a lone delimiter
          WHEN transpiling a string with text that would complete the placeholder
          THEN should render the values literally`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(
              `${wrapParam('open')} name ${end}, ${start} name ${wrapParam('close')}`,
              { params: { open: start, close: end, name: 'World' } },
            ),
          );
          expect(parsed).toEqual(`${wrapParam('name')}, ${wrapParam('name')}`);
        });

        it(`GIVEN a key that is made of text and a param
          WHEN transpiling a string that references the key
          THEN should resolve the param first and then the key`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(
              `${wrapParam(`common.action.${wrapParam('action')}`)} it`,
              {
                params: { action: 'save' },
                translation: { 'common.action.save': 'Save' },
              },
            ),
          );
          expect(parsed).toEqual('Save it');
        });
      });

      describe('Built-in object members', () => {
        it.each(['constructor', 'toString', '__proto__', 'user.constructor'])(
          `GIVEN no param or translation named %s
          WHEN transpiling a string that references it
          THEN should render an empty string`,
          (name) => {
            const parsed = transpiler.transpile(
              getTranspilerParams(`Value: ${wrapParam(name)}`, {
                params: { user: { name: 'World' } },
              }),
            );
            expect(parsed).toEqual('Value: ');
          },
        );

        it(`GIVEN a param and a translation named after built-in members
          WHEN transpiling a string that references them
          THEN should render their values`, () => {
          const parsed = transpiler.transpile(
            getTranspilerParams(
              `${wrapParam('constructor')} ${wrapParam('toString')}`,
              {
                params: { constructor: 'param' },
                translation: { toString: 'key' },
              },
            ),
          );
          expect(parsed).toEqual('param key');
        });

        it(`GIVEN a class instance param with a getter
          WHEN transpiling a string that references the getter
          THEN should render the getter's value`, () => {
          class User {
            get fullName() {
              return 'Ada Lovelace';
            }
          }

          const parsed = transpiler.transpile(
            getTranspilerParams(`Hello ${wrapParam('user.fullName')}`, {
              params: { user: new User() },
            }),
          );
          expect(parsed).toEqual('Hello Ada Lovelace');
        });

        it.each([
          ['null', null],
          ['undefined', undefined],
          ['a number', 1],
        ])(
          `GIVEN a param that is %s
          WHEN transpiling a string that references a path inside it
          THEN should render an empty string`,
          (_, user) => {
            const parsed = transpiler.transpile(
              getTranspilerParams(`Hello ${wrapParam('user.address.city')}`, {
                params: { user },
              }),
            );
            expect(parsed).toEqual('Hello ');
          },
        );
      });

      describe('Objects', () => {
        const translations = {
          a: 'Hello',
          b: {
            flat: `Flat ${wrapParam('dynamic')}`,
            c: {
              otherKey: 'otherKey',
              d: `Hello ${wrapParam('value')}`,
            },
            g: {
              h: `Name ${wrapParam('name')}`,
            },
          },
          i: {
            j: `Hey ${wrapParam('value')}`,
          },
        };

        it(`GIVEN a transpiler instance
            WHEN transpiling an object with nested structure
            THEN should return the object as-is without modification`, () => {
          expect(
            transpiler.transpile(getTranspilerParams(translations.b)),
          ).toEqual(translations.b);
        });

        it(`GIVEN a transpiler instance with nested parameters for object keys
            WHEN transpiling an object with parameter placeholders in nested properties
            THEN should interpolate parameters in all nested levels of the object`, () => {
          expect(
            transpiler.transpile(
              getTranspilerParams(translations.b, {
                params: {
                  'c.d': { value: 'World' },
                  'g.h': { name: 'Transloco' },
                  flat: { dynamic: 'HOLA' },
                },
              }),
            ),
          ).toEqual({
            flat: 'Flat HOLA',
            c: {
              otherKey: 'otherKey',
              d: 'Hello World',
            },
            g: {
              h: 'Name Transloco',
            },
          });

          expect(
            transpiler.transpile(
              getTranspilerParams(translations.i, {
                params: {
                  j: { value: 'Transloco' },
                },
              }),
            ),
          ).toEqual({
            j: 'Hey Transloco',
          });

          expect(
            transpiler.transpile(
              getTranspilerParams(translations.b.c, {
                params: {
                  d: { value: 'Transloco' },
                },
              }),
            ),
          ).toEqual({
            otherKey: 'otherKey',
            d: 'Hello Transloco',
          });
        });
      });

      describe('Arrays', () => {
        const translations = {
          a: ['Hello person', 'Hello world'],
          b: [
            `Hello ${wrapParam('name')}`,
            'Hello world',
            `Hello there ${wrapParam('name')}`,
          ],
          c: [
            `Hello ${wrapParam('one')} ${wrapParam('two')}`,
            wrapParam('three'),
            `Hello there ${wrapParam('one')}`,
          ],
          d: [wrapParam('ref'), 'Hello'],
          e: [
            wrapParam('refWithParam'),
            wrapParam('ref'),
            `transloco ${wrapParam('refWithParam')}`,
          ],
        };

        it(`GIVEN a transpiler instance
            WHEN transpiling an array of strings
            THEN should return the array as-is without modification`, () => {
          expect(
            transpiler.transpile(getTranspilerParams(translations.a)),
          ).toEqual(translations.a);
        });

        it(`GIVEN a transpiler instance with translation keys
            WHEN transpiling an array with key references to other translations
            THEN should resolve all key references in the array elements`, () => {
          const translation = {
            ref: 'Hello world',
            refWithParam: `Hello ${wrapParam('name')}`,
          };
          expect(
            transpiler.transpile(
              getTranspilerParams(translations.d, { translation }),
            ),
          ).toEqual(['Hello world', 'Hello']);

          expect(
            transpiler.transpile(
              getTranspilerParams(translations.e, {
                translation,
                params: { name: 'Transloco' },
              }),
            ),
          ).toEqual([
            'Hello Transloco',
            'Hello world',
            'transloco Hello Transloco',
          ]);
        });

        it(`GIVEN a transpiler instance with parameters
            WHEN transpiling an array with parameter placeholders in elements
            THEN should interpolate parameters in all array elements`, () => {
          expect(
            transpiler.transpile(
              getTranspilerParams(translations.b, {
                params: { name: 'Transloco' },
              }),
            ),
          ).toEqual([
            'Hello Transloco',
            'Hello world',
            'Hello there Transloco',
          ]);

          expect(
            transpiler.transpile(
              getTranspilerParams(translations.c, {
                params: {
                  one: 'Transloco1',
                  two: 'Transloco2',
                  three: 'Transloco3',
                },
              }),
            ),
          ).toEqual([
            'Hello Transloco1 Transloco2',
            'Transloco3',
            'Hello there Transloco1',
          ]);
        });
      });

      describe('Circular key references', () => {
        afterEach(() => {
          vi.unstubAllGlobals();
        });

        function transpileKey(
          key: string,
          translation: Record<string, string>,
          params?: Record<string, unknown>,
        ) {
          return transpiler.transpile(
            getTranspilerParams(translation[key], { key, translation, params }),
          );
        }

        const selfRef = {
          recursive: `Recursive ${wrapParam('recursive')}`,
        };
        const indirect = {
          a: `A ${wrapParam('b')}`,
          b: `B ${wrapParam('a')}`,
        };

        it(`GIVEN a translation that references itself
            WHEN transpiling it in dev mode
            THEN should throw an error containing the recursive path`, () => {
          vi.stubGlobal('ngDevMode', true);

          expect(() => transpileKey('recursive', selfRef)).toThrow(
            'recursive -> recursive',
          );
        });

        it(`GIVEN two translations that reference each other
            WHEN transpiling one of them in dev mode
            THEN should throw an error containing the recursive path`, () => {
          vi.stubGlobal('ngDevMode', true);

          expect(() => transpileKey('a', indirect)).toThrow('a -> b -> a');
        });

        it(`GIVEN a non-cyclic translation that leads into a cycle
            WHEN transpiling it in dev mode
            THEN should throw an error containing the full path from the entry key`, () => {
          vi.stubGlobal('ngDevMode', true);

          expect(() =>
            transpileKey('start', {
              ...indirect,
              start: `Start ${wrapParam('a')}`,
            }),
          ).toThrow('start -> a -> b -> a');
        });

        it(`GIVEN a translation whose dynamic key reference resolves to itself
            WHEN transpiling it in dev mode
            THEN should throw an error containing the recursive path`, () => {
          vi.stubGlobal('ngDevMode', true);

          expect(() =>
            transpileKey(
              'self',
              { self: wrapParam(wrapParam('target')) },
              { target: 'self' },
            ),
          ).toThrow('self -> self');
        });

        it(`GIVEN a translation that references itself
            WHEN transpiling it in production mode
            THEN should resolve the circular reference to an empty string`, () => {
          vi.stubGlobal('ngDevMode', false);

          expect(transpileKey('recursive', selfRef)).toEqual('Recursive ');
        });

        it(`GIVEN two translations that reference each other
            WHEN transpiling one of them in production mode
            THEN should stop at the circular reference`, () => {
          vi.stubGlobal('ngDevMode', false);

          expect(transpileKey('a', indirect)).toEqual('A B ');
        });

        it(`GIVEN a translation that references the same key twice
            WHEN transpiling it
            THEN should resolve both references`, () => {
          expect(
            transpileKey('a', {
              a: `${wrapParam('b')} and ${wrapParam('b')}`,
              b: 'B',
            }),
          ).toEqual('B and B');
        });

        it(`GIVEN two translation paths that reference the same key
            WHEN transpiling their common ancestor
            THEN should resolve both paths`, () => {
          expect(
            transpileKey('a', {
              a: `${wrapParam('b')} ${wrapParam('c')}`,
              b: `b-${wrapParam('d')}`,
              c: `c-${wrapParam('d')}`,
              d: 'd',
            }),
          ).toEqual('b-d c-d');
        });

        it(`GIVEN a value that is not the translation of the given key
            WHEN it references a translation named like the key
            THEN should resolve the reference`, () => {
          expect(
            transpiler.transpile(
              getTranspilerParams(`Hello ${wrapParam('key')}`, {
                key: 'key',
                translation: { key: 'World' },
              }),
            ),
          ).toEqual('Hello World');
        });
      });
    });
  }
});
