import {
  defaultConfig,
  provideTranslocoConfig,
  TRANSLOCO_TRANSPILER,
  translocoConfig,
  TranslocoConfig,
  TranspileParams,
} from '@jsverse/transloco';
import { TestBed } from '@angular/core/testing';
import { IntlMessageFormat } from 'intl-messageformat';

import { IntlMessageFormatTranspiler } from './intlmessageformat.transpiler';
import { IntlMessageFormatConfig } from './intlmessageformat.config';
import { provideTranslocoIntlMessageFormat } from './intlmessageformat.providers';

function getTranspiler(
  config?: IntlMessageFormatConfig,
  translocoConfig: TranslocoConfig = defaultConfig,
) {
  return TestBed.configureTestingModule({
    providers: [
      provideTranslocoConfig(translocoConfig),
      provideTranslocoIntlMessageFormat(config),
    ],
  }).inject<IntlMessageFormatTranspiler>(TRANSLOCO_TRANSPILER);
}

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

describe('IntlMessageFormatTranspiler', () => {
  assertParser('No config', undefined);

  assertParser('Cache enabled', {});

  assertParser('Cache disabled', { enableCache: false });

  it(`GIVEN transpiler configured with en-GB locale
      WHEN transpiling plural messageformat with count=1
      THEN returns correctly formatted singular form`, () => {
    const config = { locales: 'en-GB' };
    const parser = getTranspiler(config);
    const message =
      '{count, plural, =0{No} one{A} other{Several}} {count, plural, one{word} other{words}}';

    const result = parser.transpile(
      getTranspilerParams(message, { params: { count: 1 } }),
    );
    expect(result).toBe('A word');
  });

  it(`GIVEN transpiler with a custom named number format
      WHEN transpiling a message using that format
      THEN applies the custom format to the param`, () => {
    const transpiler = getTranspiler({
      locales: 'en',
      formats: { number: { percentage: { style: 'percent' } } },
    });

    expect(
      transpiler.transpile(
        getTranspilerParams('Progress: {done, number, percentage}', {
          params: { done: 0.42 },
        }),
      ),
    ).toBe('Progress: 42%');
  });

  it(`GIVEN transpiler initialized with en locale
      WHEN locale is switched to pl at runtime
      THEN transpiles Polish plural rules correctly`, () => {
    const config = { locales: 'en' };
    const transpiler = getTranspiler(config);
    const polishKey =
      '{count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy wiele} other {# rzeczy inne}}';
    const params = { count: 2 };

    expect(
      transpiler.transpile(getTranspilerParams(polishKey, { params })),
    ).toBe('2 rzeczy inne');
    transpiler.setLocale('pl');
    expect(
      transpiler.transpile(getTranspilerParams(polishKey, { params })),
    ).toBe('2 rzeczy');
  });

  it(`GIVEN transpiler initialized with en locale
      WHEN the active language changes to pl
      THEN transpiles Polish plural rules correctly`, () => {
    const transpiler = getTranspiler({ locales: 'en' });
    const polishKey =
      '{count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy wiele} other {# rzeczy inne}}';

    transpiler.onLangChanged('pl');

    expect(
      transpiler.transpile(
        getTranspilerParams(polishKey, { params: { count: 5 } }),
      ),
    ).toBe('5 rzeczy wiele');
  });

  it(`GIVEN transpiler without locales and pl as the default language
      WHEN transpiling before any language change
      THEN applies the plural rules of the default language`, () => {
    const transpiler = getTranspiler(
      undefined,
      translocoConfig({ defaultLang: 'pl' }),
    );
    const polishKey =
      '{count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy wiele} other {# rzeczy inne}}';

    expect(
      transpiler.transpile(
        getTranspilerParams(polishKey, { params: { count: 2 } }),
      ),
    ).toBe('2 rzeczy');
  });

  it(`GIVEN transpiler with explicit locales and pl as the default language
      WHEN transpiling before any language change
      THEN applies the plural rules of the explicit locale`, () => {
    const transpiler = getTranspiler(
      { locales: 'en' },
      translocoConfig({ defaultLang: 'pl' }),
    );
    const polishKey =
      '{count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy wiele} other {# rzeczy inne}}';

    expect(
      transpiler.transpile(
        getTranspilerParams(polishKey, { params: { count: 2 } }),
      ),
    ).toBe('2 rzeczy inne');
  });

  it(`GIVEN a param value containing ICU syntax
      WHEN transpiling a message that interpolates it
      THEN keeps the param value as literal text`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams(
          '{count, plural, one {{{ name }} has # item} other {{{ name }} has # items}}',
          { params: { name: "{missing} # <b> it's", count: 2 } },
        ),
      ),
    ).toBe("{missing} # <b> it's has 2 items");
  });

  it(`GIVEN a message with apostrophes directly before an interpolation
      WHEN transpiling
      THEN keeps the apostrophes and interpolates the param`, () => {
    const transpiler = getTranspiler();
    const params = { query: 'Ada', other: 'Bob' };

    expect(
      transpiler.transpile(
        getTranspilerParams("No results for '{{ query }}'{{ other }}", {
          params,
        }),
      ),
    ).toBe("No results for 'Ada'Bob");
    expect(
      transpiler.transpile(
        getTranspilerParams("It''s ''{{ query }} and '''{{ other }}", {
          params,
        }),
      ),
    ).toBe("It's 'Ada and ''Bob");
  });

  it(`GIVEN a message with an interpolation next to or inside a quoted ICU literal
      WHEN transpiling
      THEN keeps the quoted literal and interpolates the param`, () => {
    const transpiler = getTranspiler();
    const params = { n: 1, query: 'Ada' };

    expect(
      transpiler.transpile(
        getTranspilerParams("{n, plural, other {'#'{{ query }}}}", { params }),
      ),
    ).toBe('#Ada');
    expect(
      transpiler.transpile(
        getTranspilerParams("Use '{ {{ query }} }' and {{ query }}", {
          params,
        }),
      ),
    ).toBe('Use { Ada } and Ada');
  });

  it(`GIVEN transpiler with ignoreTag disabled
      WHEN transpiling an interpolation inside a rich text tag
      THEN interpolates the param inside the tag`, () => {
    const transpiler = getTranspiler({ opts: { ignoreTag: false } });

    expect(
      transpiler.transpile(
        getTranspilerParams('Hello <b>{{ name }}</b>', {
          params: {
            name: '<i>Transloco</i>',
            b: (chunks: string[]) => `**${chunks.join('')}**`,
          },
        }),
      ),
    ).toBe('Hello **<i>Transloco</i>**');
  });

  it(`GIVEN a param value containing interpolation markers
      WHEN transpiling a message that interpolates it
      THEN keeps the param value as literal text without resolving it again`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('Hello {{ name }}', {
          params: { name: '{{name}}' },
        }),
      ),
    ).toBe('Hello {{name}}');
    expect(
      transpiler.transpile(
        getTranspilerParams('Hello {{ name }}', {
          params: { name: '{{ other }}', other: 'Bob' },
        }),
      ),
    ).toBe('Hello {{ other }}');
  });

  it(`GIVEN a message interpolating a non-string param and a missing param
      WHEN transpiling
      THEN renders the param as text and the missing one as empty`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('{{ count }} of {{ total }}{{ missing }}', {
          params: { count: 0, total: 12 },
        }),
      ),
    ).toBe('0 of 12');
  });

  it(`GIVEN a referenced translation that resolves to text with braces
      WHEN transpiling a message that reuses it
      THEN keeps the referenced text as literal text`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('Use {{ hint }}', {
          params: { example: '{name}' },
          translation: { hint: 'the {{ example }} syntax' },
        }),
      ),
    ).toBe('Use the {name} syntax');
  });

  it(`GIVEN an array of messages
      WHEN transpiling
      THEN transpiles each element`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams(
          [
            'Hello {{ world }}',
            '{count, plural, one {# item} other {# items}}',
          ],
          { params: { count: 1 }, translation: { world: 'World' } },
        ),
      ),
    ).toEqual(['Hello World', '1 item']);
  });

  it(`GIVEN a translation object with a nested object under a params key
      WHEN transpiling with params for the nested leaves
      THEN formats each nested leaf with its own params`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams(
          { group: { label: 'Hi {name}', untouched: 'Bye {name}' } },
          { params: { group: { label: { name: 'Ada' } } } },
        ),
      ),
    ).toEqual({ group: { label: 'Hi Ada', untouched: 'Bye {name}' } });
  });

  it(`GIVEN a translation containing HTML
      WHEN transpiling with the default options
      THEN keeps the HTML as text`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('Hello <b>{name}</b><br>', {
          params: { name: 'Transloco' },
        }),
      ),
    ).toBe('Hello <b>Transloco</b><br>');
  });

  it(`GIVEN transpiler with ignoreTag disabled
      WHEN transpiling a translation with a rich text tag
      THEN formats the tag with the given function`, () => {
    const transpiler = getTranspiler({ opts: { ignoreTag: false } });

    expect(
      transpiler.transpile(
        getTranspilerParams('Hello <b>{name}</b>', {
          params: {
            name: 'Transloco',
            b: (chunks: string[]) => `**${chunks.join('')}**`,
          },
        }),
      ),
    ).toBe('Hello **Transloco**');
  });

  it.each([
    ['a boolean', true, 'Value: true!'],
    ['false', false, 'Value: false!'],
    ['an array', [1, 2], 'Value: 1,2!'],
    ['a date', new Date(0), `Value: ${new Date(0)}!`],
    ['undefined', undefined, 'Value: !'],
  ])(
    `GIVEN an ICU argument
      WHEN transpiling with %s as its param
      THEN returns a string`,
    (_type, param, expected) => {
      const transpiler = getTranspiler();

      expect(
        transpiler.transpile(
          getTranspilerParams('Value: {param}!', { params: { param } }),
        ),
      ).toBe(expected);
    },
  );

  it(`GIVEN a select on a boolean param
      WHEN transpiling with false
      THEN picks the false option`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('{on, select, true {On} false {Off} other {?}}', {
          params: { on: false },
        }),
      ),
    ).toBe('Off');
  });

  it(`GIVEN a message with icon font characters from the private use area
      WHEN transpiling
      THEN keeps them`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('\uE000 \uE001 \uE002 {{ name }}', {
          params: { name: 'Ada' },
        }),
      ),
    ).toBe('\uE000 \uE001 \uE002 Ada');
  });

  it(`GIVEN a message that is only an ICU argument
      WHEN transpiling with a boolean param
      THEN returns a string`, () => {
    const transpiler = getTranspiler();

    expect(
      transpiler.transpile(
        getTranspilerParams('{param}', { params: { param: true } }),
      ),
    ).toBe('true');
  });

  it(`GIVEN a translation object
      WHEN transpiling with null params
      THEN returns the object unchanged`, () => {
    const transpiler = getTranspiler();
    const value = { title: 'Hello {name}' };

    expect(
      transpiler.transpile({
        ...getTranspilerParams(value),
        params: null as unknown as undefined,
      }),
    ).toEqual(value);
  });

  it.each([
    ["dans l'<b>app</b> {name}", "dans l'<b>app</b> Ada"],
    ["l'<b>{{ name }}</b>", "l'<b>Ada</b>"],
    ["'{x}'<b>{name}</b>", '{x}<b>Ada</b>'],
    [
      "{n, plural, one {l'<b>#</b>} other {d'<b>#</b>}} {name}",
      "l'<b>1</b> Ada",
    ],
  ])(
    `GIVEN a message with an apostrophe before HTML: %s
      WHEN transpiling with the default options
      THEN keeps the apostrophe as text and formats the params`,
    (message, expected) => {
      const transpiler = getTranspiler();

      expect(
        transpiler.transpile(
          getTranspilerParams(message, { params: { name: 'Ada', n: 1 } }),
        ),
      ).toBe(expected);
    },
  );

  it(`GIVEN language ids that separate the region with an underscore
      WHEN transpiling
      THEN formats with the matching locale`, () => {
    const transpiler = getTranspiler(
      undefined,
      translocoConfig({ defaultLang: 'en_US' }),
    );
    const message = getTranspilerParams('{n, number}', { params: { n: 1.5 } });

    expect(transpiler.transpile(message)).toBe('1.5');
    transpiler.onLangChanged('de_DE');
    expect(transpiler.transpile(message)).toBe('1,5');
    transpiler.setLocale(['pt_BR', 'en']);
    expect(transpiler.transpile(message)).toBe('1,5');
  });

  it(`GIVEN transpiler with cache enabled
      WHEN transpiling the same message with different params
      THEN parses the message once and formats each params set`, () => {
    const parse = vi.spyOn(IntlMessageFormat, '__parse');
    const transpiler = getTranspiler({ locales: 'en' });
    const message = '{{ name }}: {count, plural, one {# item} other {# items}}';

    const single = transpiler.transpile(
      getTranspilerParams(message, { params: { name: 'Ada', count: 1 } }),
    );
    const multiple = transpiler.transpile(
      getTranspilerParams(message, { params: { name: 'Bob', count: 3 } }),
    );

    expect(single).toBe('Ada: 1 item');
    expect(multiple).toBe('Bob: 3 items');
    expect(parse).toHaveBeenCalledTimes(1);
    parse.mockRestore();
  });

  it(`GIVEN transpiler with cache disabled
      WHEN transpiling the same message twice
      THEN parses the message each time`, () => {
    const parse = vi.spyOn(IntlMessageFormat, '__parse');
    const transpiler = getTranspiler({ locales: 'en', enableCache: false });
    const message = '{count, plural, one {# item} other {# items}}';

    transpiler.transpile(
      getTranspilerParams(message, { params: { count: 1 } }),
    );
    transpiler.transpile(
      getTranspilerParams(message, { params: { count: 3 } }),
    );

    expect(parse).toHaveBeenCalledTimes(2);
    parse.mockRestore();
  });
});

