import { describe, expect, it } from 'vitest';

import { parseTsSource } from '../../utils/ts-ast.utils';

import { pureFunctionExtractor } from './pure-function.extractor';
import { scanSourceFile } from './scan-source-file';

const keysOf = (content: string) =>
  pureFunctionExtractor(scanSourceFile(parseTsSource(content))).map(
    ({ key }) => key,
  );

describe('buildKeysFromCall', () => {
  it.each([
    [`translate('some.' + 'key')`, ['some.key']],
    [`translate('Send us ' +\n  'a ' +\n  'report')`, ['Send us a report']],
    ['translate(`some.` + "key")', ['some.key']],
    [`translate('some.' + ('nested.' + 'key'))`, ['some.nested.key']],
    [`translate(['a.' + 'key', 'b.key'])`, ['a.key', 'b.key']],
  ])(
    `GIVEN a key concatenated from string literals: %s
      WHEN the keys are extracted
      THEN the joined key is extracted`,
    (call, expected) => {
      expect(keysOf(call)).toEqual(expected);
    },
  );

  it.each([
    `translate('some.' + name)`,
    `translate('some.' + 'nested.' + name)`,
    `translate('some.' + 4)`,
    `translate('some.' - 'key')`,
    'translate("some." + `${name}`)',
  ])(
    `GIVEN a key that is not made of string literals only: %s
      WHEN the keys are extracted
      THEN no key is extracted`,
    (call) => {
      expect(keysOf(call)).toEqual([]);
    },
  );
});
