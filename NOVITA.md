# Novità di GC Agenda

## v1.21 — 15/12/2026
- Cambio settimana facendo scorrere il dito sulla griglia (sinistra = settimana dopo, destra = settimana prima), con un piccolo scorrimento visivo. Lo scorrimento verticale e il trascinamento degli impegni funzionano come prima.
- File: nuovo `js/ui/scorri.js`; modificati `js/ui/settimana.js`, `css/agenda.css`, `index.html`, `sw.js`, `js/config.js`.

## v1.20 — 15/12/2026
- Minuti ogni 15 anche quando si modifica una lezione personal già inserita.
- "＋ Altro appuntamento": propone il giorno dopo (stesso orario), non più la settimana dopo.
- File: `js/ui/campo-ora.js`, `js/ui/scheda-impegno.js`, `js/ui/scheda-personal.js`, `js/config.js`, `sw.js`.

## v1.19 — 15/12/2026
- Lezioni personal: i minuti dell'inizio si scelgono ogni 15 minuti (00, 15, 30, 45). Gli altri impegni restano al minuto.
- File: `js/ui/campo-ora.js`, `js/ui/scheda-personal.js`, `js/config.js` (`passoPersonal`), `sw.js`.

## v1.18 — 15/12/2026
- Lezioni personal: durano un'ora. Nella scheda si sceglie solo l'ora di inizio; la fine si calcola da sola e si vede accanto (es. "→ 19:00"). Anche modificando un personal già inserito, la fine segue l'inizio di un'ora.
- File: `js/ui/scheda-personal.js`, `js/ui/scheda-impegno.js`, `js/config.js` (`durataPersonal`), `css/componenti.css`, `sw.js`.

