import { exitWithError } from './errors';
import { createProgram } from './program';

/** Runs the program with the arguments of the process, reporting a failure the way the commands do. */
export function main() {
  return createProgram().parseAsync(process.argv).catch(exitWithError);
}
