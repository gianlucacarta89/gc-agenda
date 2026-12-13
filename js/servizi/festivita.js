/* =====================================================================
 * servizi/festivita.js
 * Cosa fa:   riconosce i giorni rossi: domenica, feste fisse (da
 *            config.js), Pasqua e Pasquetta calcolate per ogni anno.
 *            Nessuna interfaccia.
 * Dipende:   config.js, core/date.js
 * Usato da:  servizi/ricorrenze.js (le lezioni "solo scuola" saltano le
 *            feste), ui/settimana.js (numero rosso e nome della festa)
 * ===================================================================== */
window.App = window.App || {};

App.Festivita = {
  _pasque: {},

  /** Data della Pasqua ('AAAA-MM-GG'), calendario gregoriano (algoritmo di Meeus). */
  pasqua: function (anno) {
    if (this._pasque[anno]) return this._pasque[anno];
    var a = anno % 19, b = Math.floor(anno / 100), c = anno % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    var s = anno + '-' + (mese < 10 ? '0' : '') + mese + '-' + (giorno < 10 ? '0' : '') + giorno;
    this._pasque[anno] = s;
    return s;
  },

  /** Nome della festa in quella data, o null. La domenica da sola non ha nome. */
  festaDi: function (data) {
    var mmgg = data.slice(5);
    var fisse = App.Config.festivita;
    for (var j = 0; j < fisse.length; j++) if (fisse[j].giorno === mmgg) return fisse[j].nome;
    var p = this.pasqua(+data.slice(0, 4));
    if (data === p) return 'Pasqua';
    if (data === App.Date.aggiungiGiorni(p, 1)) return 'Pasquetta';
    return null;
  },

  /** Giorno rosso: domenica o festa. */
  rosso: function (data) {
    return App.Date.giornoSett(data) === 7 || !!this.festaDi(data);
  }
};
