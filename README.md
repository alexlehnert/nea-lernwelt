# Lernwelt

Alle Lern-Apps der Kinder an einem Ort, mit Anmeldung. Jedes Kind hat ein eigenes Konto: Fortschritt, Sterne, Edelsteine, Abzeichen, Serie und Tagesziel werden pro Kind in Supabase gespeichert und sind so auf jedem Gerät da.

## Mehrere Kinder

- Jedes Kind meldet sich mit seinem eigenen Namen an (Supabase-Konto `<name>@lernwelt.local`, siehe unten).
- Jedes Heft in [`hefte.js`](hefte.js) gehört zu einer Klassenstufe (`stufe`, ohne Angabe `gym5`). Ein Kind sieht nur die Hefte seiner Stufe.
- Welche Stufe ein Kind hat, steht in `LW_KINDER` in `hefte.js` (Nea: Gymnasium Klasse 5, Rubie: Grundschule Klasse 3) und lässt sich im Eltern-Bereich ändern. Für Stufen mit `gross: true` ist die Lernwelt größer und hat Vorlese-Knöpfe.
- Der Eltern-Bereich (Profil → Für Eltern) zeigt immer das angemeldete Kind: Lernzeit, Hefte, Tagesziel und Klassenstufe.

Fächer und Hefte stehen in [`hefte.js`](hefte.js).

**Gymnasium, Klasse 5 (Nea)**

| Fach | App | Datei |
|---|---|---|
| Englisch | English trainer | `englisch.html` |
| Mathe | Rechenheft | `rechenheft.html` |
| Mathe | Terme verstehen | `terme.html` |
| Mathe | Potenz-Quiz (2er- und 10er-Potenzen bis 20, Quadratzahlen bis 20²) | `potenzen.html` |
| Mathe | Rechengesetze der Addition (Kommutativ-, Assoziativgesetz, neutrales Element) | `rechengesetze.html` |
| Mathe | Klammer-Profi (GLN-Vorbereitung: Plus-/Minusklammer, Umstellen, Punkt vor Strich, Ausmultiplizieren, Ausklammern mit Faktor 1, Quadrat und verstecktem Faktor, Fehler finden, Regeln in Worten, Probe-GLN) | `klammern.html` |
| Mathe | Die Länge (Einheiten-Treppe km–µm, Film, Labor, Probe-Test) | `laenge.html` |
| Mathe | Masse, Zeit und Geld (Umrechnen, Zeitspannen, Kommaschreibweise, Verteilen/Messen, Sachaufgaben, Probe-GLN) | `groessen.html` |
| Englisch | Simple Present (Lernpfad, Übungen, Probe-Arbeit) | `simplepresent.html` |
| Biologie | Zellen-Expedition | `bio-expedition.html` |
| Biologie | Mikroskopier-Führerschein | `mikroskop.html` (Umleitung auf `bio-expedition.html`, siehe `vercel.json`) |
| Biologie | Das Skelett | `skelett.html` (Umleitung auf `bio-expedition.html`) |
| Biologie | Expedition Pflanzenzelle | `pflanzenzelle.html` |
| Erdkunde | Atlas-Detektiv | `atlas.html` |
| Musik | Notenwerkstatt | `noten.html` |
| Musik | Rhythmuswerkstatt (Notenlängen) | `rhythmus.html` |
| Musik | Glockenspiel (frei spielbar, ganzer Bildschirm) | `glockenspiel.html` |
| Ethik | Gemeinsam stark (Thema Gewalt: erkennen, fair streiten, Hilfe holen) | `gewalt.html` |
| Deutsch | Bildergeschichte (Lernpfad zum Erzählen nach Bildern, Comics in `bilder/bg/`, gezeichnet mit `tools/bildergeschichte_comics.py`) | `bildergeschichte.html` |
| Deutsch | Satzwerkstatt (Wortarten, Fälle, Zeitformen, Satzglieder mit Umstellprobe, Nebensatz, Wortbau, Probe-GLN) | `satzwerkstatt.html` |
| Deutsch | Rechtschreib-Werkstatt (Strategien, s-Laut, Vokallänge, Groß/klein, Kommas, wörtliche Rede, Hör-Diktat, Probe-GLN) | `rechtschreibung.html` |

**Grundschule, Klasse 3 (Rubie)**

| Fach | App | Datei |
|---|---|---|
| Deutsch | Rubies Schatzsuche (Wortarten, groß/klein, doppelte Mitlaute, ie) | `schatzsuche.html` |
| Deutsch | Lese- und Hör-Detektivin (Lese- und Hörverstehen für die GLN: 7 Lese-Kapitel, 2 Hör-Kapitel mit Vorlesen, Lese-Ecke, Probe-GLN) | `lesenhoeren.html` |
| Sachunterricht | Länder-Reise (16 Bundesländer und Hauptstädte, Karte) | `bundeslaender.html` |
| Sachunterricht | Deutschlands Nachbarn (Nachbarländer und Hauptstädte, Karte) | `nachbarn.html` |
| Musik | Holsts Planeten (Gustav Holst, „Die Planeten“, Hör-Quiz mit freien Aufnahmen von Wikimedia Commons) | `planeten.html` |

