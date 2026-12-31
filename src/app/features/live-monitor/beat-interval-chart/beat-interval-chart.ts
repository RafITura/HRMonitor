import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BEAT_HISTORY_MS, Beat } from '../live-signal-store';
import { plotBeatIntervals } from './beat-interval-scale';

@Component({
  selector: 'app-beat-interval-chart',
  template: `
    <h2 id="beats-heading">Odstępy między uderzeniami, ostatnia minuta</h2>
    <svg role="img" aria-labelledby="beats-heading" aria-describedby="beats-summary">
      @for (line of plot().gridLines; track line.intervalMs) {
        <line x1="0" x2="100%" [attr.y1]="line.yPercent + '%'" [attr.y2]="line.yPercent + '%'" />
        <text x="8" dy="-4" [attr.y]="line.yPercent + '%'">{{ line.intervalMs }} ms</text>
      }
      @for (point of plot().points; track point.id) {
        <circle r="3" [attr.cx]="point.xPercent + '%'" [attr.cy]="point.yPercent + '%'" />
      }
    </svg>
    <p id="beats-summary">
      @if (lastIntervalMs(); as interval) {
        Ostatni odstęp: {{ interval }} ms. Rozrzucone punkty oznaczają nierówny rytm.
      } @else {
        Brak danych
      }
    </p>
  `,
  styleUrl: './beat-interval-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeatIntervalChart {
  readonly beats = input.required<readonly Beat[]>();
  readonly nowMs = input.required<number>();

  protected readonly plot = computed(() =>
    plotBeatIntervals(this.beats(), this.nowMs(), BEAT_HISTORY_MS),
  );
  protected readonly lastIntervalMs = computed(() => {
    const last = this.beats()
      .filter((beat) => beat.isReliable)
      .at(-1);
    return last ? Math.round(last.intervalMs) : null;
  });
}
