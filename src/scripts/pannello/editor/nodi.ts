/**
 * I blocchi nostri dell'editor, oltre a quelli di Tiptap: citazione con la
 * fonte, foto dalla libreria (una, due o tre, in tre misure), numeri in
 * evidenza, i tre blocchi animati (luogo, consegna, sequenza), i provini e la
 * scheda tecnica. Nomi e attributi devono restare quelli dello schema in
 * src/lib/corpo/documento.ts, che li valida al salvataggio e li trasforma in
 * HTML per il sito.
 *
 * Foto e numeri sono "atomi": si selezionano interi e si modificano dai loro
 * campi, che ProseMirror lascia in pace (stopEvent, ignoreMutation).
 */
import { Node, mergeAttributes, type Editor, type CommandProps } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { vesti } from '../menu';
import { fotoDi, scegliFoto } from '../selettore';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    citazione: { attivaCitazione: () => ReturnType };
    foto: { inserisciFoto: (media: string[]) => ReturnType };
    dati: { inserisciDati: () => ReturnType };
    luogo: { inserisciLuogo: (media: string) => ReturnType };
    consegna: { inserisciConsegna: () => ReturnType };
    sequenza: { inserisciSequenza: (media: string[]) => ReturnType };
    provini: { inserisciProvini: (media: string[]) => ReturnType };
    scheda: { inserisciScheda: () => ReturnType };
  }
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, classe?: string, testo?: string) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo) e.textContent = testo;
  return e;
};

/**
 * Inserisce un blocco. Se è selezionato un blocco intero (una foto, i numeri)
 * il nuovo va dopo, invece di sostituirlo come farebbe insertContent.
 */
function inserisci({ state, commands }: CommandProps, contenuto: Record<string, unknown>) {
  const s = state.selection;
  return s instanceof NodeSelection ? commands.insertContentAt(s.to, contenuto) : commands.insertContent(contenuto);
}

/** Cambia gli attributi del nodo che sta in `pos`, come un passo annullabile. */
function aggiorna(editor: Editor, pos: number | undefined, attrs: Record<string, unknown>) {
  if (pos === undefined) return;
  const nodo = editor.state.doc.nodeAt(pos);
  if (!nodo) return;
  editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...nodo.attrs, ...attrs }));
}

function togli(editor: Editor, pos: number | undefined) {
  if (pos === undefined) return;
  const nodo = editor.state.doc.nodeAt(pos);
  if (nodo) editor.chain().focus().deleteRange({ from: pos, to: pos + nodo.nodeSize }).run();
}

/** Il bottone che toglie una riga: solo la croce, il nome lo leggono i lettori di schermo. */
function croce(nome: string) {
  const b = el('button', 'croce');
  b.type = 'button';
  b.title = nome;
  b.setAttribute('aria-label', nome);
  const icona = document.querySelector<HTMLTemplateElement>('template[data-icona-togli]')?.content.cloneNode(true);
  b.append(icona ?? 'Togli');
  return b;
}

// ── Citazione ────────────────────────────────────────────────────────────

export const Citazione = Node.create({
  name: 'blockquote',
  group: 'block',
  content: 'paragraph+',
  defining: true,
  addAttributes() {
    return {
      fonte: {
        default: null,
        parseHTML: (e) => e.getAttribute('data-fonte') || null,
        renderHTML: (a) => (a.fonte ? { 'data-fonte': a.fonte } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'blockquote' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['blockquote', mergeAttributes(HTMLAttributes), 0];
  },
  addCommands() {
    return {
      attivaCitazione:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name),
    };
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-b': () => this.editor.commands.attivaCitazione() };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const dom = el('figure', 'ed-citazione');
      const testo = el('div', 'testo');
      const fonte = el('input');
      fonte.type = 'text';
      fonte.placeholder = 'Chi lo dice (facoltativo)';
      fonte.maxLength = 160;
      fonte.setAttribute('aria-label', 'Fonte della citazione');
      fonte.className = 'fonte';
      fonte.value = node.attrs.fonte ?? '';
      fonte.addEventListener('change', () => aggiorna(editor, getPos(), { fonte: fonte.value.trim() || null }));
      const piede = el('div', 'piede');
      piede.contentEditable = 'false';
      piede.append(fonte);
      dom.append(testo, piede);
      return {
        dom,
        contentDOM: testo,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          if (document.activeElement !== fonte) fonte.value = n.attrs.fonte ?? '';
          return true;
        },
        stopEvent: (e: Event) => e.target === fonte,
        ignoreMutation: (m) => piede.contains(m.target as globalThis.Node),
      };
    };
  },
});

