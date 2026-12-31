import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LanguageService } from '../../../i18n/language-service';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval, map } from 'rxjs';
import { formatDuration } from '../../../shared/duration';
import { SessionRecorder } from '../session-recorder';

const CLOCK_TICK_MS = 500;

@Component({
  selector: 'app-recording-panel',
  imports: [RouterLink],
  template: `
    <div class="actions">
      @if (elapsed(); as time) {
        <button type="button" [disabled]="recorder.state() !== 'recording'" (click)="finish()">
          {{ texts().recording.finish }}
        </button>
        <span class="time">{{ texts().recording.elapsed(time) }}</span>
      } @else {
        <button type="button" [disabled]="!recorder.canStart()" (click)="start()">
          {{ texts().recording.start }}
        </button>
      }
      <a routerLink="/sesje">{{ texts().recording.savedSessions }}</a>
    </div>
    <p role="alert">{{ problemText() }}</p>
  `,
  styleUrl: './recording-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecordingPanel {
  protected readonly texts = inject(LanguageService).texts;
  protected readonly recorder = inject(SessionRecorder);
  private readonly nowMs = toSignal(interval(CLOCK_TICK_MS).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });

  protected readonly elapsed = computed(() => {
    const startedAtMs = this.recorder.startedAtMs();
    return startedAtMs === null ? null : formatDuration(this.nowMs() - startedAtMs);
  });
  protected readonly problemText = computed(() => {
    const problem = this.recorder.problem();
    return problem && this.texts().recording.problems[problem];
  });

  protected start(): void {
    void this.recorder.start();
  }

  protected finish(): void {
    void this.recorder.finish();
  }
}
