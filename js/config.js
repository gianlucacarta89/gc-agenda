/* =====================================================================
 * config.js — Impostazioni e REGOLE di GC Agenda
 * Cosa fa:   nome, versione, archivio, fascia oraria, categorie e colori,
 *            testi delle regole mostrati nell'app.
 * Dipende:   nessun modulo (è il primo file caricato).
 * Usato da:  tutti i moduli.
 * ===================================================================== */
window.App = window.App || {};

App.Config = {
  nome: 'GC Agenda',
  versione: '1.21',
  archivio: 'gc-agenda-db',          // nome dell'archivio: diverso per ogni app

  // Fascia oraria visibile e ammessa (ore intere)
  oraInizio: 6,
  oraFine: 22,
  durataPredefinita: 60,             // minuti di un nuovo impegno
  durataPersonal: 60,                // minuti di una lezione personal (la fine si calcola da sola)
  passoPersonal: 15,                 // minuti tra una scelta e l'altra per l'inizio dei personal (00, 15, 30, 45)
  passoTrascina: 5,                  // minuti di scatto quando si trascina

  // Promemoria: preavvisi tra cui scegliere (minuti prima dell'inizio)
  preavvisi: [
    { min: 0, testo: 'All\'ora dell\'impegno' },
    { min: 15, testo: '15 minuti prima' },
    { min: 30, testo: '30 minuti prima' },
    { min: 60, testo: '1 ora prima' },
    { min: 120, testo: '2 ore prima' },
    { min: 1440, testo: '1 giorno prima' }
  ],
  preavvisoPredefinito: 30,
  suoneria: { ripetiOgniSec: 3, durataSec: 60, rimandaMin: 5 },

  // Categorie INIZIALI: l'ordine è quello della legenda e della scheda.
  // gruppo = primo menu della scheda ("Tipo"); le voci dello stesso gruppo
  // formano il secondo menu ("Impegno"), che compare se sono più di una.
  // Dall'app (🎨 Legenda → ✏️ Modifica legenda) si possono cambiare: quelle
  // modificate si salvano nei dati (e nel backup) e prendono il posto di queste.
  // gruppo: titolo nella legenda; colore: sfondo; testo: colore delle scritte
  categorie: [
    { id: 'othoca',      gruppo: 'Scuola Othoca',  nome: 'Lezioni',                               colore: '#1f1f1f', testo: '#ffffff', lezione: true },
    { id: 'othoca-cdc',  gruppo: 'Scuola Othoca',  nome: 'CdC, GLO, CdC straordinari',            colore: '#c2410c', testo: '#ffffff' },
    { id: 'othoca-coll', gruppo: 'Scuola Othoca',  nome: 'Collegi, dipartimenti, colloqui',       colore: '#fdba74', testo: '#3b1d06' },
    { id: 'deodato',      gruppo: 'Scuola Deodato', nome: 'Lezioni',                              colore: '#7b8088', testo: '#ffffff', lezione: true },
    { id: 'deodato-cdc',  gruppo: 'Scuola Deodato', nome: 'CdC, GLO, CdC straordinari',           colore: '#166534', testo: '#ffffff' },
    { id: 'deodato-coll', gruppo: 'Scuola Deodato', nome: 'Collegi, dipartimenti, colloqui',      colore: '#86efac', testo: '#0b3a1c' },
    { id: 'personal',    gruppo: 'Lezioni personal', nome: 'Lezioni personal',                     colore: '#7c3aed', testo: '#ffffff' },
    { id: 'medico',      gruppo: 'Visite e analisi mediche', nome: 'Visite e analisi mediche',             colore: '#4fc3f7', testo: '#06283d' },
    { id: 'altro',       gruppo: 'Altro',           nome: 'Altro / personale',                    colore: '#e7d8b9', testo: '#3d3320' }
  ],

  // Librerie online, caricate solo quando servono (versioni precise)
  librerie: {
    pdf:  { nome: 'PDF', globale: 'pdfjsLib', maxPagine: 30, maxPagineOcr: 3,
            script: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
            worker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js' },
    word: { nome: 'Word', globale: 'mammoth',
            script: 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js' },
    ocr:  { nome: 'delle foto', globale: 'Tesseract', lingua: 'ita',
            script: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
            worker: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
            core:   'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',
            dati:   'https://cdn.jsdelivr.net/npm/@tesseract.js-data/ita@1.0.0/4.0.0_best_int' }
  },

  // Riconoscimento degli appuntamenti nei testi: parole chiave -> categoria.
  // tipo 'cdc' e 'coll' dipendono dalla scuola trovata nel testo (o scelta).
  riconoscimento: {
    scuole: [
      { id: 'othoca',  nome: 'Othoca',  parole: ['othoca'],            lezioni: 'othoca',  cdc: 'othoca-cdc',  coll: 'othoca-coll' },
      { id: 'deodato', nome: 'Deodato', parole: ['deodato', 'meloni'], lezioni: 'deodato', cdc: 'deodato-cdc', coll: 'deodato-coll' }
    ],
    tipi: [
      { tipo: 'cdc', parole: ['consiglio di classe', 'consigli di classe', 'cdc', 'c.d.c', 'glo', 'g.l.o', 'gruppo di lavoro operativo', 'scrutini', 'scrutinio'] },
      { tipo: 'coll', parole: ['collegio', 'dipartiment', 'colloqui', 'organi collegiali', 'scuola-famiglia', 'scuola famiglia', 'ricevimento', 'riunione'] },
      { tipo: 'medico', categoria: 'medico', parole: ['visita', 'analisi', 'prelievo', 'esami del sangue', 'ecografia', 'radiografia', 'risonanza', 'medico', 'dott.', 'dottor', 'dentista', 'oculist', 'fisioterap', 'cardiolog'] },
      { tipo: 'personal', categoria: 'personal', parole: ['personal', 'allenamento', 'seduta'] }
    ],
    altro: 'altro'
  },

  // Orario scolastico: ore di lezione proposte la prima volta (poi si ricordano per scuola)
  fasceScuola: [
    { inizio: '08:15', fine: '09:15' }, { inizio: '09:15', fine: '10:15' }, { inizio: '10:15', fine: '11:15' },
    { inizio: '11:15', fine: '12:15' }, { inizio: '12:15', fine: '13:15' }, { inizio: '13:15', fine: '14:15' }
  ],
  giorniScuola: 6,                   // lunedì–sabato

  // Giorni rossi oltre alla domenica (mese-giorno). Pasqua e Pasquetta si calcolano da sole.
  festivita: [
    { giorno: '01-01', nome: 'Capodanno' },
    { giorno: '01-06', nome: 'Epifania' },
    { giorno: '02-13', nome: 'Sant\'Archelao (patrono di Oristano)' },
    { giorno: '10-04', nome: 'San Francesco, patrono d\'Italia' },
    { giorno: '04-25', nome: 'Festa della Liberazione' },
    { giorno: '04-28', nome: 'Sa Die de sa Sardigna' },
    { giorno: '05-01', nome: 'Festa del lavoro' },
    { giorno: '06-02', nome: 'Festa della Repubblica' },
    { giorno: '08-15', nome: 'Ferragosto' },
    { giorno: '11-01', nome: 'Ognissanti' },
    { giorno: '12-08', nome: 'Immacolata' },
    { giorno: '12-25', nome: 'Natale' },
    { giorno: '12-26', nome: 'Santo Stefano' }
  ],

  // Regole mostrate nella finestra "Legenda e regole" (generate da qui)
  regole: function () {
    var c = App.Config;
    return [
      'Gli impegni vanno dalle ' + c.oraInizio + ':00 alle ' + c.oraFine + ':00. L\'orario si scrive al minuto (es. 16:22).',
      'Più impegni alla stessa ora si affiancano nella stessa fascia.',
      'Tocca il nome di un giorno (es. MAR 15) per scrivere le sue note: i giorni con una nota mostrano 📝.',
      'Le attività senza orario (es. scrutini, colloqui) sono "📌 Tutto il giorno": compaiono come etichette colorate sotto la data. Toccale per modificarle.',
      'Le chiusure di una scuola (in ⚙️ Impostazioni) valgono solo per le lezioni di quella scuola; quelle per "Tutte le scuole" valgono per tutte.',
      'Per cambiare settimana fai scorrere il dito sulla griglia: verso sinistra la settimana dopo, verso destra quella prima.',
      'Per spostare un impegno: aprilo e cambia giorno o ora, oppure trascinalo (sul tablet tieni premuto un attimo, poi trascina).',
      'Gli impegni ripetuti (🔁) si ripetono ogni settimana fino alla data scelta. Con "solo nei periodi di scuola" saltano vacanze, giorni rossi e giorni fuori dall\'anno scolastico.',
      'In rosso: domeniche, feste nazionali, Pasqua e Pasquetta, Sa Die de sa Sardigna e Sant\'Archelao. Il nome della festa compare sotto il numero del giorno.',
      'Quando modifichi o elimini un impegno ripetuto scegli se farlo solo per quel giorno o da quel giorno in poi: le settimane passate restano com\'erano.',
      'Nomi e colori della legenda si cambiano da 🎨 Legenda → ✏️ Modifica legenda: valgono subito anche per gli impegni già inseriti.',
      'Gli anni passati restano in memoria: spostati con ◀ ▶ o con 📅 Vai a data.',
      'La suoneria 🔔 suona solo con l\'app aperta e il dispositivo acceso. Per gli impegni importanti usa anche 📲 Aggiungi al calendario: il calendario del telefono avvisa sempre.',
      '📥 Importa legge PDF, Word, foto, file .ics e testo incollato e propone gli appuntamenti trovati: si aggiungono solo quelli spuntati, dopo averli controllati. Per leggere i file serve internet.',
      '🏫 Orario scolastico (in 📥 Importa o ⚙️ Impostazioni): scrivi o leggi da foto l\'orario della settimana; si ripete nei periodi di scuola. Per cambiarlo da una certa data, riaprilo, modifica e salva.',
      'I dati stanno solo su questo dispositivo: usa il backup in ⚙️ Impostazioni per copiarli su un altro.'
    ];
  }
};
