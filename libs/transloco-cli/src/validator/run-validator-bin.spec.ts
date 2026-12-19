import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runValidatorBin } from './run-validator-bin';
import validator from './transloco-validator';

describe('runValidatorBin', () => {
  const originalExitCode = process.exitCode;
  let dir: string;
  let written: string[];
  let exit: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-validator-bin-'));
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
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = originalExitCode;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function write(name: string, content: string) {
    const filePath = path.join(dir, name);
    fs.writeFileSync(filePath, content, 'utf-8');

    return filePath;
  }

  it(`GIVEN valid translation files
      WHEN the bin validates them
      THEN nothing is written and the process is left to end with code 0`, () => {
    const files = [write('en.json', '{"a": "Use {"}'), write('es.json', '{}')];

    runValidatorBin(files);

    expect(written).toEqual([]);
    expect(exit).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(originalExitCode);
  });

  it(`GIVEN a file with invalid JSON
      WHEN the bin validates it
      THEN one line names the file and the problem, with no stack trace, and the exit code is 1`, () => {
    const file = write('en.json', '{"hello": }');

    runValidatorBin([file]);

    expect(written).toHaveLength(1);
    expect(written[0]).toMatch(/^.+ \(.+en\.json\)\n$/);
    expect(written[0].trimEnd().split('\n')).toHaveLength(1);
    expect(written[0]).toContain(file);
    expect(written[0]).not.toMatch(/\n\s+at /);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
    expect(process.exitCode).toBe(1);
  });

  it(`GIVEN a file with duplicate keys
      WHEN the bin validates it
      THEN one line names the keys and the file, and the exit code is 1`, () => {
    const file = write('en.json', '{"a": "1", "a": "2"}');

    runValidatorBin([file]);

    expect(written).toEqual([`Found duplicate keys: a (${file})\n`]);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it(`GIVEN a valid file between an invalid one and one with duplicate keys
      WHEN the bin validates them
      THEN one line is written per bad file, in the order given, and the valid file isn't named`, () => {
    const invalid = write('a.json', '{"a": ');
    const valid = write('b.json', '{"b": "1"}');
    const duplicated = write('c.json', '{"c": 1, "c": 2}');

    runValidatorBin([invalid, valid, duplicated]);

    const [report] = written;
    const lines = report.trimEnd().split('\n');

    expect(written).toHaveLength(1);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(invalid);
    expect(lines[1]).toBe(`Found duplicate keys: c (${duplicated})`);
    expect(report).not.toContain(valid);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it(`GIVEN a path that does not exist
      WHEN the bin validates it
      THEN the line says so and names the path`, () => {
    const missing = path.join(dir, 'missing.json');

    runValidatorBin([missing]);

    expect(written).toEqual([`The path does not exist (${missing})\n`]);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it(`GIVEN a malformed file
      WHEN the programmatic validator is called with it
      THEN it still throws, as it does for callers from code`, () => {
    const file = write('en.json', '{"hello": }');

    expect(() => validator([file])).toThrow(SyntaxError);
  });
});
