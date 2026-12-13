/* =====================================================================
 * dati/leggi-file.js
 * Cosa fa:   riconosce il tipo di file e ne estrae il testo con il lettore
 *            giusto. I .ics si restituiscono così come sono (li legge
 *            servizi/ics.js).
 * Dipende:   dati/leggi-pdf.js, dati/leggi-word.js, dati/leggi-immagine.js
 * Usato da:  ui/importa.js, ui/orario-scuola.js
 * ===================================================================== */
window.App = window.App || {};

App.LeggiFile = {
  ACCETTATI: '.pdf,.docx,.jpg,.jpeg,.png,.webp,.txt,.ics,image/*,application/pdf',

  /**
   * Risolve { tipo: 'testo' | 'ics', testo } oppure rifiuta con un messaggio chiaro.
   * opz.tabella: le foto sono tabelle (orario scolastico).
   */
  leggi: function (file, avanzamento, opz) {
    var nome = (file.name || '').toLowerCase(), est = nome.split('.').pop();
    avanzamento = avanzamento || function () {};
    if (est === 'pdf' || file.type === 'application/pdf')
      return App.LeggiPdf.leggi(file, avanzamento).then(function (t) { return { tipo: 'testo', testo: t }; });
    if (est === 'docx')
      return App.LeggiWord.leggi(file, avanzamento).then(function (t) { return { tipo: 'testo', testo: t }; });
    if (est === 'doc')
      return Promise.reject(new Error('I vecchi file .doc non si possono leggere: aprilo con Word e salvalo come .docx o PDF.'));
    if (/^image\//.test(file.type) || /^(jpe?g|png|webp)$/.test(est))
      return App.LeggiImmagine.leggi(file, avanzamento, opz).then(function (t) { return { tipo: 'testo', testo: t }; });
    if (est === 'ics') return file.text().then(function (t) { return { tipo: 'ics', testo: t }; });
    if (est === 'txt' || /^text\//.test(file.type)) return file.text().then(function (t) { return { tipo: 'testo', testo: t }; });
    return Promise.reject(new Error('Tipo di file non letto. Usa PDF, Word (.docx), foto (JPG, PNG), .ics o .txt.'));
  }
};
