/*
 * Katalog der Lernwelt: alle Fächer und Lernhefte.
 * Ein neues Heft = ein neuer Eintrag in HEFTE. Ein Fach taucht auf der Startseite auf,
 * sobald es mindestens ein Heft hat.
 *
 * Felder eines Hefts:
 *   id     Dateiname ohne .html
 *   fach   id aus FAECHER
 *   thema  Überschrift, unter der das Heft im Fach steht
 *   name, info  Titel und eine Zeile Beschreibung
 *   key    localStorage-Schlüssel der App (optional); ist er gesetzt, gilt das Heft als „angefangen“
 *   kapitel  was im Heft drin ist, in der Reihenfolge der App. Die Namen müssen zu dem passen, was die App
 *            über LW.kapitel meldet (Skript am Ende der App-Datei).
 *   anker    optional: Abschnitts-ids der App, damit die Lernwelt direkt ins Kapitel springt
 *   abzeichen  Name des Abzeichens, das es gibt, wenn alle Kapitel 3 Sterne haben
 *   stufe  für welche Klassenstufe das Heft ist (id aus LW_STUFEN, ohne Angabe 'gym5')
 *   bald   optional: Heft ist angekündigt, aber noch nicht fertig (dann ohne App-Datei)
 *   teilt  optional: die App teilt ihren Speicher mit anderen Heften; Zurücksetzen setzt dann nur die Marke <id>-zuruecksetzen
 *   entdecken  optional {a, t, s}: Kachel „Entdecken“ auf der Heft-Seite (Anker a in der App, Titel, eine Zeile), ohne Sterne
 *   test   optional {a, kap, s}: Kachel „Großer Test“ (Anker a; kap = Name, unter dem die App den Test meldet; zählt nicht als Kapitel)
 *   von    optional: Heft war früher Teil von Heft <von>; dessen Kapitel-Fortschritt wird einmal (per Kapitelname) übernommen
 *   frei   optional {t, s}: große Kachel „frei spielen/üben“ oben auf der Heft-Seite; ein Heft ganz ohne kapitel ist ein reines Übungs-Heft
 *   fragen optional true: Heft-Seite zeigt „Fragen pro Runde“ (Normal/10/15/20); die App liest die Wahl mit lwFragen(n)
 */
// Klassenstufen. Jedes Kind sieht nur die Hefte seiner Stufe (einstellbar im Eltern-Bereich).
window.LW_STUFEN = [
  { id: 'gym5', name: 'Klasse 5', lang: 'Gymnasium, Klasse 5' },
  { id: 'gs3',  name: 'Klasse 3', lang: 'Grundschule, Klasse 3', gross: true }
];
// Welche Stufe ein Kind hat, solange im Eltern-Bereich nichts anderes eingestellt ist (Anmeldename → Stufe)
window.LW_KINDER = { nea: 'gym5', rubie: 'gs3' };

window.LW_FAECHER = [
  { id: 'mathe',    cls: 'ma',  name: 'Mathe' },
  { id: 'englisch', cls: 'en',  name: 'Englisch' },
  { id: 'biologie', cls: 'bio', name: 'Biologie' },
  { id: 'erdkunde', cls: 'geo', name: 'Erdkunde' },
  { id: 'musik',    cls: 'mu',  name: 'Musik' },
  { id: 'deutsch',  cls: 'de',  name: 'Deutsch' },
  { id: 'ethik',    cls: 'eth', name: 'Ethik' },
  { id: 'sachunterricht', cls: 'su', name: 'Sach\u00ADunterricht' }
];

