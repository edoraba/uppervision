/**
 * Password dimenticata del pannello: ne genera una nuova, la salva, sblocca
 * l'account, chiude le sessioni aperte e la stampa una volta sola su questo
 * terminale. Gira dentro il container, dove il database si raggiunge:
 *
 *   docker exec uppervision-website node scripts/db/reimposta-password.mjs
 *
 * Il formato dell'hash è lo stesso di src/lib/server/auth/password.ts
 * (scrypt N=2^15, r=8, p=1, 64 byte): se cambia lì, cambia qui.
 */
import { randomBytes, scrypt } from 'node:crypto';
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL non impostata: il pannello non è acceso su questo server.');
  process.exit(1);
}

const alfabeto = 'abcdefghijkmnopqrstuvwxyz23456789';
const nuova = [...randomBytes(20)].map((b) => alfabeto[b % alfabeto.length]).join('').match(/.{5}/g).join('-');

const sale = randomBytes(16);
const chiave = await new Promise((ok, ko) =>
  scrypt(nuova.normalize('NFC'), sale, 64, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? ko(e) : ok(k)))
);
const hash = ['scrypt', String(2 ** 15), '8', '1', sale.toString('base64url'), chiave.toString('base64url')].join('$');

const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const righe = await sql`update account set password_hash = ${hash}, tentativi_falliti = 0, bloccato_fino_a = null, aggiornato_il = now() returning email`;
  if (righe.length === 0) {
    console.error("Nessun account: si crea da solo al primo accesso, con ADMIN_EMAIL e ADMIN_PASSWORD.");
    process.exitCode = 1;
  } else {
    await sql`delete from sessioni`;
    await sql`delete from accessi_falliti`;
    await sql`insert into registro (id, azione, entita) values (${randomBytes(12).toString('base64url')}, 'account.password', 'account')`;
    console.log(`Account: ${righe[0].email}\nNuova password: ${nuova}\nCambiala dal pannello (Account) dopo il primo accesso.`);
  }
} finally {
  await sql.end({ timeout: 5 });
}
