GOOGLE – SPAM-MELDEHILFE
Version 1.9.1 – Chrome-Erweiterung (Manifest V3)

WAS DIESE VERSION MACHT
- Behält die vorhandene Oberfläche und Bedienung der bisherigen Versionen bei.
- Bis zu 300 eindeutige URLs pro eingelesener Liste.
- Entfernt doppelte URLs; bei gültigen URLs werden Hostname und URL-Normalisierung berücksichtigt.
- Stapelgröße 1 bis 5 URLs.
- Auswahl einer Google-Kategorie aus der bestehenden Kategorienliste.
- Ein Klick auf „Automatisch vorbereiten“ trägt die URLs ein, wählt die Kategorie, klickt „Weiter“, wartet auf Schritt 2/2 und trägt dort den Meldungstext sowie – falls angegeben – den Markennamen als Suchanfrage ein.
- Der Standard-Meldungstext ist exakt vorgegeben und umfasst 252 Zeichen (Google-Grenze: 300 Zeichen).
- Speichert Eingaben sofort beim Tippen und den bestätigten Fortschritt lokal.
- Übernimmt vorhandene Einstellungen und den Fortschritt aus Version 1.4 bis 1.8.
- Pausiert bei erkennbarer CAPTCHA-Anzeige.
- Stoppt vor dem endgültigen Absenden. Jede Meldung muss von dir geprüft und auf Google selbst mit „Senden“ abgeschickt werden.

STANDARD-MELDUNGSTEXT (voreingestellt)
These domains repeatedly create spam backlinks to https://serhanos.de/ without our authorization. We did not request or approve these links. They appear in our Semrush backlink review as unrelated, low-quality or casino/spam sites. Please review these domains for manipulative link spam.

VOREINSTELLUNGEN IN 1.9.1
- Marke/Suchanfrage: Serhanos Juwelier
- Eigene Website: https://serhanos.de
- Kategorie: Die Seite enthält bezahlte Links
- Meldungstext: obiger englischer Standardtext (287 von 300 Zeichen)

INSTALLATION
1. ZIP-Datei entpacken.
2. In Chrome chrome://extensions öffnen.
3. Eine ältere Version der Spam-Meldehilfe dort entfernen oder ausschalten, damit nicht zwei Fenster erscheinen. Einstellungen und Fortschritt bleiben nur erhalten, wenn die neue Version denselben Ordnerpfad ersetzt; sonst die URL-Liste einfach neu einfügen.
4. Entwicklermodus einschalten (Schalter oben rechts).
5. „Entpackte Erweiterung laden“ wählen.
6. Den Ordner „serhano_spam_helper_v1_9_1“ auswählen.
7. Die Google-Spam-Meldeseite öffnen oder neu laden:
   https://search.google.com/search-console/report-spam

ABLAUF
1. Auf der Google-Spam-Meldeseite Kategorie und Meldungstext im Fenster der Erweiterung kontrollieren.
2. URLs (eine pro Zeile) einfügen. Maximal 300 eindeutige URLs pro Liste.
3. Stapelgröße 1 bis 5 wählen und „Liste laden / starten“ drücken.
4. „Automatisch vorbereiten“ drücken. Die Erweiterung füllt Schritt 1 aus, klickt „Weiter“ und füllt Schritt 2/2 aus.
5. Angaben prüfen, CAPTCHA selbst lösen und selbst auf Google „Senden“ klicken.
6. Erst nachdem Google eine Bestätigung gezeigt hat, in der Erweiterung „Abgeschickt – nächsten Stapel freigeben“ drücken. Die Erweiterung öffnet dann einen neuen Bericht und bereitet den nächsten Stapel selbstständig bis vor „Senden“ vor.
7. Schritte 5 und 6 wiederholen, bis die Liste abgearbeitet ist.

Erscheint ein CAPTCHA-Bilderrätsel, hält die Erweiterung an. CAPTCHA selbst lösen, „Fortsetzen“ drücken und erneut „Automatisch vorbereiten“ wählen.