window.LW_HEFTE = [
  { id: 'terme', abzeichen: 'Term-Entdeckerin', fach: 'mathe', thema: 'Terme', name: 'Terme verstehen',
    info: 'Antippen, verschieben, ausprobieren: was ein Term ist',
    kapitel: ['Was ist ein Term?', 'Zahlen einsetzen', 'Terme im Alltag', 'Wie heißen die Teile?'],
    anker: ['was', 'einsetzen', 'alltag', 'namen'],
    entdecken: { a: 'alles', t: 'Alles auf einer Seite', s: 'Die ganze Lernseite zum Ausprobieren' } },
  { id: 'rechenheft', abzeichen: 'Potenz-Profi', fach: 'mathe', thema: 'Terme', name: 'Rechenheft',
    info: 'Terme und Potenzen üben, Schritt für Schritt', key: 'mathe-rechenheft-5-v1',
    kapitel: ['Terme üben', 'Potenzen üben', 'Auswendig-Quiz: 2er- und 10er-Potenzen'],
    anker: ['terme', 'potenzen', 'quiz'] },
  { id: 'potenzen', fragen: true, abzeichen: 'Hochzahl-Heldin', fach: 'mathe', thema: 'Potenzen', name: 'Potenz-Quiz',
    info: '2er- und 10er-Potenzen bis Hochzahl 20 und die Quadratzahlen bis 20² auswendig, mit Zahlennamen zum Anhören', key: 'potenz-quiz-v1',
    kapitel: ['2er-Potenzen bis 2¹⁰', '2er-Potenzen bis 2²⁰', '10er-Potenzen bis 10²⁰', 'Namen der großen Zahlen', 'Hör-Quiz', 'Quadratzahlen bis 20²'],
    anker: ['zwei1', 'zwei2', 'zehn', 'namen', 'hoeren', 'quadrat'],
    entdecken: { a: 'tafel', t: 'Hörtafel', s: 'Alle Potenzen in einer Liste zum Anhören' },
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alle Potenzen, Namen und Quadratzahlen gemischt' } },
  { id: 'rechengesetze', fragen: true, abzeichen: 'Gesetzes-Hüterin', fach: 'mathe', thema: 'Rechengesetze', name: 'Rechengesetze der Addition',
    info: 'Tauschen, Klammern umsetzen, plus 0: die drei Gesetze aus dem Regelheft zum Ziehen und Ausprobieren', key: 'rechengesetze-v1',
    kapitel: ['Mein Regelheft', 'Tauschen erlaubt? (K⁺)', 'Klammer-Karussell (A⁺)', 'Die neutrale Null (N⁺)', 'Geschickt rechnen', 'Gesetz-Detektivin', 'Hilf im Klassenchat'],
    anker: ['regeln', 'tauschen', 'klammern', 'null', 'geschickt', 'detektiv', 'chat'],
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alle drei Gesetze gemischt' } },
  { id: 'klammern', fragen: true, abzeichen: 'Klammer-Profi', fach: 'mathe', thema: 'Rechengesetze', name: 'Klammer-Profi',
    info: 'Fit für den GLN: Plus- und Minusklammer, Umstellen, Punkt vor Strich, Ausmultiplizieren und Ausklammern mit allen Tricks (Buch S. 85–105)', key: 'klammer-profi-v1',
    // Lernpfad von leicht nach schwer (CH in klammern.html), Probe-GLN als Großer Test
    kapitel: ['Mein Regelheft', 'Plus- und Minusklammer', 'Minus-Sammlerin', 'Umstellen mit Rucksack', 'Klammer, Potenz, Punkt, Strich', 'Faktoren-Partner',
      'Ausmultiplizieren', 'Ausklammern', 'Drei Tricks', 'Fehler-Detektivin', 'Regeln in Worten', 'Erklär-Chat'],
    anker: ['regeln', 'klammer', 'sammeln', 'umstellen', 'reihenfolge', 'partner', 'ausmulti', 'ausklammern', 'tricks', 'detektiv', 'worte', 'chat'],
    test: { a: 'mix', kap: 'Probe-GLN', s: '15 Aufgaben aus allen Kapiteln, wie in der Arbeit' } },
  { id: 'laenge', fragen: true, abzeichen: 'Meter-Meisterin', fach: 'mathe', thema: 'Größen', name: 'Die Länge',
    info: 'Von km bis µm: die Einheiten-Treppe mit Film zum Anhören verstehen (runter mal 10, rauf durch 10) und umrechnen, bis es von allein geht', key: 'laenge-v1',
    // Lernpfad (CH in laenge.html): Film, Grundlagen, Treppe, Umrechnen mit Denk-Schritt, dann ohne Stütze, Chat und Blitz-Training
    kapitel: ['Film: Die Einheiten-Treppe', 'Was ist eine Größe?', 'Messen heißt zählen', 'Die Einheiten-Treppe', 'Zoom in den Meter', 'Eine Stufe runter: mal 10', 'Eine Stufe rauf: durch 10',
      'Mehrere Stufen: 100 und 1000', 'Kilo und Mikro: · 1000', 'Gemischte Einheiten', 'Welche Einheit passt?', 'Vergleichen und ordnen', 'Rechnen mit Längen', 'Fehler-Detektivin', 'Erklär-Chat', 'Blitz-Training'],
    anker: ['film', 'groesse', 'messen', 'treppe', 'zoom', 'runter', 'rauf', 'stufen', 'riesen', 'gemischt', 'einheit', 'vergleich', 'rechnen', 'detektiv', 'chat', 'blitz'],
    entdecken: { a: 'labor', t: 'Treppen-Labor', s: 'Zwei Einheiten antippen und sehen, wie man umrechnet, mit Merkzettel' },
    test: { a: 'probe', kap: 'Probe-Test', s: '20 gemischte Aufgaben ohne Hilfe, wie in der Arbeit' } },
  { id: 'groessen', fragen: true, abzeichen: 'Größen-Meisterin', fach: 'mathe', thema: 'Größen', name: 'Masse, Zeit und Geld',
    info: 'Von Tonne bis Mikrogramm, von Tag bis Millisekunde, Euro und Cent: umrechnen, Zeitspannen, Komma, Verteilen und Messen, Sachaufgaben', key: 'groessen-v1',
    kapitel: ['Masse: von der Tonne zum Gramm', 'Masse umrechnen', 'Zeit: Tag, Stunde, Minute, Sekunde', 'Zeit umrechnen', 'Wie schwer? Wie lange?', 'Zeitpunkt und Zeitspanne', 'Geld: Euro und Cent', 'Gemischte Einheiten', 'Größen mit Komma', 'Vergleichen und ordnen', 'Rechnen mit Größen', 'Verteilen oder Messen?', 'Sachaufgaben', 'Vorsilben: Giga bis Mikro', 'Fehler-Detektivin', 'Erklär-Chat', 'Blitz: Umrechnen'],
    anker: ['masse', 'masseum', 'zeit', 'zeitum', 'schaetzen', 'uhr', 'geld', 'gemischt', 'komma', 'vergleich', 'rechnen', 'teilen', 'sach', 'vorsilben', 'detektiv', 'chat', 'blitz'],
    entdecken: { a: 'labor', t: 'Umrechner-Labor', s: 'Zwei Einheiten antippen und sehen, wie man umrechnet, mit Merkzettel' },
    test: { a: 'probe', kap: 'Probe-GLN', s: '20 gemischte Aufgaben ohne Tipps, wie in der Arbeit' } },
  { id: 'englisch', abzeichen: 'Vokabel-Champion', fach: 'englisch', thema: 'Vokabeln und Grammatik', name: 'English trainer',
    info: 'Vokabeln S. 170–189 und Grammatik Seite für Seite, mit Chats zum Mitschreiben, oder im Karteikasten mit den neuesten Kapiteln zuerst', key: 'englisch-kartei-5-v1',
    // Ein Kapitel pro Buchseite, Grammatik dort eingeordnet, wo sie thematisch passt (muss zu KAPS in englisch.html passen)
    kapitel: ['S. 170 · Hello!', 'G2 · to be', 'S. 171 · Welcome to London!', 'G1 · a/an & Plural', 'S. 172 · In the park', 'G3 · there is/are',
      'S. 173 · Zahlen, Farben, Freunde', 'S. 174 · Freunde & Hobbys', 'G6 · Pronomen & my/your…', 'S. 175 · Bis morgen!', 'S. 176 · Schulsachen',
      'S. 176/177 · Unit 1 Check-in', 'S. 178/179 · Station 1', 'S. 180 · Station 2',
      'S. 181 · Station 2 · Chill-out', 'S. 181 · Station 3', 'S. 182 · Station 3 · Teil 2', 'S. 182 · School words', 'S. 183 · Story', 'S. 183 · Check-out', 'S. 183/184 · Media smart',
      'S. 184 · Texte am Computer', 'S. 185 · Unit 2 Check-in', 'S. 185 · Unit 2 Station 1', 'G7 · Verstehen: ’s und s’', 'G7 · Quiz: ’s und s’',
      'S. 186 · Things in the house', 'S. 186 · Unit 2 · Wörter', 'G8 · Verstehen: have got', 'G8 · Quiz: have got',
      'S. 187 · Numbers 13–100', 'S. 187 · Station 2', 'S. 188 · Family words', 'S. 188 · Station 2 · Teil 2', 'S. 189 · Station 2 · Teil 3', 'S. 189 · Station 3'],
    anker: ['s0', 'g2', 's1', 'g1', 's2', 'g3', 's3', 's4', 'g6', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12', 's13', 's14', 's15', 's16', 's17', 's18', 's19', 'g7v', 'g7', 's20', 's21', 'g8v', 'g8', 's22', 's23', 's24', 's25', 's26', 's27'],
    // Teil 1 und 2 eines Kapitels (Anzeige 25.1 / 25.2): Verstehen und Quiz
    teile: { g7v: 1, g7: 2, g8v: 1, g8: 2 },
    frei: { t: 'Karteikasten · Neueste zuerst', s: 'Erst die neuesten Kapitel festigen, ältere kommen nach und nach dazu' } },
  { id: 'simplepresent', fragen: true, abzeichen: 'Present-Profi', fach: 'englisch', thema: 'Grammatik', name: 'Simple Present',
    info: 'He, she, it mit s, don’t/doesn’t, Fragen mit Do/Does und Kurzantworten: erst verstehen, dann viel üben, dann die Probe-Arbeit', key: 'simple-present-v1',
    // Kapitel der App (CH in simplepresent.html): 1 bis 8 Lernpfad, 9 bis 15 Übungsteil wie auf den Arbeitsblättern G9a/G11a/Bingo/Mixed exercises (2)
    kapitel: ['Wann nehme ich das Simple Present?', 'He, she, it: das s muss mit!', '-s, -es oder -ies?', "Verneinung mit don't und doesn't", 'Fragen mit Do und Does', 'Kurzantworten', 'Fragen mit Fragewörtern', 'Fehler-Detektivin',
      'Üben: Text markieren', 'Üben: Lückentext mit Verbform', 'Üben: Fragen aus Stichworten', 'Üben: Kurzantworten', 'Üben: Fragewort-Fragen', 'Üben: Fragen-Mix: do/does oder is/are', 'Üben: Bingo-Sätze'],
    anker: ['wann', 's', 'spell', 'not', 'frage', 'kurz', 'wh', 'fehler', 'u-mark', 'u-luecke', 'u-fragen', 'u-kurz', 'u-wh', 'u-mix', 'u-bingo'],
    entdecken: { a: 'regeln', t: 'Regelheft', s: 'Alle Erklärungen und der große Spickzettel' },
    test: { a: 'probe', kap: 'Probe-Arbeit', s: '7 Teile mit Punkten wie in der Klassenarbeit' } },
  // Zellen, Mikroskop und Skelett laufen in einer App (bio-expedition.html, teilt: gemeinsamer Speicher zellstadt-v1).
  // mikroskop.html und skelett.html leitet vercel.json auf bio-expedition.html um; von = Fortschritt aus der Zeit, als es ein Heft war.
  { id: 'bio-expedition', abzeichen: 'Bio-Forscherin', fach: 'biologie', thema: 'Zellen', name: 'Zellen-Expedition',
    info: 'Zellbestandteile, Pflanze oder Tier, Fotosynthese und Wasser: deine Wissens-Pflanze wächst mit', teilt: true,
    kapitel: ['Zellbestandteile', 'Pflanze oder Tier', 'Fotosynthese & Atmung', 'Wasser & Turgor'],
    anker: ['organellen', 'vergleich', 'energie', 'wasser'],
    entdecken: { a: 'entdecken', t: 'Zelle erkunden', s: 'Alle Bestandteile antippen, ohne Aufgaben' },
    test: { a: 'test', kap: 'Großer Test', s: 'Alle Zellen-Kapitel gemischt' } },
  { id: 'pflanzenzelle', abzeichen: 'Zell-Expertin', fach: 'biologie', thema: 'Zellen', name: 'Expedition Pflanzenzelle',
    info: 'Eine Pflanzenzelle auseinandernehmen und erkunden',
    kapitel: ['Wer wohnt in der Zelle?', 'Ein Tag in der Blattzelle', 'Warum Pflanzen stehen können', 'Wie klein ist eine Zelle?'],
    anker: ['entdecken', 'arbeit', 'wasser', 'groesse'],
    entdecken: { a: 'alles', t: 'Alles auf einer Seite', s: 'Die ganze Lernseite zum Stöbern' },
    test: { a: 'quiz', kap: 'Teste dich', s: 'Prüf, was du über die Pflanzenzelle weißt' } },
  { id: 'mikroskop', fach: 'biologie', thema: 'Mikroskop', name: 'Mikroskopier-Führerschein',
    info: 'Die Teile des Mikroskops, Vergrößerung und Größen: Stempel sammeln bis zum Führerschein', teilt: true, von: 'bio-expedition',
    kapitel: ['Mikroskop & Größen', 'Mikroskopier-Führerschein'],
    anker: ['mikro', 'fuehrerschein'],
    entdecken: { a: 'entdecken', t: 'Mikroskop erkunden', s: 'Alle Teile antippen, ohne Aufgaben' },
    test: { a: 'test', kap: 'Großer Test', s: 'Mikroskop und Führerschein gemischt' } },
  { id: 'skelett', abzeichen: 'Skelett-Kennerin', fach: 'biologie', thema: 'Skelett', name: 'Das Skelett',
    info: 'Aufbau und Aufgaben, Schädel, Rumpf und Wirbelsäule: bring dein Skelett zum Leuchten', teilt: true, von: 'bio-expedition',
    kapitel: ['Aufbau & Aufgaben', 'Schädel', 'Rumpfskelett', 'Wirbelsäule'],
    anker: ['sg_aufbau', 'sg_schaedel', 'sg_rumpf', 'sg_wirbel'],
    entdecken: { a: 'entdecken', t: 'Skelett erkunden', s: 'Körper, Schädel, Wirbelsäule und Wirbel antippen' },
    test: { a: 'test', kap: 'Großer Test', s: 'Alle Knochen und Themen gemischt' } },
  { id: 'atlas', abzeichen: 'Atlas-Detektivin', fach: 'erdkunde', thema: 'Die Erde', name: 'Atlas-Detektiv',
    info: 'Kontinente, Ozeane, Himmelsrichtungen und der Globus', key: 'atlas-detektiv-v1',
    kapitel: ['Kontinente & Ozeane', 'Himmelsrichtungen', 'Der Globus'],
    anker: ['welt', 'kompass', 'globus'] },
  { id: 'noten', fragen: true, abzeichen: 'Notenleserin', fach: 'musik', thema: 'Noten', name: 'Notenwerkstatt',
    info: 'Noten lesen und Töne sicher erkennen', key: 'notenwerkstatt-v1',
    kapitel: ['Schlüssel-Werkstatt', 'Noten lesen', 'Noten setzen', 'Klavier-Detektiv', 'Notenrätsel', 'Wissen & Regeln', 'Notenregen'],
    anker: ['clef', 'name', 'place', 'key', 'word', 'quiz', 'rain'],
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alles aus der Notenwerkstatt gemischt' } },
  { id: 'rhythmus', fragen: true, abzeichen: 'Rhythmus-Meisterin', fach: 'musik', thema: 'Rhythmus', name: 'Rhythmuswerkstatt',
    info: 'Notenlängen von der Ganzen bis zur Zweiunddreißigstel: hören, rechnen, klatschen', key: 'rhythmuswerkstatt-v1',
    kapitel: ['Der Notenbaum', 'Noten-Mathe', 'Pausen', 'Hör-Detektivin', 'Takt-Baumeisterin', 'Klatsch mit!'],
    anker: ['baum', 'rechnen', 'pausen', 'hoeren', 'takt', 'klatschen'],
    entdecken: { a: 'baukasten', t: 'Rhythmus-Baukasten', s: 'Eigene Rhythmen bauen und abspielen' },
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alle Notenlängen gemischt' } },
  { id: 'glockenspiel', fach: 'musik', thema: 'Instrumente', name: 'Glockenspiel',
    info: 'Ein Glockenspiel zum Üben auf dem ganzen Bildschirm, am besten auf dem iPad', key: 'glockenspiel-v1',
    frei: { t: 'Glockenspiel spielen', s: 'Mit mehreren Fingern spielen und über die Stäbe wischen, Notennamen ein- und ausblenden' } },
  { id: 'gewalt', abzeichen: 'Streitschlichterin', fach: 'ethik', thema: 'Gewalt', name: 'Gemeinsam stark',
    info: 'Gewalt erkennen, fair streiten, Hilfe holen: mit Geschichten und Rollenspielen zum Anhören', key: 'ethik-gewalt-v1',
    kapitel: ['Was ist Gewalt?', 'Streit ist nicht gleich Gewalt', 'Mobbing und Cybermobbing', 'Ursachen und Gefühle', 'Gewaltfrei Streit lösen', 'Zivilcourage und Hilfe holen', 'Regeln für das Miteinander'],
    anker: ['was', 'streit', 'mobbing', 'gefuehle', 'loesen', 'hilfe', 'regeln'],
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alle Themen gemischt' } },

  { id: 'bildergeschichte', fragen: true, abzeichen: 'Geschichten-Erzählerin', fach: 'deutsch', thema: 'Erzählen', name: 'Bildergeschichte',
    info: 'Zu Bildern spannend erzählen: gute und schwache Geschichten lesen und bewerten, Fehler finden, den Höhepunkt in Zeitlupe ausbauen', key: 'bildergeschichte-v1',
    kapitel: ['Bilder lesen wie eine Detektivin', 'Der Bauplan', 'Die Einleitung', 'Das Dann-Monster', 'Wörtliche Rede', 'Farbe ins Bild', 'Gefühle und Gedanken', 'Der Höhepunkt in Zeitlupe', 'Schluss und Überschrift', 'Jury und Lektorin'],
    anker: ['bilder', 'bauplan', 'einleitung', 'satzanfaenge', 'rede', 'farbe', 'gefuehle', 'hoehepunkt', 'schluss', 'lektorin'],
    entdecken: { a: 'bibliothek', t: 'Geschichten-Bibliothek', s: 'Mustergeschichten mit Röntgenblick lesen und selbst schreiben' },
    test: { a: 'probe', kap: 'Probe-GLN', s: 'Neue Bilderfolge, alles gemischt, dann selbst schreiben' } },
  { id: 'satzwerkstatt', fragen: true, abzeichen: 'Grammatik-Meisterin', fach: 'deutsch', thema: 'Grammatik', name: 'Satzwerkstatt',
    info: 'Wortarten, Fälle und Zeitformen, dann der Satz-Zug: Satzglieder umstellen, erfragen und bestimmen, Haupt- und Nebensatz', key: 'satzwerkstatt-v1',
    kapitel: ['Nomen und Artikel', 'Die vier Fälle', 'Verben: Grundform und Personalform', 'Die Zeitformen', 'Adjektive steigern', 'Pronomen', 'Konjunktionen und Präpositionen', 'Wortarten-Sortiermaschine', 'Der Satz-Zug: Satzglieder finden', 'Subjekt und Prädikat', 'Dativ- und Akkusativobjekt', 'Adverbiale', 'Hauptsatz und Nebensatz', 'Wörter bauen', 'Fehler-Detektivin', 'Erklär-Chat', 'Blitz: Wortarten'],
    anker: ['nomen', 'faelle', 'verben', 'zeiten', 'adjektive', 'pronomen', 'kleine', 'sortieren', 'umstellen', 'sp', 'objekte', 'adverbiale', 'nebensatz', 'wortbau', 'detektiv', 'chat', 'blitz'],
    entdecken: { a: 'labor', t: 'Satz-Labor', s: 'Sätze umstellen und nach jedem Satzglied fragen' },
    test: { a: 'probe', kap: 'Probe-GLN', s: '20 Aufgaben aus allen Kapiteln, ohne Tipps' } },
  { id: 'rechtschreibung', fragen: true, abzeichen: 'Rechtschreib-Königin', fach: 'deutsch', thema: 'Rechtschreibung', name: 'Rechtschreib-Werkstatt',
    info: 'Mit Strategien statt Raten: s, ss und ß, lange und kurze Vokale, verlängern, ableiten, zerlegen, Kommas, wörtliche Rede und Hör-Diktat', key: 'rechtschreibung-v1',
    kapitel: ['Silben schwingen', 'Kurz oder lang?', 'Doppelte Konsonanten, ck und tz', 'Lange Vokale: ie, h, ee', 's, ss oder ß?', 'Verlängern', 'Ableiten', 'Wörter zerlegen', 'Groß oder klein?', 'Trennen am Zeilenende', 'Nachschlagen', 'Punkt, Frage, Ausruf', 'Komma bei Aufzählungen', 'Zeichen bei wörtlicher Rede', 'Hör-Diktat', 'Fehler-Detektivin', 'Erklär-Chat', 'Blitz: s, ss oder ß'],
    anker: ['silben', 'kurzlang', 'doppel', 'dehnung', 'slaut', 'verlaengern', 'ableiten', 'zerlegen', 'gross', 'trennen', 'nachschlagen', 'satzende', 'komma', 'rede', 'diktat', 'detektiv', 'chat', 'blitz'],
    entdecken: { a: 'finder', t: 'Strategie-Finder', s: 'Unsicher bei einem Wort? Hier steht, was hilft' },
    test: { a: 'probe', kap: 'Probe-GLN', s: '20 Aufgaben aus allen Kapiteln, ohne Tipps' } },

  // ---------- Grundschule, Klasse 3 (Rubie) ----------
  { id: 'schatzsuche', fragen: true, stufe: 'gs3', abzeichen: 'Rubin-Königin', fach: 'deutsch', thema: 'Rechtschreibung und Wortarten', name: 'Rubies Schatzsuche',
    info: 'Wortarten, groß und klein, doppelte Mitlaute und ie: Rubine sammeln und die Krone schmücken', key: 'rubie-schatzsuche-v1',
    // Stationen der App (ST in schatzsuche.html)
    kapitel: ['Wortarten-Wald', 'Groß-klein-Burg', 'Doppel-Höhle', 'ie-Insel', 'Blitzrunde'],
    anker: ['wa', 'gk', 'dk', 'ie', 'blitz'],
    test: { a: 'mix', kap: 'Große Schatzsuche', s: 'Alle Stationen gemischt' } },
  { id: 'lesenhoeren', stufe: 'gs3', abzeichen: 'Text-Detektivin', fach: 'deutsch', thema: 'Lesen und Zuhören', name: 'Lese- und Hör-Detektivin',
    info: 'Geschichten und Sachtexte lesen, Texte anhören und Fragen beantworten wie in der GLN: richtig/falsch, Textstellen finden, Reihenfolge', key: 'lesen-hoeren-v1',
    // Kapitel der App (CH in lesenhoeren.html); Kapitel 1 bis 7 Lesen, 8 und 9 Hören (Vorlesen mit den Stimmen des Geräts)
    kapitel: ['Lese-Detektivin', 'Stimmt das?', 'Beweis im Text', 'Was passiert zuerst?', 'Wörter verstehen', 'Zwischen den Zeilen', 'Sachtexte knacken', 'Ohren auf!', 'Hörgeschichten'],
    anker: ['detektiv', 'stimmt', 'beweis', 'reihe', 'woerter', 'zeilen', 'sach', 'ohren', 'hoeren'],
    entdecken: { a: 'lesecke', t: 'Lese-Ecke', s: 'Alle Texte in Ruhe lesen oder anhören und mitlesen' },
    test: { a: 'probe', kap: 'Probe-GLN', s: 'Teil 1 Lesen, Teil 2 Hören, mit Punkten wie in der Klassenarbeit' } },
  { id: 'bundeslaender', fragen: true, stufe: 'gs3', abzeichen: 'Deutschland-Kennerin', fach: 'sachunterricht', thema: 'Deutschland', name: 'Länder-Reise',
    info: 'Die Bundesrepublik, ihre 16 Bundesländer und Hauptstädte, mit Deutschlandkarte zum Antippen, Selbst-Abfragen und Vorlesen', key: 'bundeslaender-v1',
    kapitel: ['Deutschland ist ein Bundesstaat', 'Deutschland entdecken', 'Wo liegt das Land?', 'Wie heißt das Land?', 'Hauptstädte', 'Zu welchem Land gehört die Stadt?', 'Wo liegt die Hauptstadt?'],
    anker: ['staat', 'entdecken', 'lage', 'name', 'stadt', 'land', 'stadtlage'],
    test: { a: 'mix', kap: 'Große Deutschland-Reise', s: 'Alle Länder und Städte gemischt' } },
  { id: 'nachbarn', fragen: true, stufe: 'gs3', abzeichen: 'Nachbar-Kennerin', fach: 'sachunterricht', thema: 'Deutschland', name: 'Deutschlands Nachbarn',
    info: 'Die 9 Nachbarländer und ihre Hauptstädte: Übersichtskarte zum Antippen, Himmelsrichtungen und Tipp-Quiz mit Vorlesen', key: 'nachbarn-v1',
    kapitel: ['Deutschland und seine Nachbarn', 'Wo liegt das Land?', 'Wie heißt das Land?', 'Norden, Osten, Süden, Westen', 'Hauptstädte der Nachbarn', 'Nachbar oder nicht?'],
    anker: ['karte', 'lage', 'name', 'richtung', 'stadt', 'nachbar'],
    test: { a: 'mix', kap: 'Große Nachbar-Reise', s: 'Alle Nachbarländer gemischt' } },
  { id: 'planeten', fragen: true, stufe: 'gs3', abzeichen: 'Planeten-Lauscherin', fach: 'musik', thema: 'Komponisten', name: 'Holsts Planeten',
    info: 'Gustav Holst und „Die Planeten“: sein Leben, Holsts Namen für die Planeten und ein Hör-Quiz mit echter Musik', key: 'holst-planeten-v1',
    kapitel: ['Wer war Gustav Holst?', 'Planeten-Übersicht', 'Holsts Namen für die Planeten', 'Wie klingt der Planet?', 'Lückentext: Holsts Leben', 'Hör-Quiz'],
    anker: ['leben', 'planeten', 'namen', 'klang', 'luecke', 'hoeren'],
    test: { a: 'mix', kap: 'Großer Mix', s: 'Alles über Holsts Planeten gemischt' } }
];

// Merkzettel zum Nachschlagen: öffnen sich in einem neuen Tab. Mit fachId erscheinen sie auch auf der Fach-Seite.
window.LW_LINKS = [
  { name: 'Merkplakat Terme', fach: 'Mathe', fachId: 'mathe', href: 'https://claude.ai/artifact/BWXY5mNJuKSzEBTuy6s5LS' },
  { name: 'Merkblatt: 2er- und 10er-Potenzen', fach: 'Mathe', fachId: 'mathe', href: 'https://claude.ai/artifact/2uFKtcM6oqygmuiCnjhXFK' },
  { name: 'Merkblatt: Klammern & Distributivgesetz', fach: 'Mathe', fachId: 'mathe', href: '/merkblaetter/merkblatt-klammern.pdf' },
  { name: 'Übungsblätter GLN: Klammern', fach: 'Mathe', fachId: 'mathe', href: '/merkblaetter/uebungsblaetter-klammern.pdf' },
  { name: 'Lernplan 5. Klasse', fach: 'Planen', href: 'https://claude.ai/artifact/F3KZTT6ncsVdgLyo42Sh2J' },
  { name: 'Lernstrategien für Nea', fach: 'Wie lerne ich gut?', href: 'https://claude.ai/artifact/5F1gLTMsWZBsAxN6R3kujD' }
];
