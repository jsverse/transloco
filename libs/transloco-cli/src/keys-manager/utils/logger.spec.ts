import { afterEach, describe, expect, it, vi } from 'vitest';

import { getLogger } from './logger';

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
