/* =====================================================================
 * dati/leggi-word.js
 * Cosa fa:   estrae il testo da un file Word .docx (i vecchi .doc no);
 *            per l'orario legge anche le celle della tabella.
 * Dipende:   dati/librerie.js
 * Usato da:  dati/leggi-file.js
 * ===================================================================== */
window.App = window.App || {};

App.LeggiWord = {
  leggi: function (file, avanzamento) {
    avanzamento('Leggo il documento Word…');
    return App.Librerie.carica('word').then(function (mammoth) {
      return file.arrayBuffer().then(function (buf) { return mammoth.extractRawText({ arrayBuffer: buf }); });
    }).then(function (r) { return r.value || ''; });
  },

  /** Per l'orario: { testo, griglia } con le celle della prima tabella del documento. */
  leggiTabella: function (file, avanzamento) {
    avanzamento('Leggo il documento Word…');
    return App.Librerie.carica('word').then(function (mammoth) {
      return file.arrayBuffer().then(function (buf) { return mammoth.convertToHtml({ arrayBuffer: buf }); });
    }).then(function (r) {
      var doc = new DOMParser().parseFromString(r.value || '', 'text/html');
      var tab = doc.querySelector('table');
      var griglia = tab ? Array.prototype.map.call(tab.querySelectorAll('tr'), function (tr) {
        return Array.prototype.map.call(tr.querySelectorAll('td,th'), function (td) { return td.textContent.trim(); });
      }) : null;
      return { testo: doc.body.textContent || '', griglia: griglia };
    });
  }
};
