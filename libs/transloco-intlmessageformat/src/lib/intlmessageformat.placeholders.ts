import {
  isLiteralElement,
  isPluralElement,
  isSelectElement,
  isTagElement,
  MessageFormatElement,
  TYPE,
} from '@formatjs/icu-messageformat-parser';

// Private use characters, which carry no meaning in the ICU syntax.
const MARKER_START = '\uE000';
const MARKER_END = '\uE001';
const TAG_GUARD = '\uE002';

export function placeholderMarker(index: number) {
  return `${MARKER_START}${index}${MARKER_END}`;
}

export function placeholderName(index: number | string) {
  return `__transloco_${index}`;
}

/**
 * The parser starts a quoted literal at an apostrophe followed by `<` or `>`
 * even when it ignores tags, which swallows the rest of `l'<b>{name}</b>`.
 * Separating the two keeps the apostrophe as text.
 */
export function guardTagApostrophes(message: string) {
  return message.replace(/'(?=[<>])/g, `'${TAG_GUARD}`);
}

export function hasMarker(message: string) {
  return message.includes(MARKER_START) || message.includes(TAG_GUARD);
}

export function resolvePlaceholderMarkers(
  elements: MessageFormatElement[],
): MessageFormatElement[] {
  return elements.flatMap((element): MessageFormatElement[] => {
    if (isLiteralElement(element)) {
      return splitLiteral(element.value);
    }

    if (isSelectElement(element) || isPluralElement(element)) {
      const options = Object.fromEntries(
        Object.entries(element.options).map(([name, option]) => [
          name,
          { ...option, value: resolvePlaceholderMarkers(option.value) },
        ]),
      );

      return [{ ...element, options }];
    }

    if (isTagElement(element)) {
      return [
        { ...element, children: resolvePlaceholderMarkers(element.children) },
      ];
    }

    return [element];
  });
}

function splitLiteral(text: string): MessageFormatElement[] {
  return text
    .replaceAll(TAG_GUARD, '')
    .split(/\uE000(\d+)\uE001/)
    .map((part, index): MessageFormatElement => {
      return index % 2
        ? { type: TYPE.argument, value: placeholderName(part) }
        : { type: TYPE.literal, value: part };
    })
    .filter((element) => !isLiteralElement(element) || element.value);
}
