# Familieskjerm

En rolig, «levende» infoskjerm for TV-en i stua (1920×1080), laget for å se ut som et
innrammet kunsttrykk på en Samsung The Frame. Et stort 16:9-papirkuttmotiv bruker
omtrent 75 % av høyden, med bare en lys, elegant kant. Under bildet står tre synlige
kolonner med vær og natur, familie og hendelser, og dagens fakta. Illustrasjonen
skifter med årstid, tid på døgnet og været ute. Av og til sniker det seg en
overraskelse inn i bildet for barna.

Siden er **helt statisk** og ligger i `docs/`. Den hostes gratis på GitHub Pages, og
TV-en henter vær, sol/måne og Kp direkte fra MET og NOAA. Det trengs ingen server
hjemme. `server.js` brukes bare til lokal testing.

## Kom i gang lokalt

Krever [Node.js](https://nodejs.org) 18 eller nyere. Ingen andre pakker trengs.

1. Kjør `npm start`.
2. Åpne **http://localhost:3000** i fullskjerm (F11).

- **Annen port:** `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`)
- **Tester:** `npm test`
- **Uten Node:** Alle statiske webservere fungerer, f.eks. `python3 -m http.server 3000 -d docs`.
  Å åpne `docs/index.html` direkte som fil virker ikke, fordi nettleseren da sperrer
  innlesing av `config.json` og motivene.

## Publisere til GitHub Pages

1. Lag et nytt repository på GitHub som heter **`familieskjerm`**. Det kan være
   offentlig eller privat, men på gratiskontoer krever Pages et offentlig repository.
   Alt i `docs/` (også `config.json` med navn og bursdager) blir synlig for alle som
   kjenner adressen.
2. Last opp hele prosjektet (eller bare `docs/`-mappen):
   ```bash
   git init
   git add .
   git commit -m "Familieskjerm"
   git branch -M main
   git remote add origin https://github.com/<bruker>/familieskjerm.git
   git push -u origin main
   ```
   Uten git kan du bruke **Add file → Upload files** på GitHub og dra inn mappene.
3. På GitHub: **Settings → Pages → Build and deployment**. Velg **Source: Deploy from a branch**,
   **Branch: `main`**, mappe **`/docs`**, og trykk **Save**.
4. Etter et minutt eller to ligger siden på
   **`https://<bruker>.github.io/familieskjerm/`**. Åpne den på TV-en.

**Endringer:** Rediger filene (f.eks. `docs/config.json` eller `docs/luker.json`)
direkte på GitHub eller lokalt, og commit/push. Konfigurasjonen leses på nytt hvert
5. minutt og `luker.json` hver time. Hele siden lastes dessuten inn på nytt **hver natt
kl. 04:00** (0–5 minutter etter, avhengig av klokka), så nye skript, motiver og stiler
kommer fram på TV-en av seg selv. GitHub Pages kan cache filer i opptil 10 minutter.

**Nye motiver:** GitHub Pages kan ikke liste mapper, så motivene står i
`docs/scenes/motiver.json`. Kjør `npm run motiver` (eller `npm start`) etter at du har
lagt til eller fjernet en SVG eller et registrert videomotiv, og commit den oppdaterte
fila.

`docs/.nojekyll` sørger for at GitHub publiserer filene uendret.

### På TV-en

- **Samsung The Frame:** Åpne adressen i TV-ens nettleser. Layouten er prioritert for
  1920×1080; kunstbildet fyller omtrent 98 % av skjermbredden og omtrent 75 % av
  tilgjengelig høyde, og informasjonsområdet resten. SVG-lagene bruker cover-
  beskjæring med `xMidYMid slice`, uten horisontal strekking. Hele siden vises
  uten scrolling. Slå av
  «Art Mode»-dimming og skjermsparer hvis TV-en har det.
- **Raspberry Pi:** Start Chromium i kiosk-modus mot GitHub-adressen:
  `chromium --kiosk --noerrdialogs https://<bruker>.github.io/familieskjerm/`.
- **Mobil:** I portrettformat blir informasjonskolonnene stablet under 16:9-bildet,
  med større tekst og uten horisontal scrolling.
