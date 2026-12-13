/* =====================================================================
 * ui/legenda.js
 * Cosa fa:   finestra "Legenda e regole": colori delle categorie (quelle in
 *            uso) e regole dell'agenda generate da config.js.
 * Dipende:   config.js, core/utils.js, core/avvisi.js, servizi/categorie.js,
 *            ui/modifica-legenda.js
 * Usato da:  ui/barra.js (pulsante 🎨 Legenda)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Legenda = {
  html: function () {
    var U = App.Utils;
    var leg = App.Categorie.perGruppo().map(function (g) {
      return '<h3>' + U.esc(g.gruppo) + '</h3><ul class="legenda">' + g.voci.map(function (c) {
        return '<li><span class="pallino" style="background:' + c.colore + '"></span>' + U.esc(c.nome) + '</li>';
      }).join('') + '</ul>';
    }).join('');
    var regole = '<div class="riquadro-info"><h3>ℹ️ Come funziona l\'agenda</h3><ul>' +
      App.Config.regole().map(function (r) { return '<li>' + U.esc(r) + '</li>'; }).join('') + '</ul></div>';
    return leg + regole;
  },

  apri: function () {
    App.Avvisi.finestra({
      titolo: 'Legenda e regole', icona: '🎨', html: this.html(),
      pulsanti: [{ testo: '✏️ Modifica legenda', classe: 'blu', valore: 'modifica' }, { testo: 'Chiudi', classe: 'neutro', valore: 'ok' }]
    }).then(function (v) { if (v === 'modifica') App.UI.ModificaLegenda.apri(); });
  }
};
