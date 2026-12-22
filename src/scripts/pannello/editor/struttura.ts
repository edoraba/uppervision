/**
 * La struttura della pagina di un lavoro: l'elenco delle sezioni sopra
 * l'editor, da spostare (trascinando o con le frecce), nascondere, duplicare
 * e togliere (22-12-2026).
 *
 * Non c'è un secondo elenco da tenere in pari: le sezioni si leggono dal
 * documento e ogni comando è una modifica del documento, quindi Annulla vale
 * anche qui. Un blocco (luogo, provini, scheda...) è una sezione da solo; il
 * testo di fila è una sezione sola, che si divide a ogni titoletto grande o
 * dove un nodo porta `inizio`. Quel segno lo mette lo spostamento: senza, due
 * testi finiti vicini diventerebbero uno e non si separerebbero più.
 */
import { Extension, type Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, Plugin, TextSelection, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const TESTO = ['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote', 'horizontalRule'];
const BLOCCHI = ['foto', 'dati', 'luogo', 'consegna', 'sequenza', 'provini', 'scheda'];

const NOMI: Record<string, string> = {
  testo: 'Testo',
  foto: 'Foto',
  dati: 'Numeri',
  luogo: 'Luogo',
  consegna: 'Consegna',
  sequenza: 'Sequenza',
  provini: 'Provini',
  scheda: 'Scheda tecnica',
};

/** I due segni di una sezione su ogni nodo di primo livello, e le sezioni nascoste spente nell'editor. */
export const StatoSezioni = Extension.create({
  name: 'statoSezioni',
  addGlobalAttributes() {
    return [
      {
        types: [...TESTO, ...BLOCCHI],
        attributes: {
          nascosto: { default: null, rendered: false },
          inizio: { default: null, rendered: false, keepOnSplit: false },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations: (s) => {
            const segni: Decoration[] = [];
            s.doc.forEach((n, pos) => {
              if (n.attrs.nascosto) segni.push(Decoration.node(pos, pos + n.nodeSize, { class: 'ed-spento' }));
            });
            return DecorationSet.create(s.doc, segni);
          },
        },
      }),
    ];
  },
});

interface Sezione {
  da: number;
  a: number;
  tipo: string;
  riassunto: string;
  nascosta: boolean;
}

const quante = (n: number, una: string, tante: string) => `${String(n)} ${n === 1 ? una : tante}`;

function riassunto(n: PMNode): string {
  const a = n.attrs;
  const titolo = typeof a.titolo === 'string' ? a.titolo.trim() : '';
  const parti: string[] = titolo ? [titolo] : [];
  if (n.type.name === 'foto') parti.push(quante((a.media as string[]).length, 'foto', 'foto'));
  if (n.type.name === 'provini') parti.push(quante((a.media as string[]).length, 'foto', 'foto'));
  if (n.type.name === 'sequenza') parti.push(quante((a.voci as unknown[]).length, 'foto', 'foto'));
  if (n.type.name === 'luogo') parti.push(quante((a.fasi as unknown[]).length, 'fase', 'fasi'));
  if (n.type.name === 'consegna' || n.type.name === 'scheda') parti.push(quante((a.voci as unknown[]).length, 'voce', 'voci'));
  if (n.type.name === 'dati') parti.push((a.voci as { cifra: string }[]).map((v) => v.cifra).filter(Boolean).join(' · ') || 'da compilare');
  return parti.join(', ');
}

/** Le sezioni della pagina. Le righe vuote che l'editor tiene in fondo o tra due blocchi non lo sono. */
export function sezioni(doc: PMNode): Sezione[] {
  const out: (Sezione & { vuota: boolean; voluta: boolean })[] = [];
  doc.forEach((n, pos) => {
    const testo = TESTO.includes(n.type.name);
    const nascosta = Boolean(n.attrs.nascosto);
    const prima = out.at(-1);
    const insieme =
      testo && prima?.tipo === 'testo' && !n.attrs.inizio && prima.nascosta === nascosta && !(n.type.name === 'heading' && n.attrs.level === 2 && !prima.vuota);
    if (insieme) {
      prima.a = pos + n.nodeSize;
      if (!prima.riassunto) prima.riassunto = n.textContent.trim().slice(0, 90);
      prima.vuota &&= n.type.name === 'paragraph' && !n.textContent.trim();
      return;
    }
    out.push({
      da: pos,
      a: pos + n.nodeSize,
      tipo: testo ? 'testo' : n.type.name,
      riassunto: testo ? n.textContent.trim().slice(0, 90) : riassunto(n),
      nascosta,
      vuota: n.type.name === 'paragraph' && !n.textContent.trim(),
      voluta: Boolean(n.attrs.inizio),
    });
  });
  return out.filter((s) => !s.vuota || s.voluta);
}