// ── Foto ─────────────────────────────────────────────────────────────────

const MISURE = [
  ['colonna', 'Nella colonna del testo'],
  ['larga', 'Più larga del testo'],
  ['piena', 'Da bordo a bordo'],
] as const;

export const Foto = Node.create({
  name: 'foto',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      media: { default: [] as string[] },
      didascalia: { default: null },
      misura: { default: 'colonna' },
    };
  },
  parseHTML() {
    return [{ tag: 'figure[data-foto]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['figure', mergeAttributes({ 'data-foto': '' }, { class: HTMLAttributes.class })];
  },
  addCommands() {
    return {
      inserisciFoto:
        (media) =>
        (props) =>
          inserisci(props, { type: this.name, attrs: { media, misura: 'colonna', didascalia: null } }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const dom = el('div', 'ed-blocco ed-foto');
      const testa = el('div', 'riga');
      testa.append(el('span', 'tipo', 'Foto nel testo'));
      const misura = el('select');
      misura.setAttribute('aria-label', 'Misura della foto');
      for (const [v, t] of MISURE) {
        const o = el('option', undefined, t);
        o.value = v;
        misura.append(o);
      }
      misura.addEventListener('change', () => aggiorna(editor, getPos(), { misura: misura.value }));
      const cambia = el('button', undefined, 'Cambia le foto');
      cambia.type = 'button';
      cambia.addEventListener('click', async () => {
        const scelte = await scegliFoto({ titolo: 'Foto nel testo, fino a tre', massimo: 3, scelte: attuale.attrs.media });
        if (scelte?.length) aggiorna(editor, getPos(), { media: scelte });
        editor.commands.focus();
      });
      const via = el('button', 'via', 'Togli');
      via.type = 'button';
      via.addEventListener('click', () => togli(editor, getPos()));
      testa.append(vesti(misura), cambia, via);

      const immagini = el('div', 'ed-foto-dentro');
      const dida = el('input', 'largo');
      dida.type = 'text';
      dida.placeholder = 'Didascalia (facoltativa)';
      dida.maxLength = 300;
      dida.setAttribute('aria-label', 'Didascalia della foto');
      dida.addEventListener('change', () => aggiorna(editor, getPos(), { didascalia: dida.value.trim() || null }));
      const piede = el('div', 'riga');
      piede.append(dida);
      dom.append(testa, immagini, piede);

      const disegna = (n: PMNode) => {
        const ids: string[] = n.attrs.media;
        immagini.className = `ed-foto-dentro n${String(ids.length)}`;
        immagini.replaceChildren(
          ...ids.map((id) => {
            const f = fotoDi(id);
            const img = el('img');
            img.src = f?.mini ?? '';
            img.alt = f?.alt ?? 'Foto non trovata';
            return img;
          })
        );
        misura.value = n.attrs.misura;
        misura.dispatchEvent(new Event('riscritto'));
        if (document.activeElement !== dida) dida.value = n.attrs.didascalia ?? '';
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: (e: Event) => {
          const t = e.target as HTMLElement;
          // si trascina il blocco intero; i campi si usano come campi
          return t !== dom && (t.closest('input, .menu, button') !== null);
        },
        ignoreMutation: () => true,
      };
    };
  },
});

// ── Numeri in evidenza ───────────────────────────────────────────────────

interface Voce {
  cifra: string;
  etichetta: string;
}

export const Dati = Node.create({
  name: 'dati',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { voci: { default: [{ cifra: '', etichetta: '' }] as Voce[] } };
  },
  parseHTML() {
    return [{ tag: 'dl[data-dati]' }];
  },
  renderHTML() {
    return ['dl', { 'data-dati': '' }];
  },
  addCommands() {
    return {
      inserisciDati:
        () =>
        (props) =>
          inserisci(props, {
            type: this.name,
            attrs: { voci: [{ cifra: '', etichetta: '' }, { cifra: '', etichetta: '' }, { cifra: '', etichetta: '' }] },
          }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const dom = el('div', 'ed-blocco ed-dati');
      const testa = el('div', 'riga');
      testa.append(el('span', 'tipo', 'Numeri in evidenza, fino a quattro'));
      const aggiungi = el('button', undefined, 'Aggiungi un numero');
      aggiungi.type = 'button';
      const via = el('button', 'via', 'Togli');
      via.type = 'button';
      via.addEventListener('click', () => togli(editor, getPos()));
      testa.append(aggiungi, via);
      const voci = el('div', 'ed-dati-voci');
      dom.append(testa, voci);

      const leggi = (): Voce[] =>
        [...voci.querySelectorAll('.voce')].map((v) => {
          const [c, e] = v.querySelectorAll('input');
          return { cifra: c!.value.trim(), etichetta: e!.value.trim() };
        });
      const salva = (lista = leggi()) => aggiorna(editor, getPos(), { voci: lista.length ? lista : [{ cifra: '', etichetta: '' }] });
      aggiungi.addEventListener('click', () => {
        const l = leggi();
        if (l.length < 4) salva([...l, { cifra: '', etichetta: '' }]);
      });

      const disegna = (n: PMNode) => {
        const lista: Voce[] = n.attrs.voci;
        aggiungi.disabled = lista.length >= 4;
        // stesso numero di voci: si aggiornano i valori e i campi restano gli
        // stessi. Ricrearli qui perderebbe quello che si sta scrivendo nel
        // campo accanto (il change arriva sul blur, prima che il fuoco si sposti).
        if (voci.children.length === lista.length) {
          lista.forEach((v, k) => {
            const [c, e] = voci.children[k]!.querySelectorAll('input');
            if (c && c !== document.activeElement && c.value !== v.cifra) c.value = v.cifra;
            if (e && e !== document.activeElement && e.value !== v.etichetta) e.value = v.etichetta;
          });
          return;
        }
        voci.replaceChildren(
          ...lista.map((v, k) => {
            const box = el('div', 'voce');
            const c = el('input');
            c.type = 'text';
            c.value = v.cifra;
            c.maxLength = 24;
            c.placeholder = '38 mln';
            c.setAttribute('aria-label', `Numero ${String(k + 1)}`);
            const e = el('input');
            e.type = 'text';
            e.value = v.etichetta;
            e.maxLength = 80;
            e.placeholder = 'punti rilevati';
            e.setAttribute('aria-label', `Che cosa conta il numero ${String(k + 1)}`);
            const t = croce(`Togli il numero ${String(k + 1)}`);
            t.addEventListener('click', () => salva(leggi().filter((_, j) => j !== k)));
            c.addEventListener('change', () => salva());
            e.addEventListener('change', () => salva());
            box.append(c, e, t);
            return box;
          })
        );
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: (e: Event) => (e.target as HTMLElement).closest('input, button') !== null,
        ignoreMutation: () => true,
      };
    };
  },
});

// ── Blocchi animati: luogo, consegna, sequenza ───────────────────────────────
// Sul sito si muovono (src/scripts/blocchi/); qui sono moduli. Le misure
// dei campi sono quelle dello schema.

type Valore = string | number;
type Riga = Record<string, Valore>;

interface Campo {
  chiave: string;
  etichetta: string;
  segnaposto: string;
  max?: number;
  /** testo su più righe */
  lungo?: boolean;
  /** percentuale da 0 a 100, per la posizione dei punti */
  numero?: boolean;
  /** una foto dalla libreria, facoltativa: il valore è il suo id, '' se non c'è */
  foto?: boolean;
}

/** Invio in un campo di un blocco conferma il campo, non invia la scheda intera. */
function soloCampo(f: HTMLInputElement | HTMLTextAreaElement) {
  if (f instanceof HTMLTextAreaElement) return;
  f.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    f.dispatchEvent(new Event('change'));
  });
}

