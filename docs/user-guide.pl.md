# Instrukcja użytkownika

[English version](user-guide.md)

HRMonitor pokazuje na żywo tętno i rytm serca z czujnika Polar H10 lub Polar Verity Sense, a na życzenie zapisuje pomiar.

**To nie jest wyrób medyczny.** Aplikacja niczego nie diagnozuje. Jeśli coś Cię niepokoi, skontaktuj się z lekarzem.

## Czego potrzebujesz

- **Czujnika:** Polar H10 albo Polar Verity Sense.
- **Przeglądarki:** Chrome na Androidzie albo Chrome lub Edge na Windowsie. Safari, także na iPhonie, i Firefox nie obsługują czujników Bluetooth.
- **Adresu `https://`**. Wyjątkiem jest `http://localhost` podczas pracy nad aplikacją.

| Co zobaczysz             | Polar H10 | Polar Verity Sense           |
| ------------------------ | --------- | ---------------------------- |
| Tętno                    | tak       | tak                          |
| Odstępy między biciami   | tak       | tak, w spoczynku             |
| Zmienność (RMSSD i SDNN) | tak       | tak, w spoczynku             |
| EKG                      | tak       | nie, bo mierzy światłem puls |

## Język

Aplikacja jest po polsku i po angielsku. Zaczyna w języku przeglądarki, a gdy jest on inny, po angielsku. Zmienisz go przyciskiem **English** lub **Polski** u góry, także w trakcie pomiaru. Aplikacja zapamiętuje wybór.

## Pierwsze połączenie

### Polar H10

1. Zwilż elektrody na pasku i zapnij go ciasno na klatce piersiowej.
2. Otwórz aplikację i naciśnij **Połącz czujnik**.
3. Wybierz z listy swój `Polar H10`.
4. Jeśli system zapyta o parowanie, zaakceptuj je.

Jeśli tętno działa, a EKG nie, dodaj H10 w ustawieniach Bluetooth systemu albo wyłącz tryb bezpieczny H10 w aplikacji Polar Flow. Potem zatrzymaj pomiar i połącz się ponownie.

### Polar Verity Sense

1. Włącz czujnik i przyciskiem wybierz tryb z diodą przy symbolu serca.
2. Załóż go ciasno na ramię lub przedramię.
3. Na Windowsie najpierw sparuj go z komputerem, jak opisano niżej.
4. Naciśnij **Połącz czujnik** i wybierz `Polar Sense`.
5. Posiedź nieruchomo. Tętno pojawi się od razu, a odstępy między uderzeniami po około 25 sekundach.

### Parowanie Verity Sense z Windowsem

Bez parowania czujnik może wysyłać samo tętno albo się rozłączać.

1. Zatrzymaj pomiar i wyłącz Bluetooth w telefonie, żeby Polar Flow nie przejmował czujnika.
2. Otwórz **Settings → Bluetooth & devices → Add device → Bluetooth** i wybierz `Polar Sense`.
3. Jeśli nie ma go na liście, wejdź w **Settings → Bluetooth & devices → Devices**, zmień **Bluetooth devices discovery** na **Advanced** i spróbuj ponownie.

Wystarczy to zrobić raz na każdym komputerze.

## Ekran pomiaru

- **Pasek stanu** mówi, co się dzieje i co zrobić w razie problemu. Obok jest poziom baterii czujnika odczytany przy połączeniu.
- **Tętno** to liczba uderzeń na minutę. Kreska oznacza, że nie ma teraz wiarygodnego wyniku.
- **EKG** (tylko H10) to zapis z ostatnich 5 sekund, pokazywany z opóźnieniem nieco ponad sekundy, żeby wykres płynął równo.
- **Odstępy między uderzeniami** z ostatniej minuty. Każdy punkt to jedno uderzenie: im wyżej, tym dłuższa przerwa przed nim.
- **Zmienność rytmu** z ostatniej minuty. Pojawia się po około 30 uderzeniach:
  - **RMSSD** pokazuje, jak bardzo różnią się kolejne odstępy.
  - **SDNN** pokazuje, jak bardzo odstępy są rozrzucone.

Ruch i nierówne uderzenia zawyżają zmienność. Porównuj tylko pomiary zrobione w podobnych warunkach, na przykład rano, siedząc, tym samym czujnikiem.

Podczas pomiaru aplikacja prosi system, by nie wygaszał ekranu. Nie przechodź do innej aplikacji i nie blokuj telefonu, bo system może wtedy wstrzymać pomiar.

## Kończenie pomiaru

**Zanim zdejmiesz czujnik, naciśnij Zatrzymaj** i poczekaj, aż aplikacja skończy. H10 z włączonym EKG może inaczej działać aż do rozładowania baterii.

