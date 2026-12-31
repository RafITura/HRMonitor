import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { provideLanguage } from '../testing/fixed-language';
import { LanguageService } from './language-service';
import { LocalizedTitleStrategy } from './localized-title-strategy';

describe('LocalizedTitleStrategy', () => {
  it('follows the page and the language', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLanguage('pl'),
        { provide: TitleStrategy, useExisting: LocalizedTitleStrategy },
      ],
    });
    const harness = await RouterTestingHarness.create('/sesje');
    const title = TestBed.inject(Title);
    await harness.fixture.whenStable();
    expect(title.getTitle()).toBe('Zapisane sesje | HRMonitor');

    TestBed.inject(LanguageService).choose('en');
    await harness.fixture.whenStable();
    expect(title.getTitle()).toBe('Saved sessions | HRMonitor');
  });
});