const percento = (v: string) => Math.round(Math.min(100, Math.max(0, Number(v) || 0)) * 10) / 10;

/**
 * Il campo foto di una riga: la miniatura apre il selettore, "Togli la foto" la
 * leva. L'id sta in un campo nascosto, letto come gli altri.
 */
function campoFoto(c: Campo, k: number, valore: string, salva: () => void) {
  const box = el('div', 'ed-riga-foto');
  const campo = el('input');
  campo.type = 'hidden';
  campo.dataset.campo = c.chiave;
  const apri = bottone('', 'mini');
  const leva = bottone('Togli la foto', 'via');
  const mostra = () => {
    const f = campo.value ? fotoDi(campo.value) : undefined;
    const img = el('img');
    img.src = f?.mini ?? '';
    img.alt = '';
    apri.replaceChildren(...(campo.value ? [img] : [c.segnaposto]));
    apri.setAttribute('aria-label', `${campo.value ? 'Cambia la foto' : 'Aggiungi una foto'}, ${c.etichetta} ${String(k + 1)}`);
    leva.hidden = !campo.value;
  };
  const metti = (id: string) => {
    if (campo.value === id) return;
    campo.value = id;
    mostra();
  };
  apri.addEventListener('click', async () => {
    const scelte = await scegliFoto({ titolo: 'La foto di questa voce', massimo: 1, scelte: campo.value ? [campo.value] : [] });
    if (scelte?.[0]) {
      metti(scelte[0]);
      salva();
    }
    apri.focus();
  });
  leva.addEventListener('click', () => {
    metti('');
    salva();
    apri.focus();
  });
  campo.value = valore;
  mostra();
  // l'editor riscrive il valore (annulla, ripeti): la miniatura lo segue
  campo.addEventListener('riscritto', mostra);
  box.append(campo, apri, leva);
  return box;
}

