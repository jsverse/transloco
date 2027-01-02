import { format, stripVTControlCharacters } from 'node:util';

import debug from 'debug';

import { decoration, isNoColor, style } from '../../utils/style';

import { Spinner, startSpinner } from './spinner';

let spinner: Spinner;

// eslint-disable-next-line @typescript-eslint/no-empty-function -- intentional no-op for production builds
function noop() {}

const isProd = process.env.PRODUCTION;

const defaultLogger = {
  log: (...msg: string[]) => (isProd ? noop : console.log(...msg)),
  warn: (msg: string) =>
    isProd ? noop : console.warn(`${decoration('⚠️  ')}${msg}`),
  success: (msg: string) => (isProd ? noop : spinner.succeed(msg)),
  startSpinner: (msg: string) =>
    isProd ? noop : (spinner = startSpinner(msg)),
};

export function getLogger() {
  return defaultLogger;
}

type DebugNamespaces = 'config' | 'paths' | 'scopes' | 'extraction';

export function devlog(
  namespace: DebugNamespaces,
  tag: string,
  values: Record<string, any>,
) {
  if (!debug.enabled(`tkm:${namespace}`)) return;

  console.log(`\n${style('underline', `${decoration('🐞 ')}DEBUG - ${tag}:`)}`);
  // To prevent from logging the namespace twice, we set an empty namespace and enable it
  const log = debug('');
  log.enabled = true;
  if (isNoColor()) {
    log.log = (first: unknown, ...args: unknown[]) =>
      process.stderr.write(
        `${stripVTControlCharacters(format(first, ...args))}\n`,
      );
  }

  for (const [variable, value] of Object.entries(values)) {
    log(`${variable}: %O`, value);
  }
}
