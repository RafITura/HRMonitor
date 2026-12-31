import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ConnectionMessage, MessageTone } from '../connection-message';

const TONE_ICONS: Readonly<Record<MessageTone, string>> = { info: 'i', good: '✓', warning: '!' };

@Component({
  selector: 'app-connection-banner',
  template: `
    <p role="status" [class]="message().tone">
      <span class="icon" aria-hidden="true">{{ icon() }}</span>
      <span>{{ message().text }}</span>
    </p>
    @if (batteryPercent(); as percent) {
      <p class="battery">Bateria czujnika: {{ percent }}%</p>
    }
  `,
  styleUrl: './connection-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionBanner {
  readonly message = input.required<ConnectionMessage>();
  readonly batteryPercent = input<number | null>(null);

  protected readonly icon = computed(() => TONE_ICONS[this.message().tone]);
}
