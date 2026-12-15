/* =====================================================================
 * ui/scheda-personal.js
 * Cosa fa:   nella scheda del NUOVO impegno, quando il tipo è "Lezioni
 *            personal": elenco dei clienti. Si spuntano uno o più nomi; per
 *            ogni cliente si scrivono uno o più appuntamenti (giorno, orario,
 *            🔁 settimanale) con "＋ Altro appuntamento". La lezione dura
 *            un'ora: si sceglie solo l'inizio. Anche alla stessa
 *            ora di altri clienti. Ogni appuntamento diventa un impegno con
 *            il nome del cliente. Si può aggiungere un cliente nuovo al volo.
 * Dipende:   config.js, core/*, servizi/clienti.js, servizi/impegni.js
 * Usato da:  ui/scheda-impegno.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.SchedaPersonal = {
  _base: null,    // giorno e orario proposti (quelli toccati in agenda)

  html: function (v) {
    this._base = { data: v.data, inizio: v.inizio, fine: v.fine, ripeti: false };
    return '<div class="campo"><span>Clienti <small>(spunta chi viene; con "＋ Altro appuntamento" aggiungi altri giorni allo stesso cliente)</small></span>' +
      '<div id="pers-elenco">' + this._righe({}) + '</div></div>' +
      '<div class="pers-nuovo"><input id="pers-nome" maxlength="60" placeholder="Nuovo cliente (nome e cognome)">' +
      '<button type="button" class="btn btn-blu" id="pers-aggiungi">＋ Aggiungi</button></div>';
  },

  /** Fine della lezione: un'ora dopo l'inizio (durataPersonal in config.js). */
  _fine: function (inizio) {
    var a = App.Date.minuti(inizio);
    return isNaN(a) ? '--:--' : App.Date.hhmm(a + App.Config.durataPersonal);
  },

  _nuovoAppuntamento: function (da) {
    var b = da || this._base;
    return { data: b.data, inizio: b.inizio, fine: b.fine, ripeti: false };
  },

  /** stato: { idCliente: { si, app: [{ data, inizio, fine, ripeti }] } } per mantenere ciò che è già scritto. */
  _righe: function (stato) {
    var self = this, U = App.Utils, C = App.Config, D = App.Date;
    var min = D.hhmm(C.oraInizio * 60), max = D.hhmm(C.oraFine * 60);
    var lista = App.Clienti.elenco();
    if (!lista.length) return '<p class="vuoto">Nessun cliente ancora: aggiungilo qui sotto. Resterà nell\'elenco per le prossime volte.</p>';
    return lista.map(function (c) {
      var s = stato[c.id] || { si: false, app: [self._nuovoAppuntamento()] };
      var dis = s.si ? '' : ' disabled';
      var righe = s.app.map(function (a, k) {
        return '<div class="pers-app" data-k="' + k + '">' +
          '<input type="date" data-c="data" value="' + a.data + '"' + dis + '>' +
          '<input type="time" data-c="inizio" step="' + (App.Config.passoPersonal * 60) + '" min="' + min + '" max="' + max + '" value="' + a.inizio + '"' + dis + '>' +
          '<span class="pers-fine">→ ' + self._fine(a.inizio) + '</span>' +
          '<label class="spunta piccola" title="Ripeti ogni settimana"><input type="checkbox" data-c="ripeti"' + (a.ripeti ? ' checked' : '') + dis + '> 🔁 ogni sett.</label>' +
          (s.app.length > 1 ? '<button type="button" class="btn-mini rosso" data-togli-app="' + k + '" title="Togli questo appuntamento"' + dis + '>✕</button>' : '<span></span>') +
          '</div>';
      }).join('');
      return '<div class="pers-riga' + (s.si ? ' scelta' : '') + '" data-id="' + c.id + '">' +
        '<div class="pers-testa"><label class="spunta pers-nome"><input type="checkbox" data-c="si"' + (s.si ? ' checked' : '') + '> ' + U.esc(c.nome) + '</label>' +
        (s.si ? '<button type="button" class="btn-mini blu" data-agg-app>＋ Altro appuntamento</button>' : '') + '</div>' +
        righe + '</div>';
    }).join('');
  },

  /** Stato attuale di tutte le righe. */
  _stato: function (f) {
    var self = this, out = {};
    f.querySelectorAll('.pers-riga').forEach(function (r) {
      var app = [];
      r.querySelectorAll('.pers-app').forEach(function (a) {
        var q = function (c) { return a.querySelector('[data-c="' + c + '"]'); };
        app.push({ data: q('data').value, inizio: q('inizio').value, fine: self._fine(q('inizio').value), ripeti: q('ripeti').checked });
      });
      out[r.dataset.id] = { si: r.querySelector('[data-c="si"]').checked, app: app };
    });
    return out;
  },

  collega: function (f) {
    var self = this, D = App.Date, box = f.querySelector('#pers-elenco');
    var ridisegna = function (stato) { box.innerHTML = self._righe(stato); };

    box.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.c === 'si') return ridisegna(self._stato(f));   // attiva/disattiva i campi
      if (t.dataset.c === 'inizio')                                  // la lezione dura sempre un'ora
        t.closest('.pers-app').querySelector('.pers-fine').textContent = '→ ' + self._fine(t.value);
    });

    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var r = b.closest('.pers-riga'), stato = self._stato(f), s = stato[r.dataset.id];
      if (b.hasAttribute('data-agg-app')) {
        // il nuovo appuntamento parte dall'ultimo: stesso orario, una settimana dopo
        var ult = s.app[s.app.length - 1], nuovo = self._nuovoAppuntamento(ult);
        if (D.valida(ult.data)) nuovo.data = D.aggiungiGiorni(ult.data, 7);
        s.app.push(nuovo);
        ridisegna(stato);
      } else if (b.dataset.togliApp !== undefined) {
        s.app.splice(+b.dataset.togliApp, 1);
        ridisegna(stato);
      }
    });

    var aggiungi = function () {
      var campo = f.querySelector('#pers-nome');
      var c = App.Clienti.aggiungi(campo.value);
      if (!c) { App.Avvisi.toast('Scrivi il nome del cliente.', 'errore'); return; }
      App.Stato.salva();
      var stato = self._stato(f);
      stato[c.id] = { si: true, app: (stato[c.id] && stato[c.id].app) || [self._nuovoAppuntamento()] };
      ridisegna(stato);
      campo.value = '';
      App.Avvisi.toast(c.nome + ' aggiunto all\'elenco dei clienti.', 'ok');
    };
    f.querySelector('#pers-aggiungi').onclick = aggiungi;
    f.querySelector('#pers-nome').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } });
  },

  /** Appuntamenti dei clienti spuntati: [{ id, nome, data, inizio, fine, ripeti }] */
  leggi: function (f) {
    var stato = this._stato(f), out = [];
    Object.keys(stato).forEach(function (id) {
      var s = stato[id], c = App.Clienti.trova(id);
      if (s.si && c) s.app.forEach(function (a) {
        out.push({ id: id, nome: c.nome, data: a.data, inizio: a.inizio, fine: a.fine, ripeti: a.ripeti });
      });
    });
    return out;
  },

  /** Valori per un impegno; "comune" porta tipo, note, link e suoneria della scheda. */
  valori: function (r, comune) {
    return { titolo: r.nome, categoria: comune.categoria, data: r.data, inizio: r.inizio, fine: this._fine(r.inizio),
             note: comune.note, link: comune.link, ripeti: r.ripeti, finoAl: '', soloScuola: false, avviso: comune.avviso };
  },

  /** Controlla tutti gli appuntamenti. Restituisce l'errore o null. */
  valida: function (righe, comune) {
    if (!righe.length) return 'Spunta almeno un cliente (o aggiungilo con ＋ Aggiungi).';
    var C = App.Config, D = App.Date, ultima = D.hhmm(C.oraFine * 60 - C.durataPersonal);
    for (var i = 0; i < righe.length; i++) {
      var ini = D.minuti(righe[i].inizio);
      var err = (!isNaN(ini) && ini + C.durataPersonal > C.oraFine * 60)
        ? 'la lezione dura un\'ora: può iniziare al massimo alle ' + ultima + '.'
        : App.Impegni.valida(this.valori(righe[i], comune));
      if (err) return righe[i].nome + (App.Date.valida(righe[i].data) ? ' (' + App.Date.breve(righe[i].data) + ')' : '') + ': ' + err;
    }
    return null;
  }
};
