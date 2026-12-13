/* =====================================================================
 * ui/orario-scuola.js
 * Cosa fa:   finestra "🏫 Orario scolastico": griglia ore × giorni per una
 *            scuola, da scrivere a mano o da riempire leggendo una foto,
 *            un PDF o un Word; si salva come lezioni ripetute ogni
 *            settimana solo nei periodi di scuola. Riaperta, mostra
 *            l'orario già in agenda, così si può cambiare da una data.
 * Dipende:   config.js, core/*, servizi/orario.js, servizi/categorie.js,
 *            servizi/ricorrenze.js, servizi/orario-lettura.js, dati/leggi-file.js,
 *            ui/settimana.js
 * Usato da:  ui/importa.js, ui/impostazioni.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.OrarioScuola = {
  _s: null,   // { categoria, fasce, celle, dal, al }

  _scuole: function () {
    var l = App.Categorie.elenco().filter(function (c) { return c.lezione; });
    return l.length ? l : App.Categorie.elenco();
  },

  _carica: function (categoria, dal, al) {
    var fasce = App.Orario.fasce(categoria);
    this._s = { categoria: categoria, fasce: fasce, celle: App.Orario.daAgenda(categoria, dal, fasce), dal: dal, al: al };
  },

  _griglia: function () {
    var U = App.Utils, D = App.Date, s = this._s, nG = App.Config.giorniScuola;
    var testa = '<tr><th>Ora</th>' + D.GIORNI_BREVI.slice(0, nG).map(function (g) { return '<th>' + g + '</th>'; }).join('') + '<th></th></tr>';
    var righe = s.fasce.map(function (f, i) {
      var celle = '';
      for (var g = 1; g <= nG; g++)
        celle += '<td><input class="os-cella" data-g="' + g + '" data-f="' + i + '" value="' + U.esc((s.celle[g] || {})[i] || '') + '" maxlength="30"></td>';
      return '<tr><td class="os-ora"><b>' + (i + 1) + 'ª</b>' +
        '<input type="time" data-fi="' + i + '" data-c="inizio" value="' + f.inizio + '">' +
        '<input type="time" data-fi="' + i + '" data-c="fine" value="' + f.fine + '"></td>' + celle +
        '<td><button class="btn-mini rosso" data-togli="' + i + '" title="Togli quest\'ora">✕</button></td></tr>';
    }).join('');
    var esistenti = App.Orario.serieDa(s.categoria, s.dal).length;
    return '<div class="os-tabella"><table>' + testa + righe + '</table></div>' +
      '<button class="btn-mini blu" id="os-agg-ora">＋ Aggiungi un\'ora</button>' +
      (esistenti ? '<label class="spunta os-sostituisci"><input type="checkbox" id="os-sost" checked> Sostituisci l\'orario di questa scuola già in agenda a partire dal ' +
        D.italiana(s.dal) + ' (' + esistenti + ' lezioni ripetute; le settimane prima restano com\'erano)</label>' : '');
  },

  /** opz.file: file da leggere subito (es. passato da 📥 Importa). */
  apri: function (opz) {
    var self = this, D = App.Date, U = App.Utils;
    var oggi = D.oggi(), anno = App.Ricorrenze.annoDi(oggi);
    var anni = App.Stato.dati.impostazioni.anniScolastici;
    if (!anno) anno = anni.filter(function (a) { return a.inizio > oggi; })[0] || null;
    if (!anno) {
      App.Avvisi.toast('Prima aggiungi l\'anno scolastico in ⚙️ Impostazioni: serve per far ripetere l\'orario solo nei periodi di scuola.', 'errore', null, 7000);
      return;
    }
    var dal = oggi < anno.inizio ? anno.inizio : D.lunedi(oggi);
    var scuole = this._scuole();
    this._carica(scuole[0].id, dal, anno.fine);
    var iniziale = JSON.stringify(this._s);
    var html =
      '<div class="riga-campi">' +
        '<label class="campo"><span>Scuola</span><select id="os-scuola">' + scuole.map(function (c) {
          return '<option value="' + c.id + '">' + U.esc(c.gruppo + ' · ' + c.nome) + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Valido dal</span><input type="date" id="os-dal" value="' + dal + '"></label>' +
        '<label class="campo"><span>al</span><input type="date" id="os-al" value="' + anno.fine + '"></label>' +
      '</div>' +
      '<p class="piccolo">Scrivi in ogni casella la classe (es. 3G). Le ore consecutive con la stessa classe diventano un unico impegno. ' +
      'Le lezioni si ripetono ogni settimana e saltano vacanze e giorni rossi.</p>' +
      '<label class="btn btn-blu scegli-file">📄 Riempi da foto, PDF o Word<input type="file" id="os-file" accept="' + App.LeggiFile.ACCETTATI + '" hidden></label>' +
      '<p class="imp-stato" id="os-stato"></p>' +
      '<div id="os-griglia">' + this._griglia() + '</div>';

    App.Avvisi.finestra({
      titolo: 'Orario scolastico', icona: '🏫', html: html, larga: true,
      pulsanti: [{ testo: 'Annulla', classe: 'neutro', valore: 'annulla' }, { testo: '💾 Salva orario', classe: 'verde', valore: 'salva' }],
      puoChiudere: function () {
        if (JSON.stringify(self._s) === iniziale) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'L\'orario scritto andrà perso.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna all\'orario', icona: '⚠️' });
      },
      prima: function (valore, f) { return valore === 'salva' ? self._salva(f) : true; },
      aperta: function (f) {
        self._collega(f);
        iniziale = JSON.stringify(self._s);
        if (opz && opz.file) self._leggiFile(f, opz.file);
        else if (opz && opz.testo) self._riempi(f, App.OrarioLettura.daTesto(opz.testo, self._s.fasce));
      }
    });
  },

  _collega: function (f) {
    var self = this, $ = function (q) { return f.querySelector(q); };
    var ridisegna = function () { $('#os-griglia').innerHTML = self._griglia(); };
    var stato = function (t, err) { $('#os-stato').textContent = t; $('#os-stato').classList.toggle('errore', !!err); };
    var ricarica = function () {
      self._carica($('#os-scuola').value, $('#os-dal').value || self._s.dal, $('#os-al').value || self._s.al);
      ridisegna();
    };
    $('#os-scuola').onchange = ricarica;
    $('#os-dal').onchange = ricarica;
    $('#os-al').onchange = function () { self._s.al = $('#os-al').value; };

    $('#os-griglia').addEventListener('input', function (e) {
      var t = e.target, s = self._s;
      if (t.dataset.g) { s.celle[t.dataset.g] = s.celle[t.dataset.g] || {}; s.celle[t.dataset.g][t.dataset.f] = t.value; }
      else if (t.dataset.fi) s.fasce[+t.dataset.fi][t.dataset.c] = t.value;
    });
    $('#os-griglia').addEventListener('click', function (e) {
      var t = e.target, s = self._s;
      if (t.id === 'os-agg-ora') {
        var ult = s.fasce[s.fasce.length - 1], D = App.Date;
        var a = ult ? D.minuti(ult.fine) : 8 * 60;
        s.fasce.push({ inizio: D.hhmm(Math.min(a, App.Config.oraFine * 60 - 60)), fine: D.hhmm(Math.min(a + 60, App.Config.oraFine * 60)) });
        ridisegna();
      } else if (t.dataset.togli !== undefined) {
        var i = +t.dataset.togli;
        s.fasce.splice(i, 1);
        Object.keys(s.celle).forEach(function (g) {        // le ore successive salgono di una riga
          var nuova = {};
          Object.keys(s.celle[g]).forEach(function (k) { k = +k; if (k < i) nuova[k] = s.celle[g][k]; else if (k > i) nuova[k - 1] = s.celle[g][k]; });
          s.celle[g] = nuova;
        });
        ridisegna();
      }
    });

    $('#os-file').onchange = function (e) {
      var file = e.target.files[0];
      e.target.value = '';
      if (file) self._leggiFile(f, file);
    };
  },

  /** Legge un file e riempie la griglia (classi messe sotto il giorno giusto). */
  _leggiFile: function (f, file) {
    var self = this;
    var stato = function (t, err) { var el = f.querySelector('#os-stato'); el.textContent = t; el.classList.toggle('errore', !!err); };
    stato('Leggo il file…');
    App.LeggiFile.leggi(file, stato, { tabella: true }).then(function (r) {
      self._riempi(f, App.OrarioLettura.leggi(r, self._s.fasce));
    }).catch(function (err) {
      stato(err && err.message && err.message !== 'libreria' ? err.message : 'Non riesco a leggere questo file.', true);
    });
  },

  _riempi: function (f, esito) {
    var self = this;
    var stato = function (t, err) { var el = f.querySelector('#os-stato'); el.textContent = t; el.classList.toggle('errore', !!err); };
    (function () {
      if (!esito.trovate) {
        stato('Non ho riconosciuto l\'orario in questo file: scrivilo a mano nella griglia.', true);
        return;
      }
      self._s.celle = esito.celle;
      f.querySelector('#os-griglia').innerHTML = self._griglia();
      stato('Ho riempito ' + esito.trovate + ' caselle: controllale bene, dalle foto la lettura può sbagliare. Se la tua scuola ha orari diversi, correggi anche le ore.');
    })();
  },

  _salva: function (f) {
    var s = this._s, O = App.Orario;
    s.dal = f.querySelector('#os-dal').value;
    s.al = f.querySelector('#os-al').value;
    var err = O.valida(s.fasce, s.dal, s.al);
    if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return false; }
    var piene = Object.keys(s.celle).some(function (g) {
      return Object.keys(s.celle[g]).some(function (k) { return String(s.celle[g][k] || '').trim() && +k < s.fasce.length; });
    });
    var sost = f.querySelector('#os-sost');
    if (!piene && !(sost && sost.checked)) { App.Avvisi.toast('La griglia è vuota: scrivi almeno una classe.', 'errore'); return false; }
    var snap = App.Stato.istantanea();
    var n = O.salva(s.categoria, s.fasce, s.celle, s.dal, s.al, !!(sost && sost.checked));
    App.Stato.salva();
    App.UI.Settimana.vai(s.dal);
    App.Avvisi.toast('Orario salvato: ' + n + ' lezioni ripetute ogni settimana.', 'ok', { testo: '↩️ Annulla', fn: function () {
      App.Stato.ripristina(snap); App.UI.Settimana.disegna(); App.Avvisi.toast('Orario annullato.', 'info');
    } });
    return true;
  }
};
