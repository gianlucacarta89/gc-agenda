/* =====================================================================
 * servizi/riconoscimento.js
 * Cosa fa:   cerca appuntamenti in un testo italiano (circolari, email,
 *            messaggi, testo letto da PDF/Word/foto): date, orari, titolo
 *            e categoria dalle parole chiave di config.js. Le righe con data
 *            ma senza orario diventano attività di tutta la giornata. Restituisce
 *            proposte da confermare: non salva nulla. Nessuna interfaccia.
 * Dipende:   config.js, core/date.js, servizi/categorie.js, servizi/ricorrenze.js,
 *            servizi/attivita.js
 * Usato da:  ui/importa.js
 * ===================================================================== */
window.App = window.App || {};

App.Riconoscimento = {
  MESI: { gen: 1, feb: 2, mar: 3, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, set: 9, ott: 10, nov: 11, dic: 12 },
  RE_MESE: /\b(\d{1,2})°?\s+(gen(?:naio)?|feb(?:braio)?|mar(?:zo)?|apr(?:ile)?|mag(?:gio)?|giu(?:gno)?|lug(?:lio)?|ago(?:sto)?|set(?:tembre)?|ott(?:obre)?|nov(?:embre)?|dic(?:embre)?)\.?(?:\s+(\d{4}))?/gi,
  RE_NUM: /\b(\d{1,2})([\/\-.])(\d{1,2})(?:\2(\d{4}|\d{2}))?\b/g,
  RE_ORA: /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g,
  RE_ORA_TONDA: /\b(?:ore|alle|dalle|h\.?)\s+([01]?\d|2[0-3])\b(?![:.]\d)/gi,
  // parole da togliere dal titolo (i limiti tengono conto delle lettere accentate)
  PAROLE_VUOTE: /(^|[^a-zà-ú0-9])(?:luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|lun|mar|mer|gio|ven|sab|dom|ore|alle|dalle|dal|al|il|giorno|h|data|orario|entro|presso|oggetto)(?=$|[^a-zà-ú0-9])/gi,

  /** Data completa da giorno/mese/anno; senza anno sceglie l'anno più vicino (non più di 2 mesi fa). */
  _data: function (g, m, a, oggi) {
    g = +g; m = +m;
    if (m < 1 || m > 12 || g < 1 || g > 31) return null;
    var D = App.Date, pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var anno;
    if (a) { anno = +a; if (anno < 100) anno += 2000; }
    else {
      anno = +oggi.slice(0, 4);
      var prova = anno + '-' + pad(m) + '-' + pad(g);
      if (D.valida(prova) && prova < D.aggiungiGiorni(oggi, -60)) anno++;
    }
    var s = anno + '-' + pad(m) + '-' + pad(g);
    return D.valida(s) ? s : null;
  },

  /** Date in una riga, con la loro posizione: [{ data, da, a }] */
  _date: function (riga, oggi) {
    var self = this, out = [], m;
    this.RE_MESE.lastIndex = 0;
    while ((m = this.RE_MESE.exec(riga))) {
      var d = self._data(m[1], self.MESI[m[2].slice(0, 3).toLowerCase()], m[3], oggi);
      if (d) out.push({ data: d, da: m.index, a: m.index + m[0].length });
    }
    this.RE_NUM.lastIndex = 0;
    while ((m = this.RE_NUM.exec(riga))) {
      if (m[2] === '.' && !m[4]) continue;           // "15.30" è un orario, non una data
      if (m[2] === '-' && !m[4] && +m[3] > 12) continue;
      var d2 = self._data(m[1], m[3], m[4], oggi);
      if (d2) out.push({ data: d2, da: m.index, a: m.index + m[0].length });
    }
    return out.sort(function (x, y) { return x.da - y.da; });
  },

  /** Orari in una riga (escluse le parti già prese dalle date): [{ min, da, a }] */
  _orari: function (riga, occupati) {
    var out = [], m;
    var libero = function (da, a) {
      return !occupati.some(function (o) { return da < o.a && a > o.da; });
    };
    this.RE_ORA.lastIndex = 0;
    while ((m = this.RE_ORA.exec(riga)))
      if (libero(m.index, m.index + m[0].length)) out.push({ min: +m[1] * 60 + +m[2], da: m.index, a: m.index + m[0].length });
    this.RE_ORA_TONDA.lastIndex = 0;
    while ((m = this.RE_ORA_TONDA.exec(riga))) {
      var da = m.index + m[0].length - m[1].length;
      if (libero(m.index, m.index + m[0].length) && !out.some(function (o) { return o.da <= da && o.a > da; }))
        out.push({ min: +m[1] * 60, da: da, a: m.index + m[0].length });
    }
    return out.sort(function (x, y) { return x.da - y.da; });
  },

  _contiene: function (testo, parola) {
    var esc = parola.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = /^[a-z0-9]{1,4}$/i.test(parola) ? new RegExp('\\b' + esc + '\\b', 'i') : new RegExp(esc, 'i');
    return re.test(testo);
  },

  /** Scuola nominata nel testo ('othoca', 'deodato') o null. */
  scuolaDi: function (testo) {
    var self = this, R = App.Config.riconoscimento;
    for (var i = 0; i < R.scuole.length; i++)
      if (R.scuole[i].parole.some(function (p) { return self._contiene(testo, p); })) return R.scuole[i];
    return null;
  },

  /** Categoria trovata dalle parole chiave, o null. */
  _tipoDi: function (testo, scuola) {
    var self = this, R = App.Config.riconoscimento;
    var sc = this.scuolaDi(testo) || scuola || R.scuole[0];
    for (var i = 0; i < R.tipi.length; i++) {
      var t = R.tipi[i];
      if (t.parole.some(function (p) { return self._contiene(testo, p); })) {
        var id = t.categoria || sc[t.tipo];
        if (App.Categorie.trova(id)) return id;
      }
    }
    return null;
  },

  /**
   * Categoria per una riga: prima dalle sue parole, poi da quelle del titolo
   * che la precede (intestazione), altrimenti "altro".
   */
  categoriaDi: function (riga, scuola, intestazione) {
    var R = App.Config.riconoscimento;
    var sc = this.scuolaDi(riga) || scuola;
    return this._tipoDi(riga, sc) || (intestazione ? this._tipoDi(intestazione, this.scuolaDi(intestazione) || sc) : null) ||
      (App.Categorie.trova(R.altro) ? R.altro : App.Categorie.elenco()[0].id);
  },

  _pulisciTitolo: function (riga, togli) {
    var t = riga;
    togli.slice().sort(function (x, y) { return y.da - x.da; }).forEach(function (p) { t = t.slice(0, p.da) + ' ' + t.slice(p.a); });
    t = t.replace(this.PAROLE_VUOTE, '$1 ').replace(this.PAROLE_VUOTE, '$1 ').replace(/[\s:;,.\-–—|/()]+/g, ' ').trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  },

  /**
   * Cerca appuntamenti. opz: { oggi, scuola (oggetto di config o null) }
   * Restituisce [{ data, inizio, fine, titolo, categoria, giaPresente }]
   */
  trova: function (testo, opz) {
    var self = this, C = App.Config, D = App.Date;
    var oggi = opz.oggi || D.oggi();
    var scuolaDoc = opz.scuola || this.scuolaDi(testo);
    var righe = String(testo || '').replace(/\r/g, '').split('\n');
    var corrente = null, intestazione = '', out = [], visti = {};

    righe.forEach(function (riga) {
      riga = riga.replace(/\s+/g, ' ').trim();
      if (!riga) return;
      var date = self._date(riga, oggi);
      var orari = self._orari(riga, date);
      if (date.length) corrente = date[0].data;
      if (!orari.length) {
        var t = self._pulisciTitolo(riga, date);
        // riga con data ma senza orario: attività di tutta la giornata (es. piano delle attività)
        if (date.length && t.length >= 3 && /[a-z]{3}/i.test(t)) {
          var tg = t.slice(0, 90), kg = 'g' + date[0].data + tg.toLowerCase();
          if (!visti[kg]) {
            visti[kg] = true;
            var cg = self.categoriaDi(riga, scuolaDoc, '');
            out.push({ giornata: true, data: date[0].data, inizio: '', fine: '', titolo: tg, categoria: cg,
                       giaPresente: App.Attivita.giaPresente(date[0].data, tg), riconosciuta: cg !== App.Config.riconoscimento.altro });
          }
        }
        // riga senza orario: può fare da titolo per le righe seguenti
        if (t.length >= 4 && /[a-z]{3}/i.test(t)) intestazione = t.slice(0, 60);
        return;
      }
      if (!corrente) return;
      var a = orari[0].min;
      var b = (orari[1] && orari[1].min > a) ? orari[1].min : Math.min(a + C.durataPredefinita, C.oraFine * 60);
      var titolo = self._pulisciTitolo(riga, date.concat(orari));
      if (!titolo && intestazione) titolo = intestazione;
      // titolo corto (es. "3G"): si aggiunge l'intestazione, se il titolo non dice già di cosa si tratta
      else if (titolo.length <= 12 && intestazione && intestazione.toLowerCase().indexOf(titolo.toLowerCase()) < 0 && !self._tipoDi(titolo, null))
        titolo = intestazione + ' – ' + titolo;
      titolo = (titolo || 'Impegno').slice(0, 90);
      var k = corrente + a + titolo.toLowerCase();
      if (visti[k]) return;
      visti[k] = true;
      var p = { data: corrente, inizio: D.hhmm(a), fine: D.hhmm(b), titolo: titolo,
                categoria: self.categoriaDi(riga, scuolaDoc, intestazione) };
      p.giaPresente = self.giaPresente(p);
      out.push(p);
    });
    return out;
  },

  /** C'è già in agenda un impegno con stesso giorno, ora e titolo? */
  giaPresente: function (p) {
    return App.Ricorrenze.eventiPeriodo(p.data, p.data).some(function (e) {
      return e.inizio === p.inizio && e.titolo.trim().toLowerCase() === p.titolo.trim().toLowerCase();
    });
  }
};
