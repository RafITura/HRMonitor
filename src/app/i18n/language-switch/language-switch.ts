import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Language, LanguageService } from '../language-service';

interface LanguageOption {
  readonly language: Language;
  /** Each language is named in itself, so that people who need it can recognise it. */
  readonly name: string;
}

@Component({
  selector: 'app-language-switch',
  template: `
    <button type="button" [attr.lang]="other().language" (click)="switch()">
      {{ other().name }}
    </button>
  `,
  styleUrl: './language-switch.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitch {
  private readonly languages = inject(LanguageService);

  protected readonly other = computed<LanguageOption>(() =>
    this.languages.language() === 'pl'
      ? { language: 'en', name: 'English' }
      : { language: 'pl', name: 'Polski' },
  );

  protected switch(): void {
    this.languages.choose(this.other().language);
  }
}
