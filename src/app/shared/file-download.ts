import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Long enough for the browser to start reading the file. */
const RELEASE_AFTER_MS = 60_000;

/** Saves a file made in the page to the device. Nothing is uploaded. */
@Injectable({ providedIn: 'root' })
export class FileDownload {
  private readonly document = inject(DOCUMENT);

  save(name: string, content: Blob): void {
    const url = URL.createObjectURL(content);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
  }
}
