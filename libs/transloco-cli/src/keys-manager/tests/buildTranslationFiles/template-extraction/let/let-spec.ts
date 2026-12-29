import nodePath from 'node:path';

import { describe, beforeEach, expect, it } from 'vitest';

import {
  assertPartialTranslation,
  buildConfig,
  removeI18nFolder,
  sourceRoot,
  TranslationTestCase,
} from '../../build-translation-utils';
import {
  defaultValue,
  mockResolveProjectBasePath,
  paramsTestConfig,
  resolveValueWithParams,
} from '../../../spec-utils';
import { getCurrentTranslation } from '../../../../keys-builder/utils/get-current-translation';
import { Config } from '../../../../types';

mockResolveProjectBasePath(sourceRoot);

const { buildTranslationFiles } = await import('../../../../keys-builder');

export function testLetExtraction(fileFormat: Config['fileFormat']) {
  describe('@let declaration', () => {
    const type: TranslationTestCase = 'template-extraction/let';
    const config = buildConfig({ type, config: { fileFormat } });

    beforeEach(() => removeI18nFolder(type));

    it(`GIVEN a transloco method call inside an @let initializer
        WHEN keys are extracted
        THEN the key is extracted like a call in an interpolation`, () => {
      buildTranslationFiles(config);

      assertPartialTranslation({
        type,
        expected: {
          '1': defaultValue,
          '2': defaultValue,
          '3': defaultValue,
          '4': defaultValue,
          '5': defaultValue,
        },
        fileFormat,
      });
    });

    it(`GIVEN an @let inside a prefixed ng-template container
        WHEN keys are extracted
        THEN the container's read is applied to the key`, () => {
      buildTranslationFiles(config);

      assertPartialTranslation({
        type,
        expected: { 'ns.6': defaultValue },
        fileFormat,
      });
    });

    it(`GIVEN an @let inside a control flow block
        WHEN keys are extracted
        THEN the keys are extracted`, () => {
      buildTranslationFiles(config);

      assertPartialTranslation({
        type,
        expected: {
          '7': defaultValue,
          '8': defaultValue,
          '9': defaultValue,
        },
        fileFormat,
      });
    });

    it(`GIVEN @let initializers that hold no transloco method call
        WHEN keys are extracted
        THEN only the pipe in them is extracted`, () => {
      buildTranslationFiles(config);

      assertPartialTranslation({
        type,
        expected: { '11': defaultValue },
        fileFormat,
      });
      expect(
        getCurrentTranslation({
          path: nodePath.join(sourceRoot, type, 'i18n', `en.${fileFormat}`),
          fileFormat,
        }),
      ).not.toHaveProperty(['10']);
    });

    it(`GIVEN nested transloco containers with an @let in each of them
        WHEN keys are extracted
        THEN each key is extracted`, () => {
      buildTranslationFiles(config);

      assertPartialTranslation({
        type,
        expected: {
          '12': defaultValue,
          '13': defaultValue,
          '14': defaultValue,
        },
        fileFormat,
      });
    });

    it(`GIVEN an @let initializer whose call carries a params object
        WHEN keys are extracted
        THEN the params are extracted like an interpolation's`, () => {
      buildTranslationFiles(paramsTestConfig(config));

      assertPartialTranslation({
        type,
        expected: { '1': resolveValueWithParams(['id', 'nested.name']) },
        fileFormat,
      });
    });
  });
}
