import { runValidate } from '../commands/validate';
import { exitWithError } from '../errors';

/**
 * What the legacy `transloco-validator` bin runs: the check of
 * `transloco validate`, which names every invalid file on a line of its own,
 * and the same exit with code 1 when there is one, with no stack trace.
 * The default export of this entry point is the programmatic validator,
 * which throws.
 */
export function runValidatorBin(translationFilePaths: string[]) {
  try {
    runValidate(translationFilePaths);
  } catch (error) {
    exitWithError(error);
  }
}