/**
 * Righe di campi che si aggiungono e si tolgono: fasi, consegne, punti. Come per
 * i numeri, a parità di righe si aggiornano i valori e i campi restano gli
 * stessi, così non si perde quello che si sta scrivendo.
 */
function righe(o: { campi: Campo[]; nome: string; min: number; max: number; vuota: () => Riga; salva: (l: Riga[]) => void }) {
  const lista = el('div', 'ed-righe');
  const aggiungi = el('button', undefined, `Aggiungi ${o.nome}`);
  aggiungi.type = 'button';
  const leggi = (): Riga[] =>
    [...lista.children].map((r) => {
      const out: Riga = {};
      for (const c of o.campi) {
        const f = r.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-campo="${c.chiave}"]`);
        out[c.chiave] = c.numero ? percento(f?.value ?? '0') : (f?.value ?? '').trim();
      }
      return out;
    });
  aggiungi.addEventListener('click', () => {
    const l = leggi();
    if (l.length < o.max) o.salva([...l, o.vuota()]);
  });
  const disegna = (valori: Riga[]) => {
    aggiungi.disabled = valori.length >= o.max;
    if (lista.children.length === valori.length) {
      valori.forEach((v, k) => {
        for (const c of o.campi) {
          const f = lista.children[k]!.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-campo="${c.chiave}"]`);
          const nuovo = String(v[c.chiave] ?? '');
          if (f && f !== document.activeElement && f.value !== nuovo) {
            f.value = nuovo;
            if (c.foto) f.dispatchEvent(new Event('riscritto'));
          }
        }
      });
      return;
    }
    lista.replaceChildren(
      ...valori.map((v, k) => {
        const r = el('div', 'ed-riga');
        const dentro = el('div', 'ed-campi');
        r.append(el('span', 'n', String(k + 1).padStart(2, '0')), dentro);
        for (const c of o.campi) {
          if (c.foto) {
            dentro.append(campoFoto(c, k, String(v[c.chiave] ?? ''), () => o.salva(leggi())));
            continue;
          }
          const f = c.lungo ? el('textarea') : el('input');
          if (f instanceof HTMLInputElement) {
            f.type = c.numero ? 'number' : 'text';
            if (c.numero) {
              f.min = '0';
              f.max = '100';
              // il clic sulla foto dà un decimale: qualunque passo, o il
              // modulo intero non si invia
              f.step = 'any';
              f.className = 'numero';
            }
          } else f.rows = 2;
          f.dataset.campo = c.chiave;
          f.value = String(v[c.chiave] ?? '');
          if (c.max) f.maxLength = c.max;
          f.placeholder = c.segnaposto;
          f.setAttribute('aria-label', `${c.etichetta} ${String(k + 1)}`);
          f.addEventListener('change', () => o.salva(leggi()));
          soloCampo(f);
          dentro.append(f);
        }
        const t = croce(`Togli la riga ${String(k + 1)}`);
        t.disabled = valori.length <= o.min;
        t.addEventListener('click', () => o.salva(leggi().filter((_, j) => j !== k)));
        r.append(t);
        return r;
      })
    );
  };
  return { lista, aggiungi, disegna, leggi };
}

/** Il titolo facoltativo di un blocco animato. */
function campoTitolo(salva: (v: string | null) => void, segnaposto: string) {
  const f = el('input', 'largo');
  f.type = 'text';
  f.maxLength = 120;
  f.placeholder = segnaposto;
  f.setAttribute('aria-label', 'Titolo del blocco');
  f.addEventListener('change', () => salva(f.value.trim() || null));
  soloCampo(f);
  return f;
}

