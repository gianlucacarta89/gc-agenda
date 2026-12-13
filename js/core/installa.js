/* =====================================================================
 * core/installa.js — core 1.0
 * Cosa fa:   quando l'app è aperta da un indirizzo web (GitHub Pages),
 *            collega il manifest (icona, nome, "Installa app") e registra
 *            sw.js per funzionare anche senza internet. Aperta con doppio
 *            clic da file non fa nulla.
 * Dipende:   nessuno.
 * Usato da:  avvio.js
 * ===================================================================== */
window.App = window.App || {};

App.Installa = {
  web: function () { return /^https?:$/.test(location.protocol); },

  avvia: function () {
    if (!this.web()) return;
    var l = document.createElement('link');
    l.rel = 'manifest';
    l.href = 'manifest.json';
    document.head.appendChild(l);
    if ('serviceWorker' in navigator)
      navigator.serviceWorker.register('sw.js').catch(function () { /* senza offline, l'app funziona lo stesso */ });
  }
};
