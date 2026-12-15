/* =====================================================================
 * ui/scheda-impegno.js
 * Cosa fa:   finestra per creare, modificare, spostare ed eliminare un
 *            impegno (singolo o ripetuto). Menu "Tipo" (gruppi della legenda)
 *            e "Impegno" (voci del gruppo). Gestisce anche la domanda
 *            "solo questo giorno / da questo giorno in poi" e il pulsante
 *            "Annulla" dopo ogni modifica.
 * Dipende:   config.js, core/*, servizi/impegni.js, servizi/ricorrenze.js,
 *            servizi/categorie.js, servizi/ics.js, servizi/attivita.js,
 *            ui/scheda-personal.js (nuovo personal con l'elenco dei clienti),
 *            ui/scheda-giornata.js (attività di tutta la giornata),
 *            ui/settimana.js
 * Usato da:  ui/settimana.js (tocco su griglia o impegno), ui/trascina.js,
 *            ui/barra.js (pulsante ＋ Nuovo)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Scheda = {
  _ultimaCategoria: '',

  nuovo: function (data, inizio) {
    var D = App.Date, C = App.Config;
    var a = D.minuti(inizio);
    var b = Math.min(a + C.durataPredefinita, C.oraFine * 60);
    this._apri({ titolo: '', categoria: this._ultimaCategoria, data: data, inizio: inizio, fine: D.hhmm(b),
                 note: '', link: '', ripeti: false, finoAl: '', soloScuola: false, avviso: null }, null);
  },

  apri: function (ev) {
    if (ev) this._apri(App.Impegni.valoriDa(ev), ev);
  },

  /** Apre un'attività di tutta la giornata. */
  apriAttivita: function (a) {
    var ev = { tipo: 'giornata', rif: a.id, data: a.data, titolo: a.titolo, categoria: a.categoria, note: a.note || '' };
    this._apri({ titolo: a.titolo, categoria: a.categoria, data: a.data, inizio: '08:15', fine: '09:15', note: a.note || '',
                 link: '', ripeti: false, finoAl: '', soloScuola: false, avviso: null, giornata: true }, ev);
  },

  /** Voci (secondo menu) di un tipo. */
  _voci: function (gruppo, scelta) {
    var U = App.Utils, g = App.Categorie.perGruppo().filter(function (x) { return x.gruppo === gruppo; })[0];
    return (g ? g.voci : []).map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === scelta ? ' selected' : '') + '>' + U.esc(c.nome) + '</option>';
    }).join('');
  },

  /** Imposta l'aspetto della scheda secondo il tipo scelto. */
  _aggiornaTipo: function (f, ev) {
    var modulo = f.querySelector('.modulo'), cat = f.querySelector('[name="categoria"]');
    var g = App.Categorie.perGruppo().filter(function (x) { return x.gruppo === f.querySelector('[name="gruppo"]').value; })[0];
    f.querySelector('.campo-voce').hidden = !g || g.voci.length < 2;
    modulo.classList.toggle('modo-personal', !ev && cat.value === 'personal');
    // personal: minuti ogni 15 anche quando si modifica una lezione già inserita
    var passo = cat.value === 'personal' ? App.Config.passoPersonal : 1;
    ['inizio', 'fine'].forEach(function (n) { App.UI.CampoOra.passo(f.querySelector('[name="' + n + '"]'), passo); });
    var c = App.Categorie.trova(cat.value);
    modulo.style.setProperty('--colore-tipo', c ? c.colore : '#d1d5db');
  },

  _html: function (v, ev) {
    var U = App.Utils, D = App.Date, C = App.Config;
    var gruppi = App.Categorie.perGruppo();
    var cat = App.Categorie.trova(v.categoria) || gruppi[0].voci[0];
    var tipi = gruppi.map(function (g) {
      return '<option value="' + U.esc(g.gruppo) + '"' + (g.gruppo === cat.gruppo ? ' selected' : '') + '>' + U.esc(g.gruppo) + '</option>';
    }).join('');
    var menuTipo = '<div class="riga-campi menu-tipo">' +
      '<label class="campo"><span>Tipo</span><select name="gruppo">' + tipi + '</select></label>' +
      '<label class="campo campo-voce"><span>Impegno</span><select name="categoria">' + this._voci(cat.gruppo, cat.id) + '</select></label></div>';
    var infoSerie = '';
    if (ev && ev.tipo === 'serie') {
      var s = App.Impegni.trovaSerie(ev.rif);
      infoSerie = '<p class="nota-serie">🔁 Ripetuto ogni ' + D.GIORNI[s.giorno - 1] + ' dal ' + D.italiana(s.dal) +
        (s.al ? ' al ' + D.italiana(s.al) : ', senza fine') + (s.soloScuola ? ' · solo nei periodi di scuola' : '') +
        '. Stai modificando il giorno ' + D.italiana(ev.data) + '.</p>';
    }
    var min = D.hhmm(C.oraInizio * 60), max = D.hhmm(C.oraFine * 60);
    return infoSerie + menuTipo +
      (ev ? '' : '<div class="sezione-personal">' + App.UI.SchedaPersonal.html(v) + '</div>') +
      '<div class="campi-normali">' +
      '<label class="campo"><span>Titolo</span><input name="titolo" maxlength="120" value="' + U.esc(v.titolo) +
        '" placeholder="Es. Visita dal dentista, Parrucchiere"></label>' +
      '<label class="spunta"><input type="checkbox" name="giornata"' + (v.giornata ? ' checked' : '') + '> 📌 Tutto il giorno, senza orario <small>(es. "Scrutini", "Colloqui")</small></label>' +
      '<div class="riga-campi">' +
        '<label class="campo campo-giorno"><span>Giorno</span><input type="date" name="data" value="' + v.data + '"></label>' +
        '<label class="campo solo-orario"><span>Dalle</span><input type="time" name="inizio" min="' + min + '" max="' + max + '" value="' + v.inizio + '"></label>' +
        '<label class="campo solo-orario"><span>Alle</span><input type="time" name="fine" min="' + min + '" max="' + max + '" value="' + v.fine + '"></label>' +
      '</div>' +
      '<div class="solo-orario">' +
      '<div class="solo-orario campi-ripeti">' +
      '<label class="spunta"><input type="checkbox" name="ripeti"' + (v.ripeti ? ' checked' : '') + '> 🔁 Ripeti ogni settimana</label>' +
      '<div class="ripeti-opzioni"' + (v.ripeti ? '' : ' hidden') + '>' +
        '<label class="campo"><span>Fino al <small>(vuoto = senza fine)</small></span><input type="date" name="finoAl" value="' + (v.finoAl || '') + '"></label>' +
        '<label class="spunta"><input type="checkbox" name="soloScuola"' + (v.soloScuola ? ' checked' : '') + '> 🏫 Solo nei periodi di scuola (salta le vacanze)</label>' +
      '</div>' +
      '</div></div>' +
      '</div>' +                                  // fine campi-normali
      '<div class="solo-orario">' + this._htmlPromemoria(v) + '</div>' +
      '<label class="campo"><span>Link <small>(facoltativo)</small></span><input name="link" inputmode="url" value="' + U.esc(v.link) + '" placeholder="https://…"></label>' +
      (v.link ? '<p class="apri-link"><a href="' + U.esc(App.Utils.link(v.link)) + '" target="_blank" rel="noopener">🔗 Apri il link</a></p>' : '') +
      '<label class="campo"><span>Note <small>(facoltative)</small></span><textarea name="note" rows="2">' + U.esc(v.note) + '</textarea></label>';
  },

  _htmlPromemoria: function (v) {
    var C = App.Config, pre = v.avviso == null ? C.preavvisoPredefinito : v.avviso;
    var opz = C.preavvisi.map(function (p) {
      return '<option value="' + p.min + '"' + (p.min === pre ? ' selected' : '') + '>' + p.testo + '</option>';
    }).join('');
    return '<div class="sezione-promemoria">' +
      '<div class="riga-promemoria"><label class="spunta"><input type="checkbox" name="suona"' + (v.avviso != null ? ' checked' : '') + '> 🔔 Suoneria</label>' +
      '<select name="preavviso" aria-label="Preavviso">' + opz + '</select></div>' +
      '<button type="button" class="btn btn-blu" id="btn-ics">📲 Aggiungi al calendario del telefono</button>' +
      '<p class="piccolo">La suoneria suona solo con l\'app aperta. Per gli impegni importanti usa anche 📲: il calendario del telefono avvisa sempre, con lo stesso preavviso.</p></div>';
  },

  _leggi: function (f) {
    var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var v = {
      titolo: q('titolo').value, categoria: q('categoria').value, data: q('data').value,
      inizio: q('inizio').value, fine: q('fine').value, note: q('note').value, link: q('link').value,
      ripeti: q('ripeti').checked, finoAl: q('finoAl').value, soloScuola: q('soloScuola').checked,
      avviso: q('suona').checked ? +q('preavviso').value : null, preavviso: +q('preavviso').value,
      giornata: q('giornata').checked
    };
    var modulo = f.querySelector('.modulo') || f;
    if (modulo.classList.contains('modo-personal')) v.personal = App.UI.SchedaPersonal.leggi(f);
    return v;
  },

  _apri: function (v, ev) {
    var self = this, iniziale = null;
    var pulsanti = [];
    if (ev) pulsanti.push({ testo: '🗑️ Elimina', classe: 'rosso', valore: 'elimina' });
    pulsanti.push({ testo: 'Annulla', classe: 'neutro', valore: 'annulla' });
    pulsanti.push({ testo: '💾 Salva', classe: 'verde', valore: 'salva' });

    App.Avvisi.finestra({
      titolo: ev ? 'Modifica impegno' : 'Nuovo impegno', icona: ev ? '✏️' : '➕',
      html: '<form class="modulo' + (v.giornata ? ' giornata' : '') + '" onsubmit="return false">' + this._html(v, ev) + '</form>',
      pulsanti: pulsanti,
      aperta: function (f) {
        self._collegaModulo(f, ev);
        if (!ev) App.UI.SchedaPersonal.collega(f);
        self._aggiornaTipo(f, ev);
        iniziale = JSON.stringify(self._leggi(f));
        if (!ev) f.querySelector('[name="titolo"]').focus();
      },
      puoChiudere: function (f) {
        if (JSON.stringify(self._leggi(f)) === iniziale) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'Le modifiche scritte in questa scheda andranno perse.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna alla scheda', icona: '⚠️' });
      },
      prima: function (valore, f) {
        if (valore === 'salva') return self._salva(self._leggi(f), ev);
        if (valore === 'elimina') return self._elimina(ev);
        return true;
      }
    });
  },

  _collegaModulo: function (f, ev) {
    var self = this, D = App.Date, C = App.Config;
    var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var durata = D.minuti(q('fine').value) - D.minuti(q('inizio').value);
    q('inizio').addEventListener('change', function () {
      var a = D.minuti(q('inizio').value);
      if (q('categoria').value === 'personal') durata = C.durataPersonal;   // lezione personal: un'ora
      if (!isNaN(a) && durata > 0) q('fine').value = D.hhmm(Math.min(a + durata, C.oraFine * 60));
    });
    q('fine').addEventListener('change', function () {
      var d = D.minuti(q('fine').value) - D.minuti(q('inizio').value);
      if (d > 0) durata = d;
    });
    f.querySelector('#btn-ics').onclick = function () {
      var v = App.UI.Scheda._leggi(f.closest('.finestra') || f);
      var err = App.Impegni.valida(v);
      if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return; }
      var w = Object.assign({}, v, { link: App.Utils.link(v.link), avviso: v.preavviso, titolo: v.titolo.trim() });
      App.Utils.scarica(App.Ics.nomeFile(w), App.Ics.crea(w), 'text/calendar');
      App.Avvisi.toast('File del calendario scaricato: aprilo e scegli il calendario (es. Google Calendar) per aggiungere l\'impegno.', 'ok', null, 7000);
    };
    q('gruppo').addEventListener('change', function () {
      var g = q('gruppo').value;
      q('categoria').innerHTML = self._voci(g, '');
      self._aggiornaTipo(f, ev);
    });
    q('categoria').addEventListener('change', function () { self._aggiornaTipo(f, ev); });
    q('giornata').addEventListener('change', function () {
      f.querySelector('.modulo').classList.toggle('giornata', q('giornata').checked);
    });
    q('ripeti').addEventListener('change', function () {
      f.querySelector('.ripeti-opzioni').hidden = !q('ripeti').checked;
      if (!q('ripeti').checked) return;
      var anno = App.Ricorrenze.annoDi(q('data').value);
      var lezione = (App.Categorie.trova(q('categoria').value) || {}).lezione;
      if (anno && !q('finoAl').value) q('finoAl').value = anno.fine;
      if (anno && lezione) q('soloScuola').checked = true;
    });
  },

  /** Domanda per gli impegni ripetuti. Risolve 'solo', 'avanti' o null. */
  chiediModo: function (verbo, classe) {
    return App.Avvisi.scelta('Impegno ripetuto',
      'Vuoi ' + verbo + ' solo questo giorno o anche tutti i giorni successivi della serie? Le settimane passate non cambiano.',
      [{ testo: 'Solo questo giorno', classe: classe || 'blu', valore: 'solo' },
       { testo: 'Da questo giorno in poi', classe: classe || 'blu', valore: 'avanti' }], '🔁');
  },

  /** Dopo una modifica: salva, ridisegna e offre "Annulla". */
  _fatto: function (snap, messaggio) {
    App.Stato.salva();
    App.UI.Settimana.disegna();
    App.Avvisi.toast(messaggio, 'ok', { testo: '↩️ Annulla', fn: function () {
      App.Stato.ripristina(snap);
      App.UI.Settimana.disegna();
      App.Avvisi.toast('Modifica annullata.', 'info');
    } });
  },

  _salva: function (v, ev) {
    var self = this, I = App.Impegni;
    if (v.personal) {                              // nuovo personal: uno o più clienti
      var P = App.UI.SchedaPersonal, e1 = P.valida(v.personal, v);
      if (e1) { App.Avvisi.toast(e1, 'errore', null, 6000); return false; }
      this._ultimaCategoria = v.categoria;
      var s1 = App.Stato.istantanea();
      v.personal.forEach(function (r) { I.crea(P.valori(r, v)); });
      this._fatto(s1, v.personal.length === 1 ? 'Lezione di ' + v.personal[0].nome + ' salvata.' : v.personal.length + ' lezioni personal salvate.');
      return true;
    }
    if (v.giornata) return App.UI.SchedaGiornata.salva(v, ev, this);
    if (ev && ev.tipo === 'giornata') {          // da "tutto il giorno" a impegno con orario
      var e = I.valida(v);
      if (e) { App.Avvisi.toast(e, 'errore', null, 6000); return false; }
      var s0 = App.Stato.istantanea();
      App.Attivita.elimina(ev.rif);
      I.crea(v);
      this._fatto(s0, 'Impegno salvato.');
      return true;
    }
    var err = I.valida(v);
    if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return false; }
    this._ultimaCategoria = v.categoria;
    var esegui = function (modo) {
      var snap = App.Stato.istantanea();
      if (!ev) I.crea(v);
      else if (ev.tipo === 'singolo') I.modificaSingolo(ev.rif, v);
      else I.modificaGiornoSerie(ev.rif, ev.data, v, modo);
      self._fatto(snap, ev ? 'Impegno modificato.' : 'Impegno salvato.');
      if (v.data < App.UI.Settimana.lunedi || v.data > App.Date.aggiungiGiorni(App.UI.Settimana.lunedi, 6))
        App.Avvisi.toast('L\'impegno è nella settimana del ' + App.Date.italiana(App.Date.lunedi(v.data)) + '.', 'info');
      return true;
    };
    if (ev && ev.tipo === 'serie')
      return this.chiediModo('modificare').then(function (modo) { return modo ? esegui(modo) : false; });
    return esegui();
  },

  _elimina: function (ev) {
    var self = this, I = App.Impegni;
    if (ev.tipo === 'giornata') return App.UI.SchedaGiornata.elimina(ev, this);
    if (ev.tipo === 'serie') {
      return this.chiediModo('eliminare', 'rosso').then(function (modo) {
        if (!modo) return false;
        var snap = App.Stato.istantanea();
        I.eliminaGiornoSerie(ev.rif, ev.data, modo);
        self._fatto(snap, 'Impegno eliminato.');
        return true;
      });
    }
    return App.Avvisi.conferma('Eliminare l\'impegno?', '"' + ev.titolo + '" del ' + App.Date.italiana(ev.data) + ' alle ' + ev.inizio + '.',
      { si: '🗑️ Elimina', classe: 'rosso', icona: '🗑️' }).then(function (si) {
      if (!si) return false;
      var snap = App.Stato.istantanea();
      I.eliminaSingolo(ev.rif);
      self._fatto(snap, 'Impegno eliminato.');
      return true;
    });
  },

  /** Spostamento da trascinamento. */
  sposta: function (ev, data, inizio) {
    var self = this;
    var p = ev.tipo === 'serie' ? this.chiediModo('spostare') : Promise.resolve('solo');
    p.then(function (modo) {
      if (!modo) { App.UI.Settimana.disegna(); return; }
      var snap = App.Stato.istantanea();
      var err = App.Impegni.sposta(ev, data, inizio, modo);
      if (err) { App.Avvisi.toast(err, 'errore', null, 6000); App.UI.Settimana.disegna(); return; }
      self._fatto(snap, 'Spostato a ' + App.Date.breve(data) + ' alle ' + inizio + '.');
    });
  }
};
