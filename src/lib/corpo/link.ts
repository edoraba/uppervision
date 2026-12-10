/**
 * Quali link può avere un testo del pannello. Sta da solo, senza Zod, perché
 * lo usa anche l'editor nel browser (src/scripts/pannello/editor/).
 * Ammessi: pagine del sito, http(s), email, telefono. Niente javascript:,
 * data: o indirizzi che iniziano con //.
 */
export function hrefValido(h: string): boolean {
  if (h.length > 600) return false;
  if (/^\/(?!\/)/.test(h)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return true;
  if (/^tel:\+?[0-9 ().-]{4,}$/i.test(h)) return true;
  try {
    const u = new URL(h);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
