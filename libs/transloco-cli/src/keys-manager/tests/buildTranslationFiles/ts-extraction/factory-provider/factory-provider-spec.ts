import nodePath from 'node:path';

import { describe, beforeEach, it } from 'vitest';

import {
  assertTranslation,
  buildConfig,
  removeI18nFolder,
  sourceRoot,
  TranslationTestCase,
} from '../../build-translation-utils';
import { defaultValue, mockResolveProjectBasePath } from '../../../spec-utils';
import { Config } from '../../../../types';

mockResolveProjectBasePath(sourceRoot);

const { buildTranslationFiles } = await import('../../../../keys-builder');

export function testFactoryProviderExtraction(
  fileFormat: Config['fileFormat'],
) {
  describe('factory provider', () => {
    const type: TranslationTestCase = 'ts-extraction/factory-provider';

    beforeEach(() => removeI18nFolder(type));

    function assertExtractedKeys(fixture: string, keys: string[]) {
      const input = [nodePath.join(sourceRoot, type, 'src', fixture)];

      const config = buildConfig({ type, config: { fileFormat, input } });

      buildTranslationFiles(config);
      assertTranslation({
        type,
        expected: Object.fromEntries(keys.map((key) => [key, defaultValue])),
        fileFormat,
      });
    }

    it.each([
      {
        factory: 'an inline arrow function',
        fixture: 'arrow-function',
        keys: ['arrow.translate', 'arrow.select-translate'],
      },
      {
        factory: 'an inline function expression',
        fixture: 'function-expression',
        keys: ['function-expression'],
      },
      {
        factory: 'a method',
        fixture: 'method',
        keys: ['method'],
      },
      {
        factory: 'a function declared in the same file',
        fixture: 'function-declaration',
        keys: ['function-declaration'],
      },
      {
        factory: 'a variable holding a function',
        fixture: 'function-variable',
        keys: ['function-variable'],
      },
      {
        factory: 'a shorthand property',
        fixture: 'shorthand',
        keys: ['shorthand'],
      },
      {
        factory: 'a member of a class or object in the same file',
        fixture: 'member-reference',
        keys: [
          'member.static-method',
          'member.static-property',
          'member.object-method',
          'member.object-property',
          'member.object-shorthand',
          'member.object-alias',
        ],
      },
      {
        factory: 'wrapped in parentheses or a type assertion',
        fixture: 'wrapped',
        keys: [
          'wrapped.parentheses',
          'wrapped.as',
          'wrapped.satisfies',
          'wrapped.variable',
        ],
      },
    ])(
      'GIVEN a useFactory that is $factory receiving the TranslocoService WHEN keys are extracted THEN the keys it translates are extracted',
      ({ fixture, keys }) => {
        assertExtractedKeys(fixture, keys);
      },
    );

    it('GIVEN a factory provider next to unrelated objects with a translate method WHEN keys are extracted THEN only the keys translated by the service are extracted', () => {
      assertExtractedKeys('unrelated-names', [
        'from-factory',
        'from-static-factory',
      ]);
    });

    it('GIVEN a useFactory whose name is shadowed by a closer binding WHEN keys are extracted THEN the outer function is not taken for the factory', () => {
      assertExtractedKeys('shadowed', ['shadowed.closest']);
    });
  });
}
