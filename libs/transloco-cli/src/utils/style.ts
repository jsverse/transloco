import { styleText } from 'node:util';

type Format = Parameters<typeof styleText>[0];

/**
 * Whether `NO_COLOR` is set, to any value including empty, as
 * https://no-color.org defines it. Checked on every call so the value the
 * process was started with is what counts, and so it wins over
 * `FORCE_COLOR`, which Node would otherwise let override it with a warning.
 */
export function isNoColor() {
  return process.env.NO_COLOR !== undefined;
}

// Default emoji presentation, explicit emoji selectors, and the CLI's bare
// key/building decorations. Preserve text symbols such as ©, ®, and ™.
const decorativeEmoji = String.raw`(?:\p{Emoji_Presentation}|[🗝🏗]|\p{Extended_Pictographic}\uFE0F)[\p{Emoji_Modifier}\uFE0F]*(?:\u200D\p{Extended_Pictographic}[\p{Emoji_Modifier}\uFE0F]*)*`;

/** Removes decorative emoji and their adjacent separators without reformatting text. */
export function stripEmoji(text: string) {
  return text.replace(
    new RegExp(
      String.raw`(?<![ \t])([ \t]*)${decorativeEmoji}(?:[ \t]*${decorativeEmoji})*([ \t]*)`,
      'gu',
    ),
    (match, before: string, after: string, offset: number) => {
      const startOfLine =
        offset === 0 || /[\r\n]/.test(text.charAt(offset - 1));
      const end = offset + match.length;
      const endOfLine = end === text.length || /[\r\n]/.test(text.charAt(end));

      // Keep indentation at the start and padding after a trailing emoji.
      if (startOfLine) return before;
      if (endOfLine) return after;

      // Keep one existing separator, including intentional spaces or tabs.
      return before || after;
    },
  );
}

/**
 * Creates a function that styles what a command prints to the stream.
 *
 * Several values are joined with a space, and the style is closed before every
 * line break and opened again after it, so a line of a longer message never
 * leaves its style behind. Whether the stream takes styles at all is decided by
 * `styleText`: not when it's piped, unless `FORCE_COLOR` says otherwise.
 */
function createStyle(stream: NodeJS.WriteStream) {
  return (format: Format, ...values: unknown[]) => {
    const text = values.length === 1 ? String(values[0]) : values.join(' ');

    if (!text) return '';

    if (isNoColor()) return text;

    return text
      .split(/(\r?\n)/)
      .map((part, index) =>
        index % 2 ? part : styleText(format, part, { stream }),
      )
      .join('');
  };
}

/** Styles what a command prints to stdout. */
export const style = createStyle(process.stdout);

/** Styles what a command prints to stderr. */
export const styleError = createStyle(process.stderr);
