import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The bin with the CLI's validator as it is, run on real files. */
describe('transloco-validator bin on files', () => {
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;
  const originalNoDeprecation = process.noDeprecation;
  let dir: string;
  let written: string[];
  let exit: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-validator-files-'));
    written = [];
    exit = vi.spyOn(process, 'exit').mockImplementation((() => {}) as never);
    vi.spyOn(process.stderr, 'write').mockImplementation(((
      chunk: string,
      done?: () => void,
    ) => {
      written.push(chunk);
      done?.();

      return true;
    }) as never);
    process.noDeprecation = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
    process.noDeprecation = originalNoDeprecation;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  async function runBin(...files: string[]) {
    process.argv = ['node', 'transloco-validator', ...files];
    vi.resetModules();
    await import('./index.js');
  }

  function write(name: string, content: string) {
    const filePath = path.join(dir, name);
    fs.writeFileSync(filePath, content, 'utf-8');

    return filePath;
  }

  it(`GIVEN valid files
      WHEN the bin runs
      THEN only the deprecation notice is written and it doesn't exit with a code`, async () => {
    await runBin(write('en.json', '{"a": "1"}'));

    expect(written).toHaveLength(1);
    expect(written[0]).toContain('will be deprecated in Transloco v10');
    expect(exit).not.toHaveBeenCalled();
  });

  it(`GIVEN a file with invalid JSON and one with duplicate keys
      WHEN the bin runs
      THEN after the notice, one line per file names it and the problem, and it exits with code 1`, async () => {
    const invalid = write('en.json', '{"a": }');
    const duplicated = write('es.json', '{"a": 1, "a": 2}');

    await runBin(invalid, duplicated);

    expect(written).toHaveLength(2);
    expect(written[0]).toContain('will be deprecated in Transloco v10');

    const lines = written[1].trimEnd().split('\n');

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(`(${invalid})`);
    expect(lines[1]).toBe(`Found duplicate keys: a (${duplicated})`);
    expect(written.join('')).not.toMatch(/\n\s+at /);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });
});
