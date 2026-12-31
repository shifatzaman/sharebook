import { getDocument, OPS, Util, type PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface PlacedText {
  /** Counts from 0. */
  page: number;
  text: string;
  /** Points from the left edge of the page to the start and the middle of the text. */
  left: number;
  centre: number;
  /** Points from the top of the page. */
  baseline: number;
}

/** Every piece of text in the file. pdf.js joins neighbouring characters into one piece. */
export function readText(pdf: Uint8Array): Promise<PlacedText[]> {
  return readPages(pdf, async (page, pageIndex) => {
    const { items } = await page.getTextContent();
    return items.flatMap((item) => {
      if (!('str' in item) || item.str.trim() === '') return [];
      return [
        placeText(page, pageIndex, {
          text: item.str,
          transform: item.transform as Transform,
          width: item.width,
        }),
      ];
    });
  });
}

/**
 * Only what was drawn over the form, one piece for each drawing instruction. The overlay uses a font
 * built into PDF readers, while Revenue's form embeds all of its fonts.
 */
export function readOverlay(pdf: Uint8Array): Promise<PlacedText[]> {
  return readPages(pdf, async (page, pageIndex) => {
    const { fnArray, argsArray } = await page.getOperatorList();
    const pieces: PlacedText[] = [];
    const savedTransforms: Transform[] = [];
    let pageTransform: Transform = [1, 0, 0, 1, 0, 0];
    let textTransform = pageTransform;
    let font = { isEmbedded: true, size: 0 };

    fnArray.forEach((operator, index) => {
      const args = argsArray[index] as unknown[];
      if (operator === OPS.save) savedTransforms.push(pageTransform);
      if (operator === OPS.restore) pageTransform = savedTransforms.pop() ?? pageTransform;
      if (operator === OPS.transform) pageTransform = combine(pageTransform, args as Transform);
      if (operator === OPS.setTextMatrix) textTransform = Array.from(args[0] as Float32Array);
      if (operator === OPS.setFont) {
        const { missingFile } = page.commonObjs.get(args[0] as string) as { missingFile: boolean };
        font = { isEmbedded: !missingFile, size: args[1] as number };
      }
      if (operator === OPS.showText && !font.isEmbedded) {
        const glyphs = args[0] as { unicode: string; width: number }[];
        const widthPerThousand = glyphs.reduce((sum, glyph) => sum + glyph.width, 0);
        pieces.push(
          placeText(page, pageIndex, {
            text: glyphs.map((glyph) => glyph.unicode).join(''),
            transform: combine(pageTransform, textTransform),
            width: (widthPerThousand * font.size) / 1000,
          }),
        );
      }
    });
    return pieces;
  });
}

type Transform = number[];

const combine = (outer: Transform, inner: Transform) => Util.transform(outer, inner) as Transform;

function placeText(
  page: PDFPageProxy,
  pageIndex: number,
  piece: { text: string; transform: Transform; width: number },
): PlacedText {
  const [left, fromBottom] = piece.transform.slice(4) as [number, number];
  return {
    page: pageIndex,
    text: piece.text,
    left,
    centre: left + piece.width / 2,
    baseline: page.getViewport({ scale: 1 }).height - fromBottom,
  };
}

async function readPages(
  pdf: Uint8Array,
  readPage: (page: PDFPageProxy, pageIndex: number) => Promise<PlacedText[]>,
): Promise<PlacedText[]> {
  // pdf.js empties the array it is given, so it gets a copy.
  const loading = getDocument({ data: new Uint8Array(pdf), verbosity: 0 });
  const document = await loading.promise;
  const pages: PlacedText[][] = [];
  for (let pageIndex = 0; pageIndex < document.numPages; pageIndex++) {
    pages.push(await readPage(await document.getPage(pageIndex + 1), pageIndex));
  }
  await loading.destroy();
  return pages.flat();
}
