/* =====================================================================
 * servizi/clienti.js
 * Cosa fa:   elenco permanente dei clienti delle lezioni personal (nomi),
 *            usato dalla scheda del nuovo impegno. Togliere un cliente
 *            dall'elenco non cancella i suoi impegni. Nessuna interfaccia.
 * Dipende:   core/utils.js, core/stato.js
 * Usato da:  ui/scheda-personal.js, ui/clienti.js
 *
 * clienti[]: { id, nome }
 * ===================================================================== */
window.App = window.App || {};

App.Clienti = {
  /** Elenco in ordine alfabetico. */
  elenco: function () {
    return App.Stato.dati.clienti.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
  },

  trova: function (id) {
    return App.Stato.dati.clienti.filter(function (c) { return c.id === id; })[0] || null;
  },

  /** Aggiunge un cliente (se esiste già con lo stesso nome restituisce quello). */
  aggiungi: function (nome) {
    nome = String(nome || '').replace(/\s+/g, ' ').trim();
    if (!nome) return null;
    var c = App.Stato.dati.clienti.filter(function (x) { return x.nome.toLowerCase() === nome.toLowerCase(); })[0];
    if (c) return c;
    c = { id: App.Utils.id(), nome: nome };
    App.Stato.dati.clienti.push(c);
    return c;
  },

  /** Sostituisce l'elenco (dalla finestra 👥 Clienti). */
  sostituisci: function (lista) {
    App.Stato.dati.clienti = lista.filter(function (c) { return String(c.nome || '').trim(); })
      .map(function (c) { return { id: c.id || App.Utils.id(), nome: String(c.nome).replace(/\s+/g, ' ').trim() }; });
  }
};
