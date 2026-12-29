import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { buildTable } from '../keys-detective/build-table';
import { mapDiffToKeys } from '../keys-detective/map-diff-to-keys';
import { getLogger } from '../utils/logger';

vi.mock('../utils/logger', () => {
  const mockLogger = {
    log: vi.fn(),
    success: vi.fn(),
    startSpinner: vi.fn(),
  };
  return { getLogger: () => mockLogger };
});

vi.mock('../keys-detective/map-diff-to-keys', () => ({
  mapDiffToKeys: vi.fn((diffs: any[]) =>
    diffs.map((d: any) => d.path?.join('.')).join(', '),
  ),
}));

describe('buildTable', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);
    process.exitCode = undefined;
    vi.mocked(getLogger().log).mockClear();
    vi.mocked(getLogger().success).mockClear();
  });

  it('should log no missing keys when langs is empty', () => {
    const logger = getLogger();

    buildTable({
      langs: [],
      diffsPerLang: {},
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
    });

    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('No missing keys were found'),
    );
  });

  it('should display "--" for missing column when no missing keys', () => {
    const logger = getLogger();

    buildTable({
      langs: ['en'],
      diffsPerLang: {
        en: {
          missing: [],
          extra: [{ kind: 'D', path: ['unused.key'], lhs: 'val' }],
        },
      },
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
    });

    expect(process.exit).not.toHaveBeenCalled();
    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('--'));
  });

  it('should display "--" for extra column when no extra keys', () => {
    const logger = getLogger();

    buildTable({
      langs: ['en'],
      diffsPerLang: {
        en: {
          missing: [{ kind: 'N', path: ['new.key'], rhs: 'val' }],
          extra: [],
        },
      },
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
    });

    expect(process.exit).not.toHaveBeenCalled();
    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('--'));
  });

  afterEach(() => {
    process.exitCode = undefined;
  });

  it('should set the exit code to 1 when missing keys exist and addMissingKeys is false', () => {
    buildTable({
      langs: ['en'],
      diffsPerLang: {
        en: {
          missing: [{ kind: 'N', path: ['key'], rhs: 'val' }],
          extra: [],
        },
      },
      addMissingKeys: false,
      emitErrorOnExtraKeys: false,
    });

    expect(process.exitCode).toBe(1);
    expect(process.exit).not.toHaveBeenCalled();
  });

  it('should log success when missing keys exist and addMissingKeys is true', () => {
    const logger = getLogger();
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as any);

    buildTable({
      langs: ['en'],
      diffsPerLang: {
        en: {
          missing: [{ kind: 'N', path: ['key'], rhs: 'val' }],
          extra: [],
        },
      },
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
    });

    expect(logger.success).toHaveBeenCalledWith(
      expect.stringContaining('Added all missing keys'),
    );
    expect(exitSpy).not.toHaveBeenCalled();
    exitSpy.mockRestore();
  });

  it('should set the exit code to 2 when extra keys exist and emitErrorOnExtraKeys is true', () => {
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as any);

    buildTable({
      langs: ['en'],
      diffsPerLang: {
        en: {
          missing: [],
          extra: [{ kind: 'D', path: ['old.key'], lhs: 'val' }],
        },
      },
      addMissingKeys: false,
      emitErrorOnExtraKeys: true,
    });

    expect(process.exitCode).toBe(2);
    expect(exitSpy).not.toHaveBeenCalled();
    exitSpy.mockRestore();
  });

  it('should skip langs with no missing and no extra keys', () => {
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as any);

    buildTable({
      langs: ['en', 'fr'],
      diffsPerLang: {
        en: { missing: [], extra: [] },
        fr: {
          missing: [{ kind: 'N', path: ['key'], rhs: 'val' }],
          extra: [],
        },
      },
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
    });

    expect(exitSpy).not.toHaveBeenCalled();
    exitSpy.mockRestore();
  });

  it('should render a language with 150 missing keys without hanging', async () => {
    // Given
    const { mapDiffToKeys: actualMapDiffToKeys } = await vi.importActual<
      typeof import('../keys-detective/map-diff-to-keys')
    >('../keys-detective/map-diff-to-keys');
    vi.mocked(mapDiffToKeys).mockImplementationOnce(actualMapDiffToKeys);
    const missing = Array.from({ length: 150 }, (_, i) => ({
      kind: 'N' as const,
      path: [`feature.some.deeply.nested.key_${i}`],
      rhs: 'val',
    }));

    // When
    const start = performance.now();
    buildTable({
      langs: ['en'],
      diffsPerLang: { en: { missing, extra: [] } },
      addMissingKeys: true,
      emitErrorOnExtraKeys: false,
    });
    const duration = performance.now() - start;

    // Then
    // cli-table3 > 0.6.1 lays out one tall cell super-linearly: tens of
    // seconds at this size, minutes beyond (jsverse/transloco-keys-manager#255)
    expect(duration).toBeLessThan(1000);
    expect(getLogger().log).toHaveBeenCalledWith(
      expect.stringContaining("'feature.some.deeply.nested.key_149'"),
    );
  });
});
