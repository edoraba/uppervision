/**
 * Richiesta di preventivo (/contatti/). Precompila da ?servizio= e ?settore=,
 * invia in JSON a /api/preventivo/ e mostra la conferma nella pagina. Se la
 * consegna non è disponibile (503, rete giù) prepara un'email già compilata
 * con gli stessi campi: la richiesta non si perde mai. Senza JS il modulo fa
 * un POST classico verso la stessa route.
 */
import { gsap, $, $$, onPage, ridotto } from './motore';

const ERRORI: Record<string, string> = {
  nome: 'Manca il nome.',
  email: 'L’email non sembra giusta.',
  descrizione: 'Raccontateci almeno in due righe il luogo e il lavoro.',
  privacy: 'Serve il consenso per potervi rispondere.',
  troppe: 'Troppe richieste in poco tempo: riprovate tra qualche minuto o scriveteci.',
  modulo: 'Qualcosa non ha funzionato.',
};

onPage(() => {
  const form = $<HTMLFormElement>('[data-modulo]');
  if (!form) return;
  const esito = $('[data-esito]', form)!;
  const invia = $<HTMLButtonElement>('[data-invia]', form)!;
  const testoInvia = $('[data-invia-testo]', form)!;
  const grazie = $('[data-grazie]');
  const email = form.dataset.email ?? '';

  // precompila
  const q = new URLSearchParams(location.search);
  const servizio = q.get('servizio');
  if (servizio) {
    const c = $<HTMLInputElement>(`input[name="servizi"][value="${CSS.escape(servizio)}"]`, form);
    if (c) c.checked = true;
  }
  const settore = q.get('settore');
  const scelta = $<HTMLSelectElement>('select[name="settore"]', form);
  if (settore && scelta && [...scelta.options].some((o) => o.value === settore)) scelta.value = settore;
  if (q.get('esito') === 'non-disponibile') mailto(null);
  else if (q.get('esito') === 'errore') esito.textContent = ERRORI.modulo + ' Controllate i campi e riprovate.';

  function campi() {
    const d = new FormData(form!);
    return {
      servizi: d.getAll('servizi').map(String),
      settore: String(d.get('settore') ?? ''),
      luogo: String(d.get('luogo') ?? ''),
      periodo: String(d.get('periodo') ?? ''),
      descrizione: String(d.get('descrizione') ?? ''),
      nome: String(d.get('nome') ?? ''),
      email: String(d.get('email') ?? ''),
      telefono: String(d.get('telefono') ?? ''),
      privacy: d.get('privacy') ? 'si' : '',
      sito: String(d.get('sito') ?? ''),
    };
  }

  function mailto(c: ReturnType<typeof campi> | null) {
    let href = `mailto:${email}`;
    if (c) {
      const servizi = $$<HTMLInputElement>('input[name="servizi"]:checked', form!).map((i) => i.nextElementSibling?.textContent ?? i.value);
      const corpo = [
        servizi.length ? `Servizi: ${servizi.join(', ')}` : '',
        c.luogo && `Luogo: ${c.luogo}`,
        c.periodo && `Periodo: ${c.periodo}`,
        c.telefono && `Telefono: ${c.telefono}`,
        '',
        c.descrizione,
        '',
        c.nome,
      ].filter((r, k, a) => r !== '' || (k > 0 && a[k - 1] !== '')).join('\n');
      href += `?subject=${encodeURIComponent(`Richiesta di preventivo, ${c.nome}`)}&body=${encodeURIComponent(corpo)}`;
    }
    // costruito con il DOM, mai con innerHTML: i campi sono testo dell'utente
    const a = document.createElement('a');
    a.href = href;
    a.textContent = 'Apri l’email già compilata';
    esito.replaceChildren('Il modulo in questo momento non riesce a inviare. ', a, ` oppure scriveteci a ${email}.`);
  }

  function segna(errori: string[]) {
    $$('[aria-invalid]', form!).forEach((e) => e.removeAttribute('aria-invalid'));
    errori.forEach((k) => $(`[name="${k}"]`, form!)?.setAttribute('aria-invalid', 'true'));
    const primo = errori.map((k) => $<HTMLElement>(`[name="${k}"]`, form!)).find(Boolean);
    primo?.focus();
  }

  function conferma() {
    if (!grazie) return;
    form!.hidden = true;
    grazie.hidden = false;
    grazie.focus({ preventScroll: true });
    grazie.scrollIntoView({ block: 'center', behavior: ridotto() ? 'auto' : 'smooth' });
    if (!ridotto()) gsap.from($$(':scope > *', grazie), { yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.06 });
  }

  async function manda(e: SubmitEvent) {
    e.preventDefault();
    if (!form!.reportValidity()) return;
    const c = campi();
    invia.setAttribute('aria-busy', 'true');
    testoInvia.textContent = 'Invio in corso';
    esito.textContent = '';
    try {
      const r = await fetch(form!.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(c),
      });
      const j = (await r.json().catch(() => ({}))) as { esito?: string; errori?: string[] };
      if (r.ok && j.esito === 'ok') return conferma();
      if (r.status === 422 || r.status === 429 || r.status === 400) {
        const errori = j.errori ?? ['modulo'];
        esito.textContent = errori.map((k) => ERRORI[k] ?? ERRORI.modulo).join(' ');
        segna(errori.filter((k) => k in ERRORI && k !== 'troppe' && k !== 'modulo'));
        return;
      }
      mailto(c);
    } catch {
      mailto(c);
    } finally {
      invia.removeAttribute('aria-busy');
      testoInvia.textContent = 'Invia la richiesta';
    }
  }

  const f = (e: Event) => void manda(e as SubmitEvent);
  form.addEventListener('submit', f);
  return () => form.removeEventListener('submit', f);
});
