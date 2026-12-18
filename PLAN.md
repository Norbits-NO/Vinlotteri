# Plan: Vinlotteri (ny versjon)

## Mål

Ei enkel nettside som erstattar Unity-spelet «Vinlotteri 3.2». Ho verkar om lag som originalen:

- Ein trommel med nummererte kuler snurrar og slepper ut éi kule.
- «Vinnarnummer» viser det trekte nummeret i sifferboksar.
- Deltakarane har fysiske pinnar som blir kalla **årer**. Appen trekkjer **berre eit nummer**. Namn, deltakarlister og premiar blir handterte utanfor appen.

## Årer

Kvar åre har fem nummer i serie: anten …1–…5 eller …6–…0, til dømes 1121–1125 og 1126–1130. Når eitt nummer blir trekt, er **heile åra ute**. Blir 1816 trekt, er altså 1816–1820 ute resten av runden.

- Trekninga skjer mellom alle nummera som er att. Sidan kvar åre har fem nummer, har alle årene like stor sjanse.
- Nummerområdet må vere heile årer: det byrjar på eit nummer som sluttar på 1 eller 6, og sluttar på eit nummer som sluttar på 5 eller 0.

## Kva appen skal gjere (første versjon)

| Funksjon | Skildring |
| --- | --- |
| Trekk | Ein stor «Start»-knapp (eller mellomrom/Enter) snurrar trommelen og trekkjer eitt nummer |
| Nummerområde | Lågaste og høgaste nummer blir sette under innstillingar (tannhjulet), standard 1001–2000 (200 årer) |
| Utan tilbakelegging | Ei åre som har vunne, blir ikkje trekt igjen i same runde. Dette kan slåast av |
| Vinnarvising | Sifferboksar som i originalen, med åra under (til dømes «Åre 1816–1820») |
| Historikk | Liste over trekte nummer med åre, i rekkjefølgje, med det siste utheva |
| Angre | Fjernar den siste trekninga, til dømes ved feiltrykk |
| Ny runde | Nullstiller trekningane (erstattar «Avslutt» i originalen) |
| Fullskjerm | For storskjerm eller projektor i kantina |
| Tema | Knapp i hjørnet med Vinkjellar (standard), Jul, Halloween, Sommarferie, Påske og 17. mai. Kvart tema har eigen bakgrunn, eigne kulefargar, eigen konfetti og eigne fargar i grensesnittet |
| Vipps-kode | QR-kode frå lenka i `config.json`, ved sidan av Start og stort ved klikk, så folk kjem rett til Vipps-kontoen |
| Feiring | Gullglans på kula i skåla og eit glimt over sifferboksane når nokon vinn, og ei eiga feiring for kvart tema: champagnebobler og korkar (Vinkjellar), snøkrystallar, serpentinar og stjerner (Jul), flaggermus, spøkelse og godteri (Halloween), badeballar som sprett, blomar og vassdropar (Sommarferie), egg som sprett og fjør som dalar (Påske), fyrverkeri og flagg (17. mai). Blir slått av når «redusert rørsle» er på |
| Hugsar innstillingane | Nummerområdet og trekte nummer blir lagra i nettlesaren (localStorage), så runden forsvinn ikkje om sida blir lasta på nytt |

Halde utanfor med vilje: namn, deltakarlister, premielister, innlogging og tenar.

## Teknologi

- **Rein HTML, CSS og JavaScript** (ES-modular), utan byggesteg og utan avhengnader i køyretid. Kven som helst kan opne og endre filene.
- **Canvas 2D** for trommelen: ein eigen, liten fysikkmodell med tyngdekraft, kollisjonar og ein roterande trommel. Han er lett og lastar med ein gong. Three.js (3D) kan kome seinare om vi vil ha meir «wow».
- **Rettferdig trekning:** `crypto.getRandomValues` med rejection sampling (ingen skeivskap frå modulo). Logikken ligg i ein eigen modul utan DOM, slik at han kan testast.
- **Mange nummer:** Trommelen viser høgst om lag 90 kuler. Trekninga skjer alltid mellom alle nummera som er att, og kula som fell ut, får det trekte nummeret.
- **Språk:** Tekst som brukaren ser, og dokumentasjonen er på nynorsk. Kode, kodekommentarar og testnamn er på engelsk.

## Filstruktur

```
index.html          Sida
css/style.css       Utsjånad (vinkjellar, messing, mørk vinraud)
js/lottery.js       Trekningslogikk (rein, testbar)
js/drum.js          Trommel: fysikk og teikning på canvas
js/main.js          Koplar saman UI, innstillingar og lagring
tests/              Einingstestar for trekningslogikken (node --test)
scripts/serve.mjs   Liten lokal vevtenar utan avhengnader
```

## Hjelpemiddel som er sette opp

- Lokalt git-repo (`main`), med `.gitignore`, `.gitattributes` og `.editorconfig`
- `package.json` med skripta `npm run dev` (lokal tenar på http://127.0.0.1:5173) og `npm test`
- `.claude/launch.json`, så Claude Code kan førehandsvise appen
- `CLAUDE.md` med konvensjonar for prosjektet, og `README.md` for utviklarar
- `.github/workflows/pages.yml`, som køyrer testane og publiserer til GitHub Pages (**ingenting blir pusha før det er godkjent**)

## Steg

1. Oppsett av prosjekt og verktøy ✔
2. Trekningslogikk og testar ✔
3. Trommel med fysikk og teikning ✔
4. UI: vinnarvising, historikk, innstillingar, angre, ny runde, fullskjerm ✔
5. Test i nettlesar (desktop og smal skjerm ✔, fullskjerm står att)
6. Publisere med GitHub Pages frå `Norbits-NO/Vinlotteri` (står att: få Pages til å køyre)
7. Seinare og valfritt: lyd (venta med), storskjermmodus, 3D-trommel med Three.js, trekkje fleire nummer på rad

## Opne spørsmål

- Skal ei åre kunne vinne fleire gonger i same runde? Standard er nei.
- Skal repoet vere offentleg eller privat? Pages frå eit privat repo krev GitHub Team eller Enterprise.
