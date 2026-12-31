import { Provider } from '@angular/core';
import { Language } from '../i18n/language-service';
import { BROWSER_LANGUAGES, LOCAL_STORAGE } from '../shared/browser-tokens';

/** Starts the app in the given language, whatever the computer that runs the tests uses. */
export function provideLanguage(language: Language): Provider[] {
  return [
    { provide: BROWSER_LANGUAGES, useValue: [language] },
    { provide: LOCAL_STORAGE, useValue: undefined },
  ];
}