/** Fissa i confini dei testi prima di muovere qualcosa. Gli attributi non cambiano le posizioni. */
function segna(tr: Transaction, lista: Sezione[]) {
  for (const s of lista) if (s.tipo === 'testo') tr.setNodeAttribute(s.da, 'inizio', true);
}

export function creaStruttura(radice: HTMLElement, editor: Editor, comandi: Record<string, () => void>) {
  const ol = radice.querySelector<HTMLOListElement>('[data-sezioni]');
  const avviso = radice.querySelector<HTMLElement>('[data-struttura-stato]');
  if (!ol || !avviso) return;
  let lista: Sezione[] = [];
  let firma = '';

  const icona = (nome: string) => radice.querySelector<HTMLTemplateElement>(`template[data-icona="${nome}"]`)?.content.cloneNode(true) ?? '';
  const nomeDi = (s: Sezione) => NOMI[s.tipo] ?? s.tipo;

  /** Dopo un comando il fuoco torna sullo stesso bottone, nella riga dove la sezione è finita. */
  const applica = (tr: Transaction, detto: string, fuoco?: { riga: number; azione: string }) => {
    editor.view.dispatch(tr);
    avviso.textContent = detto;
    if (!fuoco) return;
    const riga = ol.children[Math.min(fuoco.riga, ol.children.length - 1)];
    const b = riga?.querySelector<HTMLButtonElement>(`[data-azione="${fuoco.azione}"]`);
    (b && !b.disabled ? b : riga?.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus();
  };

  const sposta = (k: number, j: number, azione?: string) => {
    const s = lista[k];
    const meta = lista[j];
    if (!s || !meta || j === k) return;
    const tr = editor.state.tr;
    segna(tr, lista);
    const pezzo = tr.doc.slice(s.da, s.a).content;
    const dove = j < k ? meta.da : meta.a - (s.a - s.da);
    tr.delete(s.da, s.a).insert(dove, pezzo);
    applica(tr, `${nomeDi(s)}: ora è la sezione ${String(j + 1)} di ${String(lista.length)}.`, azione ? { riga: j, azione } : undefined);
  };

  const nascondi = (k: number) => {
    const s = lista[k]!;
    const tr = editor.state.tr;
    segna(tr, lista);
    tr.doc.forEach((_, pos) => {
      if (pos >= s.da && pos < s.a) tr.setNodeAttribute(pos, 'nascosto', s.nascosta ? null : true);
    });
    applica(tr, `${nomeDi(s)}: ${s.nascosta ? 'torna sul sito' : 'nascosta, resta qui'} quando pubblichi.`, { riga: k, azione: 'nascondi' });
  };

  const duplica = (k: number) => {
    const s = lista[k]!;
    const tr = editor.state.tr;
    segna(tr, lista);
    tr.insert(s.a, tr.doc.slice(s.da, s.a).content);
    applica(tr, `${nomeDi(s)}: duplicata subito sotto.`, { riga: k + 1, azione: 'duplica' });
  };

  const togli = (k: number) => {
    const s = lista[k]!;
    const tr = editor.state.tr;
    segna(tr, lista);
    // il documento non può restare senza nodi
    if (s.da === 0 && s.a === tr.doc.content.size) tr.replaceWith(0, s.a, editor.schema.nodes.paragraph!.create());
    else tr.delete(s.da, s.a);
    applica(tr, `${nomeDi(s)}: tolta. Con Annulla torna.`, { riga: k, azione: 'togli' });
  };

  const vai = (k: number) => {
    const s = lista[k]!;
    const doc = editor.state.doc;
    const nodo = doc.nodeAt(s.da);
    const scelta = nodo?.isAtom ? NodeSelection.create(doc, s.da) : TextSelection.near(doc.resolve(s.da + 1));
    editor.view.dispatch(editor.state.tr.setSelection(scelta));
    const dom = editor.view.nodeDOM(s.da);
    if (dom instanceof HTMLElement) dom.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    editor.view.focus();
  };

  const bottone = (azione: string, ic: string, etichetta: string, fai: () => void, spento = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.azione = azione;
    b.title = etichetta;
    b.setAttribute('aria-label', etichetta);
    b.disabled = spento;
    b.append(icona(ic));
    b.addEventListener('click', fai);
    return b;
  };

  const disegna = () => {
    lista = sezioni(editor.state.doc);
    // si ridisegna solo se cambia quello che si legge: scrivere nel testo non
    // deve rifare le righe a ogni lettera (e togliere il fuoco)
    const nuova = JSON.stringify(lista.map((s) => [s.tipo, s.riassunto, s.nascosta]));
    if (nuova === firma) return;
    firma = nuova;
    ol.replaceChildren(
      ...lista.map((s, k) => {
        const li = document.createElement('li');
        li.draggable = true;
        li.classList.toggle('spenta', s.nascosta);
        const presa = document.createElement('span');
        presa.className = 'maniglia';
        presa.append(icona('maniglia'));
        const nome = document.createElement('button');
        nome.type = 'button';
        nome.className = 'nome';
        nome.title = 'Vai alla sezione';
        const tipo = document.createElement('span');
        tipo.className = 'tipo';
        tipo.append(icona(s.tipo), nomeDi(s));
        const cosa = document.createElement('span');
        cosa.className = 'cosa';
        cosa.textContent = s.riassunto || (s.tipo === 'testo' ? 'da scrivere' : '');
        nome.append(tipo, cosa);
        nome.addEventListener('click', () => vai(k));
        const azioni = document.createElement('span');
        azioni.className = 'azioni';
        const chi = `${nomeDi(s)}, sezione ${String(k + 1)}`;
        azioni.append(
          bottone('su', 'su', `Sposta su: ${chi}`, () => sposta(k, k - 1, 'su'), k === 0),
          bottone('giu', 'giu', `Sposta giù: ${chi}`, () => sposta(k, k + 1, 'giu'), k === lista.length - 1),
          bottone('nascondi', s.nascosta ? 'occhio-chiuso' : 'occhio', `${s.nascosta ? 'Mostra' : 'Nascondi'}: ${chi}`, () => nascondi(k)),
          bottone('duplica', 'duplica', `Duplica: ${chi}`, () => duplica(k)),
          bottone('togli', 'cestino', `Togli: ${chi}`, () => togli(k))
        );
        li.append(presa, nome);
        if (s.nascosta) {
          const segno = document.createElement('span');
          segno.className = 'segno';
          segno.textContent = 'Nascosta';
          li.append(segno);
        }
        li.append(azioni);
        return li;
      })
    );
  };

  // trascinare: la riga si muove subito, il documento cambia quando si lascia
  let preso: HTMLLIElement | null = null;
  let partenza = -1;
  ol.addEventListener('dragstart', (e) => {
    preso = (e.target as HTMLElement).closest('li');
    if (!preso) return;
    partenza = [...ol.children].indexOf(preso);
    preso.classList.add('preso');
    e.dataTransfer?.setData('text/plain', '');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  });
  ol.addEventListener('dragover', (e) => {
    if (!preso) return;
    e.preventDefault();
    const sotto = (e.target as HTMLElement).closest('li');
    if (!sotto || sotto === preso) return;
    const r = sotto.getBoundingClientRect();
    ol.insertBefore(preso, e.clientY > r.top + r.height / 2 ? sotto.nextSibling : sotto);
  });
  ol.addEventListener('drop', (e) => e.preventDefault());
  ol.addEventListener('dragend', () => {
    if (!preso) return;
    preso.classList.remove('preso');
    const arrivo = [...ol.children].indexOf(preso);
    preso = null;
    firma = '';
    if (arrivo !== partenza) sposta(partenza, arrivo);
    // senza modifiche al documento l'editor non chiama disegna
    disegna();
  });

  // aggiungere: in fondo, da lì si sposta
  radice.querySelector('[data-aggiungi]')?.addEventListener('click', (e) => {
    const tipo = (e.target as HTMLElement).closest<HTMLElement>('[data-tipo]')?.dataset.tipo;
    if (!tipo) return;
    const { state } = editor;
    const ultimo = state.doc.lastChild;
    const vuoto = ultimo?.type.name === 'paragraph' && !ultimo.content.size;
    if (tipo === 'testo') {
      const tr = state.tr;
      const pos = vuoto ? state.doc.content.size - ultimo.nodeSize : state.doc.content.size;
      if (vuoto) tr.setNodeAttribute(pos, 'inizio', true).setNodeAttribute(pos, 'nascosto', null);
      else tr.insert(pos, editor.schema.nodes.paragraph!.create({ inizio: true }));
      tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1))).scrollIntoView();
      editor.view.dispatch(tr);
      editor.view.focus();
      return;
    }
    if (!vuoto) editor.view.dispatch(state.tr.insert(state.doc.content.size, editor.schema.nodes.paragraph!.create()));
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    comandi[tipo]?.();
  });

  editor.on('update', disegna);
  disegna();
}
