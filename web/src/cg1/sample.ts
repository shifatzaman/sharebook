import type { FilerDetails, FormLines } from './formLines.ts';

/** The made-up household in docs/TEST_VECTORS.md, with the tax paid and the return filed on time. */
export const SAMPLE_LINES: FormLines = {
  self: {
    line10: 3417n,
    line11: 1n,
    line14: 3416n,
    line17: 0n,
    line18: 1270n,
    line19: 2146n,
    line21: 0n,
    line22: 0n,
    line23: 0n,
    line24a: 2146n,
    line25a: 0n,
  },
  spouse: {
    line10: 55n,
    line11: 1n,
    line14: 54n,
    line17: 0n,
    line18: 54n,
    line19: 0n,
    line21: 0n,
    line22: 0n,
    line23: 0n,
    line24a: 0n,
    line25a: 0n,
  },
  consideration: 7917n,
  line28a: 2146n,
  line28b: 708n,
  line28e: 708n,
  line28f: 0n,
  line28h: 708n,
};

/** Nobody: the PPSN is all zeros and no Eircode starts with A00. */
export const SAMPLE_FILER: FilerDetails = {
  name: 'Sample Person',
  addressLines: ['1 Sráid an tSampla', 'Baile Samplach', 'Contae Shamplach'],
  eircode: 'A00 A000',
  ppsn: '0000000W',
};
