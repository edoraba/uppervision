/**
 * Dai moduli del pannello ai dati delle voci e delle persone. Le righe che si
 * ripetono (consegne, domande, servizi di un settore, strumenti) arrivano come
 * campi con lo stesso nome, nell'ordine della pagina: una riga tutta vuota si
 * scarta. Gli elenchi semplici (formati, clienti, voci delle consegne) sono
 * un'area di testo, una voce per riga. La forma la controlla poi lo schema.
 */
import type { Voce } from './dati';

// ben oltre i massimi degli schemi: un testo troppo lungo arriva allo schema
// intero, e lo schema dice quale campo è lungo invece di tagliarlo in silenzio
const TETTO = 5000;

const uno = (m: FormData, nome: string) => {
  const v = m.get(nome);
  return typeof v === 'string' ? v.trim().slice(0, TETTO) : '';
};
const tutti = (m: FormData, nome: string) => m.getAll(nome).map((v) => (typeof v === 'string' ? v.trim().slice(0, TETTO) : ''));
const facoltativo = (m: FormData, nome: string) => uno(m, nome) || null;
const righe = (m: FormData, nome: string) =>
  uno(m, nome)
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean);

/** Righe ripetute: un oggetto per riga, con i campi dati. */
function ripetute<K extends string>(m: FormData, prefisso: string, campi: readonly K[]): Record<K, string>[] {
  const colonne = campi.map((c) => tutti(m, `${prefisso}_${c}`));
  const n = Math.max(0, ...colonne.map((c) => c.length));
  const fuori: Record<K, string>[] = [];
  for (let i = 0; i < n; i++) {
    const riga = Object.fromEntries(campi.map((c, k) => [c, colonne[k]![i] ?? ''])) as Record<K, string>;
    if (campi.some((c) => riga[c])) fuori.push(riga);
  }
  return fuori;
}

export function leggiModuloVoce(v: Voce, m: FormData): Record<string, unknown> {
  const seo = { seoTitolo: facoltativo(m, 'seoTitolo'), seoDescrizione: facoltativo(m, 'seoDescrizione'), parolaChiave: facoltativo(m, 'parolaChiave') };
  switch (v.tipo) {
    case 'servizio':
      return {
        descrizione: uno(m, 'descrizione'),
        foto: facoltativo(m, 'foto'),
        apertura: uno(m, 'apertura'),
        consegne: ripetute(m, 'consegne', ['titolo', 'nota'] as const),
        fasi: [1, 2, 3, 4].map((n) => uno(m, `fase_${String(n)}`)),
        formati: righe(m, 'formati'),
        settori: tutti(m, 'settori').filter(Boolean),
        domande: ripetute(m, 'domande', ['d', 'r'] as const),
        ...seo,
      };
    case 'settore':
      return {
        foto: facoltativo(m, 'foto'),
        problema: uno(m, 'problema'),
        servizi: ripetute(m, 'servizi', ['slug', 'perche'] as const),
        ...seo,
      };
    case 'metodo':
      return {
        fasi: [1, 2, 3, 4].map((n) => ({
          titolo: uno(m, `fase_${String(n)}_titolo`),
          testo: uno(m, `fase_${String(n)}_testo`),
          dato: uno(m, `fase_${String(n)}_dato`),
          foto: facoltativo(m, `fase_${String(n)}_foto`),
        })),
        consegne: [1, 2].map((n) => ({ per: uno(m, `consegne_${String(n)}_per`), voci: righe(m, `consegne_${String(n)}_voci`) })),
      };
    case 'studio':
      return {
        strumenti: ripetute(m, 'strumenti', ['titolo', 'testo'] as const),
        clienti: righe(m, 'clienti'),
      };
  }
}

export function leggiModuloPersona(m: FormData) {
  return {
    dati: {
      nome: uno(m, 'nome'),
      ruolo: uno(m, 'ruolo'),
      riga: facoltativo(m, 'riga'),
      foto: facoltativo(m, 'foto'),
      attestato: facoltativo(m, 'attestato'),
      albo: facoltativo(m, 'albo'),
    },
    visibile: m.get('visibile') === 'si',
  };
}
