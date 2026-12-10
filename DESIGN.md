# DESIGN.md

Art direction di Uppervision. Viene dalla Cornice (storia in
[docs/CONCEPT.md](docs/CONCEPT.md), riferimenti in [docs/RICERCA.md](docs/RICERCA.md))
ed è scritta dopo averla costruita in Astro il 10-12-2026: descrive il sito
com'è, non come vorremmo che fosse. Chi cambia un token in
`src/styles/globale.css` aggiorna anche questo file.

## Brief

- **Chi**: Uppervision, Torino, dal 2010. Imaging e rilievo con droni guidati
  da architetti: riprese aeree, fotografia, fotogrammetria, laser scanner,
  ispezioni.
- **Per chi**: progettisti, imprese, enti, cantieri navali, agenzie
  immobiliari. Gente che compra una misura o un'immagine e vuole fidarsi di
  chi la prende.
- **Compito del sito**: far chiedere un preventivo. Prima mostrare i luoghi,
  poi dire cosa si consegna.
- **Lingua**: solo italiano.

## Concept Card

```
Idea:        Ogni luogo, inquadrato come lo inquadra un architetto.
Metaphor:    il mirino e il passe-partout: una cornice ferma, il territorio che ci passa dentro.
Signature:   la sala della home: tre lavori attraversano una cornice fissa con il mirino
             agli angoli, poi la cornice si apre a tutto schermo (slider a scorrimento,
             src/scripts/home/sala.ts).
Emotion:     calma e precisione; guardare dall'alto senza rumore.
Motion verb: inquadrare. Le cose entrano in cornice e si mettono a fuoco: clip che si apre,
             immagine che arriva un poco ingrandita e si assesta, mirino che si stringe.
Screenshot:  la cornice a metà passaggio, la casa nel verde che esce e il disegno nel campo
             che entra, tacche del mirino attorno.
```

