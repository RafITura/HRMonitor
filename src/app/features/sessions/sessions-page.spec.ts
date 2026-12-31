import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Language } from '../../i18n/language-service';
import { provideLanguage } from '../../testing/fixed-language';
import { FileDownload } from '../../shared/file-download';
import { RecordedSession } from '../session-recording/recorded-session';
import { SessionDatabase } from '../session-recording/session-database';
import { SessionsPage } from './sessions-page';

const STARTED_AT_MS = new Date(2027, 0, 2, 9, 5).getTime();

const finished: RecordedSession = {
  id: 'a',
  startedAtMs: STARTED_AT_MS,
  endedAtMs: STARTED_AT_MS + 125_000,
  lastSavedAtMs: STARTED_AT_MS + 125_000,
  averageBeatsPerMinute: 71.6,
  hasEcg: true,
};

describe('SessionsPage', () => {
  const database = { list: vi.fn(), readChunks: vi.fn(), delete: vi.fn() };
  const download = { save: vi.fn() };
  let fixture: ComponentFixture<SessionsPage>;

  beforeEach(() => {
    vi.resetAllMocks();
    database.list.mockResolvedValue([finished]);
    database.readChunks.mockResolvedValue([]);
    database.delete.mockResolvedValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  async function open(language: Language = 'pl'): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideLanguage(language),
        { provide: SessionDatabase, useValue: database },
        { provide: FileDownload, useValue: download },
      ],
    });
    fixture = TestBed.createComponent(SessionsPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  async function click(page: HTMLElement, text: string): Promise<void> {
    const button = [...page.querySelectorAll('button')].find((b) => b.textContent.includes(text));
    expect(button).toBeDefined();
    button?.click();
    await fixture.whenStable();
  }

  it('shows when a session was recorded, its length and average heart rate', async () => {
    const text = (await open()).textContent;
    expect(text).toContain('02.01.2027, 09:05');
    expect(text).toContain('2:05');
    expect(text).toContain('72 bpm');
    expect(text).toContain('Polar H10');
    expect(text).not.toContain('przerwane');
  });

  it('marks a session that was never finished', async () => {
    database.list.mockResolvedValue([{ ...finished, endedAtMs: null, hasEcg: false }]);
    const text = (await open()).textContent;
    expect(text).toContain('Nagranie przerwane');
    expect(text).not.toContain('EKG (CSV)');
  });

  it('names the sensor', async () => {
    database.list.mockResolvedValue([{ ...finished, modelId: 'verity-sense', hasEcg: false }]);
    expect((await open()).textContent).toContain('Polar Verity Sense');
  });

  it('explains an empty list', async () => {
    database.list.mockResolvedValue([]);
    const page = await open();
    expect(page.textContent).toContain('Nie ma jeszcze żadnych sesji');
  });

  it('explains when sessions cannot be read', async () => {
    database.list.mockRejectedValue(new Error('Broken'));
    expect((await open()).textContent).toContain('Nie udało się odczytać sesji');
  });

  it('exports both files', async () => {
    const page = await open();
    await click(page, 'Tętno i odstępy');
    await click(page, 'EKG');
    expect(download.save.mock.calls.map(([name]) => name)).toEqual([
      'hrmonitor-2027-01-02-090500-tetno.csv',
      'hrmonitor-2027-01-02-090500-ekg.csv',
    ]);
  });

  it('is available in English', async () => {
    const page = await open('en');
    expect(page.textContent).toContain('2 Jan 2027, 09:05');
    expect(page.textContent).toContain('Average heart rate: 72 bpm');
    await click(page, 'Heart rate and intervals');
    await click(page, 'ECG');
    expect(download.save.mock.calls.map(([name]) => name)).toEqual([
      'hrmonitor-2027-01-02-090500-heart-rate.csv',
      'hrmonitor-2027-01-02-090500-ecg.csv',
    ]);
  });

  it('deletes only after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const page = await open();
    await click(page, 'Usuń');
    expect(database.delete).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    database.list.mockResolvedValue([]);
    await click(page, 'Usuń');
    expect(database.delete).toHaveBeenCalledWith('a');
    expect(page.textContent).toContain('Nie ma jeszcze żadnych sesji');
  });

  it('says when an action failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    database.readChunks.mockRejectedValue(new Error('Broken'));
    const page = await open();
    await click(page, 'EKG');
    expect(page.querySelector('[role=alert]')?.textContent).toContain('Nie udało się przygotować');
  });
});
