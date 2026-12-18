# Vinlotteri: notat for Claude

- Statisk nettside: rein HTML, CSS og JS (ES-modular). Ikkje noko byggesteg og ingen npm-avhengnader i køyretid. Hald det slik med mindre brukaren ber om noko anna.
- Appen trekkjer berre nummer for fysiske lodd-pinnar, som blir kalla **årer**. Ikkje legg til namn, deltakarlister eller premiar utan at det er bede om.
- Ei åre har fem nummer, …1–…5 eller …6–…0 (`areOf` i `js/lottery.js`). Når eitt nummer blir trekt, er heile åra ute. Nummerområdet må vere heile årer. Standard er 1001–2000.
- `js/lottery.js` skal vere fri for DOM og ha testar i `tests/`. Tilfeldet kjem frå `crypto.getRandomValues` med rejection sampling.
- **Språk:** Tekst som brukaren ser (UI og feilmeldingar) og dokumentasjon (README, PLAN, CLAUDE.md, commit-meldingar) skal vere på nynorsk. Kode, kodekommentarar og testnamn kan vere på engelsk.
- Tema: fargane i grensesnittet ligg i `css/style.css` under `[data-tema="…"]`. Bakgrunn, kulefargar og konfetti ligg i `js/themes.js`. Eit nytt tema treng begge stader.
- Vipps-lenka står i `config.json` og blir vist som QR-kode via `js/qr.js` (eigen generator, testa i `tests/qr.test.js`). Ikkje dikt opp Vipps-lenker. Brukaren må gi den rette.
- Køyr `npm test` etter endringar i logikken. Førehandsvis med `npm run dev` (port 5173, sjå `.claude/launch.json`).
- Publisering: `.github/workflows/pages.yml` køyrer testane og publiserer sida til GitHub Pages (https://norbits-no.github.io/Vinlotteri/) frå `Norbits-NO/Vinlotteri`. Det finst ikkje noko Docker- eller Kubernetes-oppsett.
- Ikkje push til GitHub utan uttrykkjeleg godkjenning frå brukaren.