Il marchio (il quarto d'anello ciano) è l'obiettivo: apre il sito nel
caricamento, torna disegnato in grande nel piede.

## Palette

| Ruolo | Token | Hex | Uso |
|---|---|---|---|
| Fondo | `--fondo` | `#f4f3ef` | carta calda, mai bianco puro |
| Inchiostro | `--inchiostro` | `#141413` | testo, otturatore |
| Grigio | `--grigio` | `#6f6e69` | etichette, didascalie (AA sul fondo) |
| Filo | `--filo` | `#dcdad3` | righe e divisori |
| Vuoto | `--vuoto` | `#e7e5df` | fondo delle foto mentre caricano |
| Notte | `--notte` | `#141413` | piede e menu, la sola parte scura |
| Ciano | `--ciano` | `#26b4e9` | il colore del marchio, usato quasi solo nel marchio e nella linea del metodo |
| Ghiaccio | `--ghiaccio` | `#b9e5f8` | selezione del testo |

Varianti scure: `--notte-2`, `--notte-filo`, `--notte-testo`, `--notte-grigio`.
Il colore lo portano le foto: l'interfaccia resta in due toni.

## Caratteri

- **Switzer** 300 e 400 (Fontshare, in `public/fonts/`): tutto. Mai bold.
- **Instrument Serif corsivo** 400: solo l'accento dentro un titolo, una o due
  parole (`<em>`). Mai un titolo intero in corsivo.
- Scala fluida in `globale.css`: `--t-ui` 13px per voci ed etichette,
  `--t-testo` 15-17px, poi `--t-m`, `--t-l`, `--t-xl`, `--t-xxl` fino a 136px.
- Tracking negativo che cresce con la misura (da -0.01em a -0.055em), interlinea
  stretta nei titoli (0.98-1.1), 1.5 nel testo.
- Il maiuscolo si scrive maiuscolo, niente `text-transform`.

## Griglia e ritmo

- 12 colonne (`.griglia`), margine `--m` 16-32px, gutter `--g` 10-20px.
- Etichetta di sezione sempre nelle colonne 1-3, contenuto da 4 o 5 in poi:
  è la colonna "didascalia" che tiene insieme tutte le pagine.
- Ritmo variato: sala a tutto schermo, provini in griglia, servizi nel mirino,
  elenco con cornice fissa, quattro colonne del metodo, palco dello studio
  con la lente, piede scuro. Mai due sezioni di fila con lo stesso impianto.
- Forma: **angoli vivi ovunque**, raggio zero. L'unico tondo è il marchio.

## Composizione della home

```
SALA        [etich.]  [ ------ cornice 3:2 con mirino ------ ] [prov][prov]
            [frase ]  [ titolo lavoro              01 / 03   ]
LAVORI      [etich.]  Titolo grande con accento         [Tutti i lavori]
            filtri: Tutti 12  Rilievo e misura 4  Immagine e racconto 8
            [prov] [prov] [prov]  /  [prov] [prov] [prov] ...
SERVIZI     palco fermo: mirino al centro, i nomi dei servizi gli passano
            dietro (bianchi dentro, sulla foto); didascalia che cambia sotto
SETTORI     [etich.] riga, riga, riga, riga ...        [cornice sticky]
METODO      titolo centrato su 8 colonne
            01 ──── 02 ──── 03 ──── 04   (linea ciano che avanza)
            cosa consegniamo: per raccontare | per progettare
STUDIO      palco fissato: "Prima architetti, poi piloti." al centro,
            i provini salgono davanti, il marchio si apre come lente
            su una foto a tutto schermo, il manifesto si accende sopra
            2010 | Architetti | BLK360   ·  clienti in testo
PIEDE       Raccontateci il luogo da guardare.          (marchio grande, tagliato)
            mappa del sito in quattro colonne  ·  legale
```

## Pagine interne

Un solo impaginato, quello della pagina lavoro: percorso, titolo grande che
sale lettera per lettera, frase d'apertura, scheda dati a destra, foto a tutta
larghezza. Sotto, blocchi con l'etichetta nelle colonne 1-3 e il contenuto
dalla 4: righe con filo, mai carte.

```
SERVIZIO   [capo + foto] / cosa consegniamo (righe) / formati (solo rilievo)
           / come lavoriamo (4 fasi, numeri veri) / lavori (3 provini)
           / dove si usa (righe con freccia) / domande (details) / preventivo
           nel mirino / prossimo servizio
SETTORE    [capo + foto] / il punto (frase grande) / cosa serve (righe verso
           i servizi) / lavori del settore / preventivo / prossimo settore
INDICI     [capo] / elenco con cornice (lo stesso dei settori in home), per
           famiglia nei servizi
STUDIO     [capo + foto] / la differenza (frase + due colonne + numeri veri)
           / metodo / strumenti / clienti in tipografia / preventivo
CONTATTI   [capo] / modulo a sinistra (chip dei servizi, campi a filo,
           consenso, invio nel mirino) / recapiti fermi a destra
LEGALI     [capo] / indice fermo a sinistra che si accende / testo a misura
```

## Navigazione

Decisa dopo la ricerca del 10-12-2026 (sintesi in [docs/RICERCA.md](docs/RICERCA.md)).

- **Testata**: marchio, quattro voci (Lavori con il numero in apice, Servizi
  e Settori che aprono il pannello, Studio), a destra "Chiedi un preventivo".
  Trasparente sulla sala, si riempie di fondo velato appena si scende, si
  ritira scendendo e torna risalendo. La pagina corrente ha un filo sotto.
- **Pannello di Servizi e Settori**: un foglio solo, tre colonne (Rilievo e
  misura, Immagine e racconto, Settori) e a destra una cornice con mirino
  che cambia foto sulla voce sotto il puntatore: la foto nuova si apre dal
  centro (curva `scatto`) e quella di prima si spegne sotto. Si apre al passaggio (90ms
  di intenzione) o al clic, si chiude con Esc, uscendo, cliccando il velo.
  Da tastiera il fuoco entra nella prima voce. Niente mega menu con una foto
  per voce: una cornice sola, coerente con la sala.
- **Telefono**: "Menu" fa scendere il foglio dall'alto e spinge giù la
  pagina (curva `spinta`); le righe calano dietro una maschera, le foto
  delle voci si aprono dal centro. Se una sezione è fissata (pin) la pagina
  resta ferma e il foglio le scende sopra. Servizi e Settori a fisarmonica,
  in fondo mail, telefono e social. Fuoco intrappolato, Esc chiude.
- **Piede**: frase d'invito che cambia per pagina (`invito` di `Base`),
  azione principale, mappa del sito con la stessa tassonomia del pannello,
  indirizzo, telefoni, social, riga legale. Su schermi larghi è un sipario:
  la pagina si solleva e il piede resta sotto, il marchio ruota a fuoco e
  poi segue il puntatore inclinandosi, come un obiettivo che cerca
  l'inquadratura.
- **Testata sopra il buio**: sulle sezioni `data-notte` (oggi solo il piede)
  la testata passa a fondo scuro e testo chiaro.

## Movimento

- Un orologio: Lenis sul ticker di GSAP. Niente `requestAnimationFrame` né
  listener di scroll nostri.
- Curve: `--dolce` (`expo.out`) per entrate e assestamenti, `--netta`
  (`power3.inOut`) per l'otturatore, `scatto` (parte di colpo, si posa
  piano) per le foto che entrano in cornice, `spinta` per il menu. Grandi cose lente (0.8-1.2s),
  piccole veloci (0.4-0.6s), stagger 30-80ms.
