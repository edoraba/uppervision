/** Come il pannello scrive pesi e date. Fuso di Torino, sempre. */

export function peso(byte: number): string {
  if (byte < 1024) return `${String(byte)} B`;
  const unita = ['KB', 'MB', 'GB'];
  let v = byte / 1024;
  let i = 0;
  while (v >= 1024 && i < unita.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString('it-IT', { maximumFractionDigits: v < 10 ? 1 : 0 })} ${unita[i] ?? 'GB'}`;
}

const DATA_ORA = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const quando = (d: Date) => DATA_ORA.format(d);

const BREVE = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** Senza anno, per i riquadri stretti: "10 dic, 18:02". */
export const quandoBreve = (d: Date) => BREVE.format(d);