function testaBlocco(tipo: string, ...bottoni: HTMLElement[]) {
  const testa = el('div', 'riga');
  testa.append(el('span', 'tipo', tipo), ...bottoni);
  return testa;
}

function bottone(testo: string, classe?: string) {
  const b = el('button', classe, testo);
  b.type = 'button';
  return b;
}

const campiFermi = (e: Event) => (e.target as HTMLElement).closest('input, textarea, button, select, .ed-luogo-foto, .ed-provini-foto') !== null;

const FASE = (): Riga => ({ titolo: '', testo: '' });
const VOCE = (): Riga => ({ nome: '', formato: '', testo: '', media: '' });

export const Luogo = Node.create({
  name: 'luogo',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      media: { default: '' },
      titolo: { default: null },
      fasi: { default: [FASE()] },
      punti: { default: [] },
    };
  },
  parseHTML() {
    return [{ tag: 'section[data-luogo]' }];
  },
  renderHTML() {
    return ['section', { 'data-luogo': '' }];
  },
  addCommands() {
    return {
      inserisciLuogo:
        (media) =>
        (props) =>
          inserisci(props, { type: this.name, attrs: { media, titolo: null, fasi: [FASE(), FASE(), FASE()], punti: [] } }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const salva = (attrs: Record<string, unknown>) => aggiorna(editor, getPos(), attrs);
      const dom = el('div', 'ed-blocco ed-luogo');
      const cambia = bottone('Cambia la foto');
      cambia.addEventListener('click', async () => {
        const scelte = await scegliFoto({ titolo: 'La foto del luogo', massimo: 1, scelte: [attuale.attrs.media] });
        if (scelte?.[0]) salva({ media: scelte[0] });
        editor.commands.focus();
      });
      const via = bottone('Togli', 'via');
      via.addEventListener('click', () => togli(editor, getPos()));
      const titolo = campoTitolo((v) => salva({ titolo: v }), 'Titolo (facoltativo), per esempio: Il tratto rilevato');

      // la foto: un clic mette un punto dove si è cliccato
      const quadro = el('div', 'ed-luogo-foto');
      const img = el('img');
      const segni = el('div', 'ed-luogo-segni');
      quadro.append(img, segni);
      const punti = righe({
        campi: [
          { chiave: 'etichetta', etichetta: 'Nome del punto', segnaposto: 'Confluenza', max: 40 },
          { chiave: 'x', etichetta: 'Da sinistra, in percento, punto', segnaposto: '50', numero: true },
          { chiave: 'y', etichetta: "Dall'alto, in percento, punto", segnaposto: '50', numero: true },
        ],
        nome: 'un punto',
        min: 0,
        max: 5,
        vuota: () => ({ etichetta: '', x: 50, y: 50 }),
        salva: (l) => salva({ punti: l }),
      });
      quadro.addEventListener('click', (e) => {
        const r = img.getBoundingClientRect();
        if (!r.width) return;
        const l = punti.leggi();
        if (l.length >= 5) return;
        const x = percento(String(((e.clientX - r.left) / r.width) * 100));
        const y = percento(String(((e.clientY - r.top) / r.height) * 100));
        salva({ punti: [...l, { etichetta: '', x, y }] });
        // il fuoco sul nome del punto appena messo (la vista si aggiorna subito)
        punti.lista.lastElementChild?.querySelector('input')?.focus();
      });
      const aiutoPunti = el('p', 'aiuto', 'Clicca sulla foto per mettere un punto, fino a cinque. Sul sito compaiono quando il passe-partout si chiude.');
      const fasi = righe({
        campi: [
          { chiave: 'titolo', etichetta: 'Titolo della fase', segnaposto: "L'asse del torrente", max: 80 },
          { chiave: 'testo', etichetta: 'Testo della fase', segnaposto: 'Due o tre righe: che cosa si vede, che cosa si è misurato.', max: 420, lungo: true },
        ],
        nome: 'una fase',
        min: 1,
        max: 4,
        vuota: FASE,
        salva: (l) => salva({ fasi: l }),
      });
      const sezione = (testo: string) => el('p', 'sezione', testo);
      const rigaTitolo = el('div', 'riga');
      rigaTitolo.append(titolo);
      dom.append(
        testaBlocco('Il luogo: la foto, i punti, le fasi', cambia, via),
        rigaTitolo,
        quadro,
        aiutoPunti,
        sezione('Punti sulla foto'),
        punti.lista,
        punti.aggiungi,
        sezione('Fasi, una alla volta accanto alla foto'),
        fasi.lista,
        fasi.aggiungi
      );

      const disegna = (n: PMNode) => {
        const f = fotoDi(n.attrs.media);
        img.src = f?.mini ?? '';
        img.alt = f?.alt ?? 'Foto non trovata';
        const lista = n.attrs.punti as { x: number; y: number; etichetta: string }[];
        segni.replaceChildren(
          ...lista.map((p, k) => {
            const s = el('span', 'ed-segno', String(k + 1));
            s.style.left = `${String(p.x)}%`;
            s.style.top = `${String(p.y)}%`;
            return s;
          })
        );
        punti.disegna(lista);
        fasi.disegna(n.attrs.fasi);
        if (document.activeElement !== titolo) titolo.value = n.attrs.titolo ?? '';
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: campiFermi,
        ignoreMutation: () => true,
      };
    };
  },
});

