/**
 * Lab, squadra in Studio (fase 3 del CMS): dati di prova e barra del lab.
 * Le persone sono SEGNAPOSTO, tranne il fondatore: nomi, ruoli e credenziali
 * veri li scrive il cliente dalla dashboard. I ritratti non ci sono ancora:
 * al loro posto un fondo con le iniziali.
 */
export const PERSONE = [
  { nome: 'Giorgio Ferraris', ruolo: 'Architetto e pilota SAPR', riga: 'Ha fondato lo studio nel 2010. Progetta il volo come progetterebbe l’edificio.', attestato: 'Attestato pilota, n. da inserire', albo: 'Ordine degli Architetti di Torino' },
  { nome: 'Nome Cognome', ruolo: 'Architetta', riga: 'Rilievi con il laser scanner, piante e sezioni dalla nuvola di punti.', attestato: null, albo: 'Ordine degli Architetti, n. da inserire' },
  { nome: 'Nome Cognome', ruolo: 'Pilota SAPR', riga: 'Voli di fotogrammetria e ispezione, piani di volo e permessi.', attestato: 'Attestato A2, n. da inserire', albo: null },
  { nome: 'Nome Cognome', ruolo: 'Architetto e pilota SAPR', riga: 'Riprese aeree e montaggio, dal sopralluogo alla consegna.', attestato: 'Attestato pilota, n. da inserire', albo: 'Ordine degli Architetti, n. da inserire' },
];

export const iniziali = (n) => n.split(' ').map((p) => p[0]).join('').slice(0, 2);
export const ritratto = (p, k) => `<span class="ritratto" style="--tono:${[0, 1, 2, 3][k % 4]}" aria-hidden="true"><b>${iniziali(p.nome)}</b><small>Ritratto in arrivo</small></span>`;
export const credenziali = (p) => [p.attestato, p.albo].filter(Boolean).map((c) => `<li>${c}</li>`).join('');
export const due = (n) => String(n).padStart(2, '0');

const PROVE = [['squadra-a.html', 'A. Indice'], ['squadra-b.html', 'B. Ritratti'], ['squadra-c.html', 'C. Cartiglio']];
const qui = location.pathname.split('/').pop();
document.body.insertAdjacentHTML('beforeend', `<nav class="lab" aria-label="Prove">${PROVE.map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`);

export const ridotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const puntatore = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
