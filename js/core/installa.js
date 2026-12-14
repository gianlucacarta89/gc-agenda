/* =====================================================================
 * core/installa.js — core 1.2
 * Cosa fa:   quando l'app è aperta da un indirizzo web (GitHub Pages),
 *            collega il manifest (icona, nome, "Installa app") e registra
 *            sw.js per funzionare anche senza internet; avvisa quando c'è
 *            una nuova versione. "🔄 Aggiorna app" scarica l'ultima versione
 *            e ricarica (i dati non si toccano). Da file: solo ricarica.
 * Dipende:   config.js, core/avvisi.js
 * Usato da:  avvio.js, ui/barra.js (pulsante 🔄 Aggiorna app)
 * ===================================================================== */
window.App = window.App || {};

App.Installa = {
  web: function () { return /^https?:$/.test(location.protocol); },

  avvia: function () {
    if (!this.web()) { this._dopoAggiornamento(); return; }
    var l = document.createElement('link');
    l.rel = 'manifest';
    l.href = 'manifest.json';
    document.head.appendChild(l);
    var self = this;
    this._dopoAggiornamento();
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var nuovo = reg.installing;
        if (!nuovo) return;
        nuovo.addEventListener('statechange', function () {
          if (nuovo.state === 'installed' && navigator.serviceWorker.controller)
            App.Avvisi.toast('È disponibile una nuova versione dell\'app.', 'info', { testo: '🔄 Aggiorna', fn: function () { self.aggiorna(); } }, 15000);
        });
      });
    }).catch(function () { /* senza offline, l'app funziona lo stesso */ });
  },

  /** Scarica l'ultima versione e ricarica. I dati (impegni, note, impostazioni) restano. */
  aggiorna: function () {
    App.Avvisi.toast('Aggiorno l\'app…', 'info');
    try { sessionStorage.setItem('gc-agenda-aggiorna', App.Config.versione); } catch (e) {}
    var ricarica = function () { location.reload(); };
    if (!this.web() || !('serviceWorker' in navigator) || !navigator.onLine) {
      if (this.web() && !navigator.onLine) {
        App.Avvisi.toast('Per aggiornare serve internet: collegati e riprova.', 'errore', null, 6000);
        return;
      }
      return ricarica();
    }
    // Il gestore offline (sw.js) chiede sempre al sito se i file sono cambiati.
    // 1) prende l'ultimo sw.js e aspetta che sia attivo (al massimo 5 secondi)
    // 2) toglie le copie salvate per l'uso offline (si rifanno subito dopo)
    // 3) ricarica: la pagina arriva dal sito, aggiornata
    // (Non si stacca il gestore: senza, il browser potrebbe usare la pagina
    //  vecchia che tiene in memoria per 10 minuti, ed era sparito il pulsante.)
    var sw = navigator.serviceWorker;
    sw.getRegistration().then(function (reg) {
      if (!reg) return null;
      return reg.update().catch(function () {}).then(function () {
        if (!reg.installing && !reg.waiting) return null;
        return new Promise(function (ok) {
          sw.addEventListener('controllerchange', ok);
          setTimeout(ok, 5000);
        });
      });
    }).then(function () { return caches.keys(); })
      .then(function (nomi) {
        return Promise.all(nomi.filter(function (n) { return n.indexOf('gc-agenda-v') === 0; })
          .map(function (n) { return caches.delete(n); }));
      })
      .catch(function () {})
      .then(ricarica);
  },

  /** Dopo il ricaricamento: dice se la versione è cambiata. */
  _dopoAggiornamento: function () {
    var prima = null;
    try { prima = sessionStorage.getItem('gc-agenda-aggiorna'); sessionStorage.removeItem('gc-agenda-aggiorna'); } catch (e) {}
    if (!prima) return;
    App.Avvisi.toast(prima === App.Config.versione
      ? 'Hai già l\'ultima versione (v' + App.Config.versione + ').'
      : 'App aggiornata: dalla v' + prima + ' alla v' + App.Config.versione + '.', 'ok', null, 5000);
  }
};