export const Consegna = Node.create({
  name: 'consegna',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { titolo: { default: null }, voci: { default: [VOCE()] } };
  },
  parseHTML() {
    return [{ tag: 'section[data-consegna]' }];
  },
  renderHTML() {
    return ['section', { 'data-consegna': '' }];
  },
  addCommands() {
    return {
      inserisciConsegna:
        () =>
        (props) =>
          inserisci(props, { type: this.name, attrs: { titolo: null, voci: [VOCE(), VOCE(), VOCE()] } }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const salva = (attrs: Record<string, unknown>) => aggiorna(editor, getPos(), attrs);
      const dom = el('div', 'ed-blocco ed-consegna');
      const via = bottone('Togli', 'via');
      via.addEventListener('click', () => togli(editor, getPos()));
      const titolo = campoTitolo((v) => salva({ titolo: v }), 'Titolo (facoltativo), per esempio: Che cosa abbiamo consegnato');
      const voci = righe({
        campi: [
          { chiave: 'nome', etichetta: 'Che cosa, voce', segnaposto: 'Ortofoto', max: 80 },
          { chiave: 'formato', etichetta: 'Formato o quantità, voce', segnaposto: 'GeoTIFF, 2 cm per pixel', max: 80 },
          { chiave: 'testo', etichetta: 'A che cosa serve, voce', segnaposto: 'Facoltativo, una riga: a che cosa serve a chi la riceve.', max: 240, lungo: true },
          { chiave: 'media', etichetta: 'voce', segnaposto: 'Aggiungi una foto', foto: true },
        ],
        nome: 'una voce',
        min: 1,
        max: 8,
        vuota: VOCE,
        salva: (l) => salva({ voci: l }),
      });
      const riga = el('div', 'riga');
      riga.append(titolo);
      dom.append(
        testaBlocco('La consegna: che cosa ha ricevuto il cliente, da una a otto voci. La foto è facoltativa', via),
        riga,
        voci.lista,
        voci.aggiungi
      );
      const disegna = (n: PMNode) => {
        voci.disegna(n.attrs.voci);
        if (document.activeElement !== titolo) titolo.value = n.attrs.titolo ?? '';
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: campiFermi,
        ignoreMutation: () => true,
      };
    };
  },
});

interface VoceSequenza {
  media: string;
  titolo: string;
}

