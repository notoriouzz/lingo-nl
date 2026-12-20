# Lingo NL

Nederlandstalig woordspel in Lingo-stijl, speelbaar in de browser (gemaakt voor mobiel).
**Spelen:** https://notoriouzz.github.io/lingo-nl/

## Spelregels
- Raad een woord van 5, 6 of 7 letters (instelbaar) in 5 pogingen. De eerste letter staat er al.
- **Rood vierkant**: goede letter op de goede plek. **Gele cirkel**: letter zit erin, maar op een andere plek.
  Geen markering: letter zit er niet in. Dubbele letters worden nooit vaker gemarkeerd dan ze in het woord voorkomen.
- **IJ telt als één letter** (één vakje). Typ `i` en dan `j`, of gebruik de IJ-toets.
- Een woord dat niet in de woordenlijst staat, kost een beurt.
- Bekende letters worden vaag voorgevuld in de volgende rij. Het lampje geeft een hint (kost 5 punten).

## Spelvormen
- **Vrij spel**: willekeurige woorden achter elkaar. 25 punten per geraden woord; score per sessie, reeks en beste score worden bewaard.
- **Woord van de dag**: voor iedereen hetzelfde woord (afgeleid van de datum), één keer per dag per woordlengte, met een deelbaar emoji-resultaat dat het woord niet verklapt.

Verder: fysiek en schermtoetsenbord, licht/donker/systeemthema, zelf gesynthetiseerd geluid (Web Audio) met aan/uit en volume, `prefers-reduced-motion`-ondersteuning.

## Ontwikkelen
Geen build-stap of dependencies; alleen Node 18+ voor tests en het woordenscript.

```sh
npm test                # unittests (scoring, dubbele letters, IJ, woord van de dag)
npm run build-words     # haalt de bronlijsten op en schrijft words/5.json, 6.json, 7.json
python -m http.server   # lokaal spelen op http://localhost:8000
```

Elk `words/<n>.json` bevat `answers` (gangbare woorden die oplossing kunnen zijn) en `valid` (alle toegestane gokken).
Ontwerpkeuzes staan in [DESIGN.md](DESIGN.md).

## Bronnen en licenties
- **Woordenlijst:** [OpenTaal – opentaal-wordlist](https://github.com/OpenTaal/opentaal-wordlist), © OpenTaal,
  beschikbaar onder de Revised BSD License en/of CC BY 3.0. Alle geldige woorden en oplossingen komen uit deze lijst.
- **Frequentie:** om gangbare oplossingen te kiezen (en Engelse woorden eruit te filteren) gebruikt het script
  [FrequencyWords](https://github.com/hermitdave/FrequencyWords) van Hermit Dave (inhoud CC BY-SA 4.0, op basis van OpenSubtitles).
  Alleen de rangorde wordt gebruikt als filter; de woorden zelf komen uit OpenTaal.
- **Lettertypen:** Fredoka en Nunito via Google Fonts (SIL Open Font License).
- Geluiden zijn zelf gesynthetiseerd; er worden geen geluiden of beelden uit de tv-show gebruikt.
  Dit is een fanproject zonder banden met de makers van het tv-programma Lingo.
