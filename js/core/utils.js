/* =====================================================================
 * core/utils.js — core 1.0
 * Cosa fa:   funzioni di servizio: protezione del testo HTML, id univoci,
 *            copie profonde, link, scaricamento di file.
 * Dipende:   config.js
 * Usato da:  tutti i moduli.
 * ===================================================================== */
window.App = window.App || {};

App.Utils = {
  /** Protegge un testo prima di metterlo nell'HTML. */
  esc: function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  /** Identificativo univoco breve. */
  id: function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  /** Copia profonda di dati semplici (oggetti, array, testi, numeri). */
  copia: function (o) {
    return JSON.parse(JSON.stringify(o));
  },

  /** Normalizza un link: aggiunge https:// se manca. Vuoto resta vuoto. */
  link: function (s) {
    s = String(s || '').trim();
    if (!s) return '';
    if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
    return s;
  },

  /** Fa scaricare un testo come file. */
  scarica: function (nomeFile, testo, tipo) {
    var blob = new Blob([testo], { type: tipo || 'application/octet-stream' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nomeFile;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
};
