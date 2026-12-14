/* =====================================================================
 * ui/scheda-personal.js
 * Cosa fa:   nella scheda del NUOVO impegno, quando il tipo è "Lezioni
 *            personal": elenco dei clienti; si spuntano uno o più nomi e
 *            accanto a ognuno si sceglie giorno e orario (anche alla stessa
 *            ora). Ogni cliente spuntato diventa un impegno con il suo nome.
 *            Si può aggiungere un cliente nuovo al volo.
 * Dipende:   config.js, core/*, servizi/clienti.js, servizi/impegni.js
 * Usato da:  ui/scheda-impegno.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.SchedaPersonal = {
  _base: null,    // giorno e orario proposti (quelli toccati in agenda)

  html: function (v) {
    this._base = { data: v.data, inizio: v.inizio, fine: v.fine };
    return '<div class="campo"><span>Clienti <small>(spunta chi viene e scegli giorno e orario accanto al nome)</small></span>' +
      '<div id="pers-elenco">' + this._righe({}) + '</div></div>' +
      '<div class="pers-nuovo"><input id="pers-nome" maxlength="60" placeholder="Nuovo cliente (nome e cognome)">' +
      '<button type="button" class="btn btn-blu" id="pers-aggiungi">＋ Aggiungi</button></div>';
  },

  /** stato: { idCliente: { si, data, inizio, fine, ripeti } } per mantenere ciò che è già scritto. */
  _righe: function (stato) {
    var U = App.Utils, b = this._base, C = App.Config, D = App.Date;
    var min = D.hhmm(C.oraInizio * 60), max = D.hhmm(C.oraFine * 60);
    var lista = App.Clienti.elenco();
    if (!lista.length) return '<p class="vuoto">Nessun cliente ancora: aggiungilo qui sotto. Resterà nell\'elenco per le prossime volte.</p>';
    return lista.map(function (c) {
      var s = stato[c.id] || { si: false, data: b.data, inizio: b.inizio, fine: b.fine, ripeti: false };
      var dis = s.si ? '' : ' disabled';
      return '<div class="pers-riga' + (s.si ? ' scelta' : '') + '" data-id="' + c.id + '">' +
        '<label class="spunta pers-nome"><input type="checkbox" data-c="si"' + (s.si ? ' checked' : '') + '> ' + U.esc(c.nome) + '</label>' +
        '<input type="date" data-c="data" value="' + s.data + '"' + dis + '>' +
        '<input type="time" data-c="inizio" min="' + min + '" max="' + max + '" value="' + s.inizio + '"' + dis + '>' +
        '<input type="time" data-c="fine" min="' + min + '" max="' + max + '" value="' + s.fine + '"' + dis + '>' +
        '<label class="spunta piccola pers-rip" title="Ripeti ogni settimana"><input type="checkbox" data-c="ripeti"' + (s.ripeti ? ' checked' : '') + dis + '> 🔁 ogni settimana</label>' +
        '</div>';
    }).join('');
  },

  /** Stato attuale delle righe. */
  _stato: function (f) {
    var out = {};
    f.querySelectorAll('.pers-riga').forEach(function (r) {
      var q = function (c) { return r.querySelector('[data-c="' + c + '"]'); };
      out[r.dataset.id] = { si: q('si').checked, data: q('data').value, inizio: q('inizio').value, fine: q('fine').value, ripeti: q('ripeti').checked };
    });
    return out;
  },

  collega: function (f) {
    var self = this, D = App.Date, C = App.Config, box = f.querySelector('#pers-elenco');
    box.addEventListener('change', function (e) {
      var t = e.target, r = t.closest('.pers-riga');
      if (!r) return;
      if (t.dataset.c === 'si') {
        r.classList.toggle('scelta', t.checked);
        r.querySelectorAll('input:not([data-c="si"])').forEach(function (i) { i.disabled = !t.checked; });
      }
      if (t.dataset.c === 'inizio') {   // la fine segue l'inizio (stessa durata)
        var fine = r.querySelector('[data-c="fine"]');
        var a = D.minuti(t.value), b = D.minuti(fine.value), a0 = D.minuti(t.defaultValue);
        var dur = (!isNaN(b) && !isNaN(a0) && b > a0) ? b - a0 : C.durataPredefinita;
        if (!isNaN(a)) { fine.value = D.hhmm(Math.min(a + dur, C.oraFine * 60)); t.defaultValue = t.value; fine.defaultValue = fine.value; }
      }
    });
    var aggiungi = function () {
      var campo = f.querySelector('#pers-nome');
      var c = App.Clienti.aggiungi(campo.value);
      if (!c) { App.Avvisi.toast('Scrivi il nome del cliente.', 'errore'); return; }
      App.Stato.salva();
      var stato = self._stato(f);
      var b = self._base;
      stato[c.id] = { si: true, data: b.data, inizio: b.inizio, fine: b.fine, ripeti: false };
      box.innerHTML = self._righe(stato);
      campo.value = '';
      App.Avvisi.toast(c.nome + ' aggiunto all\'elenco dei clienti.', 'ok');
    };
    f.querySelector('#pers-aggiungi').onclick = aggiungi;
    f.querySelector('#pers-nome').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } });
  },

  /** Clienti spuntati: [{ id, nome, data, inizio, fine, ripeti }] */
  leggi: function (f) {
    var stato = this._stato(f), out = [];
    Object.keys(stato).forEach(function (id) {
      var s = stato[id], c = App.Clienti.trova(id);
      if (s.si && c) out.push({ id: id, nome: c.nome, data: s.data, inizio: s.inizio, fine: s.fine, ripeti: s.ripeti });
    });
    return out;
  },

  /** Valori per un impegno di un cliente; "comune" porta note, link e suoneria della scheda. */
  valori: function (r, comune) {
    return { titolo: r.nome, categoria: comune.categoria, data: r.data, inizio: r.inizio, fine: r.fine,
             note: comune.note, link: comune.link, ripeti: r.ripeti, finoAl: '', soloScuola: false, avviso: comune.avviso };
  },

  /** Controlla tutti i clienti spuntati. Restituisce l'errore o null. */
  valida: function (righe, comune) {
    if (!righe.length) return 'Spunta almeno un cliente (o aggiungilo con ＋ Aggiungi).';
    for (var i = 0; i < righe.length; i++) {
      var err = App.Impegni.valida(this.valori(righe[i], comune));
      if (err) return righe[i].nome + ': ' + err;
    }
    return null;
  }
};
