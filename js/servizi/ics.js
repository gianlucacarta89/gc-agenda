/* =====================================================================
 * servizi/ics.js
 * Cosa fa:   crea il testo di un file .ics (formato dei calendari) per un
 *            impegno, con il promemoria del calendario se l'impegno ha 🔔;
 *            legge i file .ics importati (proposte da confermare).
 *            Orari "locali": il calendario del telefono li legge
 *            nell'ora del dispositivo. Nessuna interfaccia.
 * Dipende:   config.js, core/utils.js, core/date.js, servizi/categorie.js
 * Usato da:  ui/scheda-impegno.js (📲 Aggiungi al calendario), ui/importa.js
 * ===================================================================== */
window.App = window.App || {};

App.Ics = {
  _testo: function (s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  },

  /** Spezza le righe lunghe come vuole il formato (riga seguente che inizia con uno spazio). */
  _piega: function (riga) {
    var out = [];
    while (riga.length > 60) { out.push(riga.slice(0, 60)); riga = ' ' + riga.slice(60); }
    out.push(riga);
    return out.join('\r\n');
  },

  _quando: function (data, hhmm) {
    return data.replace(/-/g, '') + 'T' + hhmm.replace(':', '') + '00';
  },

  /** v: { titolo, categoria, data, inizio, fine, note, link, avviso } */
  crea: function (v) {
    var cat = App.Categorie.trova(v.categoria);
    var descr = [v.note, v.link].filter(function (x) { return x; }).join('\n');
    var adesso = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    var r = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GC Agenda//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + App.Utils.id() + '@gc-agenda',
      'DTSTAMP:' + adesso,
      'DTSTART:' + this._quando(v.data, v.inizio),
      'DTEND:' + this._quando(v.data, v.fine),
      'SUMMARY:' + this._testo(v.titolo)
    ];
    if (descr) r.push('DESCRIPTION:' + this._testo(descr));
    if (v.link) r.push('URL:' + v.link);
    if (cat) r.push('CATEGORIES:' + this._testo(cat.gruppo + ' - ' + cat.nome));
    if (v.avviso !== null && v.avviso !== undefined) {
      r.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + this._testo(v.titolo),
             'TRIGGER:' + (v.avviso ? '-PT' + v.avviso + 'M' : 'PT0M'), 'END:VALARM');
    }
    r.push('END:VEVENT', 'END:VCALENDAR');
    var self = this;
    return r.map(function (x) { return self._piega(x); }).join('\r\n') + '\r\n';
  },

  /**
   * Legge un file .ics: restituisce proposte
   * [{ data, inizio, fine, titolo, note, ripeti, finoAl }] e quante ne ha saltate
   * (impegni di tutto il giorno). Gli orari in UTC (con Z) diventano ora locale.
   */
  leggi: function (testo) {
    var D = App.Date, righe = String(testo).replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    var out = [], saltati = 0, ev = null;
    var togliEsc = function (s) { return s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1'); };
    var quando = function (val, utc) {
      var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(val);
      if (!m) return null;
      if (!m[4]) return { data: m[1] + '-' + m[2] + '-' + m[3], ora: null };
      var d = utc ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]))
                  : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
      return { data: D.aStr(d), ora: D.hhmm(d.getHours() * 60 + d.getMinutes()) };
    };
    righe.forEach(function (r) {
      if (r === 'BEGIN:VEVENT') { ev = {}; return; }
      if (r === 'END:VEVENT') {
        if (ev && ev.inizio && ev.inizio.ora) {
          var fine = ev.fine && ev.fine.ora && ev.fine.data === ev.inizio.data ? ev.fine.ora : null;
          var p = { data: ev.inizio.data, inizio: ev.inizio.ora,
                    fine: fine || D.hhmm(Math.min(D.minuti(ev.inizio.ora) + App.Config.durataPredefinita, 23 * 60 + 59)),
                    titolo: ev.titolo || 'Impegno', note: ev.note || '', ripeti: false, finoAl: '' };
          if (ev.rrule && /FREQ=WEEKLY/.test(ev.rrule) && !/INTERVAL=[2-9]/.test(ev.rrule)) {
            p.ripeti = true;
            var u = /UNTIL=(\d{8})/.exec(ev.rrule);
            if (u) p.finoAl = u[1].slice(0, 4) + '-' + u[1].slice(4, 6) + '-' + u[1].slice(6, 8);
          }
          out.push(p);
        } else if (ev) saltati++;
        ev = null;
        return;
      }
      if (!ev) return;
      var i = r.indexOf(':');
      if (i < 0) return;
      var nome = r.slice(0, i).toUpperCase(), val = r.slice(i + 1);
      var chiave = nome.split(';')[0];
      if (chiave === 'DTSTART') ev.inizio = quando(val, /Z$/.test(val));
      else if (chiave === 'DTEND') ev.fine = quando(val, /Z$/.test(val));
      else if (chiave === 'SUMMARY') ev.titolo = togliEsc(val).trim();
      else if (chiave === 'DESCRIPTION') ev.note = togliEsc(val).trim();
      else if (chiave === 'RRULE') ev.rrule = val;
    });
    return { proposte: out, saltati: saltati };
  },

  /** Nome del file: solo lettere, numeri, trattini. */
  nomeFile: function (v) {
    var t = String(v.titolo || 'impegno').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'impegno';
    return v.data + '_' + t + '.ics';
  }
};
