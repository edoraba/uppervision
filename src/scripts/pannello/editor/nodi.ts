/**
 * I blocchi nostri dell'editor, oltre a quelli di Tiptap: citazione con la
 * fonte, foto dalla libreria (una, due o tre, in tre misure) e numeri in
 * evidenza. Nomi e attributi devono restare quelli dello schema in
 * src/lib/corpo/documento.ts, che li valida al salvataggio e li trasforma in
 * HTML per il sito.
 *
 * Foto e numeri sono "atomi": si selezionano interi e si modificano dai loro
 * campi, che ProseMirror lascia in pace (stopEvent, ignoreMutation).
 */
import { Node, mergeAttributes, type Editor, type CommandProps } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { fotoDi, scegliFoto } from '../selettore';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    citazione: { attivaCitazione: () => ReturnType };
    foto: { inserisciFoto: (media: string[]) => ReturnType };
    dati: { inserisciDati: () => ReturnType };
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
      testa.append(misura, cambia, via);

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
          return t !== dom && (t.closest('input, select, button') !== null);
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
            const t = el('button', 'via', 'Togli');
            t.type = 'button';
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
