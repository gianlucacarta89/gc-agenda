# MAPPA di GC Agenda (v1.21)

Indice dei file: cosa c'è dentro e quale parte dell'app ne dipende.
Ordine di caricamento in `index.html`: config → core → servizi (festivita prima di ricorrenze) → dati → ui → avvio.

## Pagina e stili
| File | Scopo | Parte dell'app |
|---|---|---|
| `index.html` | struttura della pagina, elenco ordinato dei file | tutta |
| `img/logo.svg` | logo: agendina verde con G nera | barra in alto, icona della scheda del browser |
| `img/icona-192.png`, `img/icona-512.png`, `img/icona-maskable-512.png`, `img/apple-touch-icon.png` | icone dell'app installata | schermata Home |
| `manifest.json` | nome, colori e icone per "Installa app" | solo da web |
| `sw.js` | copia per l'uso senza internet: prima la rete, poi la copia; librerie salvate dopo il primo uso. **A ogni versione cambiare `VERSIONE`; se si aggiungono file, aggiungerli a `FILE`** | solo da web |
| `css/base.css` | colori, caratteri, barra in alto, piè di pagina | tutta |
| `css/componenti.css` | pulsanti, finestre, avvisi, moduli, chip delle categorie, legenda, impostazioni | finestre e pulsanti |
| `css/agenda.css` | griglia settimanale, righe ore/mezz'ore, blocchi, trascinamento | griglia |
| `css/telefono.css` | adattamenti sotto 900, 700 e 480 px | telefono, tablet in verticale |

## Impostazioni
| File | Scopo | Funzioni |
|---|---|---|
| `js/config.js` | nome, versione, nome archivio, fascia 6–22, durata predefinita, scatto del trascinamento, **categorie e colori iniziali**, **giorni rossi** (`festivita`), **preavvisi e suoneria** (`preavvisi`, `preavvisoPredefinito`, `suoneria`), **librerie online** (`librerie`, versioni precise), **parole chiave del riconoscimento** (`riconoscimento`), **ore di lezione iniziali** (`fasceScuola`, `giorniScuola`), testi delle regole | `App.Config`, `App.Config.regole()` |

## core/ (base comune, versione core 1.0)
| File | Scopo | Funzioni principali |
|---|---|---|
| `js/core/utils.js` | protezione del testo, id, copie, categorie, download | `esc`, `id`, `copia`, `link`, `scarica` |
| `js/core/date.js` | date 'AAAA-MM-GG' e orari 'HH:MM', settimane da lunedì | `oggi`, `lunedi`, `aggiungiGiorni`, `giornoSett`, `minuti`, `hhmm`, `breve`, `italiana`, `titoloSettimana` |
| `js/core/archivio.js` | IndexedDB con riserva su localStorage | `apri`, `leggi`, `scrivi`, `modo` |
| `js/core/stato.js` | dati in memoria, caricamento, salvataggio, istantanee per "Annulla" | `carica`, `salva`, `sostituisci`, `istantanea`, `ripristina` |
| `js/core/installa.js` (core 1.2) | da web collega manifest e registra sw.js, avvisa delle nuove versioni; 🔄 Aggiorna app | `web`, `avvia`, `aggiorna` |
| `js/core/avvisi.js` (core 1.1) | avvisi (toast, un solo "Annulla" alla volta) e finestre impilabili, al posto di alert/confirm | `toast`, `finestra`, `conferma`, `scelta` |

