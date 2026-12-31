import { readFileSync } from 'node:fs';
import type { FormLayout } from '../src/cg1/formLayout.ts';

const FORM_FOLDER = new URL('../public/cg1/2025/', import.meta.url);

export const BLANK_FORM_2025 = new Uint8Array(readFileSync(new URL('form.pdf', FORM_FOLDER)));

export const LAYOUT_2025 = JSON.parse(
  readFileSync(new URL('layout.json', FORM_FOLDER), 'utf8'),
) as FormLayout;
