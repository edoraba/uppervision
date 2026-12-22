/**
 * I campi obbligatori o sbagliati lo dicono sotto il campo, con parole nostre,
 * al posto del fumetto del browser. Le regole restano quelle dell'HTML
 * (`required`, `minlength`, `pattern`, `type`): qui cambia solo come si leggono.
 */
type Campo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function perche(c: Campo): string {
  const v = c.validity;
  if (v.valueMissing) return c.type === 'checkbox' ? 'Spunta la casella per continuare.' : c.type === 'file' ? 'Scegli almeno un file.' : 'Questo campo serve.';
  if (v.typeMismatch) return c.type === 'email' ? 'Scrivi un indirizzo email completo.' : 'Il valore non è nella forma giusta.';
  if (v.tooShort) return `Servono almeno ${String((c as HTMLInputElement).minLength)} caratteri.`;
  if (v.patternMismatch) return c.name === 'anno' ? 'Scrivi l’anno con quattro cifre.' : c.name === 'slug' ? 'Solo lettere minuscole, numeri e trattini.' : 'Il valore non è nella forma giusta.';
  return 'Controlla questo campo.';
}

const togli = (c: Campo) => {
  const id = c.dataset.errore;
  if (!id) return;
  document.getElementById(id)?.remove();
  delete c.dataset.errore;
  c.removeAttribute('aria-invalid');
  c.removeAttribute('aria-describedby');
};

let primo = false;
let n = 0;
document.addEventListener(
  'invalid',
  (e) => {
    const c = e.target as Campo;
    e.preventDefault();
    togli(c);
    const detto = document.createElement('p');
    detto.className = 'errore-campo';
    detto.id = c.dataset.errore = `errore-${String(++n)}`;
    detto.textContent = perche(c);
    c.setAttribute('aria-invalid', 'true');
    c.setAttribute('aria-describedby', detto.id);
    // sotto il campo; in una riga con un bottone accanto, sotto la riga
    (c.closest('.nuovo-lavoro, .spunta, .campo-file, .con-prefisso') ?? c).after(detto);
    // il primo riceve il fuoco, dopo che il banco ha aperto la scheda giusta
    if (primo) return;
    primo = true;
    setTimeout(() => {
      primo = false;
      c.focus();
    }, 0);
  },
  true
);
for (const t of ['input', 'change']) document.addEventListener(t, (e) => togli(e.target as Campo), true);
