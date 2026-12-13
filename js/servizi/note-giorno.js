/* =====================================================================
 * servizi/note-giorno.js
 * Cosa fa:   note libere legate a un giorno (una per data). Una nota
 *            vuota viene tolta. Nessuna interfaccia.
 * Dipende:   core/stato.js
 * Usato da:  ui/note-giorno.js, ui/settimana.js (icona 📝)
 * ===================================================================== */
window.App = window.App || {};

App.NoteGiorno = {
  leggi: function (data) {
    return App.Stato.dati.note[data] || '';
  },

  /** Salva la nota del giorno; se è vuota la toglie. */
  scrivi: function (data, testo) {
    testo = String(testo || '').replace(/\s+$/, '');
    if (testo.trim()) App.Stato.dati.note[data] = testo;
    else delete App.Stato.dati.note[data];
    return App.Stato.salva();
  }
};
