/* =====================================================================
 * ui/note-giorno.js
 * Cosa fa:   finestra "📝 Note del giorno": testo libero per una data,
 *            con conferma se si chiude senza salvare.
 * Dipende:   core/*, servizi/note-giorno.js, ui/settimana.js
 * Usato da:  ui/settimana.js (tocco sull'intestazione di un giorno)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.NoteGiorno = {
  apri: function (data) {
    var D = App.Date, U = App.Utils, N = App.NoteGiorno;
    var testo = N.leggi(data);
    var dd = D.daStr(data);
    var titolo = D.GIORNI[D.giornoSett(data) - 1] + ' ' + dd.getDate() + ' ' + D.MESI[dd.getMonth()] + ' ' + dd.getFullYear();
    var festa = App.Festivita.festaDi(data);
    var pulsanti = [];
    if (testo) pulsanti.push({ testo: '🗑️ Cancella nota', classe: 'rosso', valore: 'cancella' });
    pulsanti.push({ testo: 'Annulla', classe: 'neutro', valore: 'annulla' });
    pulsanti.push({ testo: '💾 Salva', classe: 'verde', valore: 'salva' });
    var area = function (f) { return f.querySelector('#nota-testo'); };

    App.Avvisi.finestra({
      titolo: 'Note di ' + titolo, icona: '📝',
      html: (festa ? '<p class="piccolo">🔴 ' + U.esc(festa) + '</p>' : '') +
        '<textarea id="nota-testo" class="nota-area" rows="9" placeholder="Scrivi qui le note di questo giorno: cose da portare, da ricordare, appunti…">' +
        U.esc(testo) + '</textarea>',
      pulsanti: pulsanti,
      aperta: function (f) { var a = area(f); a.focus(); a.setSelectionRange(a.value.length, a.value.length); },
      puoChiudere: function (f) {
        if (area(f).value === testo) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'La nota scritta andrà persa.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna alla nota', icona: '⚠️' });
      },
      prima: function (valore, f) {
        if (valore === 'salva') {
          N.scrivi(data, area(f).value);
          App.UI.Settimana.disegna();
          App.Avvisi.toast(area(f).value.trim() ? 'Nota salvata.' : 'Nota vuota: tolta.', 'ok');
          return true;
        }
        if (valore === 'cancella') {
          return App.Avvisi.conferma('Cancellare la nota?', 'La nota di ' + titolo + ' sarà cancellata.',
            { si: '🗑️ Cancella', classe: 'rosso', icona: '🗑️' }).then(function (si) {
            if (!si) return false;
            N.scrivi(data, '');
            App.UI.Settimana.disegna();
            App.Avvisi.toast('Nota cancellata.', 'ok');
            return true;
          });
        }
        return true;
      }
    });
  }
};
