import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { LanguageService } from '../../i18n/language-service';
import { RouterLink } from '@angular/router';
import { formatDuration } from '../../shared/duration';
import { LanguageSwitch } from '../../i18n/language-switch/language-switch';
import { Texts } from '../../i18n/polish-texts';
import { polarModelName } from '../../sensors/polar/polar-model';
import { RecordedSession } from '../session-recording/recorded-session';
import { SessionDatabase } from '../session-recording/session-database';
import { SessionRecorder } from '../session-recording/session-recorder';
import { ExportKind, SessionExport } from './session-export';

type ActionProblem = keyof Texts['sessions']['problems'];

@Component({
  selector: 'app-sessions-page',
  imports: [DatePipe, LanguageSwitch, RouterLink],
  templateUrl: './sessions-page.html',
  styleUrl: './sessions-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionsPage {
  protected readonly texts = inject(LanguageService).texts;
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
  protected readonly actionProblem = signal<ActionProblem | null>(null);
  protected readonly actionProblemText = computed(() => {
    const problem = this.actionProblem();
    return problem && this.texts().sessions.problems[problem];
  });

  protected readonly rows = computed(() => {
    const activeSessionId = this.recorder.activeSessionId();
    const sessions = this.sessions.hasValue() ? this.sessions.value() : [];
    return sessions.map((session) => ({
      session,
      modelName: polarModelName(session.modelId ?? 'h10'),
      isActive: session.id === activeSessionId,
      wasInterrupted: session.endedAtMs === null && session.id !== activeSessionId,
      averageBeatsPerMinute: Math.round(session.averageBeatsPerMinute ?? 0),
      duration: formatDuration((session.endedAtMs ?? session.lastSavedAtMs) - session.startedAtMs),
    }));
  });

  protected export(session: RecordedSession, kind: ExportKind): Promise<void> {
    return this.run(() => this.exporter.export(session, kind), 'export-failed');
  }

  protected async delete(session: RecordedSession): Promise<void> {
    const isConfirmed = this.document.defaultView?.confirm(this.texts().sessions.confirmDelete);
    if (isConfirmed) {
      await this.run(async () => {
        await this.database.delete(session.id);
        this.sessions.reload();
      }, 'delete-failed');
    }
  }

  private async run(action: () => Promise<void>, problem: ActionProblem): Promise<void> {
    this.isBusy.set(true);
    this.actionProblem.set(null);
    try {
      await action();
    } catch (error) {
      console.error('The action on a session failed', problem, error);
      this.actionProblem.set(problem);
    } finally {
      this.isBusy.set(false);
    }
  }
}
