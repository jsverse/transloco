import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import validator, { validateFiles } from './transloco-validator';

const BOM = '\uFEFF';

describe('transloco-validator', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-validator-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function write(name: string, content: string) {
    const filePath = path.join(dir, name);
    fs.writeFileSync(filePath, content, 'utf-8');
    return filePath;
  }

  it(`GIVEN a JSON file prefixed with a UTF-8 BOM
      WHEN it is validated
      THEN it does not throw`, () => {
    const file = write('en.json', `${BOM}{"hello": "world"}`);

    expect(() => validator([file])).not.toThrow();
  });

  it(`GIVEN a BOM-prefixed JSON file with duplicate keys
      WHEN it is validated
      THEN it still reports the duplicate keys`, () => {
    const file = write('en.json', `${BOM}{"a": "1", "a": "2"}`);

    expect(() => validator([file])).toThrow(/duplicate keys/i);
  });

  it(`GIVEN a plain JSON file without a BOM
      WHEN it is validated
      THEN it does not throw`, () => {
    const file = write('en.json', '{"hello": "world"}');

    expect(() => validator([file])).not.toThrow();
  });

  it(`GIVEN a malformed JSON file
      WHEN it is validated
      THEN it throws`, () => {
    const file = write('en.json', '{"hello": }');

    expect(() => validator([file])).toThrow();
  });

  it('allows literal braces by default, including with custom markers', () => {
    const file = write(
      'en.json',
      JSON.stringify({
        block: 'Use { to open a block',
        face: 'Sad face :{',
        custom: 'Use { with <<<name>>>',
      }),
    );

    expect(() => validator([file])).not.toThrow();
    expect(() => validateFiles([file], true)).toThrow(/block, face, custom/);
  });

  it('ignores translator comments but checks interpolation after an apostrophe', () => {
    const file = write(
      'fr.json',
      JSON.stringify({
        nested: { 'k.comment': 'Use } carefully', k: "l'{{ name }}" },
        broken: "l'{{ a } et l'ami",
      }),
    );

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: broken (${file})`,
    );
  });

  it('matches translator comments by last key segment like optimize', () => {
    const file = write(
      'en.json',
      JSON.stringify({
        comment: 'Use } carefully',
        home: { comment: 'Use } carefully', title: 'Hello {{ name }}' },
        'section.comment': { title: 'Hello {' },
      }),
    );

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: ["section.comment"].title (${file})`,
    );
  });

  it(`GIVEN a translation with a missing opening curly brace
      WHEN it is validated
      THEN it throws naming the key and the file`, () => {
    const file = write(
      'en.json',
      JSON.stringify({
        'manage-space-form': {
          'default-title-for-slot':
            'Created by { creatorFirstName }} {{ creatorLastName }}',
        },
      }),
    );

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: manage-space-form.default-title-for-slot (${file})`,
    );
  });

  it(`GIVEN translations with missing closing braces or reversed braces
      WHEN they are validated
      THEN it throws`, () => {
    const unclosed = write('unclosed.json', '{"greeting": "Hello {{ name }"}');
    const reversed = write('reversed.json', '{"swap": "}} {{"}');

    expect(() => validateFiles([unclosed], true)).toThrow(
      `Found unbalanced curly braces: greeting (${unclosed})`,
    );
    expect(() => validateFiles([reversed], true)).toThrow(
      `Found unbalanced curly braces: swap (${reversed})`,
    );
  });

  it(`GIVEN an unterminated ICU quote containing an unclosed brace
      WHEN it is validated
      THEN it throws`, () => {
    const file = write('en.json', '{"message": "Say \'{name"}');

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: message (${file})`,
    );
  });

  it(`GIVEN unbalanced braces inside an array or multiple keys
      WHEN it is validated
      THEN every offending key path is reported`, () => {
    const file = write(
      'en.json',
      JSON.stringify({
        items: ['ok', 'broken {'],
        nested: { other: 'extra }' },
      }),
    );

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: items[1], nested.other (${file})`,
    );
  });

  it(`GIVEN translation keys with dots, brackets, or empty names
      WHEN they have unbalanced braces
      THEN their key paths stay distinct and unambiguous`, () => {
    const file = write(
      'en.json',
      JSON.stringify({
        'a.b': '{',
        a: { b: '}' },
        'list[1]': '{',
        list: ['ok', '}'],
        '': '{',
      }),
    );

    expect(() => validateFiles([file], true)).toThrow(
      `Found unbalanced curly braces: ["a.b"], a.b, ["list[1]"], list[1], [""] (${file})`,
    );
  });

  it(`GIVEN valid translations with interpolation, contractions, or ICU syntax
      WHEN they are validated
      THEN it does not throw`, () => {
    const file = write(
      'en.json',
      JSON.stringify({
        plain: 'Hello world',
        interpolated: 'Hello {{ name }}',
        contraction: "Don't forget {{ name }}!",
        plural: '{count, plural, =0 {none} other {# items}}',
        pluralQuotedHash: "{n, plural, other {'# {'}}",
        escaped: "Use '{'literal'}' and ''quote'' with {{ param }}",
        quotedLiteral: "Say '{name'",
        number: 42,
        flag: true,
        items: ['a', '{{ b }}'],
      }),
    );

    expect(() => validateFiles([file], true)).not.toThrow();
  });
});