- Trattamenti per ruolo, uno ciascuno:
  - voci della testata e azioni testuali: lettere che rotolano (`.rotola`) o
    sottolineatura che si ritira (`.vedi`);
  - frecce: avanzano di 5px;
  - foto di lavoro: il clip si apre, la foto si assesta da 1.18 a 1;
    nelle cornici (pannello, settori) si apre dal centro, da 1.25 a 1;
  - elenchi (pannello, settori): le altre voci si spengono, quella attiva
    scivola di 10px.
- Continuità: caricamento con il marchio solo alla prima visita della home;
  tra le pagine l'**otturatore** (4 righe per 16 lamelle, versi alterni) si
  chiude e si riapre; la pagina nuova entra quando l'otturatore si apre.
- **Secondo atto**: nello Studio il marchio diventa una maschera (i sei
  pezzi più il foro pieno) e si apre come una lente fino a riempire lo
  schermo. È lo stesso gesto del caricamento, ripreso a metà pagina.
- **A riposo** la pagina è ferma per scelta: la vita sta nella sala, negli
  hover e nello scorrimento. Niente oscillazioni decorative.
- Reduced motion: niente scroll morbido, niente scrub, niente caricamento,
  niente otturatore; tutto visibile e statico.

## Cose da non fare

Emerse dalla ricerca e dai giri scartati: orologio dal vivo nella testata,
parentesi quadre `[ WORK ]`, contatori che salgono, muro di loghi clienti,
mega menu con una foto per voce, estetica da prodotto tecnologico con il
drone in primo piano, numerazioni decorative dove non c'è una sequenza
(il metodo è una sequenza vera, i servizi no), caratteri pesanti.

## Contenuti segnaposto

Da sostituire con il cliente, segnati `segnaposto` o `daConfermare` in
`src/dati/catalogo.ts`: i dodici lavori, i tre settori nuovi, i testi del
metodo, l'elenco clienti dello Studio, le credenziali (ENAC, Ordine degli
architetti) e le foto, che arrivano ancora dal CDN di Wix. In
`src/dati/pagine.ts`: consegne, fasi, formati e domande dei servizi, problema
e tecniche dei settori, strumenti dello Studio.
