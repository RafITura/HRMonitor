import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { LanguageService } from './language-service';
import { Texts } from './polish-texts';

export type PageTitle = keyof Texts['titles'];

/** Route titles are keys of `Texts.titles`, so the tab title follows the chosen language. */
@Injectable({ providedIn: 'root' })
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly page = signal<PageTitle>('live');

  constructor() {
    super();
    const title = inject(Title);
    const { texts } = inject(LanguageService);
    effect(() => title.setTitle(texts().titles[this.page()]));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.page.set(this.buildTitle(snapshot) === 'sessions' ? 'sessions' : 'live');
  }
}
