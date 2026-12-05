BING INTERAKTIONS-DEMO 1.1.0

NEU IN 1.1.0 – MENSCHLICHES VERHALTEN
- Maus bewegt sich auf geschwungenen Kurven (Bezier) mit zufälliger
  Geschwindigkeit statt gerader Linien.
- Klicken mit menschlichem Rhythmus: Hover, kurze Pause, Drücken,
  Loslassen statt einem einzigen Klick.
- Suchbegriff wird Zeichen für Zeichen mit natürlicher Tipprhythmik
  eingegeben, inklusive gelegentlicher Tippfehler mit sofortiger Korrektur.
- Lesepausen vor dem Tippen und auf der Ergebnisseite.
- Scrollen in zufälligen Schritten mit gelegentlichem Zurückscrollen
  (wie ein Mensch, der etwas erneut liest).
- Alle Wartezeiten sind zufällig und nie gleich lang.
- Der Ablauf (max. 10 Läufe, Pause 10 Sekunden bis 60 Minuten,
  Start/Pause/Fortsetzen/Stopp) bleibt unverändert.

FEHLERBEHEBUNG GEGENÜBER 1.0.1
- Die Hintergrundsteuerung wartet beim Senden von Befehlen auf das Laden des
  Bing-Inhaltsskripts, statt bei einem Timing-Rennen sofort abzubrechen.
- Wenn der erste Ladehinweis vor dem Speichern des Laufzustands eintrifft,
  wird der bereits geladene Tab nachträglich erkannt.
- Nach der sichtbaren Eingabe wird die Bing-Ergebnisseite direkt über /search
  geöffnet. Dadurch hängt der Ablauf nicht mehr davon ab, ob Bing sein
  internes Formular-submit verarbeitet.
- Die Ergebnisseite wird ebenfalls mit einer kurzen Wiederholungsprüfung
  angesprochen, bevor das Scrollen startet.
- Der Status zeigt ausdrücklich, ob Bing geöffnet, getippt, zur Ergebnisseite
  gewechselt oder gescrollt wird.

FUNKTIONEN
- Bing wird im eigenen Tab geöffnet.
- Sichtbarer, als Demo markierter Seitenzeiger.
- Suchbegriff wird sichtbar in das Bing-Suchfeld geschrieben.
- Die Suche öffnet anschließend die Bing-Ergebnisseite.
- Der Demo-Zeiger wird angezeigt und die Ergebnisseite wird gescrollt.
- 1 bis maximal 10 Bing-Durchläufe.
- Pause frei einstellbar: 10 Sekunden bis 60 Minuten (Eingabe als Zahl plus Einheit).
- Start, Pause, Fortsetzen, Stopp und Fortschrittsanzeige.

WICHTIGE GRENZEN
- Die Cursor-Grafik ist eine Animation innerhalb der Bing-Seite und bewegt
  nicht die echte Maus des Macs.
- Tastaturereignisse sind synthetisch und werden als solche erkannt.
- Die Demo ist transparent; keine Tarnung oder Umgehung von Erkennungssystemen.
- Maximal 10 Bing-Suchläufe.
- In entpackt geladener Erweiterung sind 10-Sekunden-Alarme möglich; Chrome kann Alarme dennoch verzögern. Bei gepackten Erweiterungen erzwingt Chrome mindestens 30 Sekunden.
- Chrome kann geplante Pausen verzögern; Bing kann seine Oberfläche ändern.

INSTALLATION / AKTUALISIERUNG
1. ZIP vollständig entpacken.
2. Chrome öffnen und chrome://extensions aufrufen.
3. Die bestehende Bing Interaktions-Demo entweder entfernen oder im
   Erweiterungsordner den Pfad zur neuen Version verwenden.
4. „Entwicklermodus“ einschalten.
5. „Entpackte Erweiterung laden“ anklicken und den Ordner
   „Bing-Interaktions-Demo-1.0.2“ auswählen.
6. Wenn die Erweiterung bereits aus diesem Ordner geladen ist, auf der
   Erweiterungsseite auf „Neu laden“ klicken.
7. Das Erweiterungssymbol öffnen, einen Begriff eingeben und mit 1 Lauf testen.

FEHLERBEHEBUNG
- Prüfen, dass im ausgewählten Ordner manifest.json direkt liegt.
- Nach dem Aktualisieren unbedingt auf chrome://extensions auf „Neu laden“
  klicken oder die alte Version entfernen und den neuen Ordner laden.
- Im Popup die Statusmeldung beachten. Sie unterscheidet nun zwischen
  Bing-Start, Eingabe, Ergebnisseite und Scrollphase.
- Bei einer Bing-Bestätigungs- oder Blockseite stoppen und manuell prüfen.
