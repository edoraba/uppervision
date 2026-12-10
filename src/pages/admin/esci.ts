import type { APIRoute } from 'astro';
import { chiudiSessione } from '../../lib/server/auth/sessioni';

/** Uscita dal pannello. Solo POST: un link non deve poter chiudere la sessione. */
export const prerender = false;

export const POST: APIRoute = async ({ cookies, redirect }) => {
  await chiudiSessione(cookies);
  return redirect('/admin/accedi/', 303);
};
