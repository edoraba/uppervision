import type { APIRoute } from 'astro';
import { STUDIO } from '../dati/studio';

// llms.txt: riassunto leggibile dai motori generativi (GEO). Cresce con il
// sito: ogni sezione approvata aggiunge qui i suoi indirizzi principali.
export const GET: APIRoute = ({ site }) => {
  const url = (p: string) => new URL(p, site).href;
  const corpo = `# ${STUDIO.nome}

> ${STUDIO.nome} è una realtà di imaging con sede a ${STUDIO.sede.citta}, fondata nel ${STUDIO.fondazione} dall'architetto ${STUDIO.fondatore}. Riprese aeree e video con drone, fotografia, fotogrammetria, rilievi con laser scanner, ispezioni e monitoraggio.

## Contatti

- Email: ${STUDIO.email}
- Telefono: ${STUDIO.telefoni.map((t) => t.numero).join(', ')}
- Sito: ${url('/')}
`;
  return new Response(corpo, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