export const Sequenza = Node.create({
  name: 'sequenza',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { titolo: { default: null }, voci: { default: [] as VoceSequenza[] } };
  },
  parseHTML() {
    return [{ tag: 'section[data-sequenza]' }];
  },
  renderHTML() {
    return ['section', { 'data-sequenza': '' }];
  },
  addCommands() {
    return {
      inserisciSequenza:
        (media) =>
        (props) =>
          inserisci(props, { type: this.name, attrs: { titolo: null, voci: media.map((m) => ({ media: m, titolo: '' })) } }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const salva = (attrs: Record<string, unknown>) => aggiorna(editor, getPos(), attrs);
      const dom = el('div', 'ed-blocco ed-sequenza');
      const cambia = bottone('Cambia le foto');
      const avviso = el('span', 'aiuto');
      avviso.setAttribute('role', 'status');
      cambia.addEventListener('click', async () => {
        const prima: VoceSequenza[] = attuale.attrs.voci;
        const scelte = await scegliFoto({ titolo: 'Le foto della sequenza, da due a otto', massimo: 8, scelte: prima.map((v) => v.media) });
        if (scelte && scelte.length >= 2) {
          // i nomi già scritti restano alle loro foto
          salva({ voci: scelte.map((m) => ({ media: m, titolo: prima.find((v) => v.media === m)?.titolo ?? '' })) });
          avviso.textContent = '';
        } else if (scelte) avviso.textContent = 'Servono almeno due foto.';
        editor.commands.focus();
      });
      const via = bottone('Togli', 'via');
      via.addEventListener('click', () => togli(editor, getPos()));
      const titolo = campoTitolo((v) => salva({ titolo: v }), 'Titolo (facoltativo), per esempio: Dal campo alla tavola');
      const voci = el('div', 'ed-sequenza-voci');
      const leggi = (): VoceSequenza[] =>
        [...voci.children].map((v) => ({ media: (v as HTMLElement).dataset.media ?? '', titolo: v.querySelector('input')!.value.trim() }));
      const riga = el('div', 'riga');
      riga.append(titolo);
      dom.append(testaBlocco('La sequenza: foto che salgono nel mirino, ognuna col suo nome', avviso, cambia, via), riga, voci);

      const disegna = (n: PMNode) => {
        const lista: VoceSequenza[] = n.attrs.voci;
        const stesse = voci.children.length === lista.length && lista.every((v, k) => (voci.children[k] as HTMLElement).dataset.media === v.media);
        if (stesse) {
          lista.forEach((v, k) => {
            const f = voci.children[k]!.querySelector('input')!;
            if (f !== document.activeElement && f.value !== v.titolo) f.value = v.titolo;
          });
        } else {
          voci.replaceChildren(
            ...lista.map((v, k) => {
              const box = el('div', 'voce');
              box.dataset.media = v.media;
              const f = fotoDi(v.media);
              const img = el('img');
              img.src = f?.mini ?? '';
              img.alt = f?.alt ?? 'Foto non trovata';
              const nome = el('input');
              nome.type = 'text';
              nome.maxLength = 60;
              nome.value = v.titolo;
              nome.placeholder = `Nome della foto ${String(k + 1)}`;
              nome.setAttribute('aria-label', `Nome della foto ${String(k + 1)}`);
              nome.addEventListener('change', () => salva({ voci: leggi() }));
              soloCampo(nome);
              box.append(img, nome);
              return box;
            })
          );
        }
        if (document.activeElement !== titolo) titolo.value = n.attrs.titolo ?? '';
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: campiFermi,
        ignoreMutation: () => true,
      };
    };
  },
});

// ── Provini e scheda tecnica ─────────────────────────────────────────────

/**
 * La galleria: quante foto si vuole, in ordine. Si scelgono dalla libreria, si
 * riordinano trascinandole o con le frecce della tastiera, si tolgono una a una.
 */
