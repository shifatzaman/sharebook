import { beforeAll, describe, expect, it } from 'vitest';
import { BLANK_FORM_2025, LAYOUT_2025 } from '../../test/form2025.ts';
import { readText, type PlacedText } from '../../test/readPdf.ts';
import type { BoxRow } from './formLayout.ts';

const { self, spouse, household, taxReferenceNumber, eircode } = LAYOUT_2025;

const PERSON_LABELS: Record<keyof typeof self, string> = {
  line10: 'Chargeable gains in the year',
  line11: 'Losses in the year',
  line14: 'Chargeable Gain(s) net of',
  line17: 'Amount of unused Loss(es) from prior',
  line18: 'Personal Exemption',
  line19: 'Net Chargeable Gain',
  line21: 'Current Year Loss(es) for carry',
  line22: 'Unused Loss(es) from prior',
  line23: 'Total Unused Loss(es)',
  line24a: '(a) Enter amount of net gain to be charged at',
  line25a: '(a) Enter amount of net gain to be charged at',
};
const HOUSEHOLD_LABELS: Record<keyof typeof household, string> = {
  quotedShares: '(a) Shares / Securities - Quoted',
  totalConsideration: 'Total Consideration',
  line28a: 'Amount of chargeable gains arising',
  line28b: 'Amount of tax chargeable for',
  line28e: 'Amount of tax payable for',
  line28f: 'Amount of surcharge due under S. 1084 because of late',
  line28h: 'Amount of tax paid directly',
  balancePayable: 'Balance of tax payable',
  balanceOverpaid: 'Balance of tax overpaid',
};
const LABELLED_ROWS = [
  ...labelRows('self', self, PERSON_LABELS),
  ...labelRows('spouse', spouse, PERSON_LABELS),
  ...labelRows('household', household, HOUSEHOLD_LABELS),
];

function labelRows<Key extends string>(
  group: string,
  rows: Record<Key, BoxRow>,
  labels: Record<Key, string>,
): [name: string, row: BoxRow, label: string][] {
  return (Object.keys(labels) as Key[]).map((key) => [`${group} ${key}`, rows[key], labels[key]]);
}

let printed: PlacedText[];

beforeAll(async () => {
  printed = await readText(BLANK_FORM_2025);
});

describe('amount rows', () => {
  it.each(LABELLED_ROWS)('%s is level with its printed label', (_name, row, label) => {
    const [, y] = row.centres[0]!;
    const levelLabels = printed.filter(
      (piece) =>
        piece.page === row.page &&
        piece.text.startsWith(label) &&
        Math.abs(piece.baseline - y) < 10,
    );
    expect(levelLabels).toHaveLength(1);
  });

  it.each(LABELLED_ROWS)('%s ends at the cents that Revenue printed', (_name, row) => {
    const [x, y] = row.centres.at(-1)!;
    const centsBesideRow = printed.filter(
      (piece) =>
        piece.page === row.page &&
        piece.text === '00' &&
        Math.abs(piece.baseline - y - 3.5) < 1 &&
        piece.centre - x > 12 &&
        piece.centre - x < 17,
    );
    expect(centsBesideRow).toHaveLength(1);
  });

  it('has the spouse column to the right of the self column', () => {
    for (const line of Object.keys(self) as (keyof typeof self)[]) {
      expect(spouse[line].centres[0]![0]).toBeGreaterThan(self[line].centres.at(-1)![0]);
    }
  });
});

it.each([
  ...LABELLED_ROWS.map(([name, row]): [string, BoxRow] => [name, row]),
  ...taxReferenceNumber.map((row): [string, BoxRow] => [`PPSN on page ${row.page + 1}`, row]),
  ['Eircode', eircode] as [string, BoxRow],
])('%s has its boxes in one line and evenly spread', (_name, { centres }) => {
  centres.slice(1).forEach(([x, y], index) => {
    const [previousX, previousY] = centres[index]!;
    expect(y).toBe(previousY);
    expect(x - previousX).toBeGreaterThan(10);
    expect(x - previousX).toBeLessThan(23);
  });
});

/** These have no printed text beside them to compare with, so they are pinned as checked by eye. */
describe('positions checked by eye on the 2025 form', () => {
  it('has the PPSN and Eircode boxes in place', () => {
    expect(taxReferenceNumber.map((row) => [row.page, ...row.centres[0]!])).toEqual([
      [0, 324.2, 71.2],
      [1, 177.9, 22.9],
      [2, 173.8, 24.5],
      [3, 175.8, 25.3],
      [4, 174.7, 25.4],
      [5, 176, 26.7],
      [6, 176, 26.4],
    ]);
    expect(eircode).toMatchObject({ page: 0, centres: { 0: [459.4, 666.5], 6: [569.2, 666.5] } });
  });

  it('has the text blocks in place', () => {
    const { nameAndAddress, returnAddress, mainResidence, capacityOfSignatory } = LAYOUT_2025;
    expect(nameAndAddress).toEqual({
      page: 0,
      x: 28,
      baselines: [114, 127, 140, 153, 166, 179],
    });
    expect(returnAddress).toMatchObject({ page: 0, x: 28, baselines: [211, 224, 237, 250, 263] });
    expect(mainResidence).toEqual({ page: 0, x: 176, baselines: [613, 631, 650, 669] });
    expect(capacityOfSignatory).toEqual([
      { page: 0, x: 118, baselines: [588] },
      { page: 6, x: 118, baselines: [190] },
    ]);
  });
});
