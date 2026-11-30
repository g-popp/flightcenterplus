# FlightCenterPlus – neues Frontend (Demo)

Klickbarer Entwurf für ein neues, mobilfreundliches Frontend von
[flightcenterplus.de](https://flightcenterplus.de), am Beispiel des Mitgliederbereichs der
Motorflugschule Egelsbach aus Sicht eines Flugschülers.

> **Demo:** Alle Daten sind Beispieldaten (erfundene Personen, Demo-Preise) und werden nur im Browser
> gespeichert (`localStorage`). Es gibt keine Verbindung zum Live-System.

## Starten

```bash
npm install
npm run dev        # http://localhost:3000
# oder als Produktions-Build
npm run build && npm start
```

### Online-Demo (GitHub Pages)

Jeder Push auf den Demo-Branch baut über `.github/workflows/deploy-pages.yml` einen statischen Export
(`GITHUB_PAGES=true`, Basis-Pfad `/flightcenterplus`) und veröffentlicht ihn unter
`https://g-popp.github.io/flightcenterplus/`. Einmalig nötig: *Settings → Pages → Source: GitHub Actions*.

Lokal testen: `GITHUB_PAGES=true PAGES_BASE_PATH=/flightcenterplus npx next build` erzeugt den Ordner `out/`.

Auf der Startseite einfach auf **Anmelden** tippen; die Zugangsdaten sind vorausgefüllt.
Unter *Mein Profil → Demo-Daten zurücksetzen* lässt sich der Ausgangszustand wiederherstellen.

## Was die Demo zeigt

| Bereich | Highlights |
| --- | --- |
| **Übersicht** | Nächste Reservierung mit „Jetzt beenden“ / „Flug erfassen“, Flugbereitschaft (Medical, ZÜP, Freigabe), Trainingsstand, Ausbildungsfortschritt, Konten, Termine, News |
| **Reservierung** | Tages-Zeitleiste aller Ressourcen, auf dem Smartphone wischbar; freie Zeit antippen = buchen; Live-Prüfung (Überschneidung, Wartung, Freigabe, Fluglehrer belegt, Dämmerung) |
| **Flugbuch** | Monatsgruppen, Summen (Flug-/Blockzeit, Landungen, Dual/Solo), Suche & Filter, CSV-Export, „Flug erfassen“ in 3 Schritten mit Kostenvorschau und automatischer UTC-Umrechnung |
| **Flotte** | Status, Belegung, Wartungsintervall, Mängel, Detailseite pro Flugzeug, „Mangel melden“ (flugrelevant ⇒ Sperre) |
| **Ausbildung** | PPL(A)-Lehrplan (Übungen nach EASA), Theorie-Fächer, Mindestanforderungen FCL.210.A |
| **Finanzen** | Personenkonto & Akontozahlung mit laufendem Saldo, Abrechnungen mit Positionen |
| **Weitere** | Termine (An-/Abmelden, ICS-Export), Personen, Instandhaltung, Dokumente, Profil |

Die Analyse der bisherigen Oberfläche und die daraus abgeleiteten Designentscheidungen stehen in
[`docs/ANALYSE.md`](docs/ANALYSE.md).

## Technik

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) · React 19 · TypeScript
- Tailwind CSS 4 mit Design-Tokens (`src/app/globals.css`); helles Schema als Standard, dunkel im Profil wählbar
- Icons: [lucide-react](https://lucide.dev) (sparsam), Schrift: IBM Plex Sans (lokal eingebunden)

### Gestaltung

Bewusst sachlich wie eine Fachanwendung: Marineblau des bisherigen Auftritts, neutrale Grautöne, kleine
Radien, Panels mit Kopfzeile, echte Tabellen. Keine Farbverläufe, Emojis oder dekorativen Effekte.

```
src/
  app/
    page.tsx              Anmeldung
    (app)/                Mitgliederbereich mit App-Shell (Sidebar / Tab-Leiste)
      uebersicht/  reservierung/  flugbuch/  flotte/[id]/  ausbildung/
      finanzen/  termine/  personen/  instandhaltung/  dokumente/  profil/
  components/             App-Shell, Formulare (Reservierung, Flug, Mangel), UI-Bausteine
  lib/
    seed.ts               Beispieldaten
    store.tsx             Demo-Zustand (React Context + localStorage)
    selectors.ts          Fachlogik: Prüfungen, Trainingsstand, Salden
    sun.ts                Sonnenauf-/-untergang & bürgerliche Dämmerung
```

## Nächste Schritte (Vorschlag)

1. Feedback der Flugschule zu Navigation und Abläufen einholen.
2. Anbindung an die bestehende Vereinsflieger/FlightCenterPlus-REST-API (Login, Reservierungen, Flugbuch).
3. Rollen-Ansichten für Fluglehrer, Werkstatt und Verwaltung.
4. PWA (Offline-Startkladde, Push-Erinnerungen).
