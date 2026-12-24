# Die Filme der Ankunft

Der Tunnel (je Jahrzehnt) und die Landung im Zimmer (je Zimmer) werden hier
vorab gerechnet und liegen fertig in `public/film/`. Das Handy spielt sie nur ab.

    pip install opencv-python-headless numpy cairocffi svgpathtools   # dazu gcc und ffmpeg
    python3 scripts/film/tunnel.py 1990
    python3 scripts/film/landing.py jugendzimmer90

- `tunnel.py`: Neon-Tunnel mit den Symbolen aus `components/DecadeGhosts.tsx`
  und Schnappschüssen der Zimmer, im Takt von `components/ArrivalShow.tsx`.
- `landing.py`: Flug aus dem Fernseher ins Zimmer, aus dem Nachtfoto, dem
  Tagfoto (für das Licht) und der Tiefenkarte (`tiefe.webp`). Die Lichter gehen
  bei 1,00 / 1,48 / 1,96 / 2,44 s an, das fünfte macht die App selbst.
- `fly.c`: die Kamera, die sich durch Foto und Tiefenkarte bewegt.

Ein neuer Film muss in `lib/films.ts` in `TUNNELS` oder `LANDINGS` stehen. Mit
`--sheet` legt das Skript einen Bilderbogen in `/tmp` ab. Bitte zusammen unter
3 MB je Reise bleiben.

## Die Dinge in der Stube

    python3 scripts/film/things.py              # alle fünf
    python3 scripts/film/things.py train --sheet

`oeffnen-<Ding>.mp4` (1,2 Sekunden) wächst beim Antippen aus dem Ding heraus
(`lib/thingFilms.ts`) und endet im Licht, aus dem dann der Bereich erscheint.
`--sheet` legt einen Bilderbogen nach `/tmp/oeffnen-<Ding>.jpg`.
