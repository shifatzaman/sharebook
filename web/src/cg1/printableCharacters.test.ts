import { PDFDocument, StandardFonts } from 'pdf-lib';
import { expect, it } from 'vitest';
import { findUnprintableCharacter } from './printableCharacters.ts';

const LAST_BASIC_CODE_POINT = 0xffff;

it('accepts exactly the characters that pdf-lib can draw in Helvetica', async () => {
  const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
  const accepted: number[] = [];
  for (let codePoint = 0; codePoint <= LAST_BASIC_CODE_POINT; codePoint++) {
    if (findUnprintableCharacter(String.fromCodePoint(codePoint)) === undefined) {
      accepted.push(codePoint);
    }
  }
  expect(accepted).toEqual(font.getCharacterSet().toSorted((a, b) => a - b));
});
