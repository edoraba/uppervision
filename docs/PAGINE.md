# Pagine, template, statico e dinamico

**Stato: approvato il 09-12-2026.** Inventario di quello che si costruisce,
dall'alberatura approvata lo stesso giorno ([ALBERATURA.md](ALBERATURA.md)). Due
distinzioni da tenere separate:

- **Struttura**: quali pagine esistono, il loro impaginato, l'ordine delle
  sezioni. Sta nel codice, la cambiamo noi.
- **Contenuto**: testi, foto, video, dati dentro quelle sezioni. Sta nel CMS, lo
  cambia il cliente.

Il cliente cambia il contenuto dentro forme decise. Può **creare** pagine nuove
solo dove il sito cresce per natura: lavori e, in fase 2, articoli del journal.

## In numeri

| | Fase 1 | Fase 2 |
|---|---|---|
| Template | **10** | +2 (journal) |
| Pagine fisse | **21** | +1 |
| Pagine che crea il cliente | lavori: **10-15** all'avvio, poi crescono | articoli del journal |
| Totale all'avvio | **31-36 pagine** (404 e 500 comprese) | |

I lavori all'avvio dipendono dal materiale: sul sito di oggi ce ne sono circa
venti citati, ma una pagina lavoro ha senso solo con originali, testo e dati.

## Le pagine

| # | Pagina | URL | Template | Quante |
|---|---|---|---|---|
| 1 | Home | `/` | Home | 1 |
| 2 | Indice dei lavori | `/lavori/` | Indice lavori | 1 |
| 3 | Lavoro | `/lavori/[slug]/` | Scheda lavoro | 10-15, poi N |
| 4 | Servizi | `/servizi/` | Hub | 1 |
| 5 | Servizio | `/servizi/[slug]/` | Servizio | 5 |
| 6 | Settori | `/settori/` | Hub | 1 |
| 7 | Settore | `/settori/[slug]/` | Settore | 6 (3 da confermare) |
| 8 | Studio | `/studio/` | Studio | 1 |
| 9 | Contatti | `/contatti/` | Contatti | 1 |
| 10 | Privacy, Cookie | `/privacy/`, `/cookie/` | Pagina di testo | 2 |
| 11 | Errore | 404, 500 | Errore | 2 |
| | *Fase 2* | | | |
| 12 | Journal | `/journal/` | Indice journal | 1 |
| 13 | Articolo | `/journal/[slug]/` | Articolo | N |

I cinque servizi: fotogrammetria, rilievi laser scanner, ispezioni e
monitoraggio, riprese aeree e video, fotografia. I sei settori: yachting,
immobiliare, industria, più architettura e cantieri, territorio e turismo, beni
culturali da confermare con il cliente.

## I template

Dieci in fase 1. "Unico" vuol dire una pagina sola; "ripetuto" vuol dire lo
stesso impaginato per più pagine.

### 1. Home (unico)
Apertura con il momento firma del concept, cosa fa Uppervision in una frase, i
lavori in evidenza (scelti dal cliente), le due famiglie di servizi (rilievo e
misura, immagine e racconto), i settori, lo studio in breve, clienti, contatti.

### 2. Indice lavori (unico)
Tutti i lavori, filtrabili per tecnica, settore e anno, con vista griglia e
lista, e una vista mappa con i luoghi veri. Contatori sui filtri. I filtri
stanno nell'indirizzo (`/lavori/?settore=yachting`), così si condividono.

### 3. Scheda lavoro (ripetuto, due varianti)
Stessa struttura, due impaginati:

- **Racconto** (Riva, Costa Smeralda, OGR): video in apertura, fotogrammi,
  testo, crediti, dati di ripresa.
- **Rilievo** (serbatoi, torre, interni): immagine o visore, numeri veri
  (ettari, punti, precisione, risoluzione a terra), formati consegnati (LAS,
  E57, IFC, DWG), testo sul problema del cliente.

In comune: scheda dati (luogo con coordinate, anno, cliente, tecniche, settore,
quota), testo, galleria, lavori collegati, lavoro successivo.

### 4. Hub (ripetuto: servizi, settori)
Un'introduzione e l'elenco delle pagine figlie. Per i servizi, divise nelle due
famiglie.

### 5. Servizio (ripetuto, 5 pagine)
Cosa si consegna, come si lavora (sopralluogo, volo, elaborazione, consegna),
precisione e formati per i servizi di rilievo, lavori di quella tecnica
(automatici), settori dove si usa, domande frequenti, prezzi indicativi se il
cliente li vuole, richiesta di preventivo.

### 6. Settore (ripetuto, 6 pagine)
Il problema tipico di quel cliente, le tecniche che servono (collegamenti ai
servizi), i lavori del settore (automatici), clienti del settore, richiesta di
preventivo.

