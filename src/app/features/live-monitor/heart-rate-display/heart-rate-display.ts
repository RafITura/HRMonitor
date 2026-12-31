import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-heart-rate-display',
  template: `
    <h2>Tętno</h2>
    <p>
      @if (beatsPerMinute(); as value) {
        <strong>{{ value }}</strong>
      } @else {
        <strong
          ><span aria-hidden="true">–</span><span class="visually-hidden">brak danych</span></strong
        >
      }
      <abbr title="uderzenia na minutę">bpm</abbr>
    </p>
  `,
  styleUrl: './heart-rate-display.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeartRateDisplay {
  readonly beatsPerMinute = input.required<number | null>();
}
