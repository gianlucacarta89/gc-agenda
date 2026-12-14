/* =====================================================================
 * servizi/orario.js
 * Cosa fa:   orario scolastico settimanale come griglia (ore × giorni):
 *            lo ricava dalle lezioni ripetute già in agenda, lo trasforma in
 *            impegni ripetuti "solo nei periodi di scuola" (unendo le ore
 *            consecutive della stessa classe). Nessuna interfaccia.
 * Dipende:   config.js, core/date.js, core/stato.js, servizi/impegni.js,
 *            servizi/ricorrenze.js
 * Usato da:  ui/orario-scuola.js, servizi/orario-lettura.js
 * (La lettura dell'orario da foto/PDF/Word è in servizi/orario-lettura.js.)
 *
 * celle: { '1': { '0': '3G', '1': '3G' }, '2': {...} }  giorno(1-6) -> fascia -> testo
 * ===================================================================== */
window.App = window.App || {};

App.Orario = {
  /** Ore di lezione ricordate per la scuola, o quelle di config. */
  fasce: function (categoria) {
    var f = (App.Stato.dati.impostazioni.fasce || {})[categoria];
    // le ore ricordate uguali a quelle vecchie di partenza (8:00, 9:00…) lasciano il posto alle nuove
    var vecchie = '08:00,09:00,10:00,11:00,12:00,13:00';
    if (f && f.length && f.map(function (x) { return x.inizio; }).join(',') === vecchie) f = null;
    return App.Utils.copia(f && f.length ? f : App.Config.fasceScuola);
  },

  ricordaFasce: function (categoria, fasce) {
    var imp = App.Stato.dati.impostazioni;
    imp.fasce = imp.fasce || {};
    imp.fasce[categoria] = App.Utils.copia(fasce);
  },

  /** Lezioni ripetute della scuola ancora valide dalla data "dal". */
  serieDa: function (categoria, dal) {
    return App.Stato.dati.serie.filter(function (s) {
      return s.categoria === categoria && (!s.al || s.al >= dal);
    });
  },

  /** Griglia ricavata dalle lezioni già in agenda. */
  daAgenda: function (categoria, dal, fasce) {
    var D = App.Date, celle = {};
    this.serieDa(categoria, dal).forEach(function (s) {
      var a = D.minuti(s.inizio), b = D.minuti(s.fine);
      fasce.forEach(function (f, i) {
        var fa = D.minuti(f.inizio);
        if (fa >= a && fa < b) { celle[s.giorno] = celle[s.giorno] || {}; celle[s.giorno][i] = s.titolo; }
      });
    });
    return celle;
  },

  /** Controlla fasce e periodo. Restituisce l'errore o null. */
  valida: function (fasce, dal, al) {
    var C = App.Config, D = App.Date;
    if (!D.valida(dal) || !D.valida(al) || al < dal) return 'Scrivi le date "valido dal" e "al", con "al" dopo "dal".';
    if (!App.Ricorrenze.annoDi(dal)) return 'Il ' + D.italiana(dal) + ' non è in nessun anno scolastico: aggiungilo in ⚙️ Impostazioni.';
    for (var i = 0; i < fasce.length; i++) {
      var a = D.minuti(fasce[i].inizio), b = D.minuti(fasce[i].fine);
      if (isNaN(a) || isNaN(b) || b <= a) return (i + 1) + 'ª ora: scrivi inizio e fine, con la fine dopo l\'inizio.';
      if (a < C.oraInizio * 60 || b > C.oraFine * 60) return (i + 1) + 'ª ora: deve stare tra le ' + C.oraInizio + ':00 e le ' + C.oraFine + ':00.';
      if (i && a < D.minuti(fasce[i - 1].fine)) return (i + 1) + 'ª ora: deve iniziare dopo la fine dell\'ora precedente.';
    }
    return null;
  },

  /**
   * Crea le lezioni ripetute. Se "sostituisci", le lezioni di quella scuola
   * finiscono il giorno prima di "dal" (le settimane passate restano).
   * Restituisce il numero di lezioni ripetute create.
   */
  salva: function (categoria, fasce, celle, dal, al, sostituisci) {
    var D = App.Date, I = App.Impegni, n = 0;
    if (sostituisci) {
      this.serieDa(categoria, dal).forEach(function (s) {
        if (s.dal >= dal) I._togliSerie(s.id);
        else I._chiudiPrima(s, dal);
      });
    }
    for (var g = 1; g <= App.Config.giorniScuola; g++) {
      var riga = celle[g] || {}, giornoData = D.aggiungiGiorni(dal, (g - D.giornoSett(dal) + 7) % 7);
      if (giornoData > al) continue;
      var i = 0;
      while (i < fasce.length) {
        var t = String(riga[i] || '').trim();
        if (!t) { i++; continue; }
        var j = i;
        // unisce le ore consecutive con lo stesso testo (pausa fino a 15 minuti)
        while (j + 1 < fasce.length && String(riga[j + 1] || '').trim().toLowerCase() === t.toLowerCase() &&
               D.minuti(fasce[j + 1].inizio) - D.minuti(fasce[j].fine) <= 15) j++;
        I.crea({ titolo: t, categoria: categoria, data: giornoData, inizio: fasce[i].inizio, fine: fasce[j].fine,
                 note: '', link: '', ripeti: true, finoAl: al, soloScuola: true, avviso: null });
        n++;
        i = j + 1;
      }
    }
    this.ricordaFasce(categoria, fasce);
    return n;
  }
};
