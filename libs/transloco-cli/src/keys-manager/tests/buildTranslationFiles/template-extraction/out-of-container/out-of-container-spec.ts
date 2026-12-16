import nodePath from 'node:path';

import { describe, beforeEach, it, expect } from 'vitest';

import {
  assertTranslation,
  buildConfig,
  removeI18nFolder,
  sourceRoot,
  TranslationTestCase,
} from '../../build-translation-utils';
import { defaultValue, mockResolveProjectBasePath } from '../../../spec-utils';
import { getCurrentTranslation } from '../../../../keys-builder/utils/get-current-translation';
import { Config } from '../../../../types';

mockResolveProjectBasePath(sourceRoot);

const { buildTranslationFiles } = await import('../../../../keys-builder');

export function testOutOfContainerExtraction(fileFormat: Config['fileFormat']) {
  describe('Calls outside the declaring container', () => {
    const type: TranslationTestCase = 'template-extraction/out-of-container';
    const config = buildConfig({ type, config: { fileFormat } });

    beforeEach(() => removeI18nFolder(type));

    it(`GIVEN calls inside and outside the container that declares their function
        WHEN keys are extracted
        THEN only the calls a container encloses are extracted`, () => {
      const expected = {
        'in.interpolation': defaultValue,
        'in.attribute': defaultValue,
        'in.let': defaultValue,
        'on.container': defaultValue,
        'nested.inner': defaultValue,
        'nested.outer': defaultValue,
        'template.in': defaultValue,
        'block.in': defaultValue,
      };

      buildTranslationFiles(config);
      assertTranslation({ type, expected, fileFormat });
    });

    it(`GIVEN an interpolation, a bound attribute and an @let outside the container
        WHEN keys are extracted
        THEN their keys are absent`, () => {
      buildTranslationFiles(config);
      const translation = getCurrentTranslation({
        path: nodePath.join(sourceRoot, type, 'i18n', `en.${fileFormat}`),
        fileFormat,
      });

      for (const key of [
        'out.interpolation',
        'out.attribute',
        'out.let',
        'block.out',
      ]) {
        expect(translation).not.toHaveProperty([key]);
      }
    });
  });
}
