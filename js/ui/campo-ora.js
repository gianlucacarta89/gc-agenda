/* =====================================================================
 * ui/campo-ora.js
 * Cosa fa:   al posto del selettore dell'ora del browser (il quadrante,
 *            scomodo sul tablet) mostra due menu semplici: ore e minuti
 *            (al minuto, es. 16:22; con step="900" sul campo, ogni 15 minuti). Il campo originale resta nascosto e
 *            tiene il valore 'HH:MM': il resto dell'app non cambia.
 *            Si applica da solo a ogni campo dell'ora che compare.
 * Dipende:   config.js
 * Usato da:  avvio.js (avvia); vale per tutte le finestre
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.CampoOra = {
  _valore: Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'),

  avvia: function () {
    var self = this;
    this.migliora(document);
    new MutationObserver(function (cambi) {
      cambi.forEach(function (m) {
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1) self.migliora(n); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  },

  migliora: function (radice) {
    var self = this;
    var campi = radice.matches && radice.matches('input[type=time]') ? [radice] : radice.querySelectorAll('input[type=time]');
    Array.prototype.forEach.call(campi, function (i) { self._uno(i); });
  },

  _due: function (n) { return (n < 10 ? '0' : '') + n; },

  _uno: function (inp) {
    if (inp.dataset.ora) return;
    inp.dataset.ora = '1';
    var self = this, C = App.Config, V = this._valore;
    var box = document.createElement('span');
    box.className = 'campo-ora';
    var ore = document.createElement('select'), min = document.createElement('select');
    ore.setAttribute('aria-label', 'Ore'); min.setAttribute('aria-label', 'Minuti');
    var opz = '<option value="">--</option>';
    for (var h = C.oraInizio; h <= C.oraFine; h++) opz += '<option value="' + this._due(h) + '">' + this._due(h) + '</option>';
    ore.innerHTML = opz;
    // passo dei minuti dall'attributo step (in secondi) del campo: es. step="900" = ogni 15 minuti
    this._minuti(min, Math.max(1, Math.round((+inp.getAttribute('step') || 60) / 60)));
    var due = document.createElement('b');
    due.textContent = ':';
    box.appendChild(ore); box.appendChild(due); box.appendChild(min);
    inp.classList.add('ora-nascosta');
    inp.parentNode.insertBefore(box, inp.nextSibling);

    // dal campo ai menu
    var mostra = function () {
      var p = /^(\d{2}):(\d{2})$/.exec(V.get.call(inp) || '');
      if (p && !ore.querySelector('option[value="' + p[1] + '"]')) ore.insertAdjacentHTML('beforeend', '<option value="' + p[1] + '">' + p[1] + '</option>');
      if (p && !min.querySelector('option[value="' + p[2] + '"]')) min.insertAdjacentHTML('beforeend', '<option value="' + p[2] + '">' + p[2] + '</option>');
      ore.value = p ? p[1] : '';
      min.value = p ? p[2] : '';
      ore.disabled = min.disabled = inp.disabled;
    };
    // dai menu al campo: avvisa chi ascolta il campo (es. la fine che segue l'inizio)
    var scrivi = function () {
      if (!ore.value) return;
      if (!min.value) min.value = '00';
      V.set.call(inp, ore.value + ':' + min.value);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    };
    ore.addEventListener('change', scrivi);
    min.addEventListener('change', scrivi);
    // quando l'app cambia il valore da sola, i menu si aggiornano
    Object.defineProperty(inp, 'value', {
      configurable: true,
      get: function () { return V.get.call(this); },
      set: function (v) { V.set.call(this, v); mostra(); }
    });
    new MutationObserver(mostra).observe(inp, { attributes: true, attributeFilter: ['disabled'] });
    inp._mostraOra = mostra;
    inp._menuMinuti = min;
    mostra();
  },

  _minuti: function (sel, passo) {
    var opz = '<option value="">--</option>';
    for (var m = 0; m < 60; m += passo) opz += '<option value="' + this._due(m) + '">' + this._due(m) + '</option>';
    sel.innerHTML = opz;
  },

  /** Cambia il passo dei minuti di un campo già trasformato (es. 15 per i personal, 1 per gli altri). */
  passo: function (inp, minuti) {
    if (!inp) return;
    inp.setAttribute('step', minuti * 60);
    if (!inp._menuMinuti) return this._uno(inp);   // non ancora trasformato: lo fa adesso, con il passo giusto
    this._minuti(inp._menuMinuti, minuti);
    inp._mostraOra();
  }
};
