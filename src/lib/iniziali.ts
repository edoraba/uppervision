/** "Giorgio Ferraris" diventa "GF": al posto del ritratto che manca, sul sito e nella dashboard. */
export const iniziali = (nome: string): string => nome.split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 2);
