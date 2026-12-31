import { formatDate } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { LanguageService } from '../../i18n/language-service';
import { FileDownload } from '../../shared/file-download';
import { RecordedSession } from '../session-recording/recorded-session';
import { SessionDatabase } from '../session-recording/session-database';
import { ecgCsv, heartRateCsv } from './session-csv';

export type ExportKind = 'heart-rate' | 'ecg';

const CSV_WRITERS = { 'heart-rate': heartRateCsv, ecg: ecgCsv } as const;

/** Turns a recorded session into a CSV file on this device. */
@Injectable({ providedIn: 'root' })
export class SessionExport {
  private readonly database = inject(SessionDatabase);
  private readonly download = inject(FileDownload);
  private readonly languages = inject(LanguageService);

  async export({ id, startedAtMs }: RecordedSession, kind: ExportKind): Promise<void> {
    const fileSuffix = this.languages.texts().sessions.fileSuffixes[kind];
    const parts = CSV_WRITERS[kind](await this.database.readChunks(id), startedAtMs);
    const time = formatDate(startedAtMs, 'yyyy-MM-dd-HHmmss', 'en-US');
    this.download.save(
      `hrmonitor-${time}-${fileSuffix}.csv`,
      new Blob(parts, { type: 'text/csv;charset=utf-8' }),
    );
  }
}
