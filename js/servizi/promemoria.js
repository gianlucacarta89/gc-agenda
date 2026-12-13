/* =====================================================================
 * servizi/promemoria.js
 * Cosa fa:   decide quali impegni con 🔔 devono suonare adesso (preavviso
 *            raggiunto e impegno non ancora iniziato), ricorda quelli già
 *            suonati (anche dopo una ricarica) e gestisce il "rimanda".
 *            Nessuna interfaccia: il suono e la finestra sono in ui/suoneria.js.
 * Dipende:   config.js, core/date.js, core/archivio.js, servizi/ricorrenze.js
 * Usato da:  ui/suoneria.js
 * ===================================================================== */
window.App = window.App || {};

App.Promemoria = {
  _suonati: {},      // chiave -> istante in cui ha suonato
  _rimandati: [],    // [{ ev, quando }]

  /** Carica l'elenco di quelli già suonati e toglie quelli vecchi (più di 3 giorni). */
  carica: function () {
    var self = this;
    return App.Archivio.leggi('suonati').then(function (v) {
      var limite = Date.now() - 3 * 86400000;
      self._suonati = {};
      Object.keys(v || {}).forEach(function (k) { if (v[k] > limite) self._suonati[k] = v[k]; });
    });
  },

  /** Istante (ms) di inizio di un evento. */
  inizioMs: function (ev) {
    var p = ev.data.split('-'), m = App.Date.minuti(ev.inizio);
    return new Date(+p[0], +p[1] - 1, +p[2], Math.floor(m / 60), m % 60, 0).getTime();
  },

  /** Eventi che devono suonare ora. Li segna come suonati. */
  daSuonare: function (adesso) {
    var self = this, D = App.Date, out = [];
    var oggi = D.aStr(new Date(adesso));
    App.Ricorrenze.eventiPeriodo(oggi, D.aggiungiGiorni(oggi, 2)).forEach(function (ev) {
      if (ev.avviso === null || ev.avviso === undefined) return;
      var inizio = self.inizioMs(ev), scatto = inizio - ev.avviso * 60000;
      var k = ev.chiave + '|' + scatto;
      if (adesso >= scatto && adesso < inizio + 60000 && !self._suonati[k]) {
        self._suonati[k] = adesso;
        out.push(ev);
      }
    });
    this._rimandati = this._rimandati.filter(function (r) {
      if (adesso >= r.quando) { out.push(r.ev); return false; }
      return true;
    });
    if (out.length) App.Archivio.scrivi('suonati', this._suonati).catch(function () {});
    return out;
  },

  rimanda: function (eventi, minuti) {
    var quando = Date.now() + minuti * 60000;
    var self = this;
    eventi.forEach(function (ev) { self._rimandati.push({ ev: ev, quando: quando }); });
  },

  /** Testo "tra 30 minuti", "adesso", "iniziato da 2 minuti". */
  quanto: function (ev, adesso) {
    var min = Math.round((this.inizioMs(ev) - adesso) / 60000);
    if (min > 90) {
      var ore = Math.round(min / 60);
      return ore >= 20 ? 'domani alle ' + ev.inizio : 'tra circa ' + ore + ' ore';
    }
    if (min > 1) return 'tra ' + min + ' minuti';
    if (min === 1) return 'tra 1 minuto';
    if (min >= -1) return 'adesso';
    return 'iniziato da ' + (-min) + ' minuti';
  }
};
