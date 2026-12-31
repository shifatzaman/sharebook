/** The form has pre-printed cents, so its lines hold whole euro. */
export type WholeEuros = bigint;

/** One person's column on page 3 and 4. Keys are the line numbers printed on Form CG1. */
export interface PersonLines {
  line10: WholeEuros;
  line11: WholeEuros;
  line14: WholeEuros;
  line17: WholeEuros;
  line18: WholeEuros;
  line19: WholeEuros;
  line21: WholeEuros;
  line22: WholeEuros;
  line23: WholeEuros;
  line24a: WholeEuros;
  line25a: WholeEuros;
}

export interface FormLines {
  self: PersonLines;
  spouse: PersonLines;
  /** Proceeds of both persons, for Section 1(a) and 1(l). */
  consideration: WholeEuros;
  line28a: WholeEuros;
  line28b: WholeEuros;
  /** Tax payable, without surcharges. */
  line28e: WholeEuros;
  /** Surcharge for filing late. */
  line28f: WholeEuros;
  /** Tax already paid. */
  line28h: WholeEuros;
}

export interface FilerDetails {
  name: string;
  addressLines: string[];
  eircode: string;
  ppsn: string;
}
