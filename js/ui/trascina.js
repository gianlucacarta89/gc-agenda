/* =====================================================================
 * ui/trascina.js
 * Cosa fa:   spostamento degli impegni trascinandoli nella griglia.
 *            Mouse: si trascina subito. Tablet/telefono: si tiene premuto
 *            un attimo (0,45 s), poi si trascina. Scatta di 5 minuti.
 * Dipende:   config.js, core/date.js, ui/settimana.js, ui/scheda-impegno.js
 * Usato da:  ui/settimana.js (collega la griglia)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Trascina = {
  appenaTrascinato: false,   // evita che il rilascio apra la scheda
  _s: null,                  // stato del trascinamento in corso

  collega: function (box) {
    var self = this;
    this._box = box;

    // ---- mouse
    box.addEventListener('mousedown', function (e) {
      var b = e.target.closest('.blocco');
      if (!b || e.button !== 0) return;
      self._s = { blocco: b, x: e.clientX, y: e.clientY, y0: e.clientY, attivo: false };
    });
    document.addEventListener('mousemove', function (e) {
      var s = self._s;
      if (!s) return;
      if (!s.attivo && Math.abs(e.clientX - s.x) + Math.abs(e.clientY - s.y) > 6) self._inizia(e.clientX, e.clientY);
      if (s.attivo) { e.preventDefault(); self._muovi(e.clientX, e.clientY); }
    });
    document.addEventListener('mouseup', function () {
      var s = self._s;
      self._s = null;
      if (s && s.attivo) self._rilascia(s);
    });

    // ---- tocco (pressione lunga)
    box.addEventListener('touchstart', function (e) {
      var b = e.target.closest('.blocco');
      if (!b || e.touches.length !== 1) return;
      var t = e.touches[0];
      var s = self._s = { blocco: b, x: t.clientX, y: t.clientY, y0: t.clientY, attivo: false, tocco: true };
      s.timer = setTimeout(function () {
        if (self._s !== s) return;
        if (navigator.vibrate) navigator.vibrate(30);
        self._inizia(s.x, s.y);
      }, 450);
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      var s = self._s;
      if (!s || !s.tocco) return;
      var t = e.touches[0];
      if (!s.attivo) {
        if (Math.abs(t.clientX - s.x) + Math.abs(t.clientY - s.y) > 10) { clearTimeout(s.timer); self._s = null; }
        else { s.x = t.clientX; s.y = t.clientY; }
        return;
      }
      e.preventDefault();
      self._muovi(t.clientX, t.clientY);
    }, { passive: false });
    var fine = function (e) {
      var s = self._s;
      if (!s || !s.tocco) return;
      clearTimeout(s.timer);
      self._s = null;
      if (s.attivo) { e.preventDefault(); self._rilascia(s); }
    };
    document.addEventListener('touchend', fine, { passive: false });
    document.addEventListener('touchcancel', fine, { passive: false });
  },

  _inizia: function (x, y) {
    var s = this._s, W = App.UI.Settimana, D = App.Date;
    s.ev = W.eventi[s.blocco.dataset.chiave];
    if (!s.ev) { this._s = null; return; }
    s.durata = D.minuti(s.ev.fine) - D.minuti(s.ev.inizio);
    var col = s.blocco.parentNode;
    s.presa = W.minutiDaY(col, s.y0, 1) - D.minuti(s.ev.inizio);   // punto in cui si è "afferrato"
    s.attivo = true;
    s.blocco.classList.add('trascinato');
    s.fantasma = s.blocco.cloneNode(true);
    s.fantasma.classList.remove('trascinato');
    s.fantasma.classList.add('fantasma');
    s.fantasma.style.left = '1px';
    s.fantasma.style.width = 'calc(100% - 2px)';
    s.fantasma.insertAdjacentHTML('beforeend', '<span class="f-dove"></span>');
    col.appendChild(s.fantasma);
    this._muovi(x, y);
  },

  _muovi: function (x, y) {
    var s = this._s, C = App.Config, D = App.Date, W = App.UI.Settimana;
    var cols = this._box.querySelectorAll('.ag-colonna');
    var col = cols[0];
    for (var i = 0; i < cols.length; i++) {
      var r = cols[i].getBoundingClientRect();
      if (x >= r.left) col = cols[i];
    }
    var p = C.passoTrascina;
    var m = W.minutiDaY(col, y, 1) - s.presa;
    m = Math.round(m / p) * p;
    m = Math.max(C.oraInizio * 60, Math.min(m, C.oraFine * 60 - s.durata));
    s.data = col.dataset.data;
    s.inizio = D.hhmm(m);
    if (s.fantasma.parentNode !== col) col.appendChild(s.fantasma);
    s.fantasma.style.top = W.pct(m);
    s.fantasma.querySelector('.f-dove').textContent = D.breve(s.data) + ' · ' + s.inizio + '–' + D.hhmm(m + s.durata);

    // scorrimento automatico vicino ai bordi
    var rb = this._box.getBoundingClientRect();
    if (y < rb.top + 60) this._box.scrollTop -= 14;
    else if (y > rb.bottom - 40) this._box.scrollTop += 14;
  },

  _rilascia: function (s) {
    var self = this;
    s.fantasma.remove();
    s.blocco.classList.remove('trascinato');
    self.appenaTrascinato = true;
    setTimeout(function () { self.appenaTrascinato = false; }, 350);
    if (s.data === s.ev.data && s.inizio === s.ev.inizio) return;
    App.UI.Scheda.sposta(s.ev, s.data, s.inizio);
  }
};
