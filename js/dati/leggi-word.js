/* =====================================================================
 * dati/leggi-word.js
 * Cosa fa:   estrae il testo da un file Word .docx (i vecchi .doc no).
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
  }
};
