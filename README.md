# Orbitale Raad

Orbitale Raad is een gratis browsergame die volledig draait op HTML, CSS en vanilla JavaScript. Er is geen backend, geen Node.js runtime, geen database, geen API en geen GPT-integratie.

## Inhoud

- Startscherm met 2 tot 8 spelers.
- Naam en kleur per speler.
- SVG-speelbord met 80 vakjes.
- Speciale vaktypes: `normal`, `planet`, `jedi`, `sith`, `hyperdrive`, `asteroid`, `cantina`, `repair`, `bounty`.
- Kaartensysteem via `data/cards.json`.
- Planeetsysteem via `data/planets.json`.
- SoundManager met mute en volume.
- LocalStorage savegame.
- Progressive Web App met manifest, service worker, offline cache en installatieknop.

## GitHub Pages

Publiceer vanuit de branch `main` met bron `/root`. Alle paden zijn relatief, zodat de game werkt als GitHub Pages project-site.

## Offline

Na het eerste bezoek via GitHub Pages cachet de service worker de app shell. Daarna kan de game offline laden. Direct openen via `file://` gebruikt ingebouwde fallbackdata voor kaarten en planeten.
