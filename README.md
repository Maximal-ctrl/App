# PRISMA – Block Puzzle

Ein simples, süchtig machendes Block-Puzzle für Handy und Browser.

## Das Prinzip (in einem Satz)

**Ziehe Blöcke auf ein 8×8 Feld – volle Reihen explodieren, und ist eine Reihe komplett EINE Farbe, gibt es ein PRISMA: alle Blöcke dieser Farbe auf dem ganzen Feld platzen mit.**

Jeder versteht es in 5 Sekunden (wie bei Block-Puzzles üblich). Der Farb-Kniff gibt
erfahrenen Spielern ein zweites, verlockendes Ziel: „Schaffe ich die Reihe noch in Blau?“
Genau dieses Abwägen (schnell abräumen vs. auf das große PRISMA warten) macht süchtig.

## Spielelemente

| Element | Wirkung |
|---|---|
| **Reihen/Spalten** | Volle Linien explodieren (Welle ab dem Ablagepunkt, Partikel, Wackeln, Ton, Vibration) |
| **PRISMA** | Einfarbige Linie → alle Blöcke dieser Farbe platzen, Regenbogen-Schrift, Ring-Welle, Extra-Punkte |
| **★ Regenbogen-Block** | Seltener Joker (≈3,5 %), zählt als jede Farbe |
| **Combo** | Räumst du Zug um Zug ab, steigt der Multiplikator. 3 Züge ohne Abräumen → weg. Ab x3 glüht das Feld |
| **Vorschau** | Beim Ziehen leuchten die Linien auf, die gleich explodieren – bei PRISMA schimmern alle betroffenen Blöcke |
| **Faire Teile** | Die 3 Teile werden so erzeugt, dass sie meist alle passen; bei vollem Feld gibt es öfter ein „Geschenk“-Teil, das etwas abräumt. Mit steigender Punktzahl wird es schwerer |
| **Rekordjagd** | Krone mit Bestwert, „NEUER REKORD!“ mitten im Spiel, „Nur noch X Punkte bis zum Rekord!“ beim Game Over |
| **Rettung** | Einmal pro Runde: Reihe + Spalte werden gesprengt und 3 passende Teile gegeben (in der App: Rewarded Ad) |
| **Meilensteine** | ⭐ 500 / 1.000 / 2.500 / … Punkte |

## Modi

- **Level** – Ziele: 💎 Diamanten sammeln, Punktzahl erreichen oder PRISMA schaffen. Vorgefertigte Muster, Steine ab Level 5, alle 10 Level eine Kapitel-Truhe.
- **Endlos** – klassische Highscore-Jagd.
- **Tages-Challenge** – für alle gleicher Start (Seed aus dem Datum), eigener Tagesbestwert.

## Langzeit-Motivation (Meta)

- 🪙 Münzen: aus Runden, Leveln, Aufgaben, Tagesbonus (Login-Serie bis +100)
- 🎯 3 tägliche Aufgaben (+60 je Aufgabe, +100 für alle)
- 🔨 Hammer (1 Block zerschlagen) und 🔄 Neu mischen (3 neue Teile) – 2× gratis, danach für Münzen; „Neu mischen“ auch als zweite Rettung beim Game Over
- 🏅 14 Erfolge mit Münz-Belohnung, 💡 einmalige Tipps beim ersten Auftreten neuer Elemente
- 🎨 6 Block-Skins (Gelee, Bonbon, Neon, Juwel, Blasen, Retro) und 🌌 5 Hintergründe (Nacht, Abendrot, Ozean, Wald, Galaxie) zum Freischalten
- 🔥 Tage-in-Folge-Serie

## Sonstiges

- Deutsch/Englisch automatisch nach Gerätesprache
- Musik (generativ, leise), Soundeffekte, Vibration – alles abschaltbar
- 🔷 Farbsymbole für Farbenblinde
- Hoch- und Querformat, Handy/Tablet/Desktop
- Spielstand wird automatisch gespeichert (auch beim Schließen)
- PWA: über „Zum Home-Bildschirm“ wie eine App installierbar, läuft offline

## Starten

`index.html` im Browser öffnen – fertig. Für PWA/Offline über einen Webserver ausliefern:

```bash
npm run serve        # baut www/ und startet http://localhost:8080
```

## Als echte App (iOS / Android) mit Capacitor

```bash
npm install
npm run cap:add:android   # bzw. cap:add:ios (braucht einen Mac mit Xcode)
npx cap open android      # öffnet Android Studio → bauen, signieren, hochladen
```

Icons liegen in `icons/` (1024 px für den App Store).

### Ideen für die App-Version / Monetarisierung

- **Rewarded Ad** für „Rettung“ und doppelte Münzen nach einer Runde (bewährtestes Modell in dem Genre)
- **Interstitial** höchstens alle 3–4 Runden, nie mitten im Spiel
- **In-App-Kauf**: „Werbefrei“, Münzpakete, exklusive Skins
- Game Center / Google Play Games: Bestenlisten für Endlos und Tages-Challenge
- Echte Haptik über das Capacitor-Haptics-Plugin (iOS-Browser unterstützen keine Vibration)

## Dateien

- `index.html` – Menüs/Overlays
- `style.css` – Aussehen der Menüs
- `game.js` – das komplette Spiel (Canvas-Rendering, Logik, Sound, Speicher)
- `sw.js`, `manifest.json`, `icon.svg`, `icons/` – PWA/App
