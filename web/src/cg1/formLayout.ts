import type { PersonLines } from './formLines.ts';

/** All positions are in PDF points from the top left corner. Pages count from 0. */
type Point = [x: number, y: number];

/** A row of boxes that take one character each, from left to right. */
export interface BoxRow {
  page: number;
  centres: Point[];
}

export interface TextBlock {
  page: number;
  x: number;
  baselines: number[];
}

type HouseholdBox =
  | 'quotedShares'
  | 'totalConsideration'
  | 'line28a'
  | 'line28b'
  | 'line28e'
  | 'line28f'
  | 'line28h'
  | 'balancePayable'
  | 'balanceOverpaid';

/** Where things go on one year's Form CG1: the content of `public/cg1/<year>/layout.json`. */
export interface FormLayout {
  self: Record<keyof PersonLines, BoxRow>;
  spouse: Record<keyof PersonLines, BoxRow>;
  household: Record<HouseholdBox, BoxRow>;
  /** One row at the top of every page. */
  taxReferenceNumber: BoxRow[];
  eircode: BoxRow;
  nameAndAddress: TextBlock;
  returnAddress: TextBlock & { lines: string[] };
  mainResidence: TextBlock;
  capacityOfSignatory: TextBlock[];
}
