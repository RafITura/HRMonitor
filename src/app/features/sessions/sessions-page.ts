import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDuration } from '../../shared/duration';
import { polarModelName } from '../../sensors/polar/polar-model';
import { RecordedSession } from '../session-recording/recorded-session';
import { SessionDatabase } from '../session-recording/session-database';
import { SessionRecorder } from '../session-recording/session-recorder';
import { ExportKind, SessionExport } from './session-export';

@Component({
  selector: 'app-sessions-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  templateUrl: './sessions-page.html',
  styleUrl: './sessions-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionsPage {
  private readonly database = inject(SessionDatabase);
  private readonly exporter = inject(SessionExport);
  private readonly recorder = inject(SessionRecorder);
  private readonly document = inject(DOCUMENT);

  /** Loads again when a recording starts or ends. */
  protected readonly sessions = resource({
    params: () => ({ activeSessionId: this.recorder.activeSessionId() }),
    loader: () => this.database.list(),
  });
  protected readonly isBusy = signal(false);
  protected readonly actionProblem = signal<string | null>(null);

  protected readonly rows = computed(() => {
    const activeSessionId = this.recorder.activeSessionId();
    const sessions = this.sessions.hasValue() ? this.sessions.value() : [];
    return sessions.map((session) => ({
      session,
      modelName: polarModelName(session.modelId ?? 'h10'),
      isActive: session.id === activeSessionId,
      wasInterrupted: session.endedAtMs === null && session.id !== activeSessionId,
      duration: formatDuration((session.endedAtMs ?? session.lastSavedAtMs) - session.startedAtMs),
    }));
  });

  protected export(session: RecordedSession, kind: ExportKind): Promise<void> {
    return this.run(
      () => this.exporter.export(session, kind),
      'Nie udało się przygotować pliku. Spróbuj ponownie.',
    );
  }

  protected async delete(session: RecordedSession): Promise<void> {
    const isConfirmed = this.document.defaultView?.confirm(
      'Usunąć tę sesję na zawsze? Tego nie można cofnąć.',
    );
    if (isConfirmed) {
      await this.run(async () => {
        await this.database.delete(session.id);
        this.sessions.reload();
      }, 'Nie udało się usunąć sesji. Spróbuj ponownie.');
    }
  }

  private async run(action: () => Promise<void>, problemText: string): Promise<void> {
    this.isBusy.set(true);
    this.actionProblem.set(null);
    try {
      await action();
    } catch (error) {
      console.error(problemText, error);
      this.actionProblem.set(problemText);
    } finally {
      this.isBusy.set(false);
    }
  }
}
