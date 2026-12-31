import { TestBed } from '@angular/core/testing';
import { BROWSER_LANGUAGES, LOCAL_STORAGE } from '../shared/browser-tokens';
import { LanguageService } from './language-service';

describe('LanguageService', () => {
  const storage = { getItem: vi.fn<() => string | null>(), setItem: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    storage.getItem.mockReturnValue(null);
  });

  function setUp(browserLanguages: readonly string[]): LanguageService {
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_LANGUAGES, useValue: browserLanguages },
        { provide: LOCAL_STORAGE, useValue: storage },
      ],
    });
    return TestBed.inject(LanguageService);
  }

  it.each([
    [['pl-PL', 'en'], 'pl'],
    [['en-US', 'pl'], 'en'],
    [['de-DE', 'PL'], 'pl'],
    [['de-DE'], 'en'],
    [[], 'en'],
  ])('for the browser languages %j starts in %s', (browserLanguages, language) => {
    expect(setUp(browserLanguages).language()).toBe(language);
  });

  it('prefers the language chosen before', () => {
    storage.getItem.mockReturnValue('en');
    expect(setUp(['pl']).language()).toBe('en');
  });

  it('ignores an unknown saved value', () => {
    storage.getItem.mockReturnValue('toString');
    expect(setUp(['pl']).language()).toBe('pl');
  });

  it('changes and remembers the language, and tells the browser about it', () => {
    const service = setUp(['pl']);
    TestBed.tick();
    expect(document.documentElement.lang).toBe('pl');

    service.choose('en');
    TestBed.tick();
    expect(service.texts().live.connect).toBe('Connect sensor');
    expect(document.documentElement.lang).toBe('en');
    expect(storage.setItem).toHaveBeenCalledWith('hrmonitor-language', 'en');
  });

  it('still changes the language when it cannot be saved', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    storage.setItem.mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const service = setUp(['pl']);
    service.choose('en');
    expect(service.language()).toBe('en');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
