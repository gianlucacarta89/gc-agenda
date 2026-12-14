/* =====================================================================
 * ui/scheda-giornata.js
 * Cosa fa:   per la scheda dell'impegno: salvataggio ed eliminazione delle
 *            attività di tutta la giornata (📌 Tutto il giorno), anche
 *            trasformando un impegno con orario in attività.
 * Dipende:   core/*, servizi/attivita.js, servizi/impegni.js
 * Usato da:  ui/scheda-impegno.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.SchedaGiornata = {
  /** Salvataggio di un'attività di tutta la giornata (anche da un impegno con orario). */
  salva: function (v, ev, scheda) {
    var self = scheda, A = App.Attivita;
    var err = A.valida(v);
    if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return false; }
    scheda._ultimaCategoria = v.categoria;
    var esegui = function (modo) {
      var snap = App.Stato.istantanea();
      if (ev && ev.tipo === 'giornata') A.modifica(ev.rif, v);
      else {
        if (ev && ev.tipo === 'singolo') App.Impegni.eliminaSingolo(ev.rif);
        if (ev && ev.tipo === 'serie') App.Impegni.eliminaGiornoSerie(ev.rif, ev.data, modo);
        A.crea(v);
      }
      self._fatto(snap, 'Attività di tutta la giornata salvata.');
      return true;
    };
    if (ev && ev.tipo === 'serie')
      return scheda.chiediModo('trasformare').then(function (modo) { return modo ? esegui(modo) : false; });
    return esegui();
  },

  elimina: function (ev, scheda) {
    var self = scheda;
    return App.Avvisi.conferma('Eliminare l\'attività?', '"' + ev.titolo + '" del ' + App.Date.italiana(ev.data) + '.',
      { si: '🗑️ Elimina', classe: 'rosso', icona: '🗑️' }).then(function (si) {
      if (!si) return false;
      var snap = App.Stato.istantanea();
      App.Attivita.elimina(ev.rif);
      self._fatto(snap, 'Attività eliminata.');
      return true;
    });
  }
};