## v1.17 — 15/12/2026
- Data più chiara: al posto del calendario del browser, la data per esteso in italiano ("mar 15 dic"; l'anno compare se non è quello in corso), su una riga sua, con ◀ ▶ per il giorno prima e dopo; toccandola si apre il calendario del mese (da lunedì, oggi evidenziato, domeniche e feste in rosso). Anche "📅 Vai a data" usa questo calendario.
- File: nuovo `js/ui/campo-data.js`; modificati `js/ui/barra.js`, `js/avvio.js`, `index.html`, `sw.js`, `css/componenti.css`, `js/config.js`.

## v1.16 — 15/12/2026
- Lezioni personal: per ogni cliente spuntato "＋ Altro appuntamento" aggiunge altri giorni e orari (proposto la settimana dopo, stesso orario); ✕ toglie un appuntamento.
- Ora più semplice: al posto del quadrante del browser, due menu "ore : minuti" (al minuto, es. 16:22), in tutte le finestre.
- File: nuovo `js/ui/campo-ora.js`; modificati `js/ui/scheda-personal.js`, `js/avvio.js`, `index.html`, `sw.js`, `css/componenti.css`, `css/telefono.css`, `js/config.js`.

## v1.15 — 14/12/2026
- Scheda del nuovo impegno: menu "Tipo" (Scuola Othoca, Scuola Deodato, Lezioni personal, Visite e analisi mediche, Altro) e, per le scuole, menu "Impegno" (Lezioni, CdC/GLO, Collegi/riunioni). Il colore del tipo si vede accanto al menu.
- Lezioni personal: elenco dei clienti; si spuntano uno o più nomi e accanto a ognuno si sceglie giorno, orario e 🔁 settimanale (anche alla stessa ora). Clienti nuovi si aggiungono al volo; elenco completo in ⚙️ Impostazioni → 👥 Gestisci clienti. I clienti sono nel backup.
- Visite e Altro: titolo scritto a mano, come prima.
- File: nuovi `js/servizi/clienti.js`, `js/ui/scheda-personal.js`, `js/ui/scheda-giornata.js`, `js/ui/clienti.js`; modificati `js/ui/scheda-impegno.js`, `js/servizi/categorie.js`, `js/core/stato.js`, `js/dati/backup.js`, `js/ui/impostazioni.js`, `js/avvio.js`, `js/config.js`, `index.html`, `sw.js`, `css/componenti.css`, `css/telefono.css`.

## v1.14 — 14/12/2026
- Vacanze di Natale (23/12–6/1), Martedì grasso (9/2) e vacanze di Pasqua (25–30/3) sono del calendario regionale della Sardegna: ora valgono per tutte e due le scuole, anche per le lezioni della Deodato. Restano solo della Othoca: 2/11, 8/2, 29–30/4.
- Chi aveva già caricato il calendario Othoca viene corretto da solo all'apertura.
- File: `js/dati/calendari.js`, `js/servizi/attivita.js`, `js/avvio.js`, `js/config.js`, `sw.js`.

## v1.13 — 14/12/2026
- 📌 Attività di tutta la giornata (senza orario): etichette colorate sotto la data. Si creano dalla scheda con "📌 Tutto il giorno", si toccano per modificarle.
- Vacanze e chiusure per scuola: ognuna vale solo per le lezioni della sua scuola (o per tutte).
- ⚙️ Impostazioni → "📅 Carica calendario Othoca 2026/27": inizio 14/09/2026, fine 08/06/2027, chiusure (2/11, Natale 23/12–6/1, 8–9/2, Pasqua 25–30/3, 29–30/4) e attività del piano annuale (collegi, CdC, GLO, scrutini, colloqui, esami). Ricaricarlo non crea doppioni.
- 📥 Importa: le righe con data ma senza orario diventano attività di tutta la giornata.
- File: nuovi `js/servizi/attivita.js`, `js/dati/calendari.js`; modificati `js/servizi/ricorrenze.js`, `js/servizi/riconoscimento.js`, `js/core/stato.js`, `js/dati/backup.js`, `js/ui/settimana.js`, `js/ui/scheda-impegno.js`, `js/ui/impostazioni.js`, `js/ui/importa.js`, `js/config.js`, `index.html`, `sw.js`, `css/agenda.css`, `css/componenti.css`, `css/telefono.css`.

## v1.12 — 14/12/2026
- "🔄 Aggiorna app" anche in ⚙️ Impostazioni, con il numero della versione in uso.
- Giorno rosso in più: 4 ottobre, San Francesco patrono d'Italia (festa nazionale dal 2026).
- File: `js/ui/impostazioni.js`, `js/config.js`, `sw.js`.

## v1.11 — 14/12/2026
- Corretto "🔄 Aggiorna app": dopo il ricaricamento poteva ricomparire la versione vecchia della pagina (senza il pulsante), perché il browser la teneva in memoria per qualche minuto. Ora prima aspetta che sia attivo il gestore offline aggiornato, che chiede sempre al sito i file nuovi, e poi ricarica.
- File: `js/core/installa.js` (core 1.2), `js/config.js`, `sw.js`.

## v1.10 — 14/12/2026
- Orario scolastico: le ore di lezione proposte vanno dalle 8:15 alle 14:15 (8:15–9:15, 9:15–10:15, … 13:15–14:15). Le ore già salvate con i vecchi orari di partenza (8:00, 9:00…) si aggiornano da sole.
- File: `js/config.js`, `js/servizi/orario.js`, `sw.js`.

## v1.9 — 14/12/2026
- 🏫 Orario da foto, PDF o Word molto più preciso: ogni classe va nel giorno della colonna sotto cui si trova, quindi le caselle vuote non fanno più scivolare le classi; da Word si leggono le celle della tabella.
- Corretti gli errori tipici della lettura delle foto: "12, 22…" letti al posto di "1ª, 2ª…", "SN" al posto di "5N"; le linee della griglia si tolgono anche se la foto è un po' storta.
- 📥 Importa: se il file è un orario settimanale (senza date), lo dice e propone "🏫 Apri come orario scolastico", che lo legge subito nella griglia.
- File: nuovo `js/servizi/orario-lettura.js`; modificati `js/servizi/orario.js`, `js/dati/leggi-file.js`, `js/dati/leggi-immagine.js`, `js/dati/leggi-pdf.js`, `js/dati/leggi-word.js`, `js/ui/orario-scuola.js`, `js/ui/importa.js`, `index.html`, `sw.js`, `js/config.js`.

## v1.8 — 13/12/2026
- Pulsante "🔄 Aggiorna app" in basso: scarica l'ultima versione pubblicata e ricarica; i dati restano. Dopo dice se l'app è stata aggiornata o se era già l'ultima.
- Quando c'è una nuova versione compare anche un avviso con "🔄 Aggiorna".
- L'app chiede sempre al sito i file aggiornati (niente versioni vecchie rimaste in memoria).
- Sotto i 1100 px i pulsanti in alto mostrano solo l'icona, così il titolo della settimana non si taglia.
- File: `js/core/installa.js` (core 1.1), `sw.js`, `index.html`, `js/ui/barra.js`, `css/base.css`, `css/telefono.css`, `js/config.js`.

## v1.7 — 13/12/2026
- 📥 Importa: scelto il file, la lettura parte da sola (non serve più premere 🔍). Messaggi più chiari se si preme "Aggiungi in agenda" prima che la lettura sia finita o senza file/testo.
- File: `js/ui/importa.js`, `js/config.js`, `sw.js`.

## v1.6 — 13/12/2026
- App installabile su tablet e telefono (da GitHub Pages: ⋮ → Installa app / Aggiungi a schermata Home), con icona dell'agendina verde.
- Funziona anche senza internet dopo la prima apertura; le librerie per importare i file restano salvate dopo il primo uso.
- Sul computer il doppio clic su index.html funziona come prima.
- File: nuovi `manifest.json`, `sw.js`, `js/core/installa.js`, icone in `img/`; modificati `index.html`, `js/avvio.js`, `js/config.js`.

## v1.5 — 13/12/2026 (Passo 3)
- 📥 Importa: legge PDF (anche scansionati), Word .docx, foto (JPG, PNG), file .ics e testo incollato; propone gli appuntamenti trovati con giorno, ora, titolo e colore (parole chiave: CdC, GLO, collegio, colloqui, visita…; scuola dal testo o scelta). Si correggono e si aggiungono solo quelli spuntati; quelli già in agenda non sono spuntati. Link facoltativo allegato agli impegni.
- 🏫 Orario scolastico: griglia ore × giorni (lun–sab) da scrivere o da riempire da foto/PDF/Word; le ore consecutive con la stessa classe si uniscono; si salva come lezioni ripetute solo nei periodi di scuola. Riaperto mostra l'orario in agenda: si cambia da una data senza toccare le settimane prima. Le ore di lezione si ricordano per scuola.
- Le librerie (PDF, Word, foto) si scaricano da internet solo quando si importa un file.
- File: nuovi `js/servizi/riconoscimento.js`, `js/servizi/orario.js`, `js/dati/librerie.js`, `js/dati/leggi-file.js`, `js/dati/leggi-pdf.js`, `js/dati/leggi-word.js`, `js/dati/leggi-immagine.js`, `js/ui/importa.js`, `js/ui/orario-scuola.js`; modificati `js/config.js`, `js/servizi/ics.js`, `js/ui/barra.js`, `js/ui/impostazioni.js`, `index.html`, `css/componenti.css`, `css/telefono.css`.

## v1.4 — 13/12/2026 (Passo 2)
- 🔔 Suoneria per gli impegni scelti, con preavviso (all'ora, 15 min, 30 min, 1 ora, 2 ore, 1 giorno prima). Suona con l'app aperta: finestra con "Rimanda 5 min" e "Ok, visto". Non risuona dopo una ricarica.
- 📲 Aggiungi al calendario del telefono: scarica un file .ics con lo stesso preavviso, da aprire con Google Calendar.
- ▶️ Prova suoneria in Impostazioni.
- Corretti: un solo "Annulla" visibile alla volta (quello vecchio annullava anche le modifiche successive); gli avvisi non bloccano più i tocchi sulla griglia.
- File: `js/servizi/promemoria.js`, `js/servizi/ics.js`, `js/ui/suoneria.js` (nuovi), `js/config.js`, `js/core/avvisi.js` (core 1.1), `js/core/stato.js`, `js/servizi/impegni.js`, `js/servizi/ricorrenze.js`, `js/ui/scheda-impegno.js`, `js/ui/settimana.js`, `js/ui/impostazioni.js`, `js/avvio.js`, `index.html`, `css/componenti.css`.

## v1.3 — 13/12/2026
- Note del giorno: tocca il nome di un giorno (es. MAR 15) per scrivere una nota libera. I giorni con una nota mostrano 📝. Le note sono nel backup.
- File: `js/servizi/note-giorno.js` (nuovo), `js/ui/note-giorno.js` (nuovo), `js/core/stato.js`, `js/dati/backup.js`, `js/ui/settimana.js`, `js/config.js`, `index.html`, `css/agenda.css`, `css/componenti.css`.

## v1.2 — 13/12/2026
- Nuova finestra "🎨 Modifica legenda" (da 🎨 Legenda o da ⚙️ Impostazioni): cambi nome, gruppo e colore delle voci, le sposti, ne aggiungi o togli (solo se non usate), torni alle voci iniziali. Il colore delle scritte si adatta da solo.
- I nuovi colori valgono subito anche per gli impegni già inseriti; la legenda modificata finisce nel backup.
- File: `js/servizi/categorie.js` (nuovo), `js/ui/modifica-legenda.js` (nuovo), `js/core/utils.js`, `js/core/stato.js`, `js/config.js`, `js/servizi/impegni.js`, `js/ui/settimana.js`, `js/ui/scheda-impegno.js`, `js/ui/legenda.js`, `js/ui/impostazioni.js`, `index.html`, `css/componenti.css`.

## v1.1 — 13/12/2026
- Giorni rossi: domeniche, feste nazionali, Pasqua e Pasquetta (calcolate per ogni anno), Sa Die de sa Sardigna (28/4) e Sant'Archelao (13/2). Il nome della festa compare sotto il numero del giorno e la colonna è leggermente rosata.
- Il sabato non è più rosso.
- Le lezioni ripetute "solo nei periodi di scuola" saltano da sole i giorni rossi.
- File: `js/servizi/festivita.js` (nuovo), `js/config.js`, `js/servizi/ricorrenze.js`, `js/ui/settimana.js`, `index.html`, `css/agenda.css`, `css/telefono.css`.

## v1.0 — 13/12/2026 (Passo 1)
- Prima versione: planning settimanale dalle 6 alle 22, ore e mezz'ore segnate, impegni al minuto.
- Categorie colorate con legenda: Othoca, Deodato, personal, visite mediche, altro.
- Più impegni alla stessa ora, affiancati.
- Impegni ripetuti ogni settimana, anche "solo nei periodi di scuola" (anni scolastici e vacanze in Impostazioni).
- Spostamento dalla scheda o trascinando; "Annulla" dopo ogni modifica.
- Anni passati sempre consultabili; backup esporta/importa.
- File: tutti (prima consegna).

Prossimi passi: Passo 2 suoneria e file .ics per il calendario del telefono; Passo 3 importazione da PDF, Word, immagini, testo e .ics.
