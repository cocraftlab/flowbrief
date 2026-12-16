/** Matches a step or requirement id: starts with a letter, then letters, digits, "-" or "_". */
const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** Returns true when `value` can be used as an id in a .flow file. */
export function isValidId(value: string): boolean {
  return ID_PATTERN.test(value);
}