SICHERHEIT UND GRENZEN
- CAPTCHA wird weder gelöst noch umgangen.
- Es wird kein finaler Senden-Klick automatisch ausgelöst.
- Die Erweiterung kann nicht selbst feststellen, ob Google eine Meldung angenommen hat. Der Fortschritt wird erst nach deiner ausdrücklichen Bestätigung erhöht.
- Wenn ein Formularfeld oder eine Kategorie nicht eindeutig erkannt bzw. bestätigt wird, hält die Erweiterung an und zeigt einen Hinweis. In diesem Fall den Schritt direkt auf Google erledigen und erneut „Automatisch vorbereiten“ drücken.
- Eine bloße Verlinkung auf die eigene Website ist noch kein Beweis für einen Spamverstoß. Jede Meldung muss sich auf eine konkrete, belegbare Verletzung der Google-Richtlinien beziehen.
- Die Kategorienauswahl muss zum tatsächlichen Verhalten der gemeldeten Seite passen.

BERECHTIGUNGEN
- storage: Speichert Einstellungen und Fortschritt lokal.
- Die Erweiterung läuft ausschließlich auf https://search.google.com/search-console/report-spam.
- Die frühere zusätzliche Host-Berechtigung für ganz search.google.com wurde entfernt; sie wird nicht benötigt.

FEHLERBEHEBUNG IN VERSION 1.9.0
- Hauptfehler behoben: Nach dem Klick auf „Weiter“ hielt die Erweiterung die noch sichtbaren URL-Felder von Schritt 1 für den nächsten Schritt und brach ab. Jetzt wartet sie, bis Schritt 2/2 wirklich erschienen ist, und füllt ihn im selben Durchgang aus.
- Kategorie: Auswahlfelder, deren Beschriftung neben dem eigentlichen Auswahlpunkt steht, wurden nicht als „ausgewählt“ erkannt; die Erweiterung blieb dann stehen. Jetzt wird der zugehörige Auswahlpunkt gefunden, höchstens je einmal angeklickt und die Auswahl geprüft.
- Kategorie und Meldungstext wurden beim Vorbereiten aus dem zuletzt gespeicherten Stand statt aus den sichtbaren Feldern genommen. Jetzt gilt immer, was im Fenster steht.
- URL-Felder werden auch erkannt, wenn Google die Beschriftung nicht direkt am Feld hat; zusätzliche URL-Felder werden abgewartet statt nach fester Zeit vorausgesetzt.
- Eingaben werden wie echte Tastatureingaben eingetragen und danach kontrolliert; baut Google die Felder neu auf, werden die URLs erneut eingetragen.
- Einstellungen wurden nur beim Drücken eines Knopfes gespeichert; jetzt sofort beim Ändern.
- Ein geänderter Meldungstext wurde bei jedem Neuladen zurückgesetzt; jetzt bleibt er erhalten (der Standardtext bleibt voreingestellt).
- Ein Stapel kann nur noch als erledigt bestätigt werden, wenn seine URLs wirklich von der Erweiterung eingetragen wurden. Kein Überspringen, kein doppeltes Zählen.
- Nach der Bestätigung wird der nächste Stapel automatisch in einem neuen Bericht vorbereitet.
- Wartet auf das verzögert geladene Formular, meldet Zeitüberschreitungen und Googles eigene Fehlermeldungen im Statusfeld.
- Die dauerhafte Seitenüberwachung, die Google verlangsamen konnte, wurde durch eine einfache CAPTCHA-Prüfung alle 1,2 Sekunden ersetzt.
- Verständliche Meldung, wenn die Erweiterung neu geladen wurde und die Seite neu geladen werden muss.

TESTSTATUS
Getestet wurde in Chrome (Chromium) mit der tatsächlich geladenen Erweiterung an einem Nachbau des Google-Formulars in zwei Bauweisen: Fenster sichtbar, Standardtext, Entfernen doppelter URLs, URL-Felder, Kategorie, „Weiter“, Meldungstext und Suchanfrage auf Schritt 2/2, Stapel mit 3/3/1 und 5 URLs, Pause und Fortsetzen, Neuladen, Bestätigen ohne Doppelzählung, Zurücksetzen, CAPTCHA-Pause, Fehlermeldungen. In keinem Test hat die Erweiterung „Senden“ ausgelöst.
Nicht getestet: das echte Google-Formular. Es ist nur mit angemeldetem Google-Konto erreichbar und stand in der Testumgebung nicht zur Verfügung. Bitte den ersten Durchgang mit einer einzelnen URL prüfen.
