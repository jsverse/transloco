import { describe, it, expect, vi, beforeEach } from 'vitest';

import { compareKeysToFiles } from '../keys-detective/compare-keys-to-files';
import { buildTable } from '../keys-detective/build-table';
import { normalizedGlob } from '../utils/normalize-glob-path';
import { readFile, writeFile } from '../utils/file.utils';
import { getTranslationFilesPath } from '../keys-detective/get-translation-files-path';

vi.mock('../utils/logger', () => ({
  getLogger: () => ({
    log: vi.fn(),
    success: vi.fn(),
    startSpinner: vi.fn(),
  }),
}));

vi.mock('../keys-detective/build-table', () => ({
  buildTable: vi.fn(),
}));

vi.mock('../utils/normalize-glob-path', () => ({
  normalizedGlob: vi.fn(() => []),
}));

vi.mock('../keys-detective/get-translation-files-path', () => ({
  getTranslationFilesPath: vi.fn(() => []),
}));

vi.mock('../utils/file.utils', () => ({
  readFile: vi.fn(() => ({})),
  writeFile: vi.fn(),
}));

describe('compareKeysToFiles', () => {
  const mockBuildTable = vi.mocked(buildTable);
  const mockNormalizedGlob = vi.mocked(normalizedGlob);
  const mockReadFile = vi.mocked(readFile);
  const mockWriteFile = vi.mocked(writeFile);
  const mockGetTranslationFilesPath = vi.mocked(getTranslationFilesPath);

  beforeEach(() => {
    vi.clearAllMocks();
    mockNormalizedGlob.mockReturnValue([]);
    mockGetTranslationFilesPath.mockReturnValue([]);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return {};
      return '{}';
    }) as any);
  });

  it('should call buildTable with empty langs when no translation files', () => {
    compareKeysToFiles({
      scopeToKeys: { __global: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({ langs: [] }),
    );
  });

  it('should skip duplicate scopes via cache', () => {
    mockGetTranslationFilesPath.mockReturnValue([
      '/tmp/i18n/en.json',
      '/tmp/i18n/fr.json',
    ]);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return { key: 'value' };
      return '{"key":"value"}';
    }) as any);
    mockNormalizedGlob.mockReturnValue(['/tmp/i18n/en.json']);

    compareKeysToFiles({
      scopeToKeys: { __global: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    // normalizedGlob called only once for __global scope (second file same scope = cached)
    expect(mockNormalizedGlob).toHaveBeenCalledTimes(1);
  });

  it('should detect missing keys and add them when addMissingKeys is true', () => {
    mockGetTranslationFilesPath.mockReturnValue(['/tmp/i18n/en.json']);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return { existing: 'val' };
      return '{"existing":"val"}';
    }) as any);
    mockNormalizedGlob.mockReturnValue(['/tmp/i18n/en.json']);

    compareKeysToFiles({
      scopeToKeys: { __global: { existing: 'val', newKey: 'new' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    expect(mockWriteFile).toHaveBeenCalled();
    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({
        addMissingKeys: true,
      }),
    );
  });

  it('should exclude comment deletions from extra keys', () => {
    mockGetTranslationFilesPath.mockReturnValue(['/tmp/i18n/en.json']);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return { key: 'value', 'key.comment': 'a comment' };
      return '{}';
    }) as any);
    mockNormalizedGlob.mockReturnValue(['/tmp/i18n/en.json']);

    compareKeysToFiles({
      scopeToKeys: { __global: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({
        diffsPerLang: expect.objectContaining({
          en: expect.objectContaining({
            extra: [],
          }),
        }),
      }),
    );
  });

  it('should namespace missing keys under the scope path (e.g. admin/en) for scoped translation files', () => {
    mockGetTranslationFilesPath.mockReturnValue(['/tmp/i18n/admin/en.json']);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return { key: 'value' };
      return '{"key":"value"}';
    }) as any);
    mockNormalizedGlob.mockReturnValue(['/tmp/i18n/admin/en.json']);

    compareKeysToFiles({
      scopeToKeys: {
        __global: {},
        admin: { key: 'value', newKey: 'new' },
      },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    // Scoped diffs must be keyed as `<scope>/<lang>` (not the global `<lang>`
    // key), and must contain the actual missing key detected for that scope.
    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({
        langs: ['admin/en'],
        diffsPerLang: expect.objectContaining({
          'admin/en': expect.objectContaining({
            missing: [expect.objectContaining({ path: ['newKey'] })],
            extra: [],
          }),
        }),
      }),
    );
  });

  it('should compare the files of a scope to the keys extracted for it when the scope has a path in scopePathMap', () => {
    mockNormalizedGlob.mockImplementation(((pattern: string) =>
      pattern === 'libs/admin/i18n/*.json'
        ? ['libs/admin/i18n/en.json']
        : []) as any);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return { key: 'value' };
      return '{"key":"value"}';
    }) as any);

    compareKeysToFiles({
      scopeToKeys: {
        __global: {},
        admin: { key: 'value', newKey: 'new' },
      },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
      scopePathMap: { admin: 'libs/admin/i18n' },
    });

    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({
        langs: ['admin/en'],
        diffsPerLang: expect.objectContaining({
          'admin/en': expect.objectContaining({
            missing: [expect.objectContaining({ path: ['newKey'] })],
          }),
        }),
      }),
    );
  });

  it(`GIVEN a scope mapped by scopePathMap that also has files in the default translations folder
      WHEN missing keys are added
      THEN only the files of the mapped path are compared and written`, () => {
    mockGetTranslationFilesPath.mockReturnValue(['/tmp/i18n/admin/en.json']);
    mockNormalizedGlob.mockImplementation(((pattern: string) =>
      pattern === 'libs/admin/i18n/*.json'
        ? ['libs/admin/i18n/en.json']
        : ['/tmp/i18n/admin/en.json']) as any);

    compareKeysToFiles({
      scopeToKeys: { __global: {}, admin: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
      scopePathMap: { admin: 'libs/admin/i18n' },
    });

    expect(mockReadFile).toHaveBeenCalledExactlyOnceWith(
      'libs/admin/i18n/en.json',
      { parse: true },
    );
    expect(mockWriteFile).toHaveBeenCalledExactlyOnceWith(
      'libs/admin/i18n/en.json',
      { key: 'value' },
    );
  });

  it('should leave the scoped files alone when no scopePathMap is given', () => {
    compareKeysToFiles({
      scopeToKeys: { __global: {}, admin: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    expect(mockNormalizedGlob).not.toHaveBeenCalled();
  });

  it('should unflatten translation before writing when unflat is true', () => {
    mockGetTranslationFilesPath.mockReturnValue(['/tmp/i18n/en.json']);
    mockReadFile.mockImplementation(((path: string, opts?: any) => {
      if (opts?.parse) return {};
      return '{}';
    }) as any);
    mockNormalizedGlob.mockReturnValue(['/tmp/i18n/en.json']);

    compareKeysToFiles({
      scopeToKeys: { __global: { 'a.b': 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: true,
    });

    expect(mockWriteFile).toHaveBeenCalledWith(
      '/tmp/i18n/en.json',
      expect.objectContaining({ a: { b: 'value' } }),
    );
  });

  it(`GIVEN an en.vendor.json, as scoped-libs writes it for a joined library, next to en.json
      WHEN missing keys are added
      THEN only en.json is a language, the vendor file is neither compared nor written`, () => {
    mockGetTranslationFilesPath.mockReturnValue([
      '/tmp/i18n/en.json',
      '/tmp/i18n/en.vendor.json',
    ]);
    mockNormalizedGlob.mockReturnValue([
      '/tmp/i18n/en.json',
      '/tmp/i18n/en.vendor.json',
    ]);

    compareKeysToFiles({
      scopeToKeys: { __global: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
    });

    expect(mockWriteFile).toHaveBeenCalledExactlyOnceWith('/tmp/i18n/en.json', {
      key: 'value',
    });
    expect(mockBuildTable).toHaveBeenCalledWith(
      expect.objectContaining({ langs: ['en'] }),
    );
  });

  it(`GIVEN a file of a scope mapped by scopePathMap next to a vendor file
      WHEN the keys are compared
      THEN only the language file is read`, () => {
    mockNormalizedGlob.mockReturnValue([
      '/tmp/libs/ui/i18n/es.json',
      '/tmp/libs/ui/i18n/es.vendor.json',
    ]);

    compareKeysToFiles({
      scopeToKeys: { __global: {}, ui: { key: 'value' } },
      translationsPath: '/tmp/i18n',
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
      fileFormat: 'json',
      unflat: false,
      scopePathMap: { ui: '/tmp/libs/ui/i18n' },
    });

    expect(mockReadFile).toHaveBeenCalledExactlyOnceWith(
      '/tmp/libs/ui/i18n/es.json',
      { parse: true },
    );
  });
});