function assertParser(description: string, config?: IntlMessageFormatConfig) {
  describe(`${description} - custom interpolation`, () => {
    let transpiler: IntlMessageFormatTranspiler;
    beforeEach(() => {
      transpiler = getTranspiler(
        config,
        translocoConfig({ interpolation: ['<<<', '>>>'] }),
      );
    });

    it(`GIVEN transpiler with custom interpolation markers (<<< >>>)
        WHEN transpiling params and messageformat select with male gender
        THEN interpolates params and applies gender selection correctly`, () => {
      const parsedMale = transpiler.transpile(
        getTranspilerParams(
          'The <<< value >>> { gender, select, male {boy named <<< name >>> won his} female {girl named <<< name >>> won her} other {person named <<< name >>> won their}} race',
          {
            params: { value: 'smart', gender: 'male', name: 'Henkie' },
          },
        ),
      );
      expect(parsedMale).toEqual('The smart boy named Henkie won his race');
    });
  });

  describe(`${description} - default interpolation`, () => {
    let transpiler: IntlMessageFormatTranspiler;

    beforeEach(() => {
      transpiler = getTranspiler(config);
    });

    it(`GIVEN SELECT messageformat string
        WHEN transpiling with gender param set to 'male'
        THEN returns male-specific text`, () => {
      const value =
        'The { gender, select, male {boy won his} female {girl won her} other {person won their}} race';
      const parsed = transpiler.transpile(
        getTranspilerParams(value, {
          params: { gender: 'male' },
        }),
      );
      expect(parsed).toEqual('The boy won his race');
    });

    it(`GIVEN SELECT messageformat string
        WHEN transpiling with gender param set to 'female'
        THEN returns female-specific text`, () => {
      const value =
        'The { gender, select, male {boy won his} female {girl won her} other {person won their}} race';
      const parsed = transpiler.transpile(
        getTranspilerParams(value, {
          params: { gender: 'female' },
        }),
      );
      expect(parsed).toEqual('The girl won her race');
    });

    it(`GIVEN SELECT messageformat string
        WHEN transpiling with empty gender param
        THEN returns 'other' case text`, () => {
      const value =
        'The { gender, select, male {boy won his} female {girl won her} other {person won their}} race';
      const parsed = transpiler.transpile(
        getTranspilerParams(value, {
          params: { gender: '' },
        }),
      );
      expect(parsed).toEqual('The person won their race');
    });

    it(`GIVEN string with simple param interpolation and SELECT messageformat
        WHEN transpiling with value param and empty gender param
        THEN interpolates value and returns 'other' case text`, () => {
      const value =
        'The {{value}} { gender, select, male {boy won his} female {girl won her} other {person won their}} race';
      const parsed = transpiler.transpile(
        getTranspilerParams(value, {
          params: { value: 'smart', gender: '' },
        }),
      );
      expect(parsed).toEqual('The smart person won their race');
    });

    it(`GIVEN string with params inside and outside messageformat SELECT
        WHEN transpiling with value, male gender, and name params
        THEN interpolates all params and applies gender selection`, () => {
      const value =
        'The {{ value }} { gender, select, male {boy named {{ name }} won his} female {girl named {{ name }} won her} other {person named {{ name }} won their}} race';
      const parsedMale = transpiler.transpile(
        getTranspilerParams(value, {
          params: { value: 'smart', gender: 'male', name: 'Henkie' },
        }),
      );
      expect(parsedMale).toEqual('The smart boy named Henkie won his race');
    });

    it(`GIVEN simple string with single param placeholder
        WHEN transpiling with value param
        THEN interpolates param correctly`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('Hello {{ value }}', {
          params: { value: 'World' },
        }),
      );
      expect(parsed).toEqual('Hello World');
    });

    it(`GIVEN simple string with multiple param placeholders
        WHEN transpiling with from and name params
        THEN interpolates all params correctly`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('Hello {{ from }} {{ name }}', {
          params: { from: 'from', name: 'Transloco' },
        }),
      );
      expect(parsed).toEqual('Hello from Transloco');
    });

    it(`GIVEN simple string with param placeholder
        WHEN transpiling with key from translation object
        THEN resolves value from translation object`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('Hello {{ world }}', {
          translation: { world: 'World' },
        }),
      );
      expect(parsed).toEqual('Hello World');
    });

    it(`GIVEN string with multiple param placeholders including nested keys
        WHEN transpiling with keys from translation object
        THEN resolves all values including nested keys from translation object`, () => {
      const lang = {
        withKeys: 'with keys',
        from: 'from',
        lang: 'lang',
        'nes.ted': 'supporting nested values!',
      };
      const parsed = transpiler.transpile(
        getTranspilerParams(
          'Hello {{ withKeys }} {{ from }} {{ lang }} {{nes.ted}}',
          {
            translation: lang,
          },
        ),
      );
      expect(parsed).toEqual(
        'Hello with keys from lang supporting nested values!',
      );
    });

    it(`GIVEN string with multiple param placeholders
        WHEN transpiling with mixed params and translation object values
        THEN resolves values from both params and translation object`, () => {
      const parsed = transpiler.transpile(
        getTranspilerParams('Hello {{ from }} {{ name }}', {
          params: { name: 'Transloco' },
          translation: { from: 'from' },
        }),
      );
      expect(parsed).toEqual('Hello from Transloco');
    });

    it(`GIVEN falsy values (empty string, null, undefined)
        WHEN transpiling
        THEN returns the falsy value unchanged`, () => {
      expect(transpiler.transpile(getTranspilerParams(''))).toEqual('');
      expect(transpiler.transpile(getTranspilerParams(null))).toEqual(null);
      expect(transpiler.transpile(getTranspilerParams(undefined))).toEqual(
        undefined,
      );
    });

    it(`GIVEN nested translation object with messageformat strings
        WHEN transpiling with params for each nested key
        THEN transpiles all nested messageformat strings with their respective params`, () => {
      const translations = {
        nested: {
          messageFormatWithParams:
            'Can replace {{value}} and also give parse messageformat: The {gender, select, male {boy won his} female {girl won her} other {person won their}} race - english',
          people: '{count, plural, =1 {person} other {people}}',
          moreNesting: {
            projects: '{count, plural, =1 {project} other {projects}}',
          },
        },
      };

      expect(
        transpiler.transpile(
          getTranspilerParams(translations.nested, {
            params: {
              messageFormatWithParams: { value: 'Hey', gender: 'female' },
              people: { count: '1' },
              'moreNesting.projects': { count: '1' },
            },
          }),
        ),
      ).toEqual({
        messageFormatWithParams:
          'Can replace Hey and also give parse messageformat: The girl won her race - english',
        people: 'person',
        moreNesting: {
          projects: 'project',
        },
      });
    });
  });
}
