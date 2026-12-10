import type { APIRoute } from 'astro';
import { leggiFileBackup } from '../../../lib/server/backup/esportazione';
import { registra } from '../../../lib/server/registro';
import { ipDi } from '../../../lib/server/richiesta';

/**
 * Scarica un backup. La chiave deve essere una di quelle del diario
 * (leggiFileBackup): da qui non esce nessun altro oggetto dell'archivio. Il file
 * è cifrato, si apre solo con BACKUP_KEY.
 */
export const prerender = false;

export const GET: APIRoute = async (ctx) => {
  const chiave = ctx.url.searchParams.get('chiave') ?? '';
  const file = await leggiFileBackup(chiave);
  if (!file) return new Response('Backup non trovato', { status: 404 });
  await registra({ azione: 'backup.scaricato', entita: 'backup', entitaId: chiave, ipHash: ipDi(ctx) });
  const nome = `uppervision-${chiave.replace(/^backup\//, '')}`;
  return new Response(new Uint8Array(file), {
    headers: {
      'content-type': 'application/octet-stream',
      'content-disposition': `attachment; filename="${nome}"`,
      'content-length': String(file.byteLength),
    },
  });
};
