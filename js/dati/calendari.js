/* =====================================================================
 * dati/calendari.js
 * Cosa fa:   calendari scolastici pronti da caricare (⚙️ Impostazioni):
 *            inizio e fine delle lezioni, giorni di chiusura della scuola
 *            (oltre alle feste nazionali, che l'app conosce già) e attività
 *            del piano annuale (senza orario: diventano attività di tutta
 *            la giornata). Le domeniche si saltano.
 *            tutte: true = chiusura del calendario regionale della Sardegna,
 *            vale per tutte le scuole (Natale, Carnevale, Pasqua).
 * Dipende:   nessuno (solo dati).
 * Usato da:  ui/impostazioni.js, servizi/attivita.js
 * Fonte Othoca: "Calendario scolastico e piano delle attività 2026-2027".
 * ===================================================================== */
window.App = window.App || {};

App.Calendari = [
  {
    id: 'othoca-2026', nome: 'Othoca 2026/27', scuola: 'othoca',
    anno: { nome: '2026/27', inizio: '2026-09-14', fine: '2027-06-08' },
    chiusure: [
      { nome: 'Commemorazione dei defunti', dal: '2026-11-02' },
      { nome: 'Vacanze di Natale', dal: '2026-12-23', al: '2027-01-06', tutte: true },
      { nome: 'Giorno a disposizione del Consiglio di Istituto', dal: '2027-02-08' },
      { nome: 'Martedì grasso', dal: '2027-02-09', tutte: true },
      { nome: 'Vacanze di Pasqua', dal: '2027-03-25', al: '2027-03-30', tutte: true },
      { nome: 'Giorni a disposizione del Consiglio di Istituto', dal: '2027-04-29', al: '2027-04-30' }
    ],
    attivita: [
      { data: '2026-09-01', titolo: 'Collegio docenti n.1', categoria: 'othoca-coll' },
      { data: '2026-09-02', titolo: 'Dipartimenti disciplinari', categoria: 'othoca-coll' },
      { data: '2026-09-07', titolo: 'Dipartimenti disciplinari', categoria: 'othoca-coll' },
      { data: '2026-09-09', titolo: 'Collegio docenti n.2', categoria: 'othoca-coll' },
      { data: '2026-09-14', titolo: 'Inizio lezioni', categoria: 'othoca' },
      { dal: '2026-10-12', al: '2026-10-16', titolo: 'CdC – programmazioni', categoria: 'othoca-cdc' },
      { data: '2026-10-22', titolo: 'GLI', categoria: 'othoca-cdc' },
      { dal: '2026-10-26', al: '2026-10-28', titolo: 'GLO', categoria: 'othoca-cdc' },
      { data: '2026-10-30', titolo: 'Elezione organi collegiali', categoria: 'othoca-coll' },
      { dal: '2026-11-09', al: '2026-11-13', titolo: 'CdC – valutazioni intermedie', categoria: 'othoca-cdc' },
      { dal: '2026-12-09', al: '2026-12-11', titolo: 'Colloqui 1° quadrimestre', categoria: 'othoca-coll' },
      { data: '2026-12-15', titolo: 'Collegio docenti n.3', categoria: 'othoca-coll' },
      { dal: '2027-02-01', al: '2027-02-05', titolo: 'Scrutini 1° quadrimestre', categoria: 'othoca-cdc' },
      { dal: '2027-02-10', al: '2027-02-12', titolo: 'GLO', categoria: 'othoca-cdc' },
      { dal: '2027-03-08', al: '2027-03-12', titolo: 'CdC – valutazioni intermedie', categoria: 'othoca-cdc' },
      { data: '2027-03-23', titolo: 'Collegio docenti n.4', categoria: 'othoca-coll' },
      { dal: '2027-04-13', al: '2027-04-15', titolo: 'Colloqui 2° quadrimestre', categoria: 'othoca-coll' },
      { data: '2027-05-04', titolo: 'Dipartimenti e CdC – adozione libri di testo', categoria: 'othoca-cdc' },
      { data: '2027-05-05', titolo: 'Collegio docenti n.5', categoria: 'othoca-coll' },
      { data: '2027-05-06', titolo: 'GLO – quinte', categoria: 'othoca-cdc' },
      { dal: '2027-05-10', al: '2027-05-12', titolo: 'CdC quinte – Documento del 15 maggio', categoria: 'othoca-cdc' },
      { dal: '2027-05-17', al: '2027-05-21', titolo: 'Esami preliminari candidati esterni', categoria: 'othoca-cdc' },
      { dal: '2027-05-24', al: '2027-05-26', titolo: 'GLO – verifiche PEI', categoria: 'othoca-cdc' },
      { data: '2027-06-08', titolo: 'Fine lezioni – Scrutini finali quinte', categoria: 'othoca-cdc' },
      { data: '2027-06-09', titolo: 'Scrutini finali quinte', categoria: 'othoca-cdc' },
      { dal: '2027-06-10', al: '2027-06-12', titolo: 'Scrutini finali', categoria: 'othoca-cdc' },
      { data: '2027-06-14', titolo: 'Esami di maturità – riunione plenaria', categoria: 'othoca-coll' },
      { data: '2027-06-16', titolo: 'Esami di maturità – prima prova scritta', categoria: 'othoca-coll' },
      { data: '2027-06-17', titolo: 'Esami di maturità – seconda prova scritta', categoria: 'othoca-coll' }
    ]
  }
];
