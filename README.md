# Vinlotteri

Ei nettside for vinlotteriet hos Norbits. Ein glastrommel med nummererte kuler snurrar og trekkjer eitt vinnarnummer om gongen. Deltakarane har fysiske pinnar som blir kalla årer, så appen viser berre nummeret. Han skal erstatte Unity-spelet «Vinlotteri 3.2».

Kvar åre har fem nummer i serie, …1–…5 eller …6–…0 (til dømes 1121–1125 og 1126–1130). Når eitt nummer blir trekt, er heile åra ute av runden: blir 1816 trekt, er 1816–1820 ute.

## Kom i gang

Du treng Node.js 22 eller nyare. Det finst ingen avhengnader å installere.

```
npm run dev     # startar ein lokal tenar på http://127.0.0.1:5173
npm test        # køyrer testane for trekningslogikken
```

## Bruk

- **Start**, mellomrom eller Enter trekkjer eit nummer.
- **Tannhjulet** opnar innstillingane: lågaste og høgaste nummer (heile årer, standard 1001–2000), og om ei åre kan vinne fleire gonger.
- **Angre siste** fjernar den siste trekninga.
- **Ny runde** nullstiller trekningane.
- **Fullskjerm** passar for storskjerm eller projektor.
- **Paletten** i hjørnet vel tema: Vinkjellar (standard), Jul, Halloween, Sommarferie, Påske eller 17. mai. Valet blir hugsa i nettlesaren.

Innstillingane og trekningane blir lagra i nettlesaren, så runden forsvinn ikkje om sida blir lasta på nytt.

## Vipps-kode

Appen kan vise ei QR-kode som folk skannar for å kome rett til Vipps-kontoen de samlar inn til. Lenka står i `config.json`:

```json
{
  "vipps": {
    "url": "https://…",
    "title": "Kjøp lodd med Vipps",
    "text": "Skann koden med kameraet på mobilen.",
    "number": "123456"
  }
}
```

- `url` er lenka QR-koden skal opne. Bruk lenka de får frå Vipps, til dømes lenka bak QR-koden til Vipps-nummeret i Vipps-portalen, eller ei betalingslenke. Er `url` tom, blir ingen kode vist.
- `title` og `text` er teksten ved koden. `number` blir vist som «Vipps-nummer …» og kan stå tomt.
- Koden blir vist ved sidan av Start-knappen. Klikk på han, eller på QR-knappen i hjørnet, for å vise han stort.
- `config.json` blir lagt i git og publisert saman med sida. Ikkje legg inn noko som ikkje skal vere offentleg, til dømes eit privat telefonnummer.

## Struktur

| Fil | Innhald |
| --- | --- |
| `index.html` | Sida |
| `css/style.css` | Utsjånad |
| `js/lottery.js` | Trekningslogikk: rein og testbar, med `crypto.getRandomValues` |
| `js/drum.js` | Trommelen: fysikk og teikning på canvas |
| `js/celebrate.js` | Feiringa når nokon vinn, med eiga oppskrift for kvart tema |
| `js/qr.js` | QR-generator (utan avhengnader) for Vipps-koden |
| `config.json` | Innstillingar for Vipps-koden |
| `js/themes.js` | Tema: bakgrunn, kulefargar og konfetti for kvart tema |
| `js/main.js` | UI, innstillingar og lagring |
| `tests/` | Testar (`node --test`) |
| `scripts/serve.mjs` | Lokal utviklingstenar |

Tekst som brukaren ser, og dokumentasjonen er på nynorsk. Kode, kodekommentarar og testnamn er på engelsk.

## Publisering

`.github/workflows/pages.yml` køyrer `npm test` og publiserer `index.html`, `config.json`, `css/` og `js/` til GitHub Pages ved kvar push til `main`. Sida ligg på https://norbits-no.github.io/Vinlotteri/.

- Pages må vere slått på i repoet under Settings → Pages, med kjelda «GitHub Actions».
- Pages frå eit privat repo krev at organisasjonen har GitHub Team eller Enterprise.

Sida er statisk og kan òg leggjast på ein kva som helst vevtenar: kopier `index.html`, `config.json`, `css/` og `js/`.

Sjå [PLAN.md](PLAN.md) for planen og opne spørsmål.