- **Musepekeren** er skjult. Den vises når testmenyen er åpen.

## Datakilder og cache

Nettleseren henter dataene selv, med vanlige GET-kall uten egne headere:

| Kilde | Hva | Cache i `localStorage` |
|---|---|---|
| MET Locationforecast 2.0 compact | temperatur, symbol, nedbør neste 6 t | 30 min (lenger hvis MET sier det i `Expires`) |
| MET Sunrise 3.0 (`sun` og `moon`) | soloppgang, solnedgang, månefase | ett døgn, og nytt kall når datoen skifter |
| NOAA SWPC `noaa-planetary-k-index-forecast.json` | Kp-prognose for nordlys | 3 timer |

- **Posisjon:** `lat`/`lon` hentes fra `config.json` og rundes til 4 desimaler, slik
  MET krever.
- **Når et kall feiler** (nettfeil, CORS, 4xx/5xx), vises siste lagrede verdi. Finnes
  det ingen, skjules linjen. Sol og dagslys regnes da ut lokalt. Nytt forsøk skjer
  tidligst etter 10 minutter, og siden krasjer aldri. Testmenyen viser hva som feilet.
- **Identifikasjon mot MET:** En nettleser kan ikke sette egen User-Agent. MET godtar
  da at siden identifiserer seg med `Origin`-headeren, som nettleseren sender
  automatisk (`https://<bruker>.github.io`). Det er derfor ikke lenger noe
  `"kontakt"`-felt i `config.json`.
