import { formatDate } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { FileDownload } from '../../shared/file-download';
import { RecordedSession } from '../session-recording/recorded-session';
import { SessionDatabase } from '../session-recording/session-database';
import { ecgCsv, heartRateCsv } from './session-csv';

export type ExportKind = 'heart-rate' | 'ecg';

const EXPORTS = {
  'heart-rate': { fileSuffix: 'tetno', toCsv: heartRateCsv },
  ecg: { fileSuffix: 'ekg', toCsv: ecgCsv },
} as const;

/** Turns a recorded session into a CSV file on this device. */
@Injectable({ providedIn: 'root' })
export class SessionExport {
  private readonly database = inject(SessionDatabase);
  private readonly download = inject(FileDownload);

  async export({ id, startedAtMs }: RecordedSession, kind: ExportKind): Promise<void> {
    const { fileSuffix, toCsv } = EXPORTS[kind];
    const parts = toCsv(await this.database.readChunks(id), startedAtMs);
    const time = formatDate(startedAtMs, 'yyyy-MM-dd-HHmmss', 'en-US');
    this.download.save(
      `hrmonitor-${time}-${fileSuffix}.csv`,
      new Blob(parts, { type: 'text/csv;charset=utf-8' }),
    );
  }
}
