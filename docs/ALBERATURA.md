# Alberatura: proposta

**Stato: approvata il 09-12-2026.** Scritta lo stesso giorno dall'analisi del
sito attuale ([RICERCA.md](RICERCA.md)). Le domande aperte in fondo restano da
girare al cliente: le risposte possono aggiungere o togliere settori, non
cambiano la struttura.

## Da dove partiamo

Il sito Wix ha **9 URL**: la home, che contiene anche Chi siamo, Team, Tech e
Contatti come sezioni senza indirizzo proprio, e 8 pagine servizio piatte sotto
"Produzione":

```
/                     home (chi siamo, team, tech, contatti come sezioni)
/fotogrammetria
/produzione-video
/fotografia
/yachting
/immobiliare
/laserscanner
/ispezioni
/industria
```

Tre problemi strutturali:

1. **Tecniche e settori sono mescolati.** Fotogrammetria, video e laser scanner
   sono *come* si lavora; yachting, immobiliare e industria sono *per chi*. Sullo
   stesso piano si cannibalizzano e non rispondono a nessuna ricerca precisa.
2. **Nessun lavoro ha una pagina.** Riva Yachts, Regione Piemonte, Costa Smeralda,
   OGR, Alta Langa sono miniature senza testo dentro le pagine servizio. È il
   materiale migliore che hanno, ed è invisibile ai motori e inutile per un
   cliente che vuole capire cosa sanno fare.
3. **Lo studio non esiste come pagina.** Chi siamo, team, attrezzatura e
   certificazioni sono sezioni della home: non si linkano, non si indicizzano,
   e il punto di forza (architetti che volano, non videomaker col drone) si perde.

## Proposta

```
/                                   Home
│
├── /lavori/                        Indice dei lavori (filtri: tecnica, settore, anno; vista mappa)
│   └── /lavori/[slug]/             Caso: scheda tecnica, video/foto/nuvola, testo, crediti, prossimo
│
├── /servizi/                       Hub: le tecniche, in due famiglie
│   │   RILIEVO E MISURA
│   ├── /servizi/fotogrammetria/            ← /fotogrammetria
│   ├── /servizi/rilievi-laser-scanner/     ← /laserscanner
│   ├── /servizi/ispezioni-e-monitoraggio/  ← /ispezioni
│   │   IMMAGINE E RACCONTO
│   ├── /servizi/riprese-aeree-e-video/     ← /produzione-video
│   └── /servizi/fotografia/                ← /fotografia
│
├── /settori/                       Hub: per chi lavoriamo
│   ├── /settori/yachting/                  ← /yachting
│   ├── /settori/immobiliare/               ← /immobiliare
│   ├── /settori/industria/                 ← /industria
│   ├── /settori/architettura-e-cantieri/   NUOVA
│   ├── /settori/territorio-e-turismo/      NUOVA (enti, turismo, eventi)
│   └── /settori/beni-culturali/            NUOVA (rilievo per restauro e archeologia)
│
├── /studio/                        NUOVA: chi siamo, metodo, team, flotta e strumenti,
│                                   certificazioni ENAC/EASA, assicurazione, clienti
├── /journal/                       NUOVA, fase 2: guide e retroscena (SEO e GEO)
│   └── /journal/[slug]/
├── /contatti/                      NUOVA: richiesta di preventivo guidata, mappa, recapiti
│
├── /privacy/  /cookie/             oggi un PDF su Google Drive
└── 404
```

### Perché così

- **Tecniche e settori separati, ma intrecciati.** Ogni pagina servizio mostra i
  lavori e i settori dove quella tecnica si usa; ogni pagina settore mostra le
  tecniche e i lavori di quel settore. Lo stesso lavoro compare in entrambe. Per
  la SEO è il modello hub e pagine figlie: "fotogrammetria drone Torino" e "video
  yacht" sono ricerche diverse, con pagine diverse.
- **I lavori sono il centro del sito.** Sono la parte che un giurato Awwwards
  guarda e quella che un cliente usa per decidere. Ogni lavoro ha luogo (con
  coordinate vere: per chi vola sono un dato, non un vezzo), anno, cliente,
  tecniche, consegne (video 4K, ortofoto, nuvola di punti, modello 3D).
