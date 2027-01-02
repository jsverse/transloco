import { afterEach, describe, expect, it, vi } from 'vitest';
import debug from 'debug';

import { decoration } from '../../utils/style';
import { buildTable } from '../keys-detective/build-table';

import { checkForProblematicUnflatKeys } from './keys.utils';
import { devlog, getLogger } from './logger';

describe('keys-manager logger', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(['1', ''])(
    `GIVEN NO_COLOR is %j
      WHEN CLI decorations and arbitrary user text are logged
      THEN only CLI decorations are omitted`,
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      getLogger().log(
        `\n${decoration('🎉 ')}No missing keys${decoration(' 🎉')}\n`,
      );
      getLogger().warn('Something went wrong: brand.🎉 ©™®  key');

      expect(log).toHaveBeenCalledWith('\nNo missing keys\n');
      expect(warn).toHaveBeenCalledWith(
        'Something went wrong: brand.🎉 ©™®  key',
      );
    },
  );

  it.each(['1', ''])(
    `GIVEN NO_COLOR is %j and FORCE_COLOR is set
      WHEN a spinner step succeeds
      THEN both messages are uncoloured`,
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      vi.stubEnv('FORCE_COLOR', '1');
      const stderr = vi
        .spyOn(process.stderr, 'write')
        .mockImplementation(() => true);

      getLogger().startSpinner(`Extracting${decoration(' 🗝')}`);
      getLogger().success(`${decoration('🎉 ')}Done`);

      expect(stderr).toHaveBeenNthCalledWith(1, '- Extracting\n');
      expect(stderr).toHaveBeenNthCalledWith(
        2,
        expect.stringMatching(/^[✔√] Done\n$/),
      );
    },
  );

  it.each(['1', ''])(
    `GIVEN NO_COLOR is %j and debug colors are enabled
      WHEN debug values are logged
      THEN the values contain no ANSI escapes`,
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      const inspectOpts = debug.inspectOpts;
      if (!inspectOpts) throw new Error('Expected Node debug inspect options');
      const colorOption = Object.getOwnPropertyDescriptor(
        inspectOpts,
        'colors',
      );
      const namespaces = debug.disable();
      debug.enable('tkm:*');
      const stderr = vi
        .spyOn(process.stderr, 'write')
        .mockImplementation(() => true);
      vi.spyOn(console, 'log').mockImplementation(() => {});

      try {
        inspectOpts.colors = true;
        devlog('config', 'config', { value: { count: 1 } });
        expect(stderr).toHaveBeenCalledOnce();
        expect(stderr.mock.calls[0][0]).toContain('value: { count: 1 }');
        expect(stderr.mock.calls[0][0]).not.toContain('\u001b');
      } finally {
        if (colorOption) {
          Object.defineProperty(inspectOpts, 'colors', colorOption);
        } else {
          delete inspectOpts.colors;
        }
        debug.enable(namespaces);
      }
    },
  );

  it.each(['1', '', undefined])(
    'keeps paths, keys, and tables untouched with NO_COLOR=%j',
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const path = '/tmp/project-🎉/i18n/en  ©™®.json';
      const table = '| brand.Acme™ | status.🎉 | offer ©2027   |';

      getLogger().log(path, table);

      expect(log).toHaveBeenCalledExactlyOnceWith(path, table);
    },
  );

  it.each(['1', ''])(
    'preserves real warning keys and detective report data with NO_COLOR=%j',
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

      checkForProblematicUnflatKeys({
        'brand.🎉': 'parent',
        'brand.🎉.child  ©™®': 'child',
      });
      const warning = log.mock.calls[0][0];
      expect(warning).toContain('"brand.🎉"');
      expect(warning).toContain('"brand.🎉.child  ©™®"');
      expect(warning).not.toContain('⚠️');

      getLogger().startSpinner('Checking');
      buildTable({
        langs: ['en'],
        diffsPerLang: {
          en: {
            missing: [{ kind: 'N', path: ['brand.🎉'], rhs: 'value' }],
            extra: [],
          },
        },
        addMissingKeys: true,
        emitErrorOnExtraKeys: false,
      });
      expect(log).toHaveBeenCalledWith(expect.stringContaining("'brand.🎉'"));
    },
  );

  it(`GIVEN NO_COLOR is not set
      WHEN a message with emoji is logged
      THEN it is printed as it is`, () => {
    vi.stubEnv('NO_COLOR', undefined);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    getLogger().log('\n🎉 No missing keys 🎉\n');
    getLogger().warn('Something went wrong');

    expect(log).toHaveBeenCalledWith('\n🎉 No missing keys 🎉\n');
    expect(warn).toHaveBeenCalledWith('⚠️  Something went wrong');
  });
});
