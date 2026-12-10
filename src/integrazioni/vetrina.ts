/**
 * Vetrina: lo staging mostra solo la home, per presentarla al cliente.
 *
 * Si accende con PUBLIC_VETRINA=home nella build (deploy/staging.sh). A fine
 * build le altre pagine vengono cancellate da dist/client: non esistono sul
 * server, quindi anche scrivendo l'indirizzo giusto si arriva alla 404. Nelle
 * pagine rimaste (home, 404, 500) i link interni diventano inerti: stesso
 * aspetto, nessun href; Lavori, Servizi e Settori rimandano alla sezione della
 * home. Alla fine un controllo fa fallire la build se resta una pagina in più
 * o un solo collegamento interno.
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
// le voci che hanno una sezione in home
const ANCORE: Record<string, string> = { '/lavori/': '#lavori', '/servizi/': '#servizi', '/settori/': '#settori' };

// un indirizzo di pagina: comincia e finisce con lo slash, non è la home
const PAGINA = String.raw`/[a-z0-9][a-z0-9/-]*/`;
const HREF = new RegExp(String.raw`href="(${PAGINA})(#[^"]*)?"`, 'g');
const IN_JSON = new RegExp(String.raw`&quot;${PAGINA}&quot;`, 'g');
const RESTO = new RegExp(String.raw`(?:href|action|formaction)="${PAGINA}(?:#[^"]*)?"|&quot;${PAGINA}&quot;|"${PAGINA}"`);

async function elenca(dir: string): Promise<string[]> {
  const voci = await readdir(dir, { withFileTypes: true });
  const file = await Promise.all(voci.map((v) => (v.isDirectory() ? elenca(join(dir, v.name)) : [join(dir, v.name)])));
  return file.flat();
}

function spegni(html: string): string {
  return html
    .replace(HREF, (_, pagina: string) => (ANCORE[pagina] ? `href="${ANCORE[pagina]}"` : 'data-vetrina'))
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
          await writeFile(f, spegni(await readFile(f, 'utf8')));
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
          const m = (await readFile(f, 'utf8')).match(RESTO);
          if (m) throw new Error(`vetrina: collegamento interno rimasto in ${relative(base, f)}: ${m[0]}`);
        }
        logger.info(`solo la home: ${tolte} pagine tolte, link interni spenti in ${html.length} pagine`);
      },
    },
  };
}
