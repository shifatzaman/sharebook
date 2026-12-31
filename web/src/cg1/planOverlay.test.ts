import { describe, expect, it } from 'vitest';
import { LAYOUT_2025 } from '../../test/form2025.ts';
import type { FilerDetails, FormLines } from './formLines.ts';
import type { BoxRow } from './formLayout.ts';
import { planOverlay, type DrawInstruction } from './planOverlay.ts';
import { SAMPLE_FILER, SAMPLE_LINES } from './sample.ts';

const { self, spouse, household } = LAYOUT_2025;

function plan(lines: Partial<FormLines>, details: Partial<FilerDetails> = {}) {
  return planOverlay(LAYOUT_2025, { ...SAMPLE_LINES, ...lines }, { ...SAMPLE_FILER, ...details });
}

function planOk(lines: Partial<FormLines>, details: Partial<FilerDetails> = {}): DrawInstruction[] {
  const overlay = plan(lines, details);
  if (!overlay.ok) throw new Error(JSON.stringify(overlay.problem));
  return overlay.value;
}

/** What the row's boxes will show, with a dot for each empty box. */
function showBoxes(instructions: DrawInstruction[], row: BoxRow): string {
  return row.centres
    .map(([x, y]) => {
      const drawn = instructions.filter(
        (drawing) => drawing.page === row.page && drawing.x === x && drawing.baseline === y + 3.5,
      );
      return drawn.map((drawing) => drawing.text).join('') || '.';
    })
    .join('');
}

describe('page 7 balance', () => {
  it.each([
    { name: 'paid in full', lines: {}, payable: '........0', overpaid: '.........' },
    {
      name: 'paid in full, filed late',
      lines: { line28f: 35n },
      payable: '.......35',
      overpaid: '.........',
    },
    {
      name: 'nothing paid, filed late',
      lines: { line28f: 35n, line28h: 0n },
      payable: '......743',
      overpaid: '.........',
    },
    {
      name: 'overpaid',
      lines: { line28h: 1000n },
      payable: '........0',
      overpaid: '......292',
    },
  ])('$name', ({ lines, payable, overpaid }) => {
    const instructions = planOk(lines);
    expect(showBoxes(instructions, household.balancePayable)).toBe(payable);
    expect(showBoxes(instructions, household.balanceOverpaid)).toBe(overpaid);
  });
});

describe('lines that are blank when zero', () => {
  const NONZERO_LINES = {
    ...SAMPLE_LINES.self,
    line17: 17n,
    line21: 21n,
    line22: 22n,
    line23: 23n,
    line25a: 25n,
  };

  it.each(['line17', 'line21', 'line22', 'line23', 'line25a'] as const)('%s', (line) => {
    expect(showBoxes(planOk({}), self[line])).toBe('........');

    const instructions = planOk({ self: NONZERO_LINES });
    const digits = NONZERO_LINES[line].toString();
    expect(showBoxes(instructions, self[line])).toBe(`......${digits}`);
    expect(showBoxes(instructions, spouse[line])).toBe('........');
  });
});

describe('amount width', () => {
  it('fills every box with the widest amount', () => {
    const instructions = planOk({ consideration: 123_456_789n });
    expect(showBoxes(instructions, household.quotedShares)).toBe('123456789');
    expect(showBoxes(instructions, household.totalConsideration)).toBe('123456789');
  });

  it('refuses an amount with more digits than boxes', () => {
    expect(plan({ spouse: { ...SAMPLE_LINES.spouse, line18: 10_000n } })).toEqual({
      ok: false,
      problem: [{ reason: 'too-long', field: 'Line 18 (spouse)' }],
    });
  });

  it('reports every place that does not fit', () => {
    expect(plan({ consideration: 1_000_000_000n })).toEqual({
      ok: false,
      problem: [
        { reason: 'too-long', field: 'Section 1(a)' },
        { reason: 'too-long', field: 'Section 1(l)' },
      ],
    });
  });
});

describe('filer details', () => {
  it.each([
    ['0000000W', '0000000W.'],
    ['0000000WA', '0000000WA'],
    ['0000000 WA', '0000000WA'],
  ])('writes the PPSN %j from the left on all seven pages', (ppsn, boxes) => {
    const instructions = planOk({}, { ppsn });
    expect(LAYOUT_2025.taxReferenceNumber.map((row) => row.page)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const row of LAYOUT_2025.taxReferenceNumber) {
      expect(showBoxes(instructions, row)).toBe(boxes);
    }
  });

  it('writes an accent typed as a separate character', () => {
    const texts = planOk({}, { name: 'Sa\u0301mple' }).map((drawing) => drawing.text);
    expect(texts).toContain('S\u00e1mple');
  });

  it.each([
    [{ name: 'Sample Łukasz' }, 'Name and address', 'Ł'],
    [{ name: 'Sample\nPerson' }, 'Name and address', '\n'],
    [{ name: 'Sample 😀' }, 'Name and address', '😀'],
    [{ eircode: 'A00 A00Ω' }, 'Eircode', 'Ω'],
  ])('refuses %j', (details, field, character) => {
    const overlay = plan({}, details);
    expect(overlay).toMatchObject({ ok: false });
    expect(overlay.ok ? [] : overlay.problem).toContainEqual({
      reason: 'unprintable-character',
      field,
      character,
    });
  });

  it('writes a four-line address in both places', () => {
    const addressLines = ['1 Sráid', 'Baile', 'Paróiste', 'Contae'];
    const texts = planOk({}, { addressLines }).map((drawing) => drawing.text);
    for (const line of addressLines) {
      expect(texts.filter((text) => text === line)).toHaveLength(2);
    }
  });

  it('refuses an address with more lines than the form has', () => {
    expect(plan({}, { addressLines: ['1', '2', '3', '4', '5'] })).toEqual({
      ok: false,
      problem: [
        { reason: 'too-long', field: 'Name and address' },
        { reason: 'too-long', field: 'Main residence' },
      ],
    });
  });
});
