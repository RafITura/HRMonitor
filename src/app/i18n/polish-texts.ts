/** All texts on screen. The Polish texts also define which texts every language must have. */
export const POLISH_TEXTS = {
  titles: {
    live: 'HRMonitor',
    sessions: 'Zapisane sesje | HRMonitor',
  },
  live: {
    connect: 'Połącz czujnik',
    stop: 'Zatrzymaj',
    battery: (percent: number) => `Bateria czujnika: ${percent}%`,
    heartRate: 'Tętno',
    noData: 'brak danych',
    beatsPerMinute: 'uderzenia na minutę',
    footer:
      'Zanim zdejmiesz czujnik, naciśnij Zatrzymaj. Inaczej może on zużywać baterię. Dane zapisują się tylko po naciśnięciu Nagrywaj, na tym urządzeniu, i nie są nigdzie wysyłane. To nie jest wyrób medyczny.',
  },
  ecg: {
    heading: 'EKG, ostatnie 5 sekund',
    status: {
      off: 'EKG wyłączone',
      starting: 'Włączanie EKG',
      streaming: 'Siatka: 0,2 s w poziomie, 0,5 mV w pionie',
      unavailable: 'EKG niedostępne',
    },
  },
  beats: {
    heading: 'Odstępy między uderzeniami, ostatnia minuta',
    last: (intervalMs: number) =>
      `Ostatni odstęp: ${intervalMs} ms. Rozrzucone punkty oznaczają nierówny rytm.`,
    none: 'Brak danych',
  },
  variability: {
    heading: 'Zmienność rytmu, ostatnia minuta',
    tooFewBeats: 'Za mało danych. Wynik pojawi się po około 30 uderzeniach.',
    explanation:
      'RMSSD pokazuje, jak bardzo różnią się kolejne odstępy, a SDNN, jak bardzo są rozrzucone. Ruch i nierówne uderzenia zawyżają wynik.',
  },
  connection: {
    unsupported:
      'Ta przeglądarka nie obsługuje czujników Bluetooth. Otwórz aplikację przez https w Chrome na Androidzie lub Windowsie.',
    connecting: 'Łączenie z czujnikiem. Jeśli telefon zapyta o parowanie, zaakceptuj je.',
    reconnecting:
      'Brak połączenia z czujnikiem. Próbuję połączyć ponownie. Sprawdź, czy nie używa go inna aplikacja.',
    hangsUp: (advice: string) => `Czujnik od razu się rozłącza. ${advice} Próbuję ponownie.`,
    stopping: 'Zatrzymywanie. Nie zdejmuj jeszcze czujnika.',
    idle: 'Załóż zwilżony pasek H10 albo Verity Sense i połącz czujnik.',
    noDeviceChosen:
      'Nie wybrano czujnika. Załóż zwilżony pasek H10 albo włącz Verity Sense i spróbuj ponownie.',
    bluetoothFailed: 'Nie udało się użyć Bluetootha. Sprawdź, czy jest włączony i dozwolony.',
    streamMayBeRunning:
      'Czujnik nie potwierdził zakończenia pomiaru. Połącz i zatrzymaj jeszcze raz, zanim go zdejmiesz, bo bateria może się rozładować.',
    waiting: 'Połączono. Czekam na tętno.',
    stale: 'Czujnik przestał wysyłać dane.',
    noContactStrap: 'Czujnik nie wykrywa tętna. Zwilż pasek i zapnij go ciaśniej.',
    noContactArm:
      'Czujnik nie wykrywa tętna. Popraw jego położenie na ramieniu i zapnij go ciaśniej.',
    live: 'Na żywo',
    withoutEcg: (advice: string) =>
      `Tętno na żywo, ale bez EKG. ${advice} Potem zatrzymaj i połącz ponownie.`,
    intervalsRefused: (advice: string) =>
      `Tętno na żywo, ale czujnik odmawia odstępów między uderzeniami. ${advice} Potem zatrzymaj i połącz ponownie.`,
    withoutIntervals: (advice: string) =>
      `Tętno na żywo, ale bez odstępów między uderzeniami. ${advice}`,
    intervalsSoon:
      'Tętno na żywo. Odstępy między uderzeniami pojawią się po około 25 sekundach bez ruchu.',
    advice: {
      pairStrap:
        'Dodaj H10 w ustawieniach Bluetooth systemu i zaakceptuj parowanie albo wyłącz tryb bezpieczny H10 w aplikacji Polar Flow.',
      pairOptical:
        'Sparuj go w ustawieniach Bluetooth systemu. Jeśli już tam jest, usuń go i dodaj ponownie.',
      inCharger: 'Zdejmij czujnik z ładowarki, potem zatrzymaj i połącz ponownie.',
      wrongMode:
        'Czujnik jest w innym trybie. Włącz tryb z diodą przy symbolu serca, potem zatrzymaj i połącz ponownie.',
      notSupported:
        'Czujnik ich teraz nie udostępnia. Wyłącz go i włącz ponownie, a jeśli to nie pomoże, zaktualizuj go w aplikacji Polar Flow.',
      acceptPairing:
        'Jeśli system prosi o dodanie czujnika, kliknij powiadomienie i zaakceptuj parowanie. Przez minutę próbuję ponownie. Jeśli to nie pomoże, zamknij Polar Flow, wyłącz i włącz czujnik, a potem połącz się jeszcze raz.',
    },
  },
  recording: {
    start: 'Nagrywaj',
    finish: 'Zakończ nagranie',
    elapsed: (time: string) => `Nagrywanie ${time}`,
    savedSessions: 'Zapisane sesje',
    problems: {
      'storage-full':
        'Nagrywanie przerwane, bo zabrakło miejsca na urządzeniu. Usuń stare sesje i zacznij ponownie.',
      'storage-failed': 'Nagrywanie przerwane, bo nie udało się zapisać danych na urządzeniu.',
    },
  },
  sessions: {
    heading: 'Zapisane sesje',
    back: 'Wróć do pomiaru',
    loading: 'Wczytywanie sesji…',
    loadFailed: 'Nie udało się odczytać sesji zapisanych na tym urządzeniu.',
    retry: 'Spróbuj ponownie',
    empty: 'Nie ma jeszcze żadnych sesji. Połącz czujnik i naciśnij Nagrywaj.',
    dateFormat: 'dd.MM.yyyy, HH:mm',
    active: 'Nagrywanie trwa.',
    duration: (time: string) => `Czas: ${time}`,
    averageHeartRate: (beatsPerMinute: number) => `Średnie tętno: ${beatsPerMinute} bpm`,
    interrupted: 'Nagranie przerwane. Może brakować ostatnich sekund.',
    actionsFor: (date: string) => `Sesja ${date}`,
    exportHeartRate: 'Tętno i odstępy (CSV)',
    exportEcg: 'EKG (CSV)',
    fileSuffixes: { 'heart-rate': 'tetno', ecg: 'ekg' },
    delete: 'Usuń',
    confirmDelete: 'Usunąć tę sesję na zawsze? Tego nie można cofnąć.',
    problems: {
      'export-failed': 'Nie udało się przygotować pliku. Spróbuj ponownie.',
      'delete-failed': 'Nie udało się usunąć sesji. Spróbuj ponownie.',
    },
    footer:
      'Sesje są tylko w tej przeglądarce, bez szyfrowania. Wyczyszczenie danych witryny je usuwa, dlatego ważne nagrania wyeksportuj. To nie jest wyrób medyczny.',
  },
};

export type Texts = typeof POLISH_TEXTS;
