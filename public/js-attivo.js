// Segna che il JS gira, PRIMA della prima pittura: gli stati di partenza
// delle animazioni sono agganciati alla classe .js, e senza JS il contenuto
// resta visibile. Sta in un file e non inline perche' la CSP (script-src
// 'self') blocca ogni script inline.
document.documentElement.classList.add('js');