- **MET-vilkår:** Les [vilkårene](https://api.met.no/doc/TermsOfService) selv. MET
  krever at et menneske har lest og godtatt dem, også når koden er laget med
  AI-verktøy. Direkte kall fra nettleseren er tillatt for nettsider med lite trafikk,
  og en familieskjerm gjør bare noen titalls kall i døgnet.
- **Kreditering:** står med små bokstaver over bildet. MET-data er lisensiert under
  CC BY 4.0.

## Hva som ikke virker statisk

- **Mobilsiden `/mobil` og direkte oppdatering mellom enheter (SSE) er fjernet.**
  Luker åpnes bare på TV-en.
- **Åpnede luker lagres i TV-nettleserens `localStorage`.** De følger nettleseren og
  deles ikke med andre enheter. Tømmer du nettleserdata eller bytter nettleser,
  starter kalenderen på nytt. Det samme gjelder værcachen.
- **Ingen egen User-Agent mot MET** (se over). Hvis MET en dag slutter å svare på
  direkte nettleserkall, trenger du en liten proxy. Skjermen viser da siste kjente
  verdier og skjuler så linjene, men alt annet virker.
- **NOAA har ingen garanti for CORS.** I dag svarer de med
  `Access-Control-Allow-Origin: *`. Fjernes det, forsvinner nordlysvarselet, men
  resten virker.
- **Motivlisten oppdateres ikke av seg selv** på GitHub Pages. Kjør `npm run motiver`.
- **`config.json` er offentlig** på Pages. Unngå ting du ikke vil dele.

## Bildet

- **Ramme og passepartout:** lys passepartout `#efe9df`, ingen mørk eller grå
  ytterkant, og en tynn skygge rundt selve kunstverket.
- **Klokka:** stor Georgia øverst til venstre, med dato og ukenummer under i små,
  sperrede versaler. Georgia står først i fontstakken, med Georgia Pro, DejaVu
  Serif, Liberation Serif og serif som lokale fallbacks på enheter uten Georgia.
  Fonten hentes ikke fra en ekstern tjeneste. På dag og morgen er teksten mørk.
  I skumring og natt er den lys.
- **Palett:** dyp blå skumring, salviegrønt, falurødt, ravgult, linhvitt og
  eik/cognac. Ingen sterke primærfarger.
- **Nedbør:** Snøen er fin og diskret og følger været fra Yr. Det snør når det snør
  ute og regner når det regner. Uten nedbør faller det ingenting.

### Motivbiblioteket

De illustrerte motivene ligger som egne SVG-filer i `docs/scenes/<sesong>/`.
Videomotiver ligger i `docs/media/` og beskrives i `docs/scenes/motiver.json`.

| Mappe | Brukes i | Motiver |
|---|---|---|
| `jul/` | jul (1. des–6. jan) og vinter | Huset i lia, Julegata |
| `vinter/` | jul og vinter | Fyret ved fjorden, Elgen ved vannet, Akebakken, Nordlys over fjellet |
| `paaske/` | påske (palmesøndag–2. påskedag) | Fjellhytta, Skiløypa, Gården, Påskeliljer |
| `vaar/` | vår (mars–mai) | Bjørkelia, Hagen, Elva, Lammene |
| `17mai/` | 17. mai | Hovedgata, Skolen, Bryggen, Parken |
| `sommer/` | sommer (juni–august) | Skjærgården, Stranda, Brygga, Fyret om sommeren |
| `host/` | høst (september–november) | Eplehagen, Skogen, Vannet, Jordet |
| `natt/` | manuelt fullskjermsbilde | Peisen |
| `media/` | jul (1.–26. desember) | Juletorg, Småby og Rosa julemarked |
| `media/` | vinter (1. desember–28. februar, også 29. februar) | Skidalen |

- **Jul og vinter deler motiver.** Julepynten (adventsstjerne, lyslenker, pynt på
  treet) vises bare i juletiden.
- **Rotasjon:** Motivet bytter med myk, 2,6 sekunders overblending hvert
  `motivIntervallMinutter` (standard og nåværende verdi 15). Valget er tilfeldig, men aldri det samme
  motivet to ganger på rad.
- **Juletorg-video:** `media/juletorg.mp4` inngår i normal julerotasjon 1.–26.
  desember. Den vises bare i kunstflaten med `autoplay`, `muted`, `loop` og
  `playsinline`, fyller flaten med `object-fit: cover` og bruker
  `media/juletorg.png` som poster. Videoen pauses og frigjøres når motivet
  forsvinner, og hvis avspilling avvises blir stillbildet stående.
- **Juletorg-periode:** Årlig start og slutt styres på ett sted av
  `config.json` → `motivPerioder.juletorg` (nå `12-01`–`12-26`). Motivet forsvinner
  automatisk på 27. desember kl. 00:00 i `Europe/Oslo`, uten omlasting.
- **Nye videomotiver:** `smaby.mp4` og `rosa_julemarked.mp4` deler julesperioden
  i `motivPerioder.juletorg`. `skidalen.mp4` bruker `motivPerioder.skidalen`
  (`12-01`–`02-28`) og er også aktiv 29. februar i skuddår.
- **Testmenyen:** Velg sesong «Jul» og motiv «Juletorg» for direkte testing.
  Småby, Rosa julemarked og Skidalen dukker også direkte opp i aktuell sesongliste.
  Knappene «26.12 kl. 23:59» og «27.12 kl. 00:00» viser juleskiftet.
- **Tid på døgnet:** Hvert motiv vises i fire varianter, regnet ut fra ekte
  soloppgang og solnedgang fra MET Sunrise:
  - **Morgen:** fra 1 time før til 1 time etter soloppgang.
  - **Dag:** mellom morgen og skumring.
  - **Skumring:** fra 1 time før til 1 time etter solnedgang.
  - **Natt:** resten av døgnet.

  Himmelen, sol eller måne (med riktig fase) og stjerner skifter med fasen. Det er
  lys i vinduene morgen, skumring og natt. Mangler MET-data, regnes soltidene ut
  lokalt.

### Overraskelser

Hvert 1.–5. minutt (`overraskelser.minMinutter` og `overraskelser.maksMinutter`
i `config.json`) dukker det opp en tilfeldig figur som hører til motivet. Det blir
aldri samme figur to ganger på rad.

| Motiv / sesong | Overraskelser |
|---|---|
| Huset i lia | nissen titter fram bak et tre (jul), katten i vinduet, brøytebilen |
| Fyret ved fjorden | selen dukker opp |
| Elgen ved vannet | reven titter fram, haren hopper forbi |
| Akebakken | barn aker ned bakken, nissen titter over bakkekanten (jul) |
| Julegata | nissen opp av pipa (jul), noen lufter hunden |
| Nordlys over fjellet | ugla blunker, reinsdyr vandrer forbi |
| Alle i juletiden, skumring/natt | julenissen i slede |
| Alle, natt | stjerneskudd |
| Utvalgte motiver, kveldsmodus | katten strekker seg ved varmen |
| Påske | kyllingen klekkes, påskeharen gjemmer et egg |
| Vår | fugler bygger rede, blomster spretter opp |
| 17. mai | barnetog med flagg, korpset marsjerer |
| Sommer | måker, hval som spruter, is som smelter |
| Høst | ekorn med nøtter, løv som blåser, drage |
| Nyttårsaften | fyrverkeri |

Det går **aldri mer enn 3 animasjoner samtidig** (snø og regn ikke medregnet).
Rolige bakgrunnsanimasjoner som røyk, vinking, lyslenker, fyrlys og flagg teller
med. Når en overraskelse kommer, settes de på pause etter behov.

## Informasjonsområdet

Under bildet ligger et flexibelt informasjonsgrid som bruker omtrent den siste
fjerdedelen av skjermen, med tre naturlige informasjonsområder.
Alle er synlige samtidig, men uten vertikale skillelinjer eller
dashboard-kort, og informasjonen roteres ikke automatisk. Uttrykket er formet som
«Eventyrkanten – nordisk almanakk møter illustrert barnebok»: lys passepartout,
Georgia på temperatur, bursdag og fakta, samt små luftige versaler på etiketter.

Overgangen mellom kunstbildet og informasjonen er ren og minimalistisk: én
tynn skillelinje over en gjennomgående, ensfarget linhvit flate. Det ligger ingen
bølgende snøkant, dyrespor eller andre dekorasjoner i overgangsbåndet. Familie-
området reserverer fortsatt en fast sone til adventsdøren, og tekstlinjene er
større og mørkere for lesing fra sofaen.

**Vær og natur:**

- Temperatur og vær fra Yr.
- Soloppgang, solnedgang og dagslengde samlet i én lesbar gruppe, med en liten
  grafisk dagslysbue.
- Nedbør de neste seks timene, endring siden i går, månefase og nordlysvarsel
  samlet i en tydelig naturgruppe under.

Manglende data skjules uten å legge inn oppdiktede verdier.

**Familie og hendelser:**

- Neste bursdag vises alltid som hovedlinje, med alder dersom fødselsår finnes.
- Neste relevante ferie kommer fra `config.json`.
- Relevante merkedager vises sesongbasert.
- Julaftennedtelling vises bare 1.–24. desember.
- Adventstatus og en liten tredør med dagens dato vises 1.–24. desember. Døren
  åpner samme kalender og bruker fortsatt `localStorage`; når dagens luke er
  åpnet står det «Se dagens luke igjen».

På selve bursdagen står det «Gratulerer med dagen, …!», og det henger en
flaggranke over bildet med litt konfetti.

**Visste du at ...?:**

Én lokal fakta fra `docs/fakta.json` vises hele dagen. Valget er deterministisk for
datoen og sesongen, så fakta ikke byttes med vær- eller config-oppdateringer.
Filen har minst 15 korte fakta for jul, vinter, påske, vår, 17. mai, sommer og høst.
Teksten står i Georgia kursiv ved siden av en liten monokrom blad-, fugl- og
stjerneillustrasjon.

Kolonneoverskrifter, bursdagskake, adventluke og faktategning bruker små lokale,
monokrome SVG-er i dempede jordfarger.

Adventsdøren ligger i en egen kolonne helt til høyre. Dermed kan den være stor
uten å overlappe familie- eller oppdagelsesteksten, og oppdagelsen beholder sin
fulle bredde.

På 17. mai henger det også en flaggranke over bildet.

## Kveldsmodus

Mellom `nattmodus.fra` og `nattmodus.til` (standard 18:00–06:30) aktiveres
kveldsstemningen automatisk i tidssonen `Europe/Oslo`, også mens siden går:

1. De vanlige sesongbaserte motivene fortsetter å rotere hvert 15. minutt.
2. Vinduene får varmere lys, fargene blir litt lunere, og utvalgte motiver får en
   liten levende ild eller peisglød med rolig animasjon.
3. Klokka, etiketten, vær, overraskelser og adventskalenderen er fortsatt aktive.
4. Himmelfasen følger faktisk soloppgang og solnedgang. Kl. 18 på en lys sommerdag
   kan derfor fortsatt ha daghimmel og mørk klokketekst.

Den gamle peisstuen er beholdt, men vises nå bare når du velger **Peisen (manuelt
fullskjermsbilde)** eller «Vis fullskjerms peis manuelt» i testmenyen. Den
aktiveres ikke automatisk av kveldsmodusen. Feltet `"peis"` beholdes i
`nattmodus` for kompatibilitet med eksisterende config, og står nå som `false`.

## Adventskalender (1.–24. desember)

- **På TV-en og PC:** Klikk eller trykk på eventyrdøren med dagens dato. Døren har
  en egen, forstørret klikkflate med tydelig tekst.
  Alle 24 luker vises; fremtidige luker er låst og gir en beskjed. Luker kan åpnes
  med museklikk, berøring eller tastatur. «Lukk» lukker med ett klikk.
- **Fjernkontroll:** Piltaster flytter, OK åpner og Tilbake/Esc lukker. Dette virker
  fortsatt i tillegg til muse- og berøringsstyring.
- **Åpnet luke:** Når dagens luke er åpnet, står knappen «Se dagens luke igjen».
- **Lagring:** Åpnede luker lagres i nettleserens `localStorage` (nøkkel
  `familieskjerm.advent`), per år. Den overlever omlasting og omstart av TV-en.
- **Nullstille:** Kjør `localStorage.removeItem('familieskjerm.advent')` i
  nettleserkonsollen, eller tøm nettstedsdataene.
- **Innhold:** Innholdet legger du inn selv i `docs/luker.json`. Det finnes tre typer:
  `vits` (med `svar`), `oppgave` og `animasjon`.
- **Animasjoner:** `nisse` (julenissen i slede), `fyrverkeri`, `brøytebil`,
  `nordlys`, `snøstorm` og `snømann`. Har motivet ingen vei, kjører brøytebilen langs
  bunnen av bildet.

## config.json

```json
{
  "sted": { "navn": "Kristiansand", "lat": 58.1467, "lon": 7.9956, "tidssone": "Europe/Oslo" },
  "motivIntervallMinutter": 15,
  "overraskelser": { "minMinutter": 1, "maksMinutter": 5 },
  "nattmodus": { "fra": "18:00", "til": "06:30", "peis": false },
  "nordlys": { "kpTerskel": 5 },
  "bursdager": [
    { "navn": "Ola", "dato": "2016-03-14" },
    { "navn": "Mamma", "dato": "02.01" }
  ],
  "ferier": [ { "navn": "Vinterferie", "fra": "2027-02-22", "til": "2027-02-26" } ]
}
```

- **Plassering:** `docs/config.json`.
- **Endringer:** Skjermen leser fila på nytt hvert 5. minutt. Ved skrivefeil beholdes
  forrige versjon, og feilen vises i testmenyen.
- **Bursdager, fødselsår er valgfritt:**
  - **Med år** (`2016-03-14` eller `14.03.2016`) vises alderen: «Ola blir 11 år om 88 dager».
  - **Uten år** (`14.03` eller `03-14`) vises ingen alder: «Mamma har bursdag om 18 dager».
  - På selve dagen står det «Gratulerer med dagen, Mamma!» i begge tilfeller.
- **Ferier** trenger årstall i `fra` og `til`.

## Testmeny (tast T)

Trykk **T** for å åpne testmenyen. T eller Esc lukker den. Her kan du velge:

- **Sesong og motiv:** Motivlista følger valgt sesong. «Peisen» viser det manuelle
  fullskjermsmotivet.
- **Tid på døgnet:** morgen, dag, skumring eller natt.
- **Vær:** snø, regn eller opphold, i stedet for ekte vær fra Yr.
- **Dato og klokkeslett, kveldsmodus og Kp-verdi:** f.eks. Kp 7 en kveld for å se
  nordlys.
- **Tidsgrenseknapper:** «Kl. 17:59», «Kl. 18:00» og «Kl. 06:30» tester start og
  stopp av kveldsmodusen uten å laste siden på nytt.
- **Fullskjerms peis:** kan testes manuelt, uavhengig av automatisk kveldsmodus.
- **Neste motiv:** blender til et nytt tilfeldig motiv.
- **Overrask meg:** Den viser en tilfeldig overraskelse i motivet med en gang, eller
  den du velger i lista ved siden av.
- **Status:** viser `config.json`, aktivt motiv, sol, vær, Kp (med feil og om det er
  lagrede verdier), neste automatiske omlasting og adventskalenderen.

**TESTMODUS** står øverst til høyre så lenge noe er overstyrt.

## Legge til et nytt motiv

1. Lag en SVG med `viewBox="0 0 1600 900"`. Legg den i riktig mappe, f.eks.
   `docs/scenes/vinter/skoyteisen.svg`. Kjør `npm run motiver` for å oppdatere
   `docs/scenes/motiver.json` (lokalt med `npm start` dukker den opp av seg selv), og
   commit begge filene.
2. Del tegningen i grupper:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"
     data-navn="Skøyteisen" data-overraskelser="rev-tre hare">
  <defs>…</defs>
  <g id="himmel">…valgfritt: ting på himmelen bak landskapet (f.eks. nordlys)…</g>
  <g id="land">…landskap, hus, trær, figurer…</g>
  <g id="lys">…vinduer og lys som ikke skal mørkne om natten…</g>
</svg>
```

3. Himmel, sol, måne og stjerner legges på automatisk. Ikke tegn himmel.
4. **Hold øverst til venstre fri** (ca. x < 600, y < 330) for klokka.
5. Nyttige klasser:
   - `class="vindu"` på et rektangel: mørkt glass om dagen, varmt lys ellers.
     `class="glod"` gir en lysglorie rundt.
   - `class="kun-morkt"`: vises bare i skumring og natt (f.eks. fyrlys).
   - `class="kun-jul"`: vises bare i juletiden.
6. Bakgrunnsanimasjoner: legg `class="anim" data-anim="…"` på en gruppe. Disse
   finnes (se `style.css`):
   - `royk`: røyk, tre sirkler med klassen `puff p1/p2/p3`.
   - `vinker`: en arm med klassen `vinkearm`.
   - `blink`: lys med klassene `blink-a` og `blink-b`.
   - `sveip`: fyrlys med klassen `sveip`.
   - `gli`: båt med klassen `gli`.
   - `nordlys`: bånd med klassen `band`.
   - `vai`: flagg med klassen `vai`.
   - `flamme`: flammer med klassen `flamme`.

   Bruk maks to typer per motiv.
7. Sol og måne kan flyttes med `data-sol="x,y"` og `data-maane="x,y"` på `<svg>`.
8. Et utvalgt motiv kan få en liten kveldsild med `data-kveldsild="x,y,scale"` på
   `<svg>`. Den vises bare i kveldsmodus og legges over vinduet i lyspunktet.
9. Kjør `npm test`. Testen sjekker at alle motiver er gyldige og har ankere for
   overraskelsene sine, og at `motiver.json` er oppdatert.

### Ankere for overraskelser

Et anker er en tom gruppe som forteller hvor en figur skal dukke opp:

```xml
<g class="anker" data-anker="rev-tre" transform="translate(380 842) scale(1.1)" data-fra="-80,0"/>
```

- **Posisjon:** `transform` bestemmer hvor figuren står (føttene i 0,0) og hvor stor
  den er.
- **Titte-figurer** (nisse, rev, sel, katt …): `data-fra="dx,dy"` er gjemmestedet.
  Legg ankeret *før* treet, bakken eller huset i `#land`, så figuren gjemmer seg
  bak det.
- **Figurer som krysser bildet** (brøytebil, hare, barnetog …): `data-dx`/`data-dy`
  er strekningen og `data-tid` antall sekunder. Med `data-sti="0,0 -250,100 …"` kan
  figuren følge en bane, f.eks. ned en akebakke.
- **Klipping:** Vil du at figuren skal klippes (katten i vinduet), pakk ankeret i
  `<g clip-path="url(#…)">`.

## Legge til en ny overraskelse

Alle figurene ligger i `docs/surprises.js` under `DEFS`:

```js
'elg-titter': {
  navn: 'Elgen titter fram',          // vises i testmenyen
  sesonger: ['vinter', 'jul'],        // valgfritt: bare i disse temaene
  faser: ['dag', 'skumring'],         // valgfritt: bare på disse tidene
  svg: '<path d="…" fill="#2b2723"/>', // figuren, føttene i (0,0), vendt mot høyre
  spill: (g, a) => titt(g, a, { fra: [80, 0] }), // returnerer varighet i ms
},
```

- **Ferdige hjelpere:** `titt(g, a, …)` titter fram og trekker seg tilbake.
  `kryss(g, a, …)` går, kjører eller flyr over bildet og speiler figuren når den går
  mot venstre.
- **Dyrere figurer:** Legg til `flyt: true` på figurer som krysser hele bildet. Da
  tegnes de i et eget lag som skjermkortet flytter, og landskapet slipper å tegnes
  på nytt.
- **Ta den i bruk:** Skriv navnet i `data-overraskelser` på motivet, og legg et
  anker med samme navn i SVG-en.

## Ytelse og tilgjengelighet

- **Statiske motiver:** Illustrerte motiver er flate SVG-er uten filtre, og skyggen for
  skumring og natt er ett halvgjennomsiktig lag.
- **Videomotiver:** Bare det aktive videomotivet lastes og spilles. Gamle
  videoelementer pauses og får kilden fjernet etter overblendingen. Videomotiver
  får verken SVG-overraskelser eller kveldsild.
- **Trinnvis bevegelse:** Bakgrunnsanimasjonene går trinnvis (stop-motion, ca. 4–10
  bilder i sekundet). Det passer papirklipp-stilen og gir TV-en mindre å tegne.
- **Overraskelser over hele bildet** flyttes i egne lag av skjermkortet.
- **Nedbør og konfetti** tegnes på ett lerret, og tegnesløyfa stopper helt når det
  ikke er noe å tegne.
- **Redusert bevegelse:** Hvis TV-en eller nettleseren ber om det
  (`prefers-reduced-motion`), stopper bakgrunnsanimasjoner og nedbør. Overraskelser
  tones da rolig inn og ut uten å bevege seg, overblendingen blir kortere, og
  videomotiver vises kun som stillbilde.

## Filer

- `docs/` – hele siden, slik den publiseres på GitHub Pages:
  - `index.html`, `style.css` – rammen, passepartouten, etiketten og testmenyen.
  - `config.json`, `luker.json` – dine innstillinger og luke-innhold.
  - `app.js` – styrer klokke, motiv, tid på døgnet, kveldsmodus, informasjon, testmeny og
    omlasting kl. 04:00.
  - `kilder.js` – henting fra MET og NOAA med cache i `localStorage`, og tolking av svarene.
  - `advent.js`, `advent-tv.js` – reglene for adventskalenderen og visningen på TV.
  - `scenes.js` – scenemotoren (lag, himmel, overblending).
  - `scenes/` – motivbiblioteket, og `scenes/motiver.json` med lista over motiver.
  - `media/` – lokale videomotiver og posterbilder.
  - `surprises.js` – overraskelsene og planleggeren.
  - `fakta.js`, `fakta.json` – daglig sesongfakta som velges én gang per dato.
  - `effects.js` – nedbør og konfetti.
  - `etikett.js` – teksten på etiketten.
  - `astro.js` – sol, måne, solverv og tid på døgnet.
  - `themes.js`, `events.js`, `symbols.js` – sesonger, nedtellinger og værsymboler.
  - `.nojekyll` – ber GitHub publisere filene som de er.
- `server.js` – lokal testserver for `docs/` (port 3000) og `npm run motiver`.
- `test/` – tester (`npm test`).

Værdata: MET Norway (CC BY 4.0). Kp-prognose: NOAA Space Weather Prediction Center.
