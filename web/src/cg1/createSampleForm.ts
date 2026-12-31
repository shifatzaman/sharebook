import { drawOverlay } from './drawOverlay.ts';
import type { FormLayout } from './formLayout.ts';
import { planOverlay } from './planOverlay.ts';
import { SAMPLE_FILER, SAMPLE_LINES } from './sample.ts';

const FORM_FOLDER = '/cg1/2025';

/** Rejects if the blank form or its layout cannot be loaded. */
export async function createSampleForm(): Promise<Uint8Array<ArrayBuffer>> {
  const [blankForm, layout] = await Promise.all([
    fetchFormFile('form.pdf').then((response) => response.arrayBuffer()),
    fetchFormFile('layout.json').then((response) => response.json() as Promise<FormLayout>),
  ]);
  const overlay = planOverlay(layout, SAMPLE_LINES, SAMPLE_FILER);
  if (!overlay.ok) {
    throw new Error(`The sample does not fit the form: ${JSON.stringify(overlay.problem)}`);
  }
  return drawOverlay(blankForm, overlay.value);
}

async function fetchFormFile(fileName: string): Promise<Response> {
  const response = await fetch(`${FORM_FOLDER}/${fileName}`);
  if (!response.ok) throw new Error(`Loading ${fileName} failed with status ${response.status}`);
  return response;
}
