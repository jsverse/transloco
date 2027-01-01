import nodePath from 'node:path';

import {
  assertPartialTranslation as _assertPartialTranslation,
  assertTranslation as _assertTranslation,
  AssertTranslationParams,
  buildConfig as _buildConfig,
  BuildConfigOptions,
  removeI18nFolder as _removeI18nFolder,
} from '../spec-utils';

export const sourceRoot =
  'libs/transloco-cli/src/keys-manager/tests/buildTranslationFiles';

export type TranslationTestCase =
  | 'template-extraction/pipe'
  | 'template-extraction/directive'
  | 'template-extraction/ng-container'
  | 'template-extraction/ng-template'
  | 'template-extraction/out-of-container'
  | 'template-extraction/control-flow'
  | 'template-extraction/boundary'
  | 'template-extraction/let'
  | 'template-extraction/concatenated-keys'
  | 'template-extraction/prefix'
  | 'template-extraction/scope'
  | 'ts-extraction/service'
  | 'ts-extraction/pure-function'
  | 'ts-extraction/marker'
  | 'ts-extraction/marker-mixed-import'
  | 'ts-extraction/signal'
  | 'ts-extraction/inline-template'
  | 'ts-extraction/route-title'
  | 'ts-extraction/route-title-no-provider'
  | 'config-options/unflat'
  | 'config-options/unflat-sort'
  | 'config-options/unflat-problematic-keys'
  | 'config-options/multi-input'
  | 'config-options/scope-mapping'
  | 'config-options/remove-extra-keys'
  | 'comments';

type WithTestCase<T> = T & { type: TranslationTestCase };

export function buildConfig(
  options: WithTestCase<Omit<BuildConfigOptions, 'sourceRoot'>>,
) {
  return _buildConfig({
    ...options,
    sourceRoot: nodePath.join(sourceRoot, options.type),
  });
}

type AssertParams = WithTestCase<Omit<AssertTranslationParams, 'root'>>;

export function assertTranslation({ type, ...params }: AssertParams) {
  _assertTranslation({
    ...params,
    root: nodePath.join(sourceRoot, type),
  });
}

export function assertPartialTranslation({ type, ...params }: AssertParams) {
  _assertPartialTranslation({
    ...params,
    root: nodePath.join(sourceRoot, type),
  });
}

export function removeI18nFolder(type: TranslationTestCase) {
  _removeI18nFolder(nodePath.join(sourceRoot, type));
}
