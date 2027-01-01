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

export function testConcatenatedKeysExtraction(
  fileFormat: Config['fileFormat'],
) {
  describe('concatenated keys', () => {
    const type: TranslationTestCase = 'template-extraction/concatenated-keys';
    const config = buildConfig({ type, config: { fileFormat } });

    beforeEach(() => removeI18nFolder(type));

    it(`GIVEN keys concatenated from string literals and from dynamic values
        WHEN keys are extracted
        THEN only the keys made of string literals are extracted`, () => {
      const expected = {
        'pipe.interpolation': defaultValue,
        'pipe.attribute': defaultValue,
        'pipe.grouped.parts': defaultValue,
        'pipe.truthy': defaultValue,
        'pipe.falsy': defaultValue,
        'directive.attribute': defaultValue,
        'directive.truthy': defaultValue,
        'directive.falsy': defaultValue,
        'call.interpolation': defaultValue,
        'call.attribute': defaultValue,
        'Send us a report': defaultValue,
        'call.truthy': defaultValue,
        'call.falsy': defaultValue,
        'prefixed.call.key': defaultValue,
      };

      buildTranslationFiles(config);
      assertTranslation({ type, expected, fileFormat });
    });
  });
}
