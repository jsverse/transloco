import { format, stripVTControlCharacters } from 'node:util';

import debug from 'debug';

import { isNoColor, stripEmoji, style } from '../../utils/style';

import { Spinner, startSpinner } from './spinner';

let spinner: Spinner;

// eslint-disable-next-line @typescript-eslint/no-empty-function -- intentional no-op for production builds
function noop() {}

const isProd = process.env.PRODUCTION;

// With `NO_COLOR` set the output is meant for a console that cannot show
// colours or emoji, so emoji are dropped along with the colours `style`
// already leaves out.
function plain(msg: string) {
  return isNoColor() ? stripEmoji(msg) : msg;
}

const defaultLogger = {
  log: (...msg: string[]) => (isProd ? noop : console.log(...msg.map(plain))),
  // Tables contain user-supplied translation keys, not decorative emoji.
  logRaw: (msg: string) => (isProd ? noop : console.log(msg)),
  warn: (msg: string) => (isProd ? noop : console.warn(plain(`⚠️  ${msg}`))),
  success: (msg: string) => (isProd ? noop : spinner.succeed(plain(msg))),
  startSpinner: (msg: string) =>
    isProd ? noop : (spinner = startSpinner(plain(msg))),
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

  console.log(plain(`\n${style('underline', `🐞 DEBUG - ${tag}:`)}`));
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
