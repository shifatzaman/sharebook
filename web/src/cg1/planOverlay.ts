import type { Result } from '@sharebook/engine';
import type { BoxRow, FormLayout, TextBlock } from './formLayout.ts';
import type { FilerDetails, FormLines, PersonLines, WholeEuros } from './formLines.ts';
import { findUnprintableCharacter } from './printableCharacters.ts';

/** Text to draw. `x` is the centre or the left edge of the text, as `anchor` says. */
export interface DrawInstruction {
  page: number;
  text: string;
  x: number;
  /** Points from the top of the page. */
  baseline: number;
  fontSize: number;
  anchor: 'centre' | 'left';
}

/** `field` names the place on the form, for example `Line 10 (self)`. */
export type ExportProblem =
  | { reason: 'too-long'; field: string }
  | { reason: 'unprintable-character'; field: string; character: string };

interface BoxEntry {
  field: string;
  row: BoxRow;
  text: string;
  align: 'left' | 'right';
}

interface TextEntry {
  field: string;
  block: TextBlock;
  lines: string[];
}

const BOX_FONT_SIZE = 11;
const TEXT_FONT_SIZE = 10;
/** Puts the middle of a capital or digit, not its baseline, at the centre of the box. */
const BOX_BASELINE_OFFSET = 3.5;
const CAPACITY_OF_SIGNATORY = 'Taxpayer';
/** A zero here tells Revenue that nothing is taxable. Other lines stay blank when zero. */
const PERSON_LINES_WRITTEN_WHEN_ZERO = new Set<keyof PersonLines>(['line19', 'line24a']);

/** Decides what is written where on the form. Signatures and signing dates are left to the filer. */
export function planOverlay(
  layout: FormLayout,
  lines: FormLines,
  details: FilerDetails,
): Result<DrawInstruction[], ExportProblem[]> {
  const boxEntries = [
    ...listPersonAmounts('self', layout.self, lines.self),
    ...listPersonAmounts('spouse', layout.spouse, lines.spouse),
    ...listHouseholdAmounts(layout.household, lines),
    ...listCodes(layout, details),
  ];
  const textEntries = listTexts(layout, details);

  const problems = [
    ...boxEntries.flatMap((entry) => findProblems(entry, entry.text.length, entry.row.centres)),
    ...textEntries.flatMap((entry) =>
      findProblems(
        { field: entry.field, text: entry.lines.join('') },
        entry.lines.length,
        entry.block.baselines,
      ),
    ),
  ];
  if (problems.length > 0) return { ok: false, problem: problems };
  return {
    ok: true,
    value: [...boxEntries.flatMap(fillBoxes), ...textEntries.flatMap(writeLines)],
  };
}

function listPersonAmounts(
  person: 'self' | 'spouse',
  rows: FormLayout['self'],
  lines: PersonLines,
): BoxEntry[] {
  return (Object.keys(lines) as (keyof PersonLines)[])
    .filter((line) => lines[line] !== 0n || PERSON_LINES_WRITTEN_WHEN_ZERO.has(line))
    .map((line) =>
      amountEntry(`${line.replace('line', 'Line ')} (${person})`, rows[line], lines[line]),
    );
}

function listHouseholdAmounts(rows: FormLayout['household'], lines: FormLines): BoxEntry[] {
  // The Local Property Tax surcharge, 28(g), belongs in this sum but is not calculated (R11).
  const balance = lines.line28e + lines.line28f - lines.line28h;
  const alwaysWritten = [
    amountEntry('Section 1(a)', rows.quotedShares, lines.consideration),
    amountEntry('Section 1(l)', rows.totalConsideration, lines.consideration),
    amountEntry('Line 28(a)', rows.line28a, lines.line28a),
    amountEntry('Line 28(b)', rows.line28b, lines.line28b),
    amountEntry('Line 28(e)', rows.line28e, lines.line28e),
    amountEntry('Balance payable', rows.balancePayable, balance > 0n ? balance : 0n),
  ];
  const writtenWhenPositive: [string, BoxRow, WholeEuros][] = [
    ['Line 28(f)', rows.line28f, lines.line28f],
    ['Line 28(h)', rows.line28h, lines.line28h],
    ['Balance overpaid', rows.balanceOverpaid, -balance],
  ];
  return [
    ...alwaysWritten,
    ...writtenWhenPositive
      .filter(([, , amount]) => amount > 0n)
      .map(([field, row, amount]) => amountEntry(field, row, amount)),
  ];
}

function amountEntry(field: string, row: BoxRow, amount: WholeEuros): BoxEntry {
  return { field, row, text: amount.toString(), align: 'right' };
}

function listCodes(layout: FormLayout, details: FilerDetails): BoxEntry[] {
  const ppsn = removeSpaces(details.ppsn);
  return [
    { field: 'Eircode', row: layout.eircode, text: removeSpaces(details.eircode), align: 'left' },
    ...layout.taxReferenceNumber.map((row): BoxEntry => ({
      field: 'PPSN',
      row,
      text: ppsn,
      align: 'left',
    })),
  ];
}

function listTexts(layout: FormLayout, details: FilerDetails): TextEntry[] {
  const addressLines = details.addressLines.map(composeAccents);
  return [
    {
      field: 'Name and address',
      block: layout.nameAndAddress,
      lines: [composeAccents(details.name), ...addressLines, details.eircode],
    },
    { field: 'Return address', block: layout.returnAddress, lines: layout.returnAddress.lines },
    { field: 'Main residence', block: layout.mainResidence, lines: addressLines },
    ...layout.capacityOfSignatory.map((block) => ({
      field: 'Capacity of signatory',
      block,
      lines: [CAPACITY_OF_SIGNATORY],
    })),
  ];
}

function findProblems(
  entry: { field: string; text: string },
  length: number,
  places: unknown[],
): ExportProblem[] {
  const { field, text } = entry;
  const character = findUnprintableCharacter(text);
  if (character !== undefined) return [{ reason: 'unprintable-character', field, character }];
  return length > places.length ? [{ reason: 'too-long', field }] : [];
}

function fillBoxes({ row, text, align }: BoxEntry): DrawInstruction[] {
  const firstBox = align === 'right' ? row.centres.length - text.length : 0;
  return row.centres.slice(firstBox, firstBox + text.length).map(([x, y], index) => ({
    page: row.page,
    text: text.charAt(index),
    x,
    baseline: y + BOX_BASELINE_OFFSET,
    fontSize: BOX_FONT_SIZE,
    anchor: 'centre',
  }));
}

function writeLines({ block, lines }: TextEntry): DrawInstruction[] {
  return block.baselines.slice(0, lines.length).map((baseline, index) => ({
    page: block.page,
    text: lines[index] ?? '',
    x: block.x,
    baseline,
    fontSize: TEXT_FONT_SIZE,
    anchor: 'left',
  }));
}

/** Some keyboards type `é` as two characters, and the font has only the single one. */
function composeAccents(text: string): string {
  return text.normalize('NFC');
}

function removeSpaces(code: string): string {
  return code.replaceAll(' ', '');
}