### 7. Studio (unico)
Chi sono e la differenza (architetti che volano), il metodo, il team,
flotta e strumenti, certificazioni ENAC/EASA e assicurazione, clienti.

### 8. Contatti (unico)
Richiesta di preventivo guidata (servizio, luogo, periodo, descrizione,
allegati), recapiti, mappa della sede. Conferma nella pagina stessa, senza una
pagina di ringraziamento da indicizzare.

### 9. Pagina di testo (ripetuto: privacy, cookie)
Testo lungo leggibile, indice delle sezioni.

### 10. Errore (404, 500)
Disegnata con il concept, con i collegamenti per ripartire.

### Fase 2: Indice journal e Articolo
Elenco con filtri per argomento; articolo con autore, data, indice, lavori e
servizi collegati.

## Statico o dinamico

| Pagina | Struttura | Contenuto dal CMS | Resa |
|---|---|---|---|
| Home | codice | apertura (video o immagine), testi, lavori in evidenza, numeri, clienti | su richiesta, in cache |
| Indice lavori | codice | i lavori e le loro etichette | su richiesta, in cache |
| Lavoro | codice | **tutto**; il cliente crea, modifica, nasconde, ordina | su richiesta, in cache |
| Hub servizi e settori | codice | testo e immagine di apertura | su richiesta, in cache |
| Servizio | codice | testi, media, domande frequenti, prezzi, titolo e descrizione SEO | su richiesta, in cache |
| Settore | codice | testi, media, titolo e descrizione SEO | su richiesta, in cache |
| Studio | codice | testi, persone, strumenti, certificazioni, clienti | su richiesta, in cache |
| Contatti | codice, modulo compreso | recapiti, testo | su richiesta, in cache |
| Privacy, Cookie | codice | no | **statica** |
| 404, 500 | codice | no | **statica** |
| robots.txt | codice | no | **statica** |
| sitemap, llms.txt | codice | si aggiornano da soli con i lavori | su richiesta, in cache |

"Su richiesta, in cache" vuol dire che la pagina si genera dal database la prima
volta e poi Cloudflare la serve come un file statico. Quando il cliente pubblica
una modifica, il pannello svuota la cache delle pagine toccate e la modifica è
online in pochi secondi, senza rebuild. Per chi visita non c'è differenza di
velocità con una pagina statica.

**Servizi e settori sono struttura, non contenuto.** Il cliente cambia tutto
quello che c'è dentro, ma non ne aggiunge o toglie uno: indirizzo, posto nel
menu e redirect sono decisioni SEO. Aggiungerne uno è un nostro intervento
piccolo.

**Le privacy restano nel codice** perché le valida chi si occupa della
protezione dei dati: non devono cambiare da un pannello per distrazione.

## Cosa contiene il CMS

| Tipo | Campi principali |
|---|---|
| Lavori | titolo, slug, variante (racconto o rilievo), luogo e coordinate, anno, cliente, tecniche, settori, quota, dati tecnici, formati, testo, media, crediti, in evidenza, ordine, SEO |
| Pagine fisse | una scheda per home, ogni servizio, ogni settore, studio, contatti: i blocchi di testo e media previsti dal template, SEO |
| Persone | nome, ruolo, ritratto, abilitazioni |
| Strumenti | droni, camere, scanner: nome, foto, a cosa serve |
| Certificazioni | ente, numero, scadenza, documento |
| Clienti | nome, logo, settore (solo con il permesso di mostrarli) |
| Media | foto con varianti AVIF/WebP generate al caricamento, video su Mux o Bunny |
| Impostazioni | recapiti, social, testi di ripiego per la SEO |
| Richieste | i messaggi arrivati dal modulo contatti, oltre alla mail |
| Journal (fase 2) | titolo, autore, data, argomento, corpo, collegamenti |

## SEO per template

| Template | Dati strutturati |
|---|---|
| Tutti | Organization (ProfessionalService) nel layout, BreadcrumbList |
| Home | WebSite |
| Lavoro | CreativeWork, più VideoObject e ImageObject per i media |
| Servizio | Service, FAQPage per le domande frequenti |
| Settore | Service con `audience` |
| Studio | AboutPage, Person per il team |
| Contatti | ContactPage |
| Articolo | Article |

## L'ordine dei lavori

Il CMS si progetta dopo, ma le pagine non lo aspettano. In fase 1 i contenuti
stanno in file dentro il repo, letti da un livello unico
(`src/lib/contenuti/`). Quando arriva il CMS, cambia solo quel livello e le
pagine diventano "su richiesta, in cache". Nessuna pagina si riscrive.
