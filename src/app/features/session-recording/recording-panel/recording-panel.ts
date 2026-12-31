import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval, map } from 'rxjs';
import { formatDuration } from '../../../shared/duration';
import { RecordingProblem, SessionRecorder } from '../session-recorder';

const CLOCK_TICK_MS = 500;

const PROBLEM_TEXTS: Readonly<Record<RecordingProblem, string>> = {
  'storage-full':
    'Nagrywanie przerwane, bo zabrakło miejsca na urządzeniu. Usuń stare sesje i zacznij ponownie.',
  'storage-failed': 'Nagrywanie przerwane, bo nie udało się zapisać danych na urządzeniu.',
};

@Component({
  selector: 'app-recording-panel',
  imports: [RouterLink],
  template: `
    <div class="actions">
      @if (elapsed(); as time) {
        <button type="button" [disabled]="recorder.state() !== 'recording'" (click)="finish()">
          Zakończ nagranie
        </button>
        <span class="time">Nagrywanie {{ time }}</span>
      } @else {
        <button type="button" [disabled]="!recorder.canStart()" (click)="start()">Nagrywaj</button>
      }
      <a routerLink="/sesje">Zapisane sesje</a>
    </div>
    <p role="alert">{{ problemText() }}</p>
  `,
  styleUrl: './recording-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecordingPanel {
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
    return problem && PROBLEM_TEXTS[problem];
  });

  protected start(): void {
    void this.recorder.start();
  }

  protected finish(): void {
    void this.recorder.finish();
  }
}
