/** Safari cancels the download if the address is withdrawn straight after the click. */
const REVOKE_DELAY_MS = 60_000;

export function downloadPdf(pdf: Uint8Array<ArrayBuffer>, fileName: string): void {
  const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
