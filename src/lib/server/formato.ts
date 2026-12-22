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

const GIORNO = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** "Martedì 22 dicembre 2026", per i titoli del registro. */
export const giorno = (d: Date) => {
  const g = GIORNO.format(d);
  return g.charAt(0).toUpperCase() + g.slice(1);
};
const ORA = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
export const ora = (d: Date) => ORA.format(d);

const SOLO_GIORNO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' });
/** "Oggi, 12:06", "Ieri, 18:02", poi la data: per quello che è appena successo. */
export const quandoDetto = (d: Date, adesso = new Date()): string => {
  const giorni = (Date.parse(SOLO_GIORNO.format(adesso)) - Date.parse(SOLO_GIORNO.format(d))) / 86_400_000;
  return giorni === 0 ? `Oggi, ${ora(d)}` : giorni === 1 ? `Ieri, ${ora(d)}` : giorni < 300 ? quandoBreve(d) : quando(d);
};
