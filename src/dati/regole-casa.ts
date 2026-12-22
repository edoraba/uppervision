/**
 * Le regole di scrittura del sito che i controlli della dashboard fanno
 * rispettare (src/lib/server/controlli/regole.ts). L'elenco delle parole da
 * evitare è una proposta nostra, da rivedere con il cliente: sono le formule
 * che i siti di riprese con il drone ripetono tutti, e che qui non dicono
 * niente.
 */
export const PAROLE_DA_EVITARE = [
  'mozzafiato',
  'a 360 gradi',
  'a 360°',
  'leader del settore',
  'leader di settore',
  'emozioni uniche',
  'esperienza unica',
  'chiavi in mano',
  'all’avanguardia',
  'di ultima generazione',
  'soluzioni su misura',
  'punto di riferimento',
  'eccellenza',
] as const;
