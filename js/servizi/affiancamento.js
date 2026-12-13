/* =====================================================================
 * servizi/affiancamento.js
 * Cosa fa:   per gli eventi di un giorno, decide in quale colonna va
 *            ognuno quando si sovrappongono (es. due personal alla stessa
 *            ora). Nessuna interfaccia.
 * Dipende:   core/date.js
 * Usato da:  ui/settimana.js
 * ===================================================================== */
window.App = window.App || {};

App.Affiancamento = {
  /** Aggiunge a ogni evento .col e .ncol. Restituisce la lista ordinata. */
  disponi: function (eventi) {
    var D = App.Date;
    var lista = eventi.map(function (e) {
      return Object.assign({}, e, { _a: D.minuti(e.inizio), _b: D.minuti(e.fine) });
    }).sort(function (x, y) { return x._a - y._a || y._b - x._b; });

    var gruppo = [], fineGruppo = -1, colonne = [];
    function chiudiGruppo() {
      gruppo.forEach(function (e) { e.ncol = colonne.length; });
      gruppo = []; colonne = [];
    }
    lista.forEach(function (e) {
      if (gruppo.length && e._a >= fineGruppo) chiudiGruppo();
      var c = 0;
      while (c < colonne.length && colonne[c] > e._a) c++;
      colonne[c] = e._b;
      e.col = c;
      gruppo.push(e);
      fineGruppo = gruppo.length === 1 ? e._b : Math.max(fineGruppo, e._b);
    });
    chiudiGruppo();
    return lista;
  }
};
