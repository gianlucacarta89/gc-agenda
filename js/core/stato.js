/* =====================================================================
 * core/stato.js — core 1.0
 * Cosa fa:   tiene i dati in memoria, li carica all'avvio e li salva a
 *            ogni modifica. Istantanee per il pulsante "Annulla".
 * Dipende:   core/archivio.js, core/avvisi.js
 * Usato da:  servizi/*, dati/backup.js, ui/*, avvio.js
 *
 * Dati:
 *   impegni[]  { id, titolo, categoria, data, inizio, fine, note, link, avviso }
 *   serie[]    { id, titolo, categoria, giorno(1-7), inizio, fine,
 *                dal, al('' = senza fine), soloScuola, eccezioni[], note, link, avviso }
 *   (avviso = minuti di preavviso della suoneria 🔔, oppure null)
 *   impostazioni { anniScolastici: [ { id, nome, inizio, fine,
 *                                      vacanze: [ { nome, dal, al } ] } ],
 *                  categorie?: [ { id, gruppo, nome, colore, testo, lezione } ] }
 *   note       { 'AAAA-MM-GG': 'testo libero' }
 *   attivita[] { id, data, titolo, categoria, note, fonte? }  (tutta la giornata)
 *   clienti[]  { id, nome }  elenco permanente dei clienti personal
 *   vacanze: { nome, dal, al, scuola? ('' o assente = tutte), fonte? }
 * ===================================================================== */
window.App = window.App || {};

App.Stato = {
  CHIAVI: ['impegni', 'serie', 'impostazioni', 'note', 'attivita', 'clienti'],

  dati: { impegni: [], serie: [], impostazioni: { anniScolastici: [] }, note: {}, attivita: [], clienti: [] },

  vuoti: function () {
    return { impegni: [], serie: [], impostazioni: { anniScolastici: [] }, note: {}, attivita: [], clienti: [] };
  },

  carica: function () {
    var self = this;
    return Promise.all(self.CHIAVI.map(function (k) { return App.Archivio.leggi(k); }))
      .then(function (v) {
        var d = self.vuoti();
        if (Array.isArray(v[0])) d.impegni = v[0];
        if (Array.isArray(v[1])) d.serie = v[1];
        if (v[2] && Array.isArray(v[2].anniScolastici)) d.impostazioni = v[2];
        if (v[3] && typeof v[3] === 'object' && !Array.isArray(v[3])) d.note = v[3];
        if (Array.isArray(v[4])) d.attivita = v[4];
        if (Array.isArray(v[5])) d.clienti = v[5];
        self.dati = d;
      });
  },

  /** Salva tutto. Non serve attendere: in caso di errore compare un avviso. */
  salva: function () {
    var self = this;
    return Promise.all(self.CHIAVI.map(function (k) { return App.Archivio.scrivi(k, self.dati[k]); }))
      .catch(function () {
        App.Avvisi.toast('Salvataggio non riuscito: esporta subito un backup da ⚙️ Impostazioni.', 'errore', null, 8000);
      });
  },

  /** Sostituisce tutti i dati (es. import del backup) e salva. */
  sostituisci: function (nuovi) {
    this.dati = nuovi;
    return this.salva();
  },

  istantanea: function () { return App.Utils.copia(this.dati); },

  ripristina: function (snap) {
    this.dati = App.Utils.copia(snap);
    return this.salva();
  }
};
