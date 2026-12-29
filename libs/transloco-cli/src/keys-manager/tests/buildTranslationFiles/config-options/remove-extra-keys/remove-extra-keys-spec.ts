import fs from 'node:fs';
import nodePath from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  assertTranslation,
  buildConfig,
  removeI18nFolder,
  sourceRoot,
  TranslationTestCase,
} from '../../build-translation-utils';
import { mockResolveProjectBasePath } from '../../../spec-utils';
import { getCurrentTranslation } from '../../../../keys-builder/utils/get-current-translation';
import { Config, Translation } from '../../../../types';

mockResolveProjectBasePath(sourceRoot);

/**
 * With ESM modules, you need to mock the modules beforehand (with jest.unstable_mockModule) and import them ashynchronously afterwards.
 * This thing is still in WIP at Jest, so keep an eye on it.
 * @see https://jestjs.io/docs/ecmascript-modules#module-mocking-in-esm
 */
const { buildTranslationFiles } = await import('../../../../keys-builder');

export function testRemoveExtraKeysConfig(fileFormat: Config['fileFormat']) {
  describe('Remove extra keys', () => {
    const type: TranslationTestCase = 'config-options/remove-extra-keys';
    const basePath = nodePath.join('./', sourceRoot, type, 'src');
    const withKeyTpl = nodePath.join(basePath, '1-before.html.in');
    const missingKeyTpl = nodePath.join(basePath, '1-after.html.in');
    const testHtmlFile = nodePath.join(basePath, '1.html');

    beforeEach(() => removeI18nFolder(type));

    afterEach(() => fs.unlinkSync(testHtmlFile));

    interface RemoveKeysOptions {
      baseConfig: Config;
      expected: {
        before: Translation;
        deleted: Translation;
        skipDeletion: Translation;
      };
    }
    function testRemoveExtraKeys({ baseConfig, expected }: RemoveKeysOptions) {
      it('should remove unused keys when remove-extra-keys is true', () => {
        fs.copyFileSync(withKeyTpl, testHtmlFile);
        buildTranslationFiles({ ...baseConfig, removeExtraKeys: false });
        assertTranslation({ type, expected: expected.before, fileFormat });

        fs.copyFileSync(missingKeyTpl, testHtmlFile);
        buildTranslationFiles({ ...baseConfig, removeExtraKeys: true });
        assertTranslation({ type, expected: expected.deleted, fileFormat });
      });

      it('should keep unused keys when remove-extra-keys is false', () => {
        fs.copyFileSync(withKeyTpl, testHtmlFile);
        buildTranslationFiles({ ...baseConfig, removeExtraKeys: false });
        assertTranslation({ type, expected: expected.before, fileFormat });

        fs.copyFileSync(missingKeyTpl, testHtmlFile);
        buildTranslationFiles({ ...baseConfig, removeExtraKeys: false });
        assertTranslation({
          type,
          expected: expected.skipDeletion,
          fileFormat,
        });
      });
    }

    // Run with unflat = true to test the nested JSON structure.
    describe('with unflat = true', () => {
      const expectedBefore = {
        '1': 'missing',
        '2': 'missing',
        group1: { '1': 'missing', '2': 'missing' },
        group2: { '1': 'missing', '2': 'missing' },
      };
      const expectedDeleted = {
        '2': 'missing',
        group1: { '2': 'missing' },
        group3: { '2': 'missing' },
      };
      const expectedNoDeletion = {
        ...expectedBefore,
        group3: { '2': 'missing' },
      };

      const baseConfig = buildConfig({
        type: type,
        config: { unflat: true, fileFormat },
      });
      testRemoveExtraKeys({
        baseConfig,
        expected: {
          before: expectedBefore,
          deleted: expectedDeleted,
          skipDeletion: expectedNoDeletion,
        },
      });
    });

    // Run with unflat = false to test the flattened JSON structure.
    describe('with unflat = false', () => {
      const expectedBefore = {
        '1': 'missing',
        '2': 'missing',
        'group1.1': 'missing',
        'group1.2': 'missing',
        'group2.1': 'missing',
        'group2.2': 'missing',
      };
      const expectedDeleted = {
        '2': 'missing',
        'group1.2': 'missing',
        'group3.2': 'missing',
      };
      const expectedNoDeletion = {
        ...expectedBefore,
        'group3.2': 'missing',
      };

      const baseConfig = buildConfig({
        type,
        config: { unflat: false, fileFormat },
      });
      testRemoveExtraKeys({
        baseConfig,
        expected: {
          before: expectedBefore,
          deleted: expectedDeleted,
          skipDeletion: expectedNoDeletion,
        },
      });
    });

    /**
     * A nested file on disk with `unflat = false` means the extracted keys are
     * flat while the current translation is not. The extra keys cleanup used to
     * read every nested key as extra and wipe the whole file, translations of
     * keys that are still in use included.
     */
    describe.runIf(fileFormat === 'json')(
      'with a nested translation file and unflat = false',
      () => {
        const enPath = nodePath.join(
          sourceRoot,
          type,
          'i18n',
          `en.${fileFormat}`,
        );

        it('should drop only the extra keys and keep the existing translations', () => {
          fs.copyFileSync(missingKeyTpl, testHtmlFile);
          fs.mkdirSync(nodePath.dirname(enPath), { recursive: true });
          fs.writeFileSync(
            enPath,
            JSON.stringify({
              '1': 'translated 1',
              '2': 'translated 2',
              group1: { '2': 'translated group1.2' },
              group2: { '1': 'translated group2.1' },
              group3: { '2': 'translated group3.2' },
            }) + '\n',
          );

          buildTranslationFiles({
            ...buildConfig({ type, config: { unflat: false, fileFormat } }),
            removeExtraKeys: true,
          });

          const translation = getCurrentTranslation({
            path: enPath,
            fileFormat,
          });

          expect(translation).toMatchObject({
            '2': 'translated 2',
            group1: { '2': 'translated group1.2' },
            group3: { '2': 'translated group3.2' },
          });
          // `1` and the whole `group2` are no longer used
          expect(translation).not.toHaveProperty('1');
          expect(translation).not.toHaveProperty('group2');
        });
      },
    );

    /**
     * The POT counterpart of the nested-translation guard above. A POT file is
     * always flat, so the dotted msgids are what a nested JSON file would have
     * been. The extra keys cleanup must still match them against the flat
     * extracted keys instead of wiping the file.
     */
    describe.runIf(fileFormat === 'pot')(
      'with dotted msgids and unflat = false',
      () => {
        const enPath = nodePath.join(
          sourceRoot,
          type,
          'i18n',
          `en.${fileFormat}`,
        );

        it('should drop only the extra keys and keep the existing translations', () => {
          fs.copyFileSync(missingKeyTpl, testHtmlFile);
          const entries: Record<string, string> = {
            '1': 'translated 1',
            '2': 'translated 2',
            'group1.2': 'translated group1.2',
            'group2.1': 'translated group2.1',
            'group3.2': 'translated group3.2',
          };
          fs.mkdirSync(nodePath.dirname(enPath), { recursive: true });
          fs.writeFileSync(
            enPath,
            `msgid ""\nmsgstr ""\n\n${Object.entries(entries)
              .map(
                ([msgid, msgstr]) => `msgid "${msgid}"\nmsgstr "${msgstr}"\n`,
              )
              .join('\n')}`,
          );

          buildTranslationFiles({
            ...buildConfig({ type, config: { unflat: false, fileFormat } }),
            removeExtraKeys: true,
          });

          const translation = getCurrentTranslation({
            path: enPath,
            fileFormat,
          });

          expect(translation).toMatchObject({
            '2': 'translated 2',
            'group1.2': 'translated group1.2',
            'group3.2': 'translated group3.2',
          });
          // `1` and `group2.1` are no longer used
          expect(translation).not.toHaveProperty('1');
          expect(translation).not.toHaveProperty(['group2.1']);
        });
      },
    );
  });
}
