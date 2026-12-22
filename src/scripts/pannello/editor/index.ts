/**
 * L'editor del testo lungo del pannello: Tiptap senza framework, con la
 * barra, i comandi e i blocchi nostri (deciso il 10-12-2026). Scrive il
 * documento JSON in un campo nascosto del modulo; il server lo valida con
 * lo schema chiuso di src/lib/corpo/documento.ts e ne fa l'HTML del sito.
 *
 * Ammessi: paragrafi, due livelli di titoletto, rilievo e accento (sul sito
 * sono toni, non grassetto e corsivo), link, elenchi, citazione con fonte,
 * separatore, foto dalla libreria, numeri in evidenza, blocchi animati,
 * provini e scheda tecnica. Tutto il resto,
 * anche incollato da Word o da un sito, si perde nell'incollare.
 */
import { Editor, Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { ListItem } from '@tiptap/extension-list';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { hrefValido } from '../../../lib/corpo/link';
import { scegliFoto } from '../selettore';
import { Citazione, Consegna, Dati, Foto, Luogo, Provini, Scheda, Sequenza } from './nodi';
import { StatoSezioni, creaStruttura } from './struttura';

/** Come MAX_PROVINI nello schema (src/lib/corpo/documento.ts), che qui porterebbe con sé tutto zod. */
const MAX_PROVINI = 40;

/** Ctrl+K apre il campo del link, come nei programmi di scrittura. */
const ScorciatoieNostre = (apriLink: () => void) =>
  Extension.create({
    name: 'scorciatoieNostre',
    addKeyboardShortcuts() {
      return {
        'Mod-k': () => {
          apriLink();
          return true;
        },
      };
    },
  });

/** `struttura` è il riquadro con l'elenco delle sezioni (./struttura.ts), se la pagina ce l'ha. */
export function creaEditor(radice: HTMLElement, cambiato: () => void, struttura?: HTMLElement | null): Editor | null {
  const area = radice.querySelector<HTMLElement>('[data-area]');
  const campo = radice.querySelector<HTMLInputElement>('[data-corpo]');
  const barra = radice.querySelector<HTMLElement>('[data-barra]');
  const pannelloLink = radice.querySelector<HTMLElement>('[data-pannello-link]');
  const href = radice.querySelector<HTMLInputElement>('[data-link-href]');
  const erroreLink = radice.querySelector<HTMLElement>('[data-link-errore]');
  const conta = radice.querySelector<HTMLElement>('[data-conta]');
  if (!area || !campo || !barra || !pannelloLink || !href || !erroreLink) return null;

  let iniziale: unknown = null;
  try {
    iniziale = campo.value ? JSON.parse(campo.value) : null;
  } catch {
    iniziale = null;
  }

  const apriLink = () => {
    const attuale = editor.getAttributes('link').href as string | undefined;
    href.value = attuale ?? '';
    erroreLink.textContent = '';
    pannelloLink.hidden = false;
    href.focus();
    href.select();
  };
  const chiudiLink = () => {
    pannelloLink.hidden = true;
    editor.commands.focus();
  };
  const applicaLink = () => {
    const v = href.value.trim();
    if (!v) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      pannelloLink.hidden = true;
      return;
    }
    // un indirizzo scritto senza https:// lo completiamo noi
    const pieno = /^(www\.|[a-z0-9-]+\.[a-z]{2,}(\/|$))/i.test(v) ? `https://${v}` : /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? `mailto:${v}` : v;
    if (!hrefValido(pieno)) {
      erroreLink.textContent = 'Indirizzo non valido: usa https://…, una pagina del sito come /servizi/fotografia/, mailto: o tel:.';
      return;
    }
    if (editor.state.selection.empty && !editor.isActive('link')) {
      editor.chain().focus().insertContent({ type: 'text', text: v, marks: [{ type: 'link', attrs: { href: pieno } }] }).run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: pieno }).run();
    }
    pannelloLink.hidden = true;
  };

  const editor: Editor = new Editor({
    element: area,
    content: iniziale ?? '',
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        listItem: false,
        code: false,
        codeBlock: false,
        strike: false,
        underline: false,
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          defaultProtocol: 'https',
          isAllowedUri: (url) => hrefValido(url),
          // il sito decide da sé target e rel (documento.ts): qui non servono
          HTMLAttributes: { target: null, rel: null, class: null },
        },
      }),
      // una voce di elenco è fatta di paragrafi: niente elenchi dentro elenchi
      ListItem.extend({ content: 'paragraph+' }),
      Citazione,
      Foto,
      Dati,
      Luogo,
      Consegna,
      Sequenza,
      Provini,
      Scheda,
      StatoSezioni,
      Placeholder.configure({
        placeholder: 'Racconta il lavoro: il luogo, la quota scelta, la luce e che cosa avete consegnato. Il primo paragrafo esce grande.',
        emptyEditorClass: 'vuoto-segno',
      }),
      CharacterCount,
      ScorciatoieNostre(() => apriLink()),
    ],
    editorProps: {
      attributes: { 'aria-label': 'Contenuto della pagina del lavoro', 'aria-multiline': 'true', role: 'textbox', spellcheck: 'true', lang: 'it' },
    },
    onUpdate: () => {
      scrivi();
      cambiato();
    },
    onTransaction: () => stato(),
  });

  const scrivi = () => {
    campo.value = editor.isEmpty ? '' : JSON.stringify(ripulisci(editor.getJSON()));
  };

  // la barra: ogni bottone un comando, con lo stato acceso dove ha senso
  /** Un blocco nuovo con dei campi: si scrive subito nel primo. Il `focus` di Tiptap arriva un fotogramma dopo e lo toglierebbe. */
  const nelCampo = (aggiungi: () => boolean) => {
    const prima = new Set(editor.view.dom.children);
    if (!aggiungi()) return;
    const nuovo = [...editor.view.dom.children].find((x) => !prima.has(x) && x.querySelector('input, textarea'));
    nuovo?.querySelector<HTMLElement>('input, textarea')?.focus();
  };
  const comandi: Record<string, { fai: () => void; acceso?: () => boolean; puo?: () => boolean }> = {
    annulla: { fai: () => editor.chain().focus().undo().run(), puo: () => editor.can().undo() },
    ripeti: { fai: () => editor.chain().focus().redo().run(), puo: () => editor.can().redo() },
    paragrafo: { fai: () => editor.chain().focus().setParagraph().run(), acceso: () => editor.isActive('paragraph') },
    titolo2: { fai: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), acceso: () => editor.isActive('heading', { level: 2 }) },
    titolo3: { fai: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), acceso: () => editor.isActive('heading', { level: 3 }) },
    grassetto: { fai: () => editor.chain().focus().toggleBold().run(), acceso: () => editor.isActive('bold'), puo: () => editor.can().toggleBold() },
    accento: { fai: () => editor.chain().focus().toggleItalic().run(), acceso: () => editor.isActive('italic'), puo: () => editor.can().toggleItalic() },
    link: { fai: apriLink, acceso: () => editor.isActive('link') },
    scollega: { fai: () => editor.chain().focus().extendMarkRange('link').unsetLink().run(), puo: () => editor.isActive('link') },
    elenco: { fai: () => editor.chain().focus().toggleBulletList().run(), acceso: () => editor.isActive('bulletList') },
    'elenco-numerato': { fai: () => editor.chain().focus().toggleOrderedList().run(), acceso: () => editor.isActive('orderedList') },
    citazione: { fai: () => editor.chain().focus().attivaCitazione().run(), acceso: () => editor.isActive('blockquote') },
    separatore: { fai: () => editor.chain().focus().setHorizontalRule().run() },
    foto: {
      fai: async () => {
        const scelte = await scegliFoto({ titolo: 'Foto nel testo, fino a tre', massimo: 3, scelte: [] });
        if (scelte?.length) editor.chain().focus().inserisciFoto(scelte).run();
        else editor.commands.focus();
      },
    },
    dati: { fai: () => nelCampo(() => editor.commands.inserisciDati()) },
    luogo: {
      fai: async () => {
        const scelte = await scegliFoto({ titolo: 'La foto del luogo: una, presa dall’alto', massimo: 1, scelte: [] });
        if (scelte?.[0]) editor.chain().focus().inserisciLuogo(scelte[0]).run();
        else editor.commands.focus();
      },
    },
    consegna: { fai: () => nelCampo(() => editor.commands.inserisciConsegna()) },
    sequenza: {
      fai: async () => {
        const scelte = await scegliFoto({ titolo: 'Le foto della sequenza, da due a otto', massimo: 8, scelte: [] });
        if (scelte && scelte.length >= 2) editor.chain().focus().inserisciSequenza(scelte).run();
        else editor.commands.focus();
      },
    },
    provini: {
      fai: async () => {
        const scelte = await scegliFoto({ titolo: 'Le foto dei provini, quante ne vuoi', massimo: MAX_PROVINI, scelte: [] });
        if (scelte?.length) editor.chain().focus().inserisciProvini(scelte).run();
        else editor.commands.focus();
      },
    },
    scheda: { fai: () => nelCampo(() => editor.commands.inserisciScheda()) },
  };
  const bottoni = [...barra.querySelectorAll<HTMLButtonElement>('button[data-comando]')];
  const stato = () => {
    for (const b of bottoni) {
      const c = comandi[b.dataset.comando!];
      if (!c) continue;
      if (c.acceso) b.setAttribute('aria-pressed', String(c.acceso()));
      if (c.puo) b.disabled = !c.puo();
    }
    if (conta) {
      const parole = editor.storage.characterCount.words() as number;
      conta.textContent = parole ? `${String(parole)} ${parole === 1 ? 'parola' : 'parole'}` : '';
    }
  };
  barra.addEventListener('mousedown', (e) => {
    // il clic sulla barra non toglie la selezione dal testo
    if ((e.target as HTMLElement).closest('button')) e.preventDefault();
  });
  barra.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-comando]');
    if (b && !b.disabled) void comandi[b.dataset.comando!]?.fai();
  });
  // la barra si percorre con le frecce, come una barra degli strumenti vera
  bottoni.forEach((b, k) => (b.tabIndex = k === 0 ? 0 : -1));
  barra.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    const k = bottoni.indexOf(document.activeElement as HTMLButtonElement);
    if (k < 0) return;
    e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? bottoni.length - 1 : (k + (e.key === 'ArrowRight' ? 1 : -1) + bottoni.length) % bottoni.length;
    bottoni[k]!.tabIndex = -1;
    bottoni[j]!.tabIndex = 0;
    bottoni[j]!.focus();
  });

  radice.querySelector('[data-link-ok]')?.addEventListener('click', applicaLink);
  radice.querySelector('[data-link-annulla]')?.addEventListener('click', chiudiLink);
  href.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applicaLink();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      chiudiLink();
    }
  });

  // i controlli portano a una sezione: la sua posizione nel documento salvato
  // è la stessa che ha qui (src/scripts/pannello/banco.ts)
  radice.closest('form')?.addEventListener('vai-al-blocco', (e) => {
    const { indice, lampo } = (e as CustomEvent<{ indice: number; lampo: (x: Element) => void }>).detail;
    const { doc } = editor.state;
    if (!doc.childCount) return;
    let pos = 0;
    for (let k = 0; k < Math.min(indice, doc.childCount - 1); k++) pos += doc.child(k).nodeSize;
    const dom = editor.view.nodeDOM(pos);
    if (!(dom instanceof HTMLElement)) return;
    dom.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    lampo(dom);
  });

  scrivi();
  stato();
  if (struttura) creaStruttura(struttura, editor, Object.fromEntries(Object.entries(comandi).map(([k, c]) => [k, () => void c.fai()])));
  return editor;
}

