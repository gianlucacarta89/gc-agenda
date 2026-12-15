/* =====================================================================
 * avvio.js — SEMPRE l'ultimo file caricato
 * Cosa fa:   apre l'archivio, carica i dati, poi disegna la pagina e
 *            avvia i controlli dei promemoria. Aggiorna la linea dell'ora attuale ogni minuto.
 * Dipende:   tutti i moduli.
 * Usato da:  index.html
 * ===================================================================== */
window.App = window.App || {};

App.Avvio = {
  parti: function () {
    document.title = App.Config.nome;
    App.Installa.avvia();
    App.Archivio.apri()
      .then(function () { return App.Stato.carica(); })
      .then(function () {
        var a1 = App.Attivita.allineaCalendari(), a2 = App.Categorie.allinea();
        if (a1 || a2) App.Stato.salva();
        App.UI.CampoOra.avvia();
        App.UI.CampoData.avvia();
        App.UI.Barra.collega();
        App.UI.Settimana.vai(App.Date.oggi());
        App.UI.Suoneria.avvia();
        // ogni minuto: sposta la linea dell'ora attuale (e cambia giorno a mezzanotte)
        setInterval(function () {
          if (!document.querySelector('.finestra-sfondo') && !App.UI.Trascina._s) App.UI.Settimana.disegna();
        }, 60000);
      })
      .catch(function () {
        App.Avvisi.toast('Non riesco a leggere i dati salvati. Ricarica la pagina.', 'errore', null, 10000);
      });
  }
};

document.addEventListener('DOMContentLoaded', function () { App.Avvio.parti(); });