Die Aufnahmen in „Holsts Planeten“ sind frei verwendbar (Wikimedia Commons: Blasorchester der US Air Force als Werk der US-Regierung, Saturn und Neptun von 1923 mit Holst als Dirigent) und werden direkt von upload.wikimedia.org geladen.

Die Karte der Länder-Reise ist aus [deutschlandGeoJSON](https://github.com/isellsoap/deutschlandGeoJSON) (Daten: DIVA-GIS) vereinfacht.

## Einrichten (einmalig, ca. 15 Minuten)

### 1. Supabase (Konten und Datenbank)

1. Auf [supabase.com](https://supabase.com) kostenlos anmelden und ein neues Projekt anlegen (Region z. B. Frankfurt).
2. Links **SQL Editor** öffnen, den Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und **Run** klicken.
3. **Authentication → Sign In / Providers → Email**: „Allow new users to sign up“ ausschalten. So kann sich niemand Fremdes ein Konto anlegen.
4. **Authentication → Users → Add user → Create new user**: für jedes Kind ein Konto anlegen.
   - E-Mail: `nea@lernwelt.local` (der Teil vor dem @ ist der Anmeldename)
   - Passwort: frei wählen
   - **Auto Confirm User** anhaken
5. **Project Settings → API** (bzw. „Data API“ und „API Keys“): die **Project URL** und den **anon / public** Key kopieren.

### 2. Vercel (Hosting)

1. Auf [vercel.com](https://vercel.com) mit GitHub anmelden, **Add New → Project** und das Repo `nea-lernwelt` importieren.
2. Framework Preset: **Other**. Build-Einstellungen leer lassen.
3. Unter **Environment Variables** eintragen:
   - `SUPABASE_URL` = die Project URL
   - `SUPABASE_ANON_KEY` = der anon / public Key
4. **Deploy** klicken. Danach kann sich Nea auf der Vercel-Adresse mit Name `nea` und Passwort anmelden.

## So funktioniert es

- Die Apps sind unverändert und speichern ihren Stand wie bisher im Browser (`localStorage`).
- `sync.js` wird in jede Seite geladen. Nach dem Login holt es den Stand aus Supabase und schickt jede Änderung gebündelt zurück, auch beim Verlassen der Seite.
- **Mehrere Geräte:** Hat ein anderes Gerät inzwischen gespeichert, führt `sync.js` beide Stände zusammen: Lernzeit wird addiert, bei Sternen und Bestwerten zählt der höhere, Listen werden vereinigt (Regeln bei `merge` in `sync.js`).
- **Keine Verbindung:** Es wird weiter im Browser gespeichert, oben erscheint ein kleiner Hinweis und `sync.js` versucht es immer wieder. Bevor der Stand einmal geladen wurde, wird nichts hochgeladen.
- **Abmelden** geht erst, wenn alles gespeichert ist (oder mit „Trotzdem abmelden“), und meldet nur dieses Gerät ab. Meldet sich am selben Gerät ein anderes Kind an, wird der lokale Stand vorher geleert.
- `api/config.js` gibt die Supabase-Adresse und den öffentlichen Key aus den Vercel-Variablen aus. Der Key darf öffentlich sein: Durch Row Level Security sieht jedes Kind nur seine eigenen Daten.
- Ohne Anmeldung leitet jede App auf die Startseite um.

## Eine neue App hinzufügen

1. Die HTML-Datei ins Repo legen.
2. Direkt nach `<meta charset=...>` diese drei Zeilen einfügen:
   ```html
   <script src="/api/config"></script>
   <script src="/vendor/supabase-js-2.121.0.js"></script>
   <script src="/sync.js"></script>
   ```
   Für `$`, `rand`, `shuffle`, `esc`, `load`/`save` und die Töne danach `<script src="/lernwelt-basis.js"></script>` einbinden, statt sie zu kopieren (Beschreibung oben in der Datei).
3. Für den Zurück-Knopf die `lw-bar`-Leiste aus einer der vorhandenen Apps direkt nach `<body>` kopieren.
4. Für den Lernwelt-Look `tools/looks/<app>.css` anlegen und die App in `tools/lw_look.py` (APPS) eintragen, dann `python3 tools/lw_look.py` ausführen. Das bindet `lernwelt-app.css` und `lernwelt-app.js` ein und stellt die Farben und Schriften der App auf die der Lernwelt um. Benutzt die App die üblichen Übungs-Klassen (`.opt`, `.fb`, `.go`, `.chip` …), reicht `/* @kit */` in der ersten Zeile, dann gelten die gemeinsamen Übungs-Bausteine aus `lernwelt-kit.css`.
   In Übungen mit Runden: Rückmeldung und Weiter-Knopf mit `lwSheet(container, richtig, [rückmeldung, weiterKnopf])` zeigen (feste Leiste unten), den Beenden-Knopf `id="quit"` nennen (dann blendet die Lernwelt während der Runde alles außer der Aufgabe aus). Kein eigenes Zurücksetzen in der App: das geht im Eltern-Bereich.
   Chat-Aufgabe (wie der Klassenchat in Ethik): `<script src="/lernwelt-chat.js"></script>` einbinden und `lwChat(container, {title, fach, lines, onEnd})` aufrufen. Der Chat läuft Nachricht für Nachricht ab, an Lücken in Neas Nachrichten tippt sie einen Vorschlag an oder schreibt das Wort selbst. Beschreibung der Felder oben in [`lernwelt-chat.js`](lernwelt-chat.js), Beispiele: die Grammatik-Chats in `englisch.html` (`CHATS`) und die Himmelsrichtungs-Chats in `atlas.html` (`DCHATS`). Für Seiten ohne Runden gibt es `lwChatPanel(container, {fach, chats, onEnd})` mit Auswahl und „Chat starten“ (Terme im Alltag, Zell-Chat in der Pflanzenzelle).
5. In `hefte.js` einen Eintrag in `LW_HEFTE` anlegen: Fach, Thema, Name, eine Zeile Beschreibung und die Kapitel. Wenn die App etwas in `localStorage` speichert, den Schlüssel als `key` angeben, dann zeigt die Lernwelt „angefangen“ an. Ein neues Fach kommt in `LW_FAECHER` und erscheint, sobald es ein Heft hat.

## Lernkonzept: Lernpfad, Entdecken, Großer Test

- Die Heft-Seite der Lernwelt ist die einzige Startseite eines Hefts. Der Lernpfad (Kapitel der Reihe nach) ist der Hauptweg.
- Darüber stehen bis zu zwei Kacheln aus `hefte.js`: `entdecken` (Modell zum Antippen, ohne Sterne) und `test` (gemischte Runde über alle Kapitel; die App meldet den Bestwert unter `test.kap`, er zählt für Sterne und Edelsteine, aber nicht als Kapitel).
- Ein Kapitel beginnt mit einem kurzen Lernteil, dann „Jetzt üben“. Raus geht es immer eine Ebene hoch: Runde → Kapitel → Heft-Seite.
- Apps starten mit `lwStart('home', kapitelSprung)` (aus `lernwelt-app.js`): Mit Anker springt die App ins Kapitel, und `home()` führt danach zur Heft-Seite statt in die eigene Übersicht.

## Aufbau der Startseite

- **Lernen:** Begrüßung mit Avatar, „Weitermachen“ mit dem zuletzt geöffneten Heft, alle Fächer, Links zum Nachschlagen.
- **Fächer → Fach:** die Lernhefte des Fachs, nach Thema gruppiert, mit Suche und Filter (angefangen, neu).
- **Heft:** was im Heft steckt, als Kapitel-Pfad, und der Knopf zum Öffnen.
- **Für Eltern** (Profil → Für Eltern, mit kleiner Rechenaufgabe gesperrt): Lernzeit der Woche, Fortschritt pro Heft, Tagesziel, Fortschritt eines Hefts zurücksetzen.
- **Kapitel anspringen:** Steht in `hefte.js` beim Heft `anker`, öffnen Heft-Pfad und „Weitermachen“ die App mit `#<anker>`. Die App liest den Anker beim Start (`kapitelSprung()` am Ende der App) und startet direkt das Kapitel.
- **Profil:** Avatar als Figur (Tier, Farbe, Augen, Mund, Extras, Hintergrund) oder eigenes Bild, Spitzname, Lieblingsfach, Motto, Abmelden. Gespeichert unter `lernwelt-profil` und `lernwelt-avatar-bild` (auf 256 × 256 Pixel verkleinert) und wie alles andere über `sync.js` im Konto.

## Sicherheit und Datenschutz

- Keine fremden Skripte oder Schriften: Supabase-Bibliothek und d3 liegen in `vendor/`, alle Schriften in `fonts/` (`fonts/fonts.css`). Beim Aktualisieren die Versionsnummer im Dateinamen ändern, die Dateien werden dauerhaft zwischengespeichert.
- `vercel.json` setzt die Sicherheits-Header. Die Content-Security-Policy erlaubt nur die eigene Seite, Supabase und die Musik von Wikimedia. Braucht ein neues Heft einen anderen Server, muss er dort eingetragen werden.
- Alles, was ein Kind eintippt oder was aus dem Speicher kommt, vor `innerHTML` mit `esc()` absichern.
- Änderungen an `supabase/schema.sql` wirken erst, wenn sie im SQL Editor ausgeführt wurden.

## Tests

`cd tests && npm install && npx playwright install chromium && npm test`

- `sync.test.js`: Speichern, zwei Geräte, Ausfälle, Abmelden, gegen ein nachgespieltes Supabase.
- `seiten.test.js`: Jede Seite und jeder Kapitel-Link startet in Handybreite ohne Fehler und ohne fremde Server.

Beides läuft auf GitHub bei jedem Pull Request.
