# DESIGN.md — Woordspel NL

Inspiratie: de "beveled console-plate"-aanpak uit `nintendo-2001` (VoltAgent/awesome-design-md): elk paneel is een
afgeschuinde plaat met lichte bovenrand en donkere onderrand, met felle signaalkleuren op een rustige basis.
We vertalen dat naar **warm hout** (zoals de voorbeeldscreenshots): dikke houten tegels en toetsen, een honingkleurig
bordframe, en de signaalkleuren groen en geel. Geen merknamen, logo's of beeldmateriaal van derden.

## Principes
1. **Mobiel eerst** (vanaf 360px), één scherm zonder scrollen: kop, bord, toetsenbord.
2. **Tactiel**: alles wat je kunt indrukken ziet eruit als een houten blokje met bevel en zakt in bij indrukken.
3. **Vorm + kleur**: goed = **groene tegel**, verkeerde plek = **gele cirkel** in de tegel.
4. **Rustig speelveld, felle feedback**: hout is gedempt; alleen feedback (groen/geel) is fel.

## Kleuren (tokens)
| Token | Licht | Donker | Gebruik |
|---|---|---|---|
| `--bg` | `#f4e4c8` | `#1a110a` | pagina |
| `--frame` | `#c98a4b` | `#80502a` | bordframe (honing / notenhout) |
| `--frame-edge` | `#8a4f22` | `#2e1a0c` | bevel-onderrand |
| `--wood` | `#8f5225` | `#4a2c15` | tegels, toetsen |
| `--wood-edge` | `#5e3313` | `#24140a` | onderrand tegels/toetsen |
| `--ink-on-wood` | `#fff6e8` | `#f6e6cf` | letters op hout (≥ 4.5:1) |
| `--ink` | `#3b2410` | `#f3e2cc` | tekst op achtergrond |
| `--hit` | `#2e7d32` | `#2f8a3c` | goed: groene tegel (rand `--hit-edge`) |
| `--near` | `#f2b705` | `#f5c021` | verkeerde plek: gele cirkel (tekst `#2b1a00`) |
| `--miss` | `#4b4b4b` | `#3a3a3a` | gebruikte, foute letter op toetsenbord (tekst `#d6d6d6`) |
| `--focus` | `#1d6fe0` | `#7fb4ff` | focusring (3px) |

## Typografie
- **Fredoka** (600/700) voor tegels, toetsen en koppen; **Nunito** (400/700) voor lopende tekst.
- Tegelletters: 15–34px, schaalt mee met de bordbreedte (`cqw`), 700, hoofdletters. Toetsen: 17–18px, 700.

## Vorm en ruimte
- Radius: tegels 12px, toetsen 8px, panelen 18px, pillen 999px. Goed-tegel houdt dezelfde vorm, alleen de kleur verandert.
- Bevel: `inset 0 2px 0 rgba(255,255,255,.18)` + `0 4px 0 var(--wood-edge)`. Indrukken: 3px omlaag, schaduw naar 1px.
- Spacing-schaal 4/8/12/16/24. Tegelgap 6px. Toetsgap 5px. Touch-doelen ≥ 44px hoog.

## Logo
`icons/logo.svg`: groene tegel met een W op honinghout, met drie stippen voor de letters die je nog moet raden.
De PNG's (180, 192, 512 en `share.png`) zijn hiervan afgeleid.

## Componenten
- **Kop**: menuknop (links), pil met score + reeks (vlam-SVG) in het midden, hint-lampje (rechts). Ronde houten knoppen.
- **Bord**: honingframe met bevel; 5 rijen × n tegels. Lege tegels tonen een punt; bekende letters staan vaag voorgevuld.
  Het vakje waar de volgende letter komt heeft een geel kader; tikken op een vakje verplaatst dat kader.
- **Toetsenbord**: QWERTY in 3 rijen + backspace, brede ENTER-balk eronder. Toetsen kleuren mee:
  groen, geel (met klein rondje), donkergrijs (foute letter, nog klikbaar).
  ENTER wordt groen zodra de rij vol is.
- **Uitslag**: komt op de plek van het toetsenbord, met het juiste woord, zodat het bord zichtbaar blijft.
- **Liggend (telefoon)**: bord links, toetsenbord rechts.
- **Melding**: houten toast bovenin, ook voorgelezen via `aria-live`.
- **Menu**: `<dialog>`-paneel met modus, woordlengte, thema, geluid, volume, spelregels en statistieken.

## Beweging
- Omklappen per tegel 280ms, 250ms na elkaar. Trillen bij een woord dat niet bestaat 400ms (rij begint opnieuw). Feest: confetti uit hout- en signaalkleuren.
- `prefers-reduced-motion`: geen omklap, geen schud, geen confetti; alleen directe kleurwissel.

## Geluid
Warm en houtachtig, volledig met Web Audio gesynthetiseerd: houtblok-tik voor toetsen, marimba-achtige tonen bij
het onthullen (hoog = goed, midden = verkeerde plek, dof = fout), lage zoem bij ongeldig woord, korte stijgende
marimba-arpeggio bij winst, dalende bij verlies.