Jeśli zobaczysz, że czujnik nie potwierdził zakończenia pomiaru, połącz się i zatrzymaj jeszcze raz.

## Nagrywanie

1. Połącz czujnik i naciśnij **Nagrywaj**.
2. Naciśnij **Zakończ nagranie**, gdy skończysz. **Zatrzymaj** też kończy i zapisuje nagranie.

Dane zapisują się co 10 sekund. Jeśli przeglądarka zostanie zamknięta, stracisz najwyżej ostatnie sekundy, a sesja będzie oznaczona jako przerwana. Zerwane połączenie nie kończy nagrania: aplikacja łączy się ponownie, a przerwę zaznacza w pliku.

## Zapisane sesje

Odnośnik **Zapisane sesje** prowadzi do listy nagrań. Przy każdym możesz wybrać:

- **Tętno i odstępy (CSV)**: tętno, odstępy między uderzeniami i zdarzenia.
- **EKG (CSV)**: pełny zapis EKG, tylko dla nagrań z H10. Godzina to prawie pół miliona wierszy.
- **Usuń**: kasuje sesję na zawsze.

Znaczenie kolumn opisuje [dokumentacja danych](data.md#csv-files).

**Excel w polskiej wersji** może źle podzielić plik, bo kolumny oddziela w nim przecinek, a ułamki kropka. Zaimportuj go przez **Dane → Z pliku tekstowego/CSV**, wybierz przecinek jako ogranicznik i ustawienia regionalne angielskie.

## Prywatność

- Dane są wyłącznie w tej przeglądarce na tym urządzeniu. Aplikacja nie ma konta ani serwera i nigdzie ich nie wysyła.
- Nic się nie zapisuje, dopóki nie naciśniesz **Nagrywaj**.
- Nagrania **nie są szyfrowane**. Może je odczytać każdy, kto korzysta z Twojego profilu przeglądarki.
- **Nie ma kopii zapasowej.** Wyczyszczenie danych witryny usuwa nagrania, więc ważne wyeksportuj.
- Nagrania nie przenoszą się między urządzeniami, przeglądarkami ani adresami strony.

## Instalacja jako aplikacja

W Chrome na Androidzie otwórz menu i wybierz dodanie do ekranu głównego. Na komputerze użyj ikony instalacji w pasku adresu. Po pierwszym wczytaniu aplikacja otwiera się też bez internetu.

Nowa wersja pobiera się w tle i działa po ponownym otwarciu aplikacji.

## Gdy coś nie działa

| Objaw                                   | Co zrobić                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Przeglądarka nie obsługuje czujników    | Użyj Chrome na Androidzie albo Chrome lub Edge na Windowsie i adresu `https://`.                                                |
| Nie ma czujnika na liście               | Załóż zwilżony pasek H10 lub włącz Verity Sense. Zamknij Polar Flow i inne aplikacje, które mogą używać czujnika.               |
| Połączono, ale nie ma tętna             | Zwilż pasek albo popraw położenie czujnika i zapnij go ciaśniej.                                                                |
| Połączenie się zrywa                    | Podejdź bliżej, wyłącz Bluetooth w telefonie i sprawdź parowanie w systemie. Jeśli czujnik już tam jest, usuń go i dodaj znowu. |
| H10: tętno bez EKG                      | Sparuj H10 w systemie albo wyłącz jego tryb bezpieczny w Polar Flow.                                                            |
| Verity Sense: tętno bez odstępów        | Posiedź nieruchomo 30 sekund. Jeśli to nie pomoże, sparuj czujnik i sprawdź tekst w nawiasie na końcu komunikatu.               |
| Nie ma RMSSD i SDNN                     | Poczekaj na około 30 uderzeń bez ruchu.                                                                                         |
| Nagrywanie przerwane przez brak miejsca | Wyeksportuj i usuń stare sesje.                                                                                                 |

### Tekst w nawiasie przy Verity Sense

| Tekst                     | Znaczenie                               | Co zrobić                                                         |
| ------------------------- | --------------------------------------- | ----------------------------------------------------------------- |
| `status 2` lub `status 3` | czujnik teraz nie udostępnia odstępów   | Wyłącz go i włącz. Potem ewentualnie zaktualizuj w Polar Flow.    |
| `status 12`               | czujnik jest w innym trybie             | Włącz tryb z diodą przy symbolu serca.                            |
| `status 13`               | czujnik jest w ładowarce                | Zdejmij go z ładowarki.                                           |
| `timeout`                 | czujnik nie odpowiedział                | Zaakceptuj parowanie, a jeśli to nie pomoże, uruchom go ponownie. |
| inny tekst                | błąd Bluetooth przeglądarki lub systemu | Sprawdź parowanie. Zgłaszając problem, przepisz ten tekst.        |
