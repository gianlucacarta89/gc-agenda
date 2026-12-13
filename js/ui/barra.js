/* =====================================================================
 * ui/barra.js
 * Cosa fa:   collega i pulsanti della barra in alto (◀ ▶ Oggi, 📅 Vai a
 *            data, 📥 Importa, 🎨 Legenda, ⚙️ Impostazioni), il pulsante ＋ Nuovo
 *            e 🔄 Aggiorna app nel piè di pagina.
 * Dipende:   config.js, core/date.js, ui/settimana.js, ui/scheda-impegno.js,
 *            ui/legenda.js, ui/impostazioni.js, ui/importa.js, core/installa.js
 * Usato da:  avvio.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Barra = {
  collega: function () {
    var W = App.UI.Settimana, D = App.Date, C = App.Config;
    var $ = function (id) { return document.getElementById(id); };

    $('btn-prec').onclick = function () { W.vai(D.aggiungiGiorni(W.lunedi, -7)); };
    $('btn-succ').onclick = function () { W.vai(D.aggiungiGiorni(W.lunedi, 7)); };
    $('btn-oggi').onclick = function () { W.vai(D.oggi()); };

    var data = $('inp-data');
    $('btn-data').onclick = function () {
      data.value = W.lunedi;
      try { data.showPicker(); } catch (e) { data.focus(); data.click(); }
    };
    data.onchange = function () { if (D.valida(data.value)) W.vai(data.value); };

    $('btn-importa').onclick = function () { App.UI.Importa.apri(); };
    $('btn-legenda').onclick = function () { App.UI.Legenda.apri(); };
    $('btn-impostazioni').onclick = function () { App.UI.Impostazioni.apri(); };

    $('btn-nuovo').onclick = function () {
      // oggi se è nella settimana mostrata, altrimenti il lunedì; ora: la prossima mezz'ora
      var oggi = D.oggi();
      var giorno = (oggi >= W.lunedi && oggi <= D.aggiungiGiorni(W.lunedi, 6)) ? oggi : W.lunedi;
      var n = new Date(), m = Math.ceil((n.getHours() * 60 + n.getMinutes()) / 30) * 30;
      m = Math.min(Math.max(m, C.oraInizio * 60), C.oraFine * 60 - 30);
      App.UI.Scheda.nuovo(giorno, D.hhmm(m));
    };

    $('versione').textContent = C.nome + ' v' + C.versione;
    $('btn-aggiorna').onclick = function () { App.Installa.aggiorna(); };
  }
};
