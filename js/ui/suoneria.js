/* =====================================================================
 * ui/suoneria.js
 * Cosa fa:   suono del promemoria (creato dal browser, senza file audio),
 *            vibrazione, finestra "🔔 Promemoria" con Rimanda e Ok.
 *            Controlla ogni 15 secondi, e quando si torna sull'app.
 *            Il browser fa suonare solo dopo il primo tocco sulla pagina:
 *            per questo il suono si "sblocca" al primo tocco.
 * Dipende:   config.js, core/utils.js, core/avvisi.js, core/date.js,
 *            servizi/promemoria.js, servizi/categorie.js
 * Usato da:  avvio.js (avvia), ui/impostazioni.js (▶️ Prova suoneria)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Suoneria = {
  _ctx: null,
  _timer: null,
  _fine: 0,

  /** Crea o riattiva l'audio. Va chiamata durante un tocco/clic dell'utente. */
  sblocca: function () {
    try {
      if (!this._ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this._ctx = new AC();
      }
      if (this._ctx.state === 'suspended') this._ctx.resume();
    } catch (e) { /* audio non disponibile: resta la finestra */ }
  },

  /** Un "din-don-din" di circa un secondo. */
  _melodia: function () {
    var c = this._ctx;
    if (!c) return;
    var t = c.currentTime;
    [[880, 0], [660, 0.28], [988, 0.56]].forEach(function (n) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t + n[1]);
      g.gain.exponentialRampToValueAtTime(0.5, t + n[1] + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.45);
      o.connect(g); g.connect(c.destination);
      o.start(t + n[1]); o.stop(t + n[1] + 0.5);
    });
  },

  /** Suona e ripete finché non si chiama ferma() (al massimo per durataSec). */
  suona: function () {
    var self = this, S = App.Config.suoneria;
    this.sblocca();
    this.ferma();
    this._fine = Date.now() + S.durataSec * 1000;
    var giro = function () {
      if (Date.now() > self._fine) return self.ferma();
      self._melodia();
      if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
    };
    giro();
    this._timer = setInterval(giro, S.ripetiOgniSec * 1000);
  },

  ferma: function () {
    clearInterval(this._timer);
    this._timer = null;
    if (navigator.vibrate) navigator.vibrate(0);
  },

  suonando: function () { return !!this._timer; },

  /** Controlla se c'è qualcosa da suonare e mostra la finestra. */
  controlla: function () {
    var adesso = Date.now();
    var eventi = App.Promemoria.daSuonare(adesso);
    if (eventi.length) this.mostra(eventi, adesso);
  },

  mostra: function (eventi, adesso) {
    var self = this, U = App.Utils, D = App.Date, S = App.Config.suoneria;
    var html = '<ul class="lista-promemoria">' + eventi.map(function (ev) {
      var cat = App.Categorie.trova(ev.categoria) || { colore: '#d1d5db' };
      return '<li><span class="pallino" style="background:' + cat.colore + '"></span><div>' +
        '<b>' + ev.inizio + ' ' + U.esc(ev.titolo) + '</b><br>' +
        '<span class="piccolo">' + D.breve(ev.data) + ' · ' + App.Promemoria.quanto(ev, adesso) + '</span></div></li>';
    }).join('') + '</ul>';
    this.suona();
    App.Avvisi.finestra({
      titolo: 'Promemoria', icona: '🔔', html: html,
      pulsanti: [{ testo: '⏰ Rimanda ' + S.rimandaMin + ' min', classe: 'neutro', valore: 'rimanda' },
                 { testo: '✅ Ok, visto', classe: 'verde', valore: 'ok' }]
    }).then(function (v) {
      self.ferma();
      if (v === 'rimanda') {
        App.Promemoria.rimanda(eventi, S.rimandaMin);
        App.Avvisi.toast('Ti ricordo di nuovo tra ' + S.rimandaMin + ' minuti.', 'info');
      }
    });
  },

  /** Avvio: sblocco al primo tocco, controlli periodici. */
  avvia: function () {
    var self = this;
    var primo = function () { self.sblocca(); };
    document.addEventListener('pointerdown', primo, true);
    document.addEventListener('keydown', primo, true);
    App.Promemoria.carica().then(function () {
      self.controlla();
      setInterval(function () { self.controlla(); }, 15000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') self.controlla();
      });
    });
  },

  /** ▶️ Prova suoneria (da Impostazioni). */
  prova: function () {
    var self = this;
    this.suona();
    App.Avvisi.finestra({
      titolo: 'Prova suoneria', icona: '🔔',
      html: '<p>Questa è la suoneria dei promemoria. Se non senti nulla, alza il volume del dispositivo (volume dei contenuti multimediali).</p>',
      pulsanti: [{ testo: '⏹️ Ferma', classe: 'verde', valore: 'ok' }]
    }).then(function () { self.ferma(); });
  }
};
