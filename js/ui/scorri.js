/* =====================================================================
 * ui/scorri.js
 * Cosa fa:   cambia settimana facendo scorrere il dito sulla griglia:
 *            verso sinistra = settimana dopo, verso destra = settimana
 *            prima. Non interferisce con lo scorrimento in verticale né con
 *            il trascinamento degli impegni (pressione lunga).
 * Dipende:   core/date.js, ui/settimana.js, ui/trascina.js
 * Usato da:  ui/settimana.js (collega la griglia)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Scorri = {
  MIN_PX: 60,        // spostamento orizzontale minimo
  MAX_MS: 700,       // gesto veloce: oltre è un'altra cosa (es. lettura)

  collega: function (box) {
    var self = this, inizio = null;
    box.addEventListener('touchstart', function (e) {
      inizio = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      var s = inizio;
      inizio = null;
      if (!s || App.UI.Trascina.appenaTrascinato || App.UI.Trascina._s) return;
      var t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      if (Date.now() - s.t > self.MAX_MS) return;
      if (Math.abs(dx) < self.MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      self.vai(dx < 0 ? 1 : -1);
    }, { passive: true });
  },

  /** verso: 1 = settimana dopo, -1 = settimana prima. Con un piccolo scorrimento visivo. */
  vai: function (verso) {
    var W = App.UI.Settimana;
    W.vai(App.Date.aggiungiGiorni(W.lunedi, 7 * verso));
    var box = document.getElementById('agenda');
    box.classList.remove('entra-destra', 'entra-sinistra');
    void box.offsetWidth;   // riavvia l'animazione
    box.classList.add(verso > 0 ? 'entra-destra' : 'entra-sinistra');
  }
};
