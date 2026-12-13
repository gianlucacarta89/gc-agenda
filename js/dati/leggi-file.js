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
   * Risolve { tipo: 'testo' | 'ics', testo, righe?, griglia? } oppure rifiuta
   * con un messaggio chiaro. opz.tabella: il file è una tabella (orario
   * scolastico): si leggono anche le posizioni (foto, PDF) o le celle (Word).
   */
  leggi: function (file, avanzamento, opz) {
    var nome = (file.name || '').toLowerCase(), est = nome.split('.').pop();
    var tabella = !!(opz && opz.tabella);
    avanzamento = avanzamento || function () {};
    var comeTesto = function (t) { return typeof t === 'string' ? { tipo: 'testo', testo: t } : { tipo: 'testo', testo: t.testo, righe: t.righe, griglia: t.griglia }; };
    if (est === 'pdf' || file.type === 'application/pdf')
      return App.LeggiPdf.leggi(file, avanzamento, { tabella: tabella }).then(comeTesto);
    if (est === 'docx')
      return (tabella ? App.LeggiWord.leggiTabella(file, avanzamento) : App.LeggiWord.leggi(file, avanzamento)).then(comeTesto);
    if (est === 'doc')
      return Promise.reject(new Error('I vecchi file .doc non si possono leggere: aprilo con Word e salvalo come .docx o PDF.'));
    if (/^image\//.test(file.type) || /^(jpe?g|png|webp)$/.test(est))
      return (tabella ? App.LeggiImmagine.leggiTabella(file, avanzamento) : App.LeggiImmagine.leggi(file, avanzamento)).then(comeTesto);
    if (est === 'ics') return file.text().then(function (t) { return { tipo: 'ics', testo: t }; });
    if (est === 'txt' || /^text\//.test(file.type)) return file.text().then(comeTesto);
    return Promise.reject(new Error('Tipo di file non letto. Usa PDF, Word (.docx), foto (JPG, PNG), .ics o .txt.'));
  }
};
