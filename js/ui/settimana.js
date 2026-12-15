/* =====================================================================
 * ui/settimana.js
 * Cosa fa:   disegna la griglia settimanale (lun–dom, dalle 6 alle 22),
 *            con righe per ore e mezz'ore, impegni colorati e affiancati,
 *            linea dell'ora attuale, 📝 sui giorni con una nota, attività di
 *            tutta la giornata come etichette colorate sotto la data. Tocco su uno
 *            spazio vuoto = nuovo impegno; su un impegno = apre la scheda;
 *            sull'intestazione del giorno = note del giorno.
 * Dipende:   config.js, core/utils.js, core/date.js,
 *            servizi/ricorrenze.js, servizi/affiancamento.js, servizi/festivita.js,
 *            servizi/categorie.js, servizi/note-giorno.js, servizi/attivita.js,
 *            ui/scorri.js (cambio settimana con il dito),
 *            ui/note-giorno.js,
 *            ui/scheda-impegno.js, ui/trascina.js
 * Usato da:  ui/barra.js, avvio.js, e chiunque cambi i dati (ridisegna)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Settimana = {
  lunedi: null,          // lunedì della settimana mostrata
  eventi: {},            // chiave -> evento (per trovare l'evento dal blocco)
  _primaVolta: true,

  totaleMinuti: function () { return (App.Config.oraFine - App.Config.oraInizio) * 60; },

  /** Percentuale verticale di un orario (minuti dalla mezzanotte). */
  pct: function (min) {
    return ((min - App.Config.oraInizio * 60) / this.totaleMinuti() * 100).toFixed(4) + '%';
  },

  vai: function (data) {
    this.lunedi = App.Date.lunedi(data);
    this.disegna();
  },

  disegna: function () {
    var C = App.Config, D = App.Date, U = App.Utils, self = this;
    var lun = this.lunedi, oggi = D.oggi();
    var giorni = [];
    for (var g = 0; g < 7; g++) giorni.push(D.aggiungiGiorni(lun, g));

    document.getElementById('titolo-settimana').textContent = D.titoloSettimana(lun);

    // --- intestazione dei giorni
    var testa = '<div class="ag-angolo"></div>' + giorni.map(function (d, i) {
      var vac = App.Ricorrenze.vacanzeDel(d), festa = App.Festivita.festaDi(d), nota = App.NoteGiorno.leggi(d);
      var nomeScuola = function (id) {
        var s = App.Config.riconoscimento.scuole.filter(function (x) { return x.id === id; })[0];
        return s ? s.nome + ': ' : '';
      };
      var att = App.Attivita.delGiorno(d).map(function (a) {
        var c = App.Categorie.trova(a.categoria) || { colore: '#d1d5db', testo: '#1f2328' };
        return '<span class="gt-att" data-att="' + a.id + '" style="background:' + c.colore + ';color:' + c.testo + '" title="' +
          U.esc(a.titolo) + '">' + U.esc(a.titolo) + '</span>';
      }).join('');
      return '<div class="ag-giorno-testa' + (d === oggi ? ' oggi' : '') + (App.Festivita.rosso(d) ? ' festivo' : '') + '" data-data="' + d + '"' +
        ' title="' + U.esc(nota ? nota.slice(0, 200) : 'Tocca per scrivere una nota') + '">' +
        '<span class="gt-nome">' + D.GIORNI_BREVI[i] + '</span>' +
        '<span class="gt-num">' + D.daStr(d).getDate() + '</span>' +
        (nota ? '<span class="gt-nota">📝</span>' : '') +
        (vac.length ? '<span class="gt-vacanza" title="' + U.esc(vac.map(function (v) { return nomeScuola(v.scuola) + v.nome; }).join(' · ')) + '">🏖️</span>' : '') +
        (festa ? '<span class="gt-festa" title="' + U.esc(festa) + '">' + U.esc(festa) + '</span>' : '') +
        (att ? '<span class="gt-attivita">' + att + '</span>' : '') + '</div>';
    }).join('');

    // --- colonna delle ore
    var ore = '';
    for (var h = C.oraInizio; h <= C.oraFine; h++) {
      ore += '<div class="ag-ora" style="top:' + this.pct(h * 60) + '">' + h + ':00</div>';
      if (h < C.oraFine) ore += '<div class="ag-mezza" style="top:' + this.pct(h * 60 + 30) + '">' + h + ':30</div>';
    }

    // --- colonne dei giorni con gli impegni
    this.eventi = {};
    var tutti = App.Ricorrenze.eventiPeriodo(giorni[0], giorni[6]);
    var colonne = giorni.map(function (d) {
      var delGiorno = App.Affiancamento.disponi(tutti.filter(function (e) { return e.data === d; }));
      var blocchi = delGiorno.map(function (e) {
        self.eventi[e.chiave] = e;
        return self._blocco(e);
      }).join('');
      var adesso = '';
      if (d === oggi) {
        var n = new Date(), m = n.getHours() * 60 + n.getMinutes();
        if (m >= C.oraInizio * 60 && m <= C.oraFine * 60)
          adesso = '<div class="ag-adesso" style="top:' + self.pct(m) + '"></div>';
      }
      return '<div class="ag-colonna' + (d === oggi ? ' oggi' : '') + (App.Festivita.festaDi(d) ? ' festa' : '') + '" data-data="' + d + '">' + blocchi + adesso + '</div>';
    }).join('');

    var box = document.getElementById('agenda');
    var scorrimento = box.scrollTop;
    box.style.setProperty('--ore', C.oraFine - C.oraInizio);
    box.innerHTML = '<div class="ag-testa">' + testa + '</div>' +
      '<div class="ag-corpo"><div class="ag-ore">' + ore + '</div>' + colonne + '</div>';
    box.scrollTop = scorrimento;

    if (this._primaVolta) {
      this._primaVolta = false;
      this._collega(box);
      // si parte mostrando le 7:00 in alto
      var corpo = box.querySelector('.ag-corpo');
      box.scrollTop = corpo.offsetHeight / (C.oraFine - C.oraInizio) * Math.max(0, 7 - C.oraInizio);
    }
  },

  _blocco: function (e) {
    var U = App.Utils, cat = App.Categorie.trova(e.categoria) || { colore: '#d1d5db', testo: '#1f2328' };
    var w = 100 / e.ncol;
    var durata = e._b - e._a;
    var stile = 'top:' + this.pct(e._a) + ';height:' + this.pct(App.Config.oraInizio * 60 + durata) +
      ';left:calc(' + (w * e.col).toFixed(3) + '% + 1px);width:calc(' + w.toFixed(3) + '% - 2px)' +
      ';background:' + cat.colore + ';color:' + cat.testo;
    var icone = (e.tipo === 'serie' ? '🔁' : '') + (e.avviso != null ? '🔔' : '') + (e.link ? '🔗' : '');
    return '<div class="blocco' + (durata < 30 ? ' corto' : '') + '" data-chiave="' + U.esc(e.chiave) + '" style="' + stile + '" ' +
      'title="' + U.esc(e.inizio + '–' + e.fine + ' ' + e.titolo) + '">' +
      '<span class="b-ora">' + e.inizio + '</span> ' +
      '<span class="b-titolo">' + U.esc(e.titolo) + '</span>' +
      (icone ? ' <span class="b-icone">' + icone + '</span>' : '') + '</div>';
  },

  /** Da una posizione verticale nella colonna ai minuti (arrotondati a "passo"). */
  minutiDaY: function (colonna, clientY, passo) {
    var r = colonna.getBoundingClientRect();
    var frac = (clientY - r.top) / r.height;
    var m = App.Config.oraInizio * 60 + frac * this.totaleMinuti();
    return Math.floor(m / passo) * passo;
  },

  _collega: function (box) {
    var self = this;
    box.addEventListener('click', function (ev) {
      if (App.UI.Trascina.appenaTrascinato) return;
      var chip = ev.target.closest('.gt-att');
      if (chip) { var a = App.Attivita.trova(chip.dataset.att); if (a) App.UI.Scheda.apriAttivita(a); return; }
      var testa = ev.target.closest('.ag-giorno-testa');
      if (testa) { App.UI.NoteGiorno.apri(testa.dataset.data); return; }
      var b = ev.target.closest('.blocco');
      if (b) { App.UI.Scheda.apri(self.eventi[b.dataset.chiave]); return; }
      var col = ev.target.closest('.ag-colonna');
      if (!col) return;
      var m = self.minutiDaY(col, ev.clientY, 30);
      m = Math.min(Math.max(m, App.Config.oraInizio * 60), App.Config.oraFine * 60 - 30);
      App.UI.Scheda.nuovo(col.dataset.data, App.Date.hhmm(m));
    });
    App.UI.Trascina.collega(box);
    App.UI.Scorri.collega(box);
  }
};