## servizi/ (logica, senza interfaccia)
| File | Scopo | Funzioni principali |
|---|---|---|
| `js/servizi/categorie.js` | voci della legenda in uso (modificate dall'utente o iniziali), colore del testo automatico, controlli | `elenco`, `trova`, `perGruppo`, `testoPer`, `inUso`, `valida`, `salva`, `ripristina` |
| `js/servizi/note-giorno.js` | note libere per data (vuota = tolta) | `leggi`, `scrivi` |
| `js/servizi/promemoria.js` | quali impegni 🔔 devono suonare ora, già suonati (salvati a parte), rimandati | `carica`, `daSuonare`, `rimanda`, `quanto`, `inizioMs` |
| `js/servizi/ics.js` | crea il .ics con allarme; legge i .ics importati | `crea`, `leggi`, `nomeFile` |
| `js/servizi/riconoscimento.js` | trova date, orari, titoli e categorie in un testo | `trova`, `categoriaDi`, `scuolaDi`, `giaPresente` |
| `js/servizi/orario.js` | orario scolastico: griglia dalle lezioni in agenda, controlli, salvataggio come serie (unisce ore consecutive, sostituisce da una data) | `fasce`, `daAgenda`, `valida`, `salva`, `serieDa` |
| `js/servizi/orario-lettura.js` | legge l'orario da Word (celle), foto/PDF (posizione delle parole sotto i giorni) o testo; corregge errori OCR; riconosce se un testo è un orario | `leggi`, `daGriglia`, `daParole`, `daTesto`, `classe`, `fasciaDa`, `sembraOrario` |
| `js/servizi/attivita.js` | attività di tutta la giornata; carica i calendari pronti (anno, chiusure per scuola, attività) senza doppioni | `delGiorno`, `crea`, `modifica`, `elimina`, `valida`, `giaPresente`, `caricaCalendario` |
| `js/servizi/clienti.js` | elenco permanente dei clienti personal | `elenco`, `trova`, `aggiungi`, `sostituisci` |
| `js/servizi/festivita.js` | giorni rossi: domenica, feste fisse di config, Pasqua e Pasquetta | `pasqua`, `festaDi`, `rosso` |
| `js/servizi/ricorrenze.js` | anni scolastici, vacanze e feste (le lezioni "solo scuola" le saltano); giorni in cui cade una serie; eventi di un periodo | `annoDi`, `vacanzaDi`, `giornoDiScuola`, `cadeIl`, `haGiorni`, `eventiPeriodo` |
| `js/servizi/affiancamento.js` | colonne per impegni sovrapposti | `disponi` |
| `js/servizi/impegni.js` | controlli e operazioni su impegni singoli e serie | `valida`, `crea`, `modificaSingolo`, `modificaGiornoSerie`, `eliminaSingolo`, `eliminaGiornoSerie`, `valoriDa`, `sposta` |

## dati/
| File | Scopo | Parte dell'app |
|---|---|---|
| `js/dati/calendari.js` | calendari scolastici pronti (Othoca 2026/27): inizio, fine, chiusure, attività del piano | ⚙️ → 📅 Carica calendario |
| `js/dati/librerie.js` | carica da CDN le librerie solo quando servono; messaggio se manca internet | 📥 Importa |
| `js/dati/leggi-file.js` | smista per tipo di file (pdf, docx, foto, ics, txt) | 📥 Importa, 🏫 Orario |
| `js/dati/leggi-pdf.js` | testo del PDF riga per riga (per le tabelle anche le posizioni); scansioni → OCR | |
| `js/dati/leggi-word.js` | testo dei .docx; per l'orario le celle della tabella (mammoth) | |
| `js/dati/leggi-immagine.js` | OCR italiano (Tesseract); `leggiTabella`: toglie le linee della griglia (anche storte) e dà la posizione di ogni parola | |
| `js/dati/backup.js` | esporta/importa JSON con conferma (impegni, serie, impostazioni, note; accetta backup senza note) | ⚙️ Impostazioni → 💾 Esporta / 📂 Importa backup |

## ui/ (interfaccia)
| File | Scopo | Parte dell'app |
|---|---|---|
| `js/ui/campo-ora.js` | sostituisce il selettore dell'ora del browser con due menu ore : minuti (si applica da solo a ogni campo ora) | tutte le finestre con un orario |
| `js/ui/campo-data.js` | data per esteso con ◀ ▶ e calendario del mese al posto di quello del browser; `scegli()` per 📅 Vai a data | tutti i campi data, 📅 Vai a data |
| `js/ui/settimana.js` | disegna la settimana, giorni rossi con nome della festa, 📝 sui giorni con nota, linea dell'ora attuale, tocco su spazio vuoto o impegno | griglia |
| `js/ui/scorri.js` | cambio settimana con il dito (sinistra/destra), animazione | griglia |
| `js/ui/trascina.js` | trascinamento (mouse subito, tocco con pressione lunga 0,45 s), scatto 5 min | spostare un impegno trascinandolo |
| `js/ui/scheda-personal.js` | nella scheda del nuovo personal: elenco clienti; per ognuno uno o più appuntamenti (giorno, orario, 🔁); aggiungi cliente | ＋ Nuovo → Tipo "Lezioni personal" |
| `js/ui/scheda-giornata.js` | salva/elimina attività di tutta la giornata dalla scheda | 📌 Tutto il giorno |
| `js/ui/clienti.js` | finestra 👥 Clienti personal (aggiungi, rinomina, togli) | ⚙️ → 👥 Gestisci clienti |
| `js/ui/scheda-impegno.js` | finestra nuovo/modifica/elimina, menu Tipo e Impegno, 🔔 suoneria e preavviso, 📲 file .ics, domanda "solo questo giorno / da questo in poi", toast con ↩️ Annulla | ＋ Nuovo, tocco su un impegno |
| `js/ui/note-giorno.js` | finestra 📝 Note del giorno (salva, cancella, conferma se non salvata) | tocco sull'intestazione di un giorno |
| `js/ui/suoneria.js` | suono (Web Audio), vibrazione, finestra 🔔 Promemoria, controllo ogni 15 s, prova | ⚙️ → ▶️ Prova suoneria, promemoria |
| `js/ui/importa.js` | finestra 📥 Importa: file/testo/link, proposte da controllare, aggiunta con ↩️ Annulla; se è un orario propone 🏫 | 📥 Importa |
| `js/ui/orario-scuola.js` | finestra 🏫 Orario scolastico: griglia, riempi da file, salva/sostituisci | 📥 Importa → 🏫, ⚙️ Impostazioni → 🏫 |
| `js/ui/legenda.js` | colori in uso e regole | 🎨 Legenda |
| `js/ui/modifica-legenda.js` | modifica nomi, gruppi, colori, ordine; aggiungi/togli voci; voci iniziali | 🎨 Legenda → ✏️ Modifica legenda, ⚙️ Impostazioni |
| `js/ui/impostazioni.js` | anni scolastici, vacanze, orario, Modifica legenda, prova suoneria, versione e 🔄 Aggiorna app, backup | ⚙️ Impostazioni |
| `js/ui/barra.js` | ◀ Oggi ▶, 📅 Vai a data, 📥, 🎨, ⚙️, ＋ Nuovo, versione e 🔄 Aggiorna app nel piè di pagina | barra in alto, piè di pagina |
| `js/avvio.js` | apre l'archivio, carica i dati, disegna; ridisegna ogni minuto | avvio |

## Dati salvati
- `impegni[]`: `{ id, titolo, categoria, data, inizio, fine, note, link, avviso }` (avviso = minuti di preavviso 🔔 o null)
- `serie[]`: `{ id, titolo, categoria, giorno (1=lun…7=dom), inizio, fine, dal, al ('' = senza fine), soloScuola, eccezioni[], note, link, avviso }`
- `impostazioni`: `{ anniScolastici: [ { id, nome, inizio, fine, vacanze: [ { nome, dal, al } ] } ], categorie?: [ { id, gruppo, nome, colore, testo, lezione } ] }` (senza `categorie` si usano quelle di config.js); `fasce?: { idCategoria: [ { inizio, fine } ] }` ore di lezione ricordate per scuola
- `note`: `{ 'AAAA-MM-GG': 'testo libero' }`
- `attivita`: `[ { id, data, titolo, categoria, note, fonte? } ]` attività di tutta la giornata
- `clienti`: `[ { id, nome } ]` clienti personal
- vacanze degli anni scolastici: `{ nome, dal, al, scuola? ('' = tutte), fonte? }`
- `suonati` (salvato a parte, non nel backup): promemoria già suonati negli ultimi 3 giorni

"Da questo giorno in poi" chiude la serie il giorno prima e ne crea una nuova: le settimane passate non cambiano mai.
