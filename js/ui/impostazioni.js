/* =====================================================================
 * ui/impostazioni.js
 * Cosa fa:   finestra ⚙️ Impostazioni: anni scolastici con le vacanze
 *            (servono agli impegni "solo nei periodi di scuola"), accesso a
 *            Modifica legenda, backup.
 * Dipende:   core/*, servizi/ricorrenze.js, dati/backup.js, ui/settimana.js,
 *            ui/modifica-legenda.js, ui/suoneria.js, ui/orario-scuola.js,
 *            dati/calendari.js, servizi/attivita.js, ui/clienti.js
 * Usato da:  ui/barra.js (pulsante ⚙️)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Impostazioni = {
  _anni: [],   // copia di lavoro, si salva solo con 💾 Salva

  _htmlAnni: function () {
    var U = App.Utils;
    if (!this._anni.length) return '<p class="vuoto">Nessun anno scolastico. Aggiungilo per far ripetere l\'orario solo nei periodi di scuola.</p>';
    return this._anni.map(function (a, i) {
      var vac = (a.vacanze || []).map(function (v, j) {
        return '<div class="riga-vacanza">' +
          '<input data-a="' + i + '" data-v="' + j + '" data-c="nome" value="' + U.esc(v.nome) + '" placeholder="Es. Natale">' +
          '<input type="date" data-a="' + i + '" data-v="' + j + '" data-c="dal" value="' + v.dal + '">' +
          '<input type="date" data-a="' + i + '" data-v="' + j + '" data-c="al" value="' + v.al + '">' +
          '<select data-a="' + i + '" data-v="' + j + '" data-c="scuola" title="Per quale scuola">' +
            '<option value="">Tutte le scuole</option>' + App.Config.riconoscimento.scuole.map(function (s) {
              return '<option value="' + s.id + '"' + (v.scuola === s.id ? ' selected' : '') + '>' + U.esc(s.nome) + '</option>';
            }).join('') + '</select>' +
          '<button class="btn-mini rosso" data-togli-vac="' + i + ':' + j + '" title="Togli">✕</button></div>';
      }).join('');
      return '<div class="card-anno">' +
        '<div class="riga-campi">' +
          '<label class="campo"><span>Anno</span><input data-a="' + i + '" data-c="nome" value="' + U.esc(a.nome) + '" placeholder="2026/27"></label>' +
          '<label class="campo"><span>Primo giorno</span><input type="date" data-a="' + i + '" data-c="inizio" value="' + a.inizio + '"></label>' +
          '<label class="campo"><span>Ultimo giorno</span><input type="date" data-a="' + i + '" data-c="fine" value="' + a.fine + '"></label>' +
        '</div>' +
        '<p class="sottotitolo">🏖️ Vacanze e giorni senza scuola <small>(nome, dal, al)</small></p>' + vac +
        '<div class="azioni-anno"><button class="btn-mini blu" data-agg-vac="' + i + '">＋ Vacanza</button>' +
        '<button class="btn-mini rosso" data-togli-anno="' + i + '">🗑️ Elimina anno</button></div></div>';
    }).join('');
  },

  _valida: function () {
    var D = App.Date, a = this._anni;
    for (var i = 0; i < a.length; i++) {
      var n = a[i].nome.trim() || ('n. ' + (i + 1));
      if (!D.valida(a[i].inizio) || !D.valida(a[i].fine) || a[i].fine <= a[i].inizio)
        return 'Anno ' + n + ': scrivi primo e ultimo giorno, con l\'ultimo dopo il primo.';
      for (var k = 0; k < i; k++)
        if (a[i].inizio <= a[k].fine && a[k].inizio <= a[i].fine) return 'Gli anni ' + a[k].nome + ' e ' + n + ' si sovrappongono.';
      var vac = a[i].vacanze || [];
      for (var j = 0; j < vac.length; j++) {
        var v = vac[j];
        if (!D.valida(v.dal) || !D.valida(v.al) || v.al < v.dal)
          return 'Anno ' + n + ', vacanza "' + (v.nome || j + 1) + '": scrivi le date "dal" e "al", con "al" uguale o dopo "dal".';
        if (v.dal < a[i].inizio || v.al > a[i].fine)
          return 'Anno ' + n + ', vacanza "' + (v.nome || j + 1) + '": deve stare tra il primo e l\'ultimo giorno dell\'anno scolastico.';
      }
    }
    return null;
  },

  apri: function () {
    var self = this;
    this._anni = App.Utils.copia(App.Stato.dati.impostazioni.anniScolastici);
    var iniziale = JSON.stringify(this._anni);
    var html =
      '<h3>🏫 Anni scolastici</h3><div id="imp-anni">' + this._htmlAnni() + '</div>' +
      '<div class="riga-pulsanti"><button class="btn btn-blu" id="imp-agg-anno">＋ Aggiungi anno scolastico</button>' +
      '<button class="btn btn-neutro" id="imp-orario">🏫 Orario scolastico</button></div>' +
      '<p class="sottotitolo">📅 Calendari pronti <small>(inizio e fine lezioni, chiusure della scuola e attività del piano annuale)</small></p>' +
      '<div class="riga-pulsanti">' + App.Calendari.map(function (c, i) {
        return '<button class="btn btn-blu" data-cal="' + i + '">📅 Carica calendario ' + App.Utils.esc(c.nome) + '</button>';
      }).join('') + '</div>' +
      '<h3>👥 Clienti personal</h3><p>Nomi proposti quando crei una lezione personal.</p>' +
      '<button class="btn btn-blu" id="imp-clienti">👥 Gestisci clienti</button>' +
      '<h3>🎨 Legenda</h3><p>Nomi e colori delle voci della legenda.</p>' +
      '<button class="btn btn-blu" id="imp-legenda">✏️ Modifica legenda</button>' +
      '<h3>🔔 Suoneria</h3><p>Suona solo con l\'app aperta e il dispositivo acceso. Prova il volume:</p>' +
      '<button class="btn btn-blu" id="imp-prova">▶️ Prova suoneria</button>' +
      '<h3>💾 Backup</h3><p>I dati stanno solo su questo dispositivo. Il backup li copia su un altro (telefono, tablet, PC) e li protegge.</p>' +
      '<div class="riga-pulsanti"><button class="btn btn-blu" id="imp-esporta">💾 Esporta backup</button>' +
      '<label class="btn btn-blu">📂 Importa backup<input type="file" id="imp-importa" accept=".json,application/json" hidden></label></div>' +
      '<h3>🔄 Versione</h3><p>Questa è la <b>v' + App.Config.versione + '</b>. Per scaricare l\'ultima versione pubblicata (i dati restano):</p>' +
      '<button class="btn btn-blu" id="imp-aggiorna">🔄 Aggiorna app</button>' +
      '<p class="piccolo">Archivio in uso: ' + App.Archivio.modo + '</p>';

    App.Avvisi.finestra({
      titolo: 'Impostazioni', icona: '⚙️', html: html, larga: true,
      pulsanti: [{ testo: 'Annulla', classe: 'neutro', valore: 'annulla' }, { testo: '💾 Salva', classe: 'verde', valore: 'salva' }],
      puoChiudere: function () {
        if (JSON.stringify(self._anni) === iniziale) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'Le modifiche agli anni scolastici andranno perse.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna alle impostazioni', icona: '⚠️' });
      },
      prima: function (valore) {
        if (valore !== 'salva') return true;
        var err = self._valida();
        if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return false; }
        self._anni.forEach(function (a) { a.nome = a.nome.trim() || a.inizio.slice(0, 4); });
        App.Stato.dati.impostazioni.anniScolastici = self._anni;
        App.Stato.salva();
        App.UI.Settimana.disegna();
        App.Avvisi.toast('Impostazioni salvate.', 'ok');
        return true;
      },
      aperta: function (f, chiudi) { self._collega(f, chiudi); }
    });
  },

  _collega: function (f, chiudi) {
    var self = this, box = f.querySelector('#imp-anni');
    var ridisegna = function () { box.innerHTML = self._htmlAnni(); };
    box.addEventListener('input', function (e) {
      var t = e.target, a = self._anni[+t.dataset.a];
      if (!a || !t.dataset.c) return;
      if (t.dataset.v !== undefined) a.vacanze[+t.dataset.v][t.dataset.c] = t.value;
      else a[t.dataset.c] = t.value;
    });
    box.addEventListener('click', function (e) {
      var t = e.target;
      if (t.dataset.aggVac !== undefined) {
        self._anni[+t.dataset.aggVac].vacanze.push({ nome: '', dal: '', al: '' }); ridisegna();
      } else if (t.dataset.togliVac) {
        var p = t.dataset.togliVac.split(':');
        self._anni[+p[0]].vacanze.splice(+p[1], 1); ridisegna();
      } else if (t.dataset.togliAnno !== undefined) {
        App.Avvisi.conferma('Eliminare l\'anno scolastico?',
          'Gli impegni ripetuti "solo nei periodi di scuola" non compariranno più nei giorni di questo anno. Gli altri impegni non cambiano.',
          { si: '🗑️ Elimina anno', classe: 'rosso', icona: '⚠️' }).then(function (si) {
          if (si) { self._anni.splice(+t.dataset.togliAnno, 1); ridisegna(); }
        });
      }
    });
    f.querySelectorAll('[data-cal]').forEach(function (b) {
      b.onclick = function () { self._caricaCalendario(App.Calendari[+b.dataset.cal], chiudi); };
    });
    f.querySelector('#imp-agg-anno').onclick = function () {
      var y = new Date().getFullYear(), m = new Date().getMonth();
      if (m < 7) y--;   // prima di agosto: anno scolastico iniziato l'anno prima
      var ultimo = self._anni[self._anni.length - 1];
      if (ultimo && ultimo.inizio) y = +ultimo.inizio.slice(0, 4) + 1;
      self._anni.push({ id: App.Utils.id(), nome: y + '/' + String(y + 1).slice(2), inizio: '', fine: '', vacanze: [] });
      ridisegna();
    };
    f.querySelector('#imp-orario').onclick = function () {
      if (JSON.stringify(self._anni) !== JSON.stringify(App.Stato.dati.impostazioni.anniScolastici)) {
        App.Avvisi.toast('Prima salva gli anni scolastici (💾 Salva), poi apri l\'orario.', 'errore', null, 6000);
        return;
      }
      chiudi(null);
      App.UI.OrarioScuola.apri();
    };
    f.querySelector('#imp-aggiorna').onclick = function () { chiudi(null); App.Installa.aggiorna(); };
    f.querySelector('#imp-prova').onclick = function () { App.UI.Suoneria.prova(); };
    f.querySelector('#imp-clienti').onclick = function () { App.UI.Clienti.apri(); };
    f.querySelector('#imp-legenda').onclick = function () { App.UI.ModificaLegenda.apri(); };
    f.querySelector('#imp-esporta').onclick = function () { App.Backup.esporta(); };
    f.querySelector('#imp-importa').onchange = function (e) {
      var file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      App.Backup.importa(file).then(function (fatto) {
        if (fatto) { chiudi(null); App.UI.Settimana.disegna(); }
      });
    };
  },

  /** Carica un calendario pronto (dati/calendari.js), con conferma e ↩️ Annulla. */
  _caricaCalendario: function (cal, chiudi) {
    var self = this;
    if (JSON.stringify(this._anni) !== JSON.stringify(App.Stato.dati.impostazioni.anniScolastici)) {
      App.Avvisi.toast('Prima salva le modifiche agli anni scolastici (💾 Salva), poi carica il calendario.', 'errore', null, 6000);
      return;
    }
    App.Avvisi.conferma('Caricare il calendario ' + cal.nome + '?',
      'Lezioni dal ' + App.Date.italiana(cal.anno.inizio) + ' al ' + App.Date.italiana(cal.anno.fine) + ', ' + cal.chiusure.length +
      ' periodi di chiusura (valgono solo per le lezioni di questa scuola) e le attività del piano annuale come attività di tutta la giornata. ' +
      'Se l\'avevi già caricato, viene sostituito: niente doppioni.', { si: '📅 Carica', icona: '📅' })
      .then(function (si) {
        if (!si) return;
        var snap = App.Stato.istantanea();
        var r = App.Attivita.caricaCalendario(cal);
        App.Stato.salva();
        App.UI.Settimana.disegna();
        chiudi(null);
        self.apri();
        App.Avvisi.toast('Calendario ' + cal.nome + ' caricato: ' + r.chiusure + ' chiusure e ' + r.attivita + ' giorni di attività.', 'ok',
          { testo: '↩️ Annulla', fn: function () { App.Stato.ripristina(snap); App.UI.Settimana.disegna(); App.Avvisi.toast('Caricamento annullato.', 'info'); } }, 9000);
      });
  }
};
