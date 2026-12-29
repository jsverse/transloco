import fs from 'node:fs';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  assertSupportedNode,
  parseNodeRange,
  satisfiesNodeRange,
} from './node-version';
import { readPackageJson } from './package-info';

const libs = path.resolve(import.meta.dirname, '../..');
const enginesOf = (lib: string) =>
  JSON.parse(fs.readFileSync(path.join(libs, lib, 'package.json'), 'utf-8'))
    .engines.node as string;

describe('node version', () => {
  const range = readPackageJson().engines.node;

  describe('the engines of the packages', () => {
    it(`GIVEN the engines.node range of the CLI
        WHEN it is parsed
        THEN it is written in the grammar the check supports, so editing it can't silently disable the check`, () => {
      expect(() => parseNodeRange(range)).not.toThrow();
      expect(parseNodeRange(range).length).toBeGreaterThan(0);
    });

    it.each([
      'transloco-keys-manager',
      'transloco-validator',
      'transloco-optimize',
      'transloco-scoped-libs',
    ])(
      `GIVEN the legacy package %s
       WHEN its engines.node is read
       THEN it is the range of the CLI whose check its bin runs`,
      (lib) => {
        expect(enginesOf(lib)).toBe(range);
      },
    );
  });

  describe('satisfiesNodeRange', () => {
    it.each([
      ['22.0.0', false],
      ['22.17.9', false],
      ['22.21.9', false],
      ['22.22.0', true],
      ['22.99.3', true],
      ['23.0.0', false],
      ['23.11.1', false],
      ['24.0.0', true],
      ['25.1.0', true],
      ['v22.22.0', true],
    ])(
      `GIVEN Node %s
       WHEN it is checked against the range of the CLI
       THEN it is supported: %s`,
      (version, supported) => {
        expect(satisfiesNodeRange(version, range)).toBe(supported);
      },
    );

    it.each([
      ['^22.18.0', '22.18.0', true],
      ['^22.18.0', '23.0.0', false],
      ['>=24', '23.99.99', false],
      ['>=24', '24.0.0', true],
      ['>=22.18.0', '22.17.0', false],
      ['>=22.18.0', '22.18.0', true],
      ['^20.19.0 || ^22.12.0', '22.12.0', true],
      ['^20.19.0 || ^22.12.0', '21.0.0', false],
    ])(
      `GIVEN the range %s
       WHEN Node %s is checked
       THEN it is supported: %s`,
      (customRange, version, supported) => {
        expect(satisfiesNodeRange(version, customRange)).toBe(supported);
      },
    );
  });

  describe('parseNodeRange', () => {
    it.each([
      '~22.18.0',
      '22.x',
      '>22',
      '^22.18',
      '^0.5.0',
      '22.18.0',
      '*',
      '',
    ])(
      `GIVEN the range "%s", outside of the supported grammar
       WHEN it is parsed
       THEN it throws instead of letting every version through`,
      (unsupported) => {
        expect(() => parseNodeRange(unsupported)).toThrow(/can't be checked/);
        expect(() => parseNodeRange(`^22.18.0 || ${unsupported}`)).toThrow(
          /can't be checked/,
        );
      },
    );
  });

  describe('assertSupportedNode', () => {
    let stderr: ReturnType<typeof vi.spyOn>;
    let exit: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
      exit = vi.spyOn(process, 'exit').mockImplementation((() => {}) as never);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it(`GIVEN a supported Node
        WHEN it is asserted
        THEN nothing is written and the process goes on`, () => {
      assertSupportedNode('24.0.0');

      expect(stderr).not.toHaveBeenCalled();
      expect(exit).not.toHaveBeenCalled();
    });

    it(`GIVEN an unsupported Node
        WHEN it is asserted
        THEN one line is written to stderr and the process exits with code 1`, () => {
      assertSupportedNode('22.0.0');

      expect(stderr).toHaveBeenCalledExactlyOnceWith(
        `transloco needs Node ${range}, and this is Node 22.0.0.\n`,
      );
      expect(exit).toHaveBeenCalledExactlyOnceWith(1);
    });

    it(`GIVEN no version
        WHEN it is asserted
        THEN it checks the Node it runs on`, () => {
      assertSupportedNode();

      expect(exit).toHaveBeenCalledTimes(
        satisfiesNodeRange(process.versions.node, range) ? 0 : 1,
      );
    });
  });
});
