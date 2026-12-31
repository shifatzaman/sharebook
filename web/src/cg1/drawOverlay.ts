import { PDFDocument, StandardFonts } from 'pdf-lib';
import type { DrawInstruction } from './planOverlay.ts';

/** Writes on top of the blank form. Everything already in it, metadata included, stays as it is. */
export async function drawOverlay(
  blankForm: ArrayBuffer | Uint8Array,
  instructions: DrawInstruction[],
): Promise<Uint8Array<ArrayBuffer>> {
  const form = await PDFDocument.load(blankForm, { updateMetadata: false });
  const font = await form.embedFont(StandardFonts.Helvetica);

  for (const { page: pageIndex, text, x, baseline, fontSize, anchor } of instructions) {
    const page = form.getPage(pageIndex);
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: anchor === 'centre' ? x - textWidth / 2 : x,
      // PDF pages are measured from the bottom, the layout from the top.
      y: page.getHeight() - baseline,
      size: fontSize,
      font,
    });
  }
  return new Uint8Array(await form.save());
}