/**
 * Il JSON come lo vuole lo schema del server: il link tiene solo href, e gli
 * attributi vuoti che Tiptap aggiunge da sé si tolgono.
 */
function ripulisci(n: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...n };
  if (Array.isArray(n.content)) out.content = (n.content as Record<string, unknown>[]).map(ripulisci);
  if (Array.isArray(n.marks)) {
    out.marks = (n.marks as { type: string; attrs?: { href?: string } }[]).map((m) =>
      m.type === 'link' ? { type: 'link', attrs: { href: m.attrs?.href ?? '' } } : { type: m.type }
    );
  }
  // lo stato della sezione (./struttura.ts) si scrive solo quando c'è
  const { nascosto, inizio, ...attrs } = (n.attrs ?? {}) as Record<string, unknown>;
  const segni = { ...(nascosto ? { nascosto: true } : {}), ...(inizio ? { inizio: true } : {}) };
  if (n.type === 'listItem' || n.type === 'hardBreak') delete out.attrs;
  else if (n.type === 'paragraph' || n.type === 'bulletList' || n.type === 'horizontalRule') {
    if (Object.keys(segni).length) out.attrs = segni;
    else delete out.attrs;
  } else if (n.type === 'heading') out.attrs = { level: attrs.level, ...segni };
  else if (n.type === 'orderedList') out.attrs = { start: attrs.start ?? 1, ...segni };
  else if (n.attrs) out.attrs = { ...attrs, ...segni };
  return out;
}
