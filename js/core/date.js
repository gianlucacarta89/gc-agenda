/* =====================================================================
 * core/date.js — core 1.0
 * Cosa fa:   calcoli su date e orari. Le date sono testi 'AAAA-MM-GG',
 *            gli orari testi 'HH:MM'. Settimane da lunedì a domenica.
 * Dipende:   nessuno.
 * Usato da:  servizi/*, ui/*.
 * ===================================================================== */
window.App = window.App || {};

App.Date = {
  GIORNI: ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'],
  GIORNI_BREVI: ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'],
  MESI: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
         'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],

  _2: function (n) { return (n < 10 ? '0' : '') + n; },

  /** Date -> 'AAAA-MM-GG' (ora locale). */
  aStr: function (d) {
    return d.getFullYear() + '-' + this._2(d.getMonth() + 1) + '-' + this._2(d.getDate());
  },

  /** 'AAAA-MM-GG' -> Date a mezzogiorno (evita problemi con l'ora legale). */
  daStr: function (s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0);
  },

  valida: function (s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    return this.aStr(this.daStr(s)) === s;
  },

  oggi: function () { return this.aStr(new Date()); },

  aggiungiGiorni: function (s, n) {
    var d = this.daStr(s);
    d.setDate(d.getDate() + n);
    return this.aStr(d);
  },

  /** 1 = lunedì ... 7 = domenica */
  giornoSett: function (s) {
    var g = this.daStr(s).getDay();
    return g === 0 ? 7 : g;
  },

  /** Lunedì della settimana che contiene la data. */
  lunedi: function (s) {
    return this.aggiungiGiorni(s, 1 - this.giornoSett(s));
  },

  /** 'HH:MM' -> minuti dalla mezzanotte; NaN se non valido. */
  minuti: function (hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
    if (!m || +m[1] > 23 || +m[2] > 59) return NaN;
    return +m[1] * 60 + +m[2];
  },

  /** minuti -> 'HH:MM' */
  hhmm: function (min) {
    return this._2(Math.floor(min / 60)) + ':' + this._2(min % 60);
  },

  /** 'mar 15 dic' */
  breve: function (s) {
    var d = this.daStr(s);
    return this.GIORNI_BREVI[this.giornoSett(s) - 1] + ' ' + d.getDate() + ' ' + this.MESI[d.getMonth()].slice(0, 3);
  },

  /** '15/12/2026' */
  italiana: function (s) {
    var p = s.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  },

  /** Titolo della settimana: '14 – 20 dicembre 2026' o '28 dic – 3 gen 2027'. */
  titoloSettimana: function (lun) {
    var a = this.daStr(lun), b = this.daStr(this.aggiungiGiorni(lun, 6));
    if (a.getMonth() === b.getMonth())
      return a.getDate() + ' – ' + b.getDate() + ' ' + this.MESI[b.getMonth()] + ' ' + b.getFullYear();
    var fa = a.getDate() + ' ' + this.MESI[a.getMonth()].slice(0, 3);
    var fb = b.getDate() + ' ' + this.MESI[b.getMonth()].slice(0, 3) + ' ' + b.getFullYear();
    if (a.getFullYear() !== b.getFullYear()) fa += ' ' + a.getFullYear();
    return fa + ' – ' + fb;
  }
};
