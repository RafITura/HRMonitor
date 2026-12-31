import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LanguageService } from '../../../i18n/language-service';
import { ConnectionPhase } from '../../../sensors/polar/polar-connection';

@Component({
  selector: 'app-connection-controls',
  template: `
    @if (canStop()) {
      <button
        type="button"
        class="secondary"
        [disabled]="phase() === 'stopping'"
        (click)="stopRequested.emit()"
      >
        {{ texts().live.stop }}
      </button>
    } @else {
      <button
        type="button"
        [disabled]="phase() === 'unsupported'"
        (click)="connectRequested.emit()"
      >
        {{ texts().live.connect }}
      </button>
    }
  `,
  styleUrl: './connection-controls.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionControls {
  protected readonly texts = inject(LanguageService).texts;
  readonly phase = input.required<ConnectionPhase>();
  readonly connectRequested = output();
  readonly stopRequested = output();

  protected readonly canStop = computed(
    () => this.phase() !== 'idle' && this.phase() !== 'unsupported',
  );
}
