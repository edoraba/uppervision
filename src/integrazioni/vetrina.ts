/**
 * Vetrina: lo staging mostra solo la home, per presentarla al cliente.
 *
 * Si accende con PUBLIC_VETRINA=home nella build (deploy/staging.sh). A fine
 * build le altre pagine vengono cancellate da dist/client: non esistono sul
 * server, quindi anche scrivendo l'indirizzo giusto si arriva alla 404. Nelle
 * pagine rimaste (home, 404, 500) i link interni diventano inerti: stesso
 * aspetto, nessun href, nemmeno verso le sezioni della home. Resta solo il
 * salto al contenuto per chi usa la tastiera, invisibile agli altri. Alla
 * fine un controllo fa fallire la build se resta una pagina in più, un solo
 * collegamento interno o un'ancora.
 *
 * Per tornare al sito completo: togliere PUBLIC_VETRINA dalla build.
 */
import type { AstroIntegration } from 'astro';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// le sole pagine che restano, relative a dist/client
const TENUTE = new Set(['index.html', '404.html', '500.html']);
// cartelle e file da togliere comunque (il laboratorio, l'elenco per le IA)
const VIA = ['lab', 'llms.txt'];
// l'unica ancora ammessa: il salto al contenuto, per la tastiera
const SALTO = 'href="#contenuto"';

// un indirizzo di pagina: comincia e finisce con lo slash, non è la home
const PAGINA = String.raw`/[a-z0-9][a-z0-9/-]*/`;
const HREF = new RegExp(String.raw`href="(${PAGINA})(#[^"]*)?"`, 'g');
const IN_JSON = new RegExp(String.raw`&quot;${PAGINA}&quot;`, 'g');
const RESTO = new RegExp(String.raw`(?:href|action|formaction)="${PAGINA}(?:#[^"]*)?"|&quot;${PAGINA}&quot;|"${PAGINA}"`);
const ANCORA = /href="#[^"]*"/g;

async function elenca(dir: string): Promise<string[]> {
  const voci = await readdir(dir, { withFileTypes: true });
  const file = await Promise.all(voci.map((v) => (v.isDirectory() ? elenca(join(dir, v.name)) : [join(dir, v.name)])));
  return file.flat();
}

function spegni(html: string, home: boolean): string {
  // in home anche il marchio verso "/" si spegne; nella 404 resta, come uscita
  if (home) html = html.replace(/href="\/"/g, 'data-vetrina');
  return html
    .replace(HREF, 'data-vetrina')
    .replace(ANCORA, (a) => (a === SALTO ? a : 'data-vetrina'))
    .replace(IN_JSON, '&quot;&quot;')
    .replace('</head>', '<style>a[data-vetrina]{cursor:default}</style></head>');
}

export default function vetrina(): AstroIntegration {
  return {
    name: 'vetrina',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.PUBLIC_VETRINA !== 'home') return;
        const base = fileURLToPath(dir);
        for (const v of VIA) await rm(join(base, v), { recursive: true, force: true });

        let tolte = 0;
        for (const f of await elenca(base)) {
          if (!f.endsWith('.html')) continue;
          const rel = relative(base, f).split(sep).join('/');
          if (!TENUTE.has(rel)) { await rm(f); tolte++; continue; }
          await writeFile(f, spegni(await readFile(f, 'utf8'), rel === 'index.html'));
        }
        // le cartelle rimaste vuote dopo aver tolto le pagine
        for (const v of await readdir(base, { withFileTypes: true })) {
          if (!v.isDirectory()) continue;
          const dentro = await elenca(join(base, v.name));
          if (dentro.length === 0) await rm(join(base, v.name), { recursive: true, force: true });
        }

        // controllo finale: niente pagine in più, niente collegamenti interni
        const html = (await elenca(base)).filter((f) => f.endsWith('.html'));
        const extra = html.map((f) => relative(base, f).split(sep).join('/')).filter((r) => !TENUTE.has(r));
        if (extra.length) throw new Error(`vetrina: restano pagine ${extra.join(', ')}`);
        for (const f of html) {
          const testo = await readFile(f, 'utf8');
          const home = relative(base, f) === 'index.html';
          const m = testo.match(RESTO) ?? (home ? testo.match(/href="\/"/) : null) ?? (testo.match(ANCORA) ?? []).filter((a) => a !== SALTO);
          if (m.length) throw new Error(`vetrina: collegamento interno rimasto in ${relative(base, f)}: ${m[0]}`);
        }
        logger.info(`solo la home: ${tolte} pagine tolte, link interni spenti in ${html.length} pagine`);
      },
    },
  };
}
