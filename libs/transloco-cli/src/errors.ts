/**
 * A failure the user can act on. It's reported as its message alone, while
 * anything else is unexpected and gets its stack printed when `DEBUG` is set.
 */
export class CliError extends Error {
  readonly exitCode: number;

  constructor(message: string, exitCode = 1) {
    super(message);
    this.name = 'CliError';
    this.exitCode = exitCode;
  }
}

/** What to print to stderr for the error and the code the process should exit with. */
export function describeError(error: unknown): {
  message: string;
  exitCode: number;
} {
  if (error instanceof CliError) {
    return { message: error.message, exitCode: error.exitCode };
  }

  if (error instanceof Error) {
    return {
      message: (process.env['DEBUG'] && error.stack) || error.message,
      exitCode: 1,
    };
  }

  return { message: String(error), exitCode: 1 };
}

/**
 * Reports a failure the way the commands do: its message alone on stderr, and
 * the process ended with the failure's exit code.
 */
export function exitWithError(error: unknown) {
  const { message, exitCode } = describeError(error);

  // A failing command may leave a spinner or a file watcher behind, either of
  // which keeps the process alive, so it has to be ended explicitly. That
  // waits for the message to be written, as stderr isn't always synchronous.
  process.exitCode = exitCode;
  process.stderr.write(`${message}\n`, () => process.exit(exitCode));
}
