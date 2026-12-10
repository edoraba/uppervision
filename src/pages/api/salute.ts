import type { APIRoute } from 'astro';

// Unica route on demand della base: tiene acceso il server Node (senza
// nessuna route on demand Astro produrrebbe solo file statici) e servirà al
// controllo di salute quando ci sarà un deploy. Accanto a lei /api/preventivo; domani l'admin.
export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ ok: true }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
