import { afterEach, describe, expect, it, vi } from 'vitest';

import debug from 'debug';

import { devlog, getLogger } from './logger';

describe('keys-manager logger', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(['1', ''])(
    `GIVEN NO_COLOR is %j
      WHEN a message with emoji is logged
      THEN the emoji are dropped`,
    (value) => {
      vi.stubEnv('NO_COLOR', value);
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      getLogger().log('\n🎉 No missing keys 🎉\n');
      getLogger().warn('Something went wrong');

      expect(log).toHaveBeenCalledWith('\nNo missing keys\n');
      expect(warn).toHaveBeenCalledWith('Something went wrong');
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

      getLogger().startSpinner('Extracting 🗝');
      getLogger().success('🎉 Done');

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
      const namespaces = debug.disable();
      debug.enable('tkm:*');
      const stderr = vi
        .spyOn(process.stderr, 'write')
        .mockImplementation(() => true);
      vi.spyOn(console, 'log').mockImplementation(() => {});

      try {
        devlog('config', 'config', { value: { count: 1 } });
        expect(stderr).toHaveBeenCalledOnce();
        expect(stderr.mock.calls[0][0]).toContain('value: { count: 1 }');
        expect(stderr.mock.calls[0][0]).not.toContain('\u001b');
      } finally {
        debug.enable(namespaces);
      }
    },
  );

  it(`GIVEN NO_COLOR and a table of translation keys
      WHEN raw text is logged
      THEN all keys and their layout are intact`, () => {
    vi.stubEnv('NO_COLOR', '1');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const table = '| brand.Acme™ | status.🎉 | offer ©2027   |';

    getLogger().logRaw(table);

    expect(log).toHaveBeenCalledExactlyOnceWith(table);
  });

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
