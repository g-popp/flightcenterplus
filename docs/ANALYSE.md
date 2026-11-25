# Analyse der bestehenden Oberfläche (Mitgliederbereich)

Stand: 25.11.2026 · Version der Altanwendung: 2026.07.11 · analysiert mit einem Flugschüler-Zugang der
Motorflugschule Egelsbach (nur lesend, keine Daten verändert).

## Aufbau heute

**Hauptnavigation (oben):** Übersicht · Mein Profil · Motorflugschule Egelsbach · Berichte & Statistiken · Hilfe · Abmelden
Kopfzeile zeigt zusätzlich Uhrzeit (UTC/LCL) und Dämmerung (UTC).

**Mein Profil (Seitenleiste):** Meine Daten · Mein Trainingsstand · Mein Flugbuch · Meine Abrechnungen ·
Personenkonto · Akontozahlung · Meine Bestellungen · Technische Ausbildung · Meine Ausbildung ·
Einstellungen · Datenverwendung · Meine Anmeldungen · Seminarangebote · Meine Seminare · V-Tower

**Motorflugschule (Seitenleiste):** Terminkalender · News · Reservierungen · Dokumente

### Übersicht (Dashboard)
Verschiebbare Widgets mit Tabellen: Meine Lizenzen (Trainingsstand 90 Tage / 6 Monate / 2 Jahre, je Starts
und Flugzeit), Meine Reservierungen (inkl. „Jetzt beenden“), Meine letzten Flüge, Meine Konten
(Personenkonto, Akontozahlung), Termine, Reservierungen, News, Dokumente, Berichte und Statistiken.

### Reservierungen
- Zeitleiste: Zeilen = 22 Ressourcen (Flugzeuge, *CHARTER*, *SIMULATOR*, Heimatplatz EDFE/EDFB/EDFC),
  Spalten = Tage. Zeiträume: Tag, 2/3 Tage, 1–4 Wochen. Lange Sperrungen (Wartung) als rote Balken.
- „Neu“ → *Neue Reservierung* oder *Neue Anfrage*.
- Formular: LFZ/Ressource*, Pilot*, Beginn (LCL)*, Ende (LCL)*, Geplante Flugzeit, Fluglehrer,
  Freie Plätze, Kommentar. Voreinstellung 00:00–24:00 (!).
- Liste: LFZ, Person, Von, Bis, Art, Kommentar, Warteliste; Aktion „Reservierung beenden“.

### Mein Flugbuch
- Tabelle mit 15 Spalten: Datum, Lfz., Pilot, Begleiter/FI, Start, Landung, Flugzeit, Startort, Landeort,
  Landungen, S.-Art (E), Flugart (S/SCH…), Abr. (P/K), Firma, Bemerkung.
- Summenzeile: Anz. Flüge, Landungen, Flugzeit, Blockzeit, Dual-Time, Flugdienstzeit.
- „Neuer Flug“: Luftfahrzeug, Startart (inkl. Segelflug-Startarten), Flugart (~70 Einträge, viele dreifach
  je Firma), Pilot, Begleiter, Flugdatum, Zeiten **UTC** (Off-Block, Start, Landung, On-Block), Flugzeit,
  Blockzeit, Startort, Landeort, Landungen, Strecke (km), Abrechnungsart, Flugbuch von, Bemerkungen.

### Mein Trainingsstand
Matrix 90 Tage / 6 Monate / 1 / 2 / 3 Jahre × Starts/Flugzeit je Kategorie (Schulung, Summe);
Lizenz (Schüler), Medical (LAPL, Ablaufdatum), ZÜP, Klassenberechtigung SEP, Flugfreigabe,
Freigaben für Simulatoren (FNPT-II).

### Finanzen
- Meine Abrechnungen: Nr., Datum, Empfänger, Titel (Flugabrechnung, Gebührenabrechnung), Versendeart,
  Betrag, Lastschrift.
- Personenkonto / Akontozahlung: Kontoauszug mit laufendem Saldo, je Rechnung mehrere Buchungen.

### Weitere
Meine Ausbildung (Lehrplan „PPL(A) gem. EASA Part-FCL“, Fortschritt Praxis/Theorie), Terminkalender
(inkl. ICS-Export), Dokumente (Ordner: Pilot's Info, Ausbildungsunterlagen), Einstellungen
(Mail-Benachrichtigungen), Seminarangebote, V-Tower (Link/QR-Code).

## Hauptprobleme

1. **Nicht mobil nutzbar:** Tabellen laufen aus dem Bildschirm, die Reservierungs-Zeitleiste ist auf dem
   Smartphone kaum bedienbar, Navigation steckt hinter einem Hamburger-Menü.
2. **Keine klare nächste Aktion:** Das Dashboard zeigt Rohdaten statt Antworten
   („Wann fliege ich als Nächstes? Darf ich fliegen? Was kostet es?“).
3. **Überladene Formulare:** Flugart-Liste mit ~70 Einträgen, irrelevante Felder (Segelflug-Startarten),
   unnötige Pflichtangaben; Reservierung startet mit 00:00–24:00.
4. **Kryptische Kürzel:** S, SCH, P, K, E, LCL/UTC, „LFZ/Ressource“ ohne Erklärung.
5. **Zersplitterte Informationen:** Trainingsstand, Ausbildung, Flugbuch und Abrechnung liegen auf
   getrennten Seiten ohne Querbezüge.
6. **Veraltete Optik:** Kleine Klickflächen, wenig Hierarchie, kein Dunkelmodus.

## Lösungsansatz der Demo

- **Mobile-first:** Bottom-Navigation (Übersicht, Reservierung, Flugbuch, Flotte, Mehr), Sidebar ab Desktop;
  Bottom-Sheets statt Popups; große Touch-Ziele.
- **Übersicht als „Cockpit“:** Nächste Reservierung mit Countdown, Ampel „Darf ich fliegen?“
  (Medical, ZÜP, Flugfreigabe), Tageslicht/Dämmerung, Kontostand, Ausbildungsfortschritt.
- **Reservierung:** Tagesansicht pro Flugzeug mit freien Slots, Antippen = buchen; Live-Prüfung
  auf Überschneidungen, Wartung, Freigaben und Fluglehrer-Verfügbarkeit.
- **Flug erfassen in 3 Schritten**, sinnvolle Vorbelegung aus der Reservierung, Flugart als kurze Auswahl
  (häufige zuerst) statt 70er-Liste, Zeiten in Ortszeit mit UTC-Anzeige, automatische Kostenschätzung.
- **Klartext statt Kürzel**, Kürzel nur als Zusatz.
