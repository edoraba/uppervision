/**
 * Dal modulo della scheda di un lavoro ai suoi dati: lo usano il salvataggio
 * (src/pages/admin/lavori/[id].astro) e l'anteprima dal vivo
 * (src/pages/admin/anteprima/vivo.json.ts). Il corpo arriva come JSON
 * dall'editor.
 */
import { CAMPI_SCHEDA } from './dati';
import { ErroreLavori } from './deposito';
import { testo } from '../richiesta';

/** Il modulo in dati del lavoro. Il corpo arriva come JSON dall'editor. */
export function leggiModuloLavoro(m: FormData) {
  const t = (n: string, max = 500) => testo(m, n, max);
  let corpo: unknown = null;
  const grezzo = t('corpo', 400_000);
  if (grezzo) {
    try {
      corpo = JSON.parse(grezzo);
    } catch {
      throw new ErroreLavori('Il contenuto della pagina non si è salvato bene: ricarica la pagina e riprova.');
    }
  }
  const anno = Number(t('anno', 4));
  const dati = {
    titolo: t('titolo', 120),
    servizio: t('servizio', 60),
    settore: t('settore', 60),
    luogo: t('luogo', 80),
    anno: Number.isInteger(anno) && anno > 0 ? anno : null,
    cliente: t('cliente', 120),
    clienteCitabile: m.get('clienteCitabile') === 'si',
    copertina: t('copertina', 40) || null,
    // galleria e scheda non sono più nel modulo (sono blocchi del corpo): si
    // leggono per una pagina della dashboard aperta prima dell'aggiornamento
    galleria: t('galleria', 2000).split(',').filter(Boolean),
    corpo,
    scheda: Object.fromEntries(CAMPI_SCHEDA.map((c) => [c.chiave, t(`scheda_${c.chiave}`, 160)])),
    seoTitolo: t('seoTitolo', 70),
    seoDescrizione: t('seoDescrizione', 170),
    parolaChiave: t('parolaChiave', 60),
    segnaposto: m.get('segnaposto') === 'si',
  };
  const c = Number(t('cornice', 1));
  return { dati, slug: t('slug', 80), cornice: c >= 1 && c <= 3 ? c : null };
}