export const Provini = Node.create({
  name: 'provini',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { titolo: { default: null }, media: { default: [] as string[] } };
  },
  parseHTML() {
    return [{ tag: 'section[data-provini]' }];
  },
  renderHTML() {
    return ['section', { 'data-provini': '' }];
  },
  addCommands() {
    return {
      inserisciProvini:
        (media) =>
        (props) =>
          inserisci(props, { type: this.name, attrs: { titolo: null, media } }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const salva = (attrs: Record<string, unknown>) => aggiorna(editor, getPos(), attrs);
      const dom = el('div', 'ed-blocco ed-provini');
      const cambia = bottone('Scegli le foto');
      cambia.addEventListener('click', async () => {
        const scelte = await scegliFoto({ titolo: 'Le foto dei provini, quante ne vuoi', massimo: 40, scelte: attuale.attrs.media });
        if (scelte) salva({ media: scelte });
        editor.commands.focus();
      });
      const via = bottone('Togli', 'via');
      via.addEventListener('click', () => togli(editor, getPos()));
      const titolo = campoTitolo((v) => salva({ titolo: v }), 'Titolo (facoltativo): se manca esce "Provini"');
      const riga = el('div', 'riga');
      riga.append(titolo);
      const conto = el('span', 'tipo');
      const testa = el('div', 'riga');
      testa.append(conto, cambia, via);
      const foto = el('ol', 'scelte scelte-galleria ed-provini-foto');
      dom.append(testa, riga, foto, el('p', 'aiuto', 'Trascina le foto per riordinarle. Con una foto sola esce una foto larga.'));

      const ids = () => [...foto.children].map((li) => (li as HTMLElement).dataset.id ?? '');
      let presa: HTMLElement | null = null;
      foto.addEventListener('dragstart', (e) => {
        e.stopPropagation();
        presa = (e.target as HTMLElement).closest('li');
        presa?.classList.add('preso');
        e.dataTransfer?.setData('text/plain', '');
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      foto.addEventListener('dragover', (e) => {
        if (!presa) return;
        e.preventDefault();
        const sotto = (e.target as HTMLElement).closest('li');
        if (!sotto || sotto === presa) return;
        const r = sotto.getBoundingClientRect();
        foto.insertBefore(presa, e.clientX > r.left + r.width / 2 ? sotto.nextSibling : sotto);
      });
      foto.addEventListener('drop', (e) => e.preventDefault());
      foto.addEventListener('dragend', () => {
        presa?.classList.remove('preso');
        presa = null;
        salva({ media: ids() });
      });

      const disegna = (n: PMNode) => {
        const lista: string[] = n.attrs.media;
        conto.textContent = `Provini: ${String(lista.length)} foto, fino a 40`;
        if (document.activeElement !== titolo) titolo.value = n.attrs.titolo ?? '';
        if (ids().join() === lista.join()) return;
        foto.replaceChildren(
          ...lista.map((id, k) => {
            const f = fotoDi(id);
            const li = el('li');
            li.dataset.id = id;
            li.draggable = true;
            const img = el('img');
            img.src = f?.mini ?? '';
            img.alt = f?.alt ?? 'Foto non trovata';
            const leva = bottone('', 'togli');
            leva.setAttribute('aria-label', `Togli la foto ${String(k + 1)}. Con le frecce la sposti`);
            const icona = document.querySelector<HTMLTemplateElement>('template[data-icona-togli]')?.content.cloneNode(true);
            if (icona) leva.append(icona);
            leva.addEventListener('click', () => salva({ media: lista.filter((_, j) => j !== k) }));
            leva.addEventListener('keydown', (e) => {
              const j = k + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
              if (j === k || j < 0 || j >= lista.length) return;
              e.preventDefault();
              const nuova = [...lista];
              nuova.splice(j, 0, ...nuova.splice(k, 1));
              salva({ media: nuova });
              foto.children[j]?.querySelector('button')?.focus();
            });
            li.append(img, leva);
            return li;
          })
        );
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: campiFermi,
        ignoreMutation: () => true,
      };
    };
  },
});

const DATO = (nome = ''): Riga => ({ nome, valore: '' });

/** La scheda tecnica: voci libere, nome e valore. Quelle senza valore non escono. */
export const Scheda = Node.create({
  name: 'scheda',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { titolo: { default: null }, voci: { default: [DATO()] } };
  },
  parseHTML() {
    return [{ tag: 'section[data-scheda]' }];
  },
  renderHTML() {
    return ['section', { 'data-scheda': '' }];
  },
  addCommands() {
    return {
      inserisciScheda:
        () =>
        (props) =>
          inserisci(props, {
            type: this.name,
            attrs: { titolo: null, voci: ['Quota di volo', 'Superficie', 'Risoluzione a terra', 'Strumenti'].map(DATO) },
          }),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      let attuale = node;
      const salva = (attrs: Record<string, unknown>) => aggiorna(editor, getPos(), attrs);
      const dom = el('div', 'ed-blocco ed-scheda');
      const via = bottone('Togli', 'via');
      via.addEventListener('click', () => togli(editor, getPos()));
      const titolo = campoTitolo((v) => salva({ titolo: v }), 'Titolo (facoltativo): se manca esce "Scheda tecnica"');
      const voci = righe({
        campi: [
          { chiave: 'nome', etichetta: 'Voce', segnaposto: 'Punti rilevati', max: 60 },
          { chiave: 'valore', etichetta: 'Valore', segnaposto: '38 milioni', max: 160 },
        ],
        nome: 'una voce',
        min: 1,
        max: 12,
        vuota: () => DATO(),
        salva: (l) => salva({ voci: l }),
      });
      const riga = el('div', 'riga');
      riga.append(titolo);
      dom.append(testaBlocco('La scheda tecnica, fino a dodici voci. Quelle senza valore non escono', via), riga, voci.lista, voci.aggiungi);
      const disegna = (n: PMNode) => {
        voci.disegna(n.attrs.voci);
        if (document.activeElement !== titolo) titolo.value = n.attrs.titolo ?? '';
      };
      disegna(node);
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== attuale.type) return false;
          attuale = n;
          disegna(n);
          return true;
        },
        stopEvent: campiFermi,
        ignoreMutation: () => true,
      };
    };
  },
});
