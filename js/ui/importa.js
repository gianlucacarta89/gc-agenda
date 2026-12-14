/* =====================================================================
 * ui/importa.js
 * Cosa fa:   finestra "📥 Importa": si carica un file (PDF, Word, foto,
 *            .ics, .txt) o si incolla un testo; l'app propone gli
 *            appuntamenti trovati, si correggono e si aggiungono solo
 *            quelli spuntati. Accesso all'orario scolastico.
 * Dipende:   config.js, core/*, servizi/riconoscimento.js, servizi/ics.js,
 *            servizi/impegni.js, servizi/categorie.js, servizi/attivita.js,
 *            dati/leggi-file.js,
 *            servizi/orario-lettura.js, ui/settimana.js, ui/orario-scuola.js
 * Usato da:  ui/barra.js (pulsante 📥 Importa)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Importa = {
  _proposte: [],

  _opzioniCategorie: function (scelta) {
    var U = App.Utils;
    return App.Categorie.perGruppo().map(function (g) {
      return '<optgroup label="' + U.esc(g.gruppo) + '">' + g.voci.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === scelta ? ' selected' : '') + '>' + U.esc(c.gruppo.replace(/^Scuola /, '') + ' · ' + c.nome) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  },

  _righe: function () {
    var U = App.Utils, self = this;
    if (!this._proposte.length) return '';
    return '<p class="sottotitolo">Trovati ' + this._proposte.length + ' appuntamenti. Controlla, correggi e togli la spunta a quelli da non aggiungere.</p>' +
      this._proposte.map(function (p, i) {
        var cat = App.Categorie.trova(p.categoria) || { colore: '#d1d5db' };
        return '<div class="imp-riga' + (p.giaPresente ? ' gia' : '') + '" data-i="' + i + '" style="--c:' + cat.colore + '">' +
          '<label class="imp-spunta"><input type="checkbox" data-c="si"' + (p.si ? ' checked' : '') + '></label>' +
          '<div class="imp-campi">' +
            '<input type="date" data-c="data" value="' + p.data + '">' +
            (p.giornata ? '<span class="imp-giornata">📌 tutto il giorno</span>' :
              '<input type="time" data-c="inizio" value="' + p.inizio + '">' +
              '<input type="time" data-c="fine" value="' + p.fine + '">') +
            '<input data-c="titolo" class="imp-titolo" value="' + U.esc(p.titolo) + '">' +
            '<select data-c="categoria">' + self._opzioniCategorie(p.categoria) + '</select>' +
          '</div>' +
          '<div class="imp-info">' + (p.ripeti ? '🔁 ogni settimana' + (p.finoAl ? ' fino al ' + App.Date.italiana(p.finoAl) : '') + ' ' : '') +
            (p.giaPresente ? '⚠️ già in agenda' : '') + '<span class="imp-errore"></span></div>' +
        '</div>';
      }).join('');
  },

  apri: function () {
    var self = this, R = App.Config.riconoscimento, U = App.Utils;
    this._proposte = [];
    this._stato = 'vuoto';   // 'vuoto' | 'in corso' | 'fatto'
    var scuole = '<option value="">riconosci dal testo</option>' + R.scuole.map(function (s) {
      return '<option value="' + s.id + '">' + U.esc(s.nome) + '</option>';
    }).join('');
    var html =
      '<div class="riga-pulsanti"><button class="btn btn-neutro" id="imp-orario">🏫 Orario scolastico settimanale →</button></div>' +
      '<h3>📄 Appuntamenti da file o testo</h3>' +
      '<label class="btn btn-blu scegli-file">📄 Scegli file (PDF, Word, foto, .ics)<input type="file" id="imp-file" accept="' + App.LeggiFile.ACCETTATI + '" hidden></label>' +
      '<p class="piccolo" id="imp-nome-file"></p>' +
      '<label class="campo"><span>Oppure incolla il testo (email, circolare, messaggio)</span><textarea id="imp-testo" rows="4" placeholder="Es. Consigli di classe 15/12/2026: 3G ore 15:00-15:45…"></textarea></label>' +
      '<div class="riga-campi">' +
        '<label class="campo"><span>🔗 Link da allegare <small>(facoltativo)</small></span><input id="imp-link" inputmode="url" placeholder="https://…"></label>' +
        '<label class="campo"><span>Scuola per riunioni e consigli</span><select id="imp-scuola">' + scuole + '</select></label>' +
      '</div>' +
      '<button class="btn btn-blu" id="imp-cerca">🔍 Cerca appuntamenti</button>' +
      '<p class="imp-stato" id="imp-stato"></p>' +
      '<div id="imp-risultati"></div>' +
      '<details class="imp-letto" hidden><summary>Testo letto</summary><pre id="imp-pre"></pre></details>';

    App.Avvisi.finestra({
      titolo: 'Importa', icona: '📥', html: html, larga: true,
      pulsanti: [{ testo: 'Annulla', classe: 'neutro', valore: 'annulla' }, { testo: '💾 Aggiungi in agenda', classe: 'verde', valore: 'aggiungi' }],
      puoChiudere: function (f) {
        if (!self._proposte.some(function (p) { return p.si; })) return true;
        return App.Avvisi.conferma('Chiudere senza aggiungere?', 'Gli appuntamenti trovati non saranno aggiunti in agenda.',
          { si: 'Chiudi', classe: 'rosso', no: 'Torna indietro', icona: '⚠️' });
      },
      prima: function (valore, f) { return valore === 'aggiungi' ? self._aggiungi(f) : true; },
      aperta: function (f, chiudi) { self._collega(f, chiudi); }
    });
  },

  _collega: function (f, chiudi) {
    var self = this, $ = function (s) { return f.querySelector(s); };
    var file = null;
    var stato = function (t, errore) { $('#imp-stato').textContent = t; $('#imp-stato').classList.toggle('errore', !!errore); };
    $('#imp-orario').onclick = function () {
      Promise.resolve(self._proposte.some(function (p) { return p.si; }) ? App.Avvisi.conferma('Passare all\'orario?',
        'Gli appuntamenti trovati qui non sono ancora stati aggiunti.', { si: 'Vai all\'orario', icona: '🏫' }) : true)
        .then(function (si) { if (si) { self._proposte = []; chiudi(null); App.UI.OrarioScuola.apri(); } });
    };
    $('#imp-file').onchange = function (e) {
      file = e.target.files[0] || null;
      $('#imp-nome-file').textContent = file ? '📎 ' + file.name : '';
      if (file) $('#imp-cerca').onclick();   // scelto il file, la lettura parte da sola
    };
    $('#imp-risultati').addEventListener('input', function (e) { self._aggiornaDa(e.target); });
    $('#imp-risultati').addEventListener('change', function (e) { self._aggiornaDa(e.target); });

    $('#imp-cerca').onclick = function () {
      var testoIncollato = $('#imp-testo').value.trim();
      if (!file && !testoIncollato) { stato('Scegli un file o incolla un testo.', true); return; }
      $('#imp-cerca').disabled = true;
      self._stato = 'in corso';
      stato(file ? 'Leggo il file…' : 'Cerco gli appuntamenti…');
      var lettura = file ? App.LeggiFile.leggi(file, stato) : Promise.resolve({ tipo: 'testo', testo: '' });
      lettura.then(function (r) {
        var link = App.Utils.link($('#imp-link').value);
        var scuolaId = $('#imp-scuola').value;
        var scuola = App.Config.riconoscimento.scuole.filter(function (s) { return s.id === scuolaId; })[0] || null;
        var proposte = [], testo = r.testo, extra = '';
        if (r.tipo === 'ics') {
          var ics = App.Ics.leggi(r.testo);
          proposte = ics.proposte.map(function (p) {
            p.categoria = App.Riconoscimento.categoriaDi(p.titolo + ' ' + p.note, scuola);
            p.giaPresente = App.Riconoscimento.giaPresente(p);
            return p;
          });
          if (ics.saltati) extra = ' (' + ics.saltati + ' di tutto il giorno, senza orario, saltati)';
          testo = '';
        }
        testo = [testo, testoIncollato].filter(function (x) { return x; }).join('\n');
        if (testo) proposte = proposte.concat(App.Riconoscimento.trova(testo, { scuola: scuola }));
        // spuntate: le nuove; le attività senza orario solo se se ne capisce il tipo (CdC, collegio…)
        proposte.forEach(function (p) { p.si = !p.giaPresente && (!p.giornata || p.riconosciuta); if (link) p.link = link; });
        self._proposte = proposte;
        $('#imp-risultati').innerHTML = self._righe();
        $('.imp-letto').hidden = !testo;
        $('#imp-pre').textContent = testo;
        stato(proposte.length ? '' : 'Non ho trovato appuntamenti con giorno e ora' + extra + '. Controlla il "Testo letto" qui sotto: puoi copiarne una parte, correggerla e incollarla.', !proposte.length);
        if (proposte.length && extra) stato('Nota' + extra + '.');
        if (!proposte.length) return self._forseOrario(f, file, testo, chiudi, stato);
      }).catch(function (e) {
        stato(e && e.message && !/^libreria$/.test(e.message) ? e.message : 'Non riesco a leggere questo file.', true);
      }).then(function () { $('#imp-cerca').disabled = false; self._stato = 'fatto'; });
    };
  },

  /**
   * Nessun appuntamento trovato: forse è un orario settimanale (giorni e
   * classi, senza date). Per foto e PDF riprova leggendolo come tabella.
   */
  _forseOrario: function (f, file, testo, chiudi, stato) {
    var proponi = function () {
      stato('Questo sembra un orario scolastico settimanale: non ha date, quindi va inserito in 🏫 Orario scolastico, dove le lezioni si ripetono ogni settimana.');
      f.querySelector('#imp-risultati').innerHTML = '<button class="btn btn-verde" id="imp-apri-orario">🏫 Apri come orario scolastico</button>';
      f.querySelector('#imp-apri-orario').onclick = function () { chiudi(null); App.UI.OrarioScuola.apri(file ? { file: file } : { testo: testo }); };
    };
    if (App.OrarioLettura.sembraOrario(testo)) return proponi();
    if (!file || !/\.(jpe?g|png|webp|pdf)$/i.test(file.name || '')) return;
    var messaggio = f.querySelector('#imp-stato').textContent;
    stato('Controllo se è una tabella (es. un orario)…');
    return App.LeggiFile.leggi(file, function () {}, { tabella: true }).then(function (r) {
      if (App.OrarioLettura.sembraOrario(r.testo)) proponi();
      else stato(messaggio, true);
    }).catch(function () { stato(messaggio, true); });
  },

  /** Aggiorna la proposta quando si modifica un campo della sua riga. */
  _aggiornaDa: function (el) {
    var riga = el.closest('.imp-riga');
    if (!riga || !el.dataset.c) return;
    var p = this._proposte[+riga.dataset.i];
    if (el.dataset.c === 'si') p.si = el.checked;
    else p[el.dataset.c] = el.value;
    if (el.dataset.c === 'categoria') riga.style.setProperty('--c', (App.Categorie.trova(el.value) || {}).colore || '#d1d5db');
  },

  _aggiungi: function (f) {
    var self = this, I = App.Impegni, scelte = this._proposte.filter(function (p) { return p.si; });
    if (this._stato === 'in corso') { App.Avvisi.toast('Sto ancora leggendo: aspetta che compaiano gli appuntamenti trovati.', 'info'); return false; }
    if (!this._proposte.length) {
      App.Avvisi.toast(this._stato === 'vuoto'
        ? 'Scegli un file o incolla un testo: l\'app lo legge e ti mostra gli appuntamenti trovati, poi li aggiungi.'
        : 'Non ci sono appuntamenti trovati da aggiungere.', 'errore', null, 6000);
      return false;
    }
    if (!scelte.length) { App.Avvisi.toast('Hai tolto la spunta a tutti: spunta quelli da aggiungere.', 'errore'); return false; }
    var errori = 0;
    f.querySelectorAll('.imp-riga').forEach(function (r) {
      var p = self._proposte[+r.dataset.i];
      var err = p.si ? (p.giornata ? App.Attivita.valida(self._valori(p)) : I.valida(self._valori(p))) : null;
      r.classList.toggle('sbagliata', !!err);
      r.querySelector('.imp-errore').textContent = err ? ' ⚠️ ' + err : '';
      if (err) errori++;
    });
    if (errori) { App.Avvisi.toast('Correggi le righe segnate in rosso (o togli la spunta).', 'errore', null, 6000); return false; }
    var snap = App.Stato.istantanea();
    scelte.forEach(function (p) { if (p.giornata) App.Attivita.crea(self._valori(p)); else I.crea(self._valori(p)); });
    App.Stato.salva();
    var prima = scelte.map(function (p) { return p.data; }).sort()[0];
    App.UI.Settimana.vai(prima);
    App.Avvisi.toast('Aggiunti ' + scelte.length + ' impegni.', 'ok', { testo: '↩️ Annulla', fn: function () {
      App.Stato.ripristina(snap); App.UI.Settimana.disegna(); App.Avvisi.toast('Importazione annullata.', 'info');
    } });
    this._proposte = [];
    return true;
  },

  _valori: function (p) {
    return { titolo: p.titolo, categoria: p.categoria, data: p.data, inizio: p.inizio, fine: p.fine,
             note: p.note || '', link: p.link || '', ripeti: !!p.ripeti, finoAl: p.finoAl || '', soloScuola: false, avviso: null };
  }
};
