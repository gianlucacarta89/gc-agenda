/* =====================================================================
 * core/archivio.js — core 1.0
 * Cosa fa:   salvataggio chiave -> valore in IndexedDB, con riserva
 *            automatica su localStorage se IndexedDB non è disponibile.
 * Dipende:   config.js (nome dell'archivio)
 * Usato da:  core/stato.js, ui/impostazioni.js (mostra il modo in uso)
 * ===================================================================== */
window.App = window.App || {};

App.Archivio = {
  _db: null,
  modo: 'nessuno',   // 'IndexedDB' | 'localStorage'

  /** Apre l'archivio. Si risolve sempre: se IndexedDB fallisce passa a localStorage. */
  apri: function () {
    var self = this;
    return new Promise(function (ok) {
      var riserva = function () { self._db = null; self.modo = 'localStorage'; ok(); };
      try {
        if (!window.indexedDB) return riserva();
        var req = indexedDB.open(App.Config.archivio, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('dati'); };
        req.onsuccess = function () { self._db = req.result; self.modo = 'IndexedDB'; ok(); };
        req.onerror = riserva;
        req.onblocked = riserva;
      } catch (e) { riserva(); }
    });
  },

  _chiaveLS: function (k) { return App.Config.archivio + ':' + k; },

  leggi: function (chiave) {
    var self = this;
    if (!self._db) {
      try {
        var t = localStorage.getItem(self._chiaveLS(chiave));
        return Promise.resolve(t ? JSON.parse(t) : null);
      } catch (e) { return Promise.resolve(null); }
    }
    return new Promise(function (ok, ko) {
      var req = self._db.transaction('dati', 'readonly').objectStore('dati').get(chiave);
      req.onsuccess = function () { ok(req.result == null ? null : req.result); };
      req.onerror = function () { ko(req.error); };
    });
  },

  scrivi: function (chiave, valore) {
    var self = this;
    if (!self._db) {
      try {
        localStorage.setItem(self._chiaveLS(chiave), JSON.stringify(valore));
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    }
    return new Promise(function (ok, ko) {
      var tx = self._db.transaction('dati', 'readwrite');
      tx.objectStore('dati').put(valore, chiave);
      tx.oncomplete = function () { ok(); };
      tx.onerror = function () { ko(tx.error); };
    });
  }
};
