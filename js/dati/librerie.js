/* =====================================================================
 * dati/librerie.js
 * Cosa fa:   carica da internet (CDN, versione precisa in config.js) le
 *            librerie per leggere PDF, Word e foto, solo quando servono.
 *            Senza internet l'app funziona lo stesso: avvisa solo qui.
 * Dipende:   config.js
 * Usato da:  dati/leggi-pdf.js, dati/leggi-word.js, dati/leggi-immagine.js
 * ===================================================================== */
window.App = window.App || {};

App.Librerie = {
  _attese: {},

  /** Carica la libreria (chiave di config.librerie). Risolve l'oggetto globale. */
  carica: function (chiave) {
    var L = App.Config.librerie[chiave];
    if (window[L.globale]) return Promise.resolve(window[L.globale]);
    if (this._attese[chiave]) return this._attese[chiave];
    var self = this;
    this._attese[chiave] = new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = L.script;
      s.onload = function () {
        if (window[L.globale]) ok(window[L.globale]);
        else ko(new Error('libreria'));
      };
      s.onerror = function () {
        delete self._attese[chiave];
        s.remove();
        ko(new Error('Non riesco a scaricare il lettore ' + L.nome + ': collegati a internet e riprova.'));
      };
      document.head.appendChild(s);
    });
    return this._attese[chiave];
  }
};
