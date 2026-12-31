import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { BLANK_FORM_2025, LAYOUT_2025 } from '../../test/form2025.ts';
import { readOverlay, readText, type PlacedText } from '../../test/readPdf.ts';
import { drawOverlay } from './drawOverlay.ts';
import type { BoxRow } from './formLayout.ts';
import type { FilerDetails, FormLines } from './formLines.ts';
import { planOverlay } from './planOverlay.ts';
import { SAMPLE_FILER, SAMPLE_LINES } from './sample.ts';

/** SHA-1 of the form as downloaded from Revenue. */
const REVENUE_FORM_SHA1 = '4701616d8223da05b5f9d089ac62eff7d0b5a647';
const TOLERANCE_POINTS = 0.1;
const { self, spouse, household, taxReferenceNumber, eircode } = LAYOUT_2025;

async function fillForm(lines: FormLines, details: FilerDetails): Promise<Uint8Array> {
  const overlay = planOverlay(LAYOUT_2025, lines, details);
  if (!overlay.ok) throw new Error(JSON.stringify(overlay.problem));
  return drawOverlay(BLANK_FORM_2025, overlay.value);
}

const isNear = (a: number, b: number) => Math.abs(a - b) <= TOLERANCE_POINTS;

/** The characters found at the box centres, with a dot for each empty box. */
function readBoxes(overlay: PlacedText[], row: BoxRow): string {
  return row.centres
    .map(([x, y]) => {
      const found = overlay.filter(
        (piece) =>
          piece.page === row.page && isNear(piece.centre, x) && isNear(piece.baseline, y + 3.5),
      );
      return found.map((piece) => piece.text).join('') || '.';
    })
    .join('');
}

const readRows = (overlay: PlacedText[], rows: Record<string, BoxRow>) =>
  Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, readBoxes(overlay, row)]));

describe('the blank form', () => {
  it('is the unaltered file from Revenue, so it holds no personal data', () => {
    expect(createHash('sha1').update(BLANK_FORM_2025).digest('hex')).toBe(REVENUE_FORM_SHA1);
  });
});

describe('the sample, filed on time', () => {
  let filledForm: Uint8Array;
  let overlay: PlacedText[];

  beforeAll(async () => {
    filledForm = await fillForm(SAMPLE_LINES, SAMPLE_FILER);
    overlay = await readOverlay(filledForm);
  });

  it('shows the figures of docs/TEST_VECTORS.md in the right boxes', () => {
    expect(readRows(overlay, self)).toEqual({
      line10: '.....3417',
      line11: '........1',
      line14: '....3416',
      line17: '........',
      line18: '1270',
      line19: '....2146',
      line21: '........',
      line22: '........',
      line23: '........',
      line24a: '....2146',
      line25a: '........',
    });
    expect(readRows(overlay, spouse)).toEqual({
      line10: '.......55',
      line11: '........1',
      line14: '......54',
      line17: '........',
      line18: '..54',
      line19: '.......0',
      line21: '........',
      line22: '........',
      line23: '........',
      line24a: '.......0',
      line25a: '........',
    });
    expect(readRows(overlay, household)).toEqual({
      quotedShares: '.....7917',
      totalConsideration: '.....7917',
      line28a: '.....2146',
      line28b: '......708',
      line28e: '......708',
      line28f: '.........',
      line28h: '......708',
      balancePayable: '........0',
      balanceOverpaid: '.........',
    });
  });

  it('shows the invented filer', () => {
    expect(readBoxes(overlay, eircode)).toBe('A00A000');
    for (const row of taxReferenceNumber) expect(readBoxes(overlay, row)).toBe('0000000W.');
    expect(overlay.filter((piece) => piece.text.length > 1).map((piece) => piece.text)).toEqual([
      'Sample Person',
      '1 Sráid an tSampla',
      'Baile Samplach',
      'Contae Shamplach',
      'A00 A000',
      'Freepost',
      'Revenue Commissioners',
      'Government Offices, Kilrush Road',
      'Clonroad Beg, Ennis',
      'Co. Clare, V95 AY95',
      '1 Sráid an tSampla',
      'Baile Samplach',
      'Contae Shamplach',
      'Taxpayer',
      'Taxpayer',
    ]);
  });

  it('writes nothing on page 6 but the PPSN and Line 28, so boxes (d) and (e) stay blank', () => {
    const PAGE_6 = 5;
    const firstLine28Row = household.line28a.centres[0]![1];
    const aboveLine28 = overlay.filter(
      (piece) => piece.page === PAGE_6 && piece.baseline < firstLine28Row,
    );
    expect(aboveLine28.map((piece) => piece.text).join('')).toBe(SAMPLE_FILER.ppsn);
  });

  it('keeps everything that Revenue printed', async () => {
    const printed = (await readText(BLANK_FORM_2025)).map((piece) => piece.text);
    const filled = (await readText(filledForm)).map((piece) => piece.text);
    expect(filled).toEqual(expect.arrayContaining(printed));
  });
});

describe('the same household filing on 2026-12-30', () => {
  it('shows the surcharge apart from the tax, and as the balance', async () => {
    const overlay = await readOverlay(
      await fillForm({ ...SAMPLE_LINES, line28f: 35n }, SAMPLE_FILER),
    );
    expect(readRows(overlay, household)).toMatchObject({
      line28e: '......708',
      line28f: '.......35',
      line28h: '......708',
      balancePayable: '.......35',
      balanceOverpaid: '.........',
    });
  });
});

it('prints Irish accents', async () => {
  const name = 'Áine Ní Éigeartaigh Ó Súilleabháin ÍÚ áéíóú';
  const overlay = await readOverlay(await fillForm(SAMPLE_LINES, { ...SAMPLE_FILER, name }));
  expect(overlay.map((piece) => piece.text)).toContain(name);
});
