/* =====================================================================
 * dati/backup.js
 * Cosa fa:   esporta tutti i dati in un file JSON e li reimporta,
 *            sempre con conferma prima di sostituire.
 * Dipende:   config.js, core/utils.js, core/date.js, core/stato.js,
 *            core/avvisi.js
 * Usato da:  ui/impostazioni.js (pulsanti 💾 Esporta / 📂 Importa backup)
 * ===================================================================== */
window.App = window.App || {};

App.Backup = {
  esporta: function () {
    var d = App.Stato.dati;
    var pacchetto = {
      app: App.Config.nome, versione: App.Config.versione,
      esportato: new Date().toISOString(),
      impegni: d.impegni, serie: d.serie, impostazioni: d.impostazioni, note: d.note, attivita: d.attivita, clienti: d.clienti
    };
    var nome = 'gc-agenda_backup_' + App.Date.oggi() + '.json';
    App.Utils.scarica(nome, JSON.stringify(pacchetto, null, 1), 'application/json');
    App.Avvisi.toast('Backup scaricato: ' + nome, 'ok');
  },

  /** Legge un file scelto dall'utente. Risolve true se i dati sono stati sostituiti. */
  importa: function (file) {
    return new Promise(function (ok) {
      var r = new FileReader();
      r.onerror = function () { App.Avvisi.toast('Non riesco a leggere il file.', 'errore'); ok(false); };
      r.onload = function () {
        var p;
        try { p = JSON.parse(r.result); } catch (e) { p = null; }
        if (!p || p.app !== App.Config.nome || !Array.isArray(p.impegni) || !Array.isArray(p.serie) ||
            !p.impostazioni || !Array.isArray(p.impostazioni.anniScolastici)) {
          App.Avvisi.toast('Questo file non è un backup di ' + App.Config.nome + '.', 'errore', null, 6000);
          return ok(false);
        }
        var quando = p.esportato ? App.Date.italiana(p.esportato.slice(0, 10)) : 'data sconosciuta';
        App.Avvisi.conferma('Importare il backup?',
          'Backup del ' + quando + ': ' + p.impegni.length + ' impegni singoli e ' + p.serie.length +
          ' impegni ripetuti, ' + (p.attivita || []).length + ' attività di giornata, ' + Object.keys(p.note || {}).length + ' note. Tutti i dati attuali su questo dispositivo saranno sostituiti.',
          { si: 'Sostituisci i dati', classe: 'rosso', icona: '📂' })
          .then(function (si) {
            if (!si) return ok(false);
            var note = (p.note && typeof p.note === 'object' && !Array.isArray(p.note)) ? p.note : {};
            App.Stato.sostituisci({ impegni: p.impegni, serie: p.serie, impostazioni: p.impostazioni, note: note,
              attivita: Array.isArray(p.attivita) ? p.attivita : [], clienti: Array.isArray(p.clienti) ? p.clienti : [] }).then(function () {
              App.Avvisi.toast('Backup importato.', 'ok');
              ok(true);
            });
          });
      };
      r.readAsText(file);
    });
  }
};
