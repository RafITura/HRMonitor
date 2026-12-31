import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { BROWSER_LANGUAGES, LOCAL_STORAGE } from '../shared/browser-tokens';
import { ENGLISH_TEXTS } from './english-texts';
import { POLISH_TEXTS, Texts } from './polish-texts';

const TEXTS = { pl: POLISH_TEXTS, en: ENGLISH_TEXTS } as const satisfies Record<string, Texts>;

export type Language = keyof typeof TEXTS;

const DEFAULT_LANGUAGE: Language = 'en';
const STORAGE_KEY = 'hrmonitor-language';

/** Holds the language of the app: the one chosen before, otherwise the one of the browser. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storage = inject(LOCAL_STORAGE);
  private readonly languageState = signal<Language>(
    this.readChoice() ?? preferredLanguage(inject(BROWSER_LANGUAGES)),
  );

  readonly language = this.languageState.asReadonly();
  readonly texts = computed<Texts>(() => TEXTS[this.language()]);

  constructor() {
    const { documentElement } = inject(DOCUMENT);
    effect(() => {
      documentElement.lang = this.language();
    });
  }

  choose(language: Language): void {
    this.languageState.set(language);
    try {
      this.storage?.setItem(STORAGE_KEY, language);
    } catch (error) {
      // The choice still works until the page is closed.
      console.warn('The language choice could not be saved', error);
    }
  }

  private readChoice(): Language | null {
    const saved = this.storage?.getItem(STORAGE_KEY);
    return isLanguage(saved) ? saved : null;
  }
}

function preferredLanguage(browserLanguages: readonly string[]): Language {
  return (
    browserLanguages.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage) ??
    DEFAULT_LANGUAGE
  );
}

function isLanguage(value: string | null | undefined): value is Language {
  return value === 'pl' || value === 'en';
}
