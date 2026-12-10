/**
 * Vetrina a fine build: con PUBLIC_VETRINA=lavori (deploy/staging.sh) le
 * pagine statiche si cancellano da dist/client, tranne 404 e 500, e in
 * quelle due i link verso pagine chiuse si spengono. Home e lavori sono on
 * demand: li filtra il middleware a ogni richiesta. Le regole (che cosa è
 * aperto, come si spegne un link) sono in src/lib/vetrina.ts.
 *
 * Alla fine un controllo fa fallire la build se resta una pagina in più o un
 * collegamento a una pagina chiusa.
 *
 * Per tornare al sito completo: togliere PUBLIC_VETRINA dalla build.
 */
import type { AstroIntegration } from 'astro';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VETRINA, collegamentoChiuso, spegni } from '../lib/vetrina';

// le sole pagine statiche che restano, relative a dist/client
const TENUTE = new Set(['404.html', '500.html']);
// cartelle e file da togliere comunque (il laboratorio, l'elenco per le IA)
const VIA = ['lab', 'llms.txt'];

async function elenca(dir: string): Promise<string[]> {
  const voci = await readdir(dir, { withFileTypes: true });
  const file = await Promise.all(voci.map((v) => (v.isDirectory() ? elenca(join(dir, v.name)) : [join(dir, v.name)])));
  return file.flat();
}

export default function vetrina(): AstroIntegration {
  return {
    name: 'vetrina',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.PUBLIC_VETRINA !== VETRINA) return;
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

        // controllo finale: niente pagine in più, niente collegamenti chiusi
        const html = (await elenca(base)).filter((f) => f.endsWith('.html'));
        const extra = html.map((f) => relative(base, f).split(sep).join('/')).filter((r) => !TENUTE.has(r));
        if (extra.length) throw new Error(`vetrina: restano pagine ${extra.join(', ')}`);
        for (const f of html) {
          const m = collegamentoChiuso(await readFile(f, 'utf8'));
          if (m) throw new Error(`vetrina: collegamento a una pagina chiusa in ${relative(base, f)}: ${m}`);
        }
        logger.info(`home e lavori: ${tolte} pagine statiche tolte, link chiusi spenti in ${html.length} pagine`);
      },
    },
  };
}
