/** Windows-1252, the character set of the Helvetica font that every PDF reader has built in. */
const UNPRINTABLE_CHARACTER = /[^\u0020-\u007E\u00A0-\u00FF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u;

export function findUnprintableCharacter(text: string): string | undefined {
  return UNPRINTABLE_CHARACTER.exec(text)?.[0];
}
