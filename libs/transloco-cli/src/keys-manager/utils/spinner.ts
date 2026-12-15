import { styleText } from 'node:util';

import yoctoSpinner from 'yocto-spinner';

export interface Spinner {
  /** Ends the step with a check mark and the text. Works after the spinner stopped as well. */
  succeed(text: string): void;
}

const stream = process.stderr;

/** Whether the terminal can show the check mark, or only its plain stand-in. */
function isUnicodeSupported() {
  const { env } = process;
  const { TERM, TERM_PROGRAM } = env;

  if (process.platform !== 'win32') {
    // The Linux console
    return TERM !== 'linux';
  }

  return (
    Boolean(env['WT_SESSION']) ||
    Boolean(env['TERMINUS_SUBLIME']) ||
    env['ConEmuTask'] === '{cmd::Cmder}' ||
    TERM_PROGRAM === 'Terminus-Sublime' ||
    TERM_PROGRAM === 'vscode' ||
    TERM === 'xterm-256color' ||
    TERM === 'alacritty' ||
    TERM === 'rxvt-unicode' ||
    TERM === 'rxvt-unicode-256color' ||
    env['TERMINAL_EMULATOR'] === 'JetBrains-JediTerm'
  );
}

// Coloured by what stderr takes, as the text is written there: not when it's
// piped to a file, unless `FORCE_COLOR` says otherwise.
const mark = isUnicodeSupported() ? '✔' : '√';
const successSymbol = styleText('green', mark, { stream });

// The braille frames of the default spinner need Unicode, so the plain line spinner stands in
const spinnerStyle = isUnicodeSupported()
  ? undefined
  : { frames: ['-', '\\', '|', '/'], interval: 130 };

function isInteractive() {
  return Boolean(
    stream.isTTY && process.env['TERM'] !== 'dumb' && !('CI' in process.env),
  );
}

// The signals that end a process, the ones `signal-exit` handles. A platform
// that doesn't know one of them has no signal of that name to send.
const signals = ['SIGHUP', 'SIGINT', 'SIGTERM'];

if (process.platform !== 'win32') {
  signals.push(
    'SIGALRM',
    'SIGABRT',
    'SIGVTALRM',
    'SIGXCPU',
    'SIGXFSZ',
    'SIGUSR2',
    'SIGTRAP',
    'SIGSYS',
    'SIGQUIT',
    'SIGIOT',
  );
}

if (process.platform === 'linux') {
  signals.push('SIGIO', 'SIGPOLL', 'SIGPWR', 'SIGSTKFLT');
}

const showCursor = '\u001B[?25h';
/** The spinners that hid the cursor and haven't stopped, so haven't shown it again. */
const hidingCursor = new Set<object>();
let abortListenersInstalled = false;
let exitListener: (() => void) | undefined;
const signalListeners = new Map<string, () => void>();

function uninstallAbortListeners() {
  if (!abortListenersInstalled) return;

  abortListenersInstalled = false;

  if (exitListener) {
    process.off('exit', exitListener);
    exitListener = undefined;
  }

  for (const [signal, listener] of signalListeners) {
    process.off(signal, listener);
  }
  signalListeners.clear();
}

/**
 * A spinner hides the cursor and shows it when it stops. A process that ends
 * before that, by an error, `process.exit` or a signal, would leave the
 * terminal without a cursor. The steps a spinner is shown for keep the process
 * busy without a pause, so a signal is only seen once the step is over: the
 * cursor is shown again and the signal takes its course, so the process ends
 * the way it would have without anyone listening. Listeners are removed once
 * no active spinner remains so they do not interfere with host signal handling.
 */
function installAbortListeners() {
  if (abortListenersInstalled) return;

  abortListenersInstalled = true;

  exitListener = () => {
    if (hidingCursor.size) {
      stream.write(showCursor);
    }
  };
  process.on('exit', exitListener);

  for (const signal of signals) {
    const listener = () => {
      uninstallAbortListeners();
      if (hidingCursor.size) {
        stream.write(showCursor);
        hidingCursor.clear();
      }
      process.kill(process.pid, signal);
    };

    try {
      process.once(signal, listener);
      signalListeners.set(signal, listener);
    } catch {
      // A signal this platform can't listen for
    }
  }
}

/**
 * Shows a step in progress on stderr.
 *
 * A terminal gets an animated spinner. Anything else, a pipe or a CI log, gets
 * a line starting with `- ` when the step begins, and in both cases a line
 * starting with the check mark when it's done.
 */
export function startSpinner(text: string): Spinner {
  let spinner: ReturnType<typeof yoctoSpinner> | undefined;

  if (isInteractive()) {
    installAbortListeners();
    // Its own handling of signals ends with the step, and a signal sent during
    // the step would be lost with it.
    spinner = yoctoSpinner({
      text,
      stream,
      handleSignals: false,
      ...(spinnerStyle && { spinner: spinnerStyle }),
    }).start();
    hidingCursor.add(spinner);
  } else if (text) {
    stream.write(`- ${text}\n`);
  }

  return {
    succeed(text) {
      const line = `${successSymbol} ${text}`;

      if (spinner?.isSpinning) {
        spinner.stop(line);
        hidingCursor.delete(spinner);
        if (hidingCursor.size === 0) {
          uninstallAbortListeners();
        }
      } else {
        stream.write(`${line}\n`);
      }
    },
  };
}