- **Due modelli di pagina caso, un solo indice.** Il lavoro *di racconto*
  (Riva, Costa Smeralda, OGR) vive di video, fotogrammi e crediti. Il lavoro *di
  rilievo* (serbatoi, torre, interni) vive di numeri veri: ettari, punti,
  precisione, formati consegnati (LAS, E57, IFC, DWG), con un visore. Stesso
  indice, stessi filtri, due impaginati.
- **SEO locale senza pagine fotocopia.** I concorrenti torinesi (Overfly,
  Getadroner, Rgesse) generano una pagina per ogni comune dallo stesso modello.
  Uppervision è davvero a Torino: "Torino" va nei titoli delle pagine servizio
  ("Fotogrammetria con drone a Torino"), più schema LocalBusiness, scheda Google
  e, se serve, una sola pagina Piemonte con la mappa dei lavori veri. Nessuno dei
  concorrenti italiani ha pagine caso vere: è il vantaggio più facile da prendere.
- **Lo studio diventa una pagina.** È lì che si dice la differenza: architetti e
  piloti certificati, che sanno leggere un edificio prima di riprenderlo.
- **Settori nuovi** solo dove c'è materiale vero: architettura e cantieri (il
  fondatore è architetto, e documentare l'avanzamento lavori è un servizio
  ricorrente), territorio e turismo (Regione Piemonte, Costa Smeralda, Alta
  Langa, Sestriere), beni culturali (il laser scanner è già presentato per
  restauro e archeologia). Da confermare con il cliente.
- **Journal in fase 2.** Utile per le ricerche informative ("permessi per volare
  con il drone a Torino", "fotogrammetria o laser scanner") e per le risposte dei
  motori generativi, ma solo se qualcuno lo scrive. Meglio nessun journal che uno
  fermo da due anni.

### Redirect dal vecchio sito

Tutti 301, con slash finale. Le sezioni della home (`#chi-siamo` e simili) non
sono URL e non servono redirect.

| Vecchio | Nuovo |
|---|---|
| `/fotogrammetria` | `/servizi/fotogrammetria/` |
| `/laserscanner` | `/servizi/rilievi-laser-scanner/` |
| `/ispezioni` | `/servizi/ispezioni-e-monitoraggio/` |
| `/produzione-video` | `/servizi/riprese-aeree-e-video/` |
| `/fotografia` | `/servizi/fotografia/` |
| `/yachting` | `/settori/yachting/` |
| `/immobiliare` | `/settori/immobiliare/` |
| `/industria` | `/settori/industria/` |

Prima del go-live: controllare in Search Console quali URL e quali ricerche
portano traffico oggi, e scegliere gli slug definitivi sulle parole che contano.

## Cosa è statico e cosa è dinamico

| Parte | Regime | Chi la cambia |
|---|---|---|
| Struttura, layout, componenti, movimento | codice | noi |
| Pagine legali, 404 | codice | noi |
| Lavori (tutti i campi, media compresi) | CMS | il cliente |
| Testi e media delle pagine servizio, settore, studio, home (titoli, testi, video di apertura, gallerie, domande frequenti) | CMS, dentro blocchi fissi | il cliente |
| Team, clienti, attrezzatura, certificazioni | CMS | il cliente |
| Recapiti, social, orari | CMS | il cliente |
| Titolo e descrizione SEO di ogni pagina | CMS, con un valore di ripiego dal codice | il cliente |
| Journal | CMS | il cliente |

Il cliente cambia **contenuti dentro una forma decisa**, non la forma: niente
editor di pagine libero. È quello che tiene il sito all'altezza della barra
anche dopo due anni di aggiornamenti.

## Domande aperte

1. ~~Il posizionamento resta quello attuale?~~ **Deciso il 09-12-2026: sì.**
   Imaging e rilievo con droni, guidati da architetti. Niente svolta verso lo
   studio di architettura: l'architettura è il modo di guardare, non il
   servizio venduto.
2. ~~Serve l'inglese?~~ **Deciso il 09-12-2026: no, solo italiano.** Niente
   selettore di lingua né `hreflang`.
3. I tre settori nuovi hanno lavori veri da mostrare?
4. Hanno i file originali (video master, foto in alta, nuvole di punti) o solo
   quello che sta su Wix e YouTube?
5. La fotogrammetria forense (oggi una riga dentro fotogrammetria e ispezioni)
   merita una pagina sua? È una ricerca di nicchia con pochi concorrenti.
6. Vogliono pubblicare prezzi indicativi ("da 850 euro fino a 5 ettari", come fa
   Droinservice)? Aiutano molto la conversione e le risposte dei motori
   generativi.
