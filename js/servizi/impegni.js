/* =====================================================================
 * servizi/impegni.js
 * Cosa fa:   controlli e operazioni sugli impegni: crea, modifica,
 *            sposta, elimina; singoli e ripetuti (serie). Nessuna interfaccia.
 * Dipende:   config.js, core/utils.js, core/date.js, core/stato.js,
 *            servizi/ricorrenze.js, servizi/categorie.js
 * Usato da:  ui/scheda-impegno.js, ui/trascina.js
 *
 * Valori del modulo (v): { titolo, categoria, data, inizio, fine, note, link,
 *                          ripeti, finoAl, soloScuola, avviso (minuti o null) }
 * modo per le serie: 'solo' (solo quel giorno) | 'avanti' (da quel giorno in poi)
 * ===================================================================== */
window.App = window.App || {};

App.Impegni = {
  /** Restituisce il messaggio d'errore (che spiega cosa è valido) o null. */
  valida: function (v) {
    var C = App.Config, D = App.Date;
    if (!String(v.titolo || '').trim()) return 'Scrivi il titolo dell\'impegno (es. "Personal – Rossi" o "Parrucchiere").';
    if (!App.Categorie.trova(v.categoria)) return 'Scegli una categoria: è il colore dell\'impegno.';
    if (!D.valida(v.data)) return 'Scegli il giorno dell\'impegno.';
    var a = D.minuti(v.inizio), b = D.minuti(v.fine);
    if (isNaN(a) || isNaN(b)) return 'Scrivi l\'ora di inizio e di fine (es. 16:22).';
    var min = C.oraInizio * 60, max = C.oraFine * 60;
    if (a < min || b > max)
      return 'L\'agenda va dalle ' + D.hhmm(min) + ' alle ' + D.hhmm(max) + ': l\'impegno deve stare in questa fascia.';
    if (b <= a) return 'L\'ora di fine deve venire dopo l\'ora di inizio.';
    if (v.ripeti) {
      if (v.finoAl && !D.valida(v.finoAl)) return 'La data "fino al" non è valida.';
      if (v.finoAl && v.finoAl < v.data) return 'La data "fino al" deve venire dopo il giorno dell\'impegno.';
      if (v.soloScuola && !App.Ricorrenze.annoDi(v.data))
        return 'Il ' + D.italiana(v.data) + ' non è in nessun anno scolastico. Impostalo in ⚙️ Impostazioni, oppure togli "solo nei periodi di scuola".';
    }
    return null;
  },

  _pulisci: function (v) {
    return { titolo: String(v.titolo).trim(), categoria: v.categoria, inizio: v.inizio, fine: v.fine,
             note: String(v.note || '').trim(), link: App.Utils.link(v.link),
             avviso: (v.avviso === null || v.avviso === undefined || v.avviso === '') ? null : +v.avviso };
  },

  /** Crea un impegno singolo o una serie, secondo v.ripeti. */
  crea: function (v) {
    var base = this._pulisci(v);
    base.id = App.Utils.id();
    if (v.ripeti) {
      base.giorno = App.Date.giornoSett(v.data);
      base.dal = v.data;
      base.al = v.finoAl || '';
      base.soloScuola = !!v.soloScuola;
      base.eccezioni = v.eccezioni || [];
      App.Stato.dati.serie.push(base);
    } else {
      base.data = v.data;
      App.Stato.dati.impegni.push(base);
    }
    return base;
  },

  trovaSingolo: function (id) {
    return App.Stato.dati.impegni.filter(function (i) { return i.id === id; })[0] || null;
  },

  trovaSerie: function (id) {
    return App.Stato.dati.serie.filter(function (s) { return s.id === id; })[0] || null;
  },

  _togliSingolo: function (id) {
    App.Stato.dati.impegni = App.Stato.dati.impegni.filter(function (i) { return i.id !== id; });
  },

  _togliSerie: function (id) {
    App.Stato.dati.serie = App.Stato.dati.serie.filter(function (s) { return s.id !== id; });
  },

  /** Modifica un impegno singolo (se ora è "ripetuto" diventa una serie). */
  modificaSingolo: function (id, v) {
    var i = this.trovaSingolo(id);
    if (!i) return;
    if (v.ripeti) { this._togliSingolo(id); this.crea(v); return; }
    var p = this._pulisci(v);
    Object.keys(p).forEach(function (k) { i[k] = p[k]; });
    i.data = v.data;
  },

  /** Chiude la serie al giorno prima di "data"; la toglie se non resta nessun giorno. */
  _chiudiPrima: function (s, data) {
    var eccezioniDopo = (s.eccezioni || []).filter(function (d) { return d >= data; });
    s.al = App.Date.aggiungiGiorni(data, -1);
    s.eccezioni = (s.eccezioni || []).filter(function (d) { return d < data; });
    if (!App.Ricorrenze.haGiorni(s)) this._togliSerie(s.id);
    return eccezioniDopo;
  },

  /** Modifica un giorno di una serie: solo quello, o da quello in poi. */
  modificaGiornoSerie: function (serieId, data, v, modo) {
    var s = this.trovaSerie(serieId);
    if (!s) return;
    if (modo === 'solo') {
      s.eccezioni = (s.eccezioni || []).concat([data]);
      var w = Object.assign({}, v, { ripeti: false });
      this.crea(w);
      return;
    }
    var finoVecchio = s.al;
    var ecc = this._chiudiPrima(s, data);
    if (v.ripeti) {
      // i giorni annullati dopo la data restano annullati nella nuova serie
      this.crea(Object.assign({}, v, { eccezioni: ecc, finoAl: v.finoAl === undefined ? finoVecchio : v.finoAl }));
    } else {
      this.crea(v);
    }
  },

  eliminaSingolo: function (id) { this._togliSingolo(id); },

  /** Elimina un giorno di una serie: solo quello, o da quello in poi. */
  eliminaGiornoSerie: function (serieId, data, modo) {
    var s = this.trovaSerie(serieId);
    if (!s) return;
    if (modo === 'solo') s.eccezioni = (s.eccezioni || []).concat([data]);
    else this._chiudiPrima(s, data);
  },

  /** Valori del modulo ricavati da un evento (per spostarlo). */
  valoriDa: function (ev) {
    var v = { titolo: ev.titolo, categoria: ev.categoria, data: ev.data, inizio: ev.inizio, fine: ev.fine,
              note: ev.note, link: ev.link, ripeti: false, avviso: ev.avviso === undefined ? null : ev.avviso };
    if (ev.tipo === 'serie') {
      var s = this.trovaSerie(ev.rif);
      v.ripeti = true; v.finoAl = s ? s.al : ''; v.soloScuola = s ? s.soloScuola : false;
    }
    return v;
  },

  /** Sposta un evento a un altro giorno/ora, mantenendo la durata. Restituisce l'errore o null. */
  sposta: function (ev, nuovaData, nuovoInizio, modo) {
    var D = App.Date;
    var durata = D.minuti(ev.fine) - D.minuti(ev.inizio);
    var v = this.valoriDa(ev);
    v.data = nuovaData;
    v.inizio = nuovoInizio;
    v.fine = D.hhmm(D.minuti(nuovoInizio) + durata);
    if (v.ripeti && v.finoAl && v.finoAl < nuovaData) v.finoAl = '';
    var err = this.valida(v);
    if (err) return err;
    if (ev.tipo === 'singolo') this.modificaSingolo(ev.rif, v);
    else this.modificaGiornoSerie(ev.rif, ev.data, v, modo);
    return null;
  }
};
