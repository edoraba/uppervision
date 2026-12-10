/**
 * Panorami sferici della home: JPG equirettangolari 2:1, come li esporta
 * l'app DJI ("Sfera"), convertiti in webp in public/sfere/ in tre misure:
 * grande per gli schermi larghi, piccola per i telefoni, e una fascia
 * dell'orizzonte per chi non ha WebGL.
 *
 * SEGNAPOSTO: la foto viene da Wikimedia Commons, NON è del cliente. Si
 * sostituisce con gli sferici di Uppervision.
 */
export interface Sfera {
  chiave: string;
  /** Il nome sul bottone che sceglie il panorama, se ce n'è più d'uno. */
  breve: string;
  /** Descrizione della fascia d'anteprima, per chi non vede il panorama. */
  alt: string;
  /** Dove guarda la vista all'inizio, in radianti: verso il soggetto. */
  yaw: number;
  segnaposto?: boolean;
}

/**
 * In pagina non si scrive né il luogo né l'autore: la sezione deve restare
 * com'è quando arriveranno le foto del cliente. Per questo si usa solo un
 * panorama CC0, che non chiede il credito (autore Daanvr,
 * https://commons.wikimedia.org/wiki/File:Drone_sphere_De_IJzeren_Vrouw,_Den_Bosch_2023_3_of_4.jpg).
 * Con più panorami compare la scelta, con il nome `breve`.
 */
export const SFERE: Sfera[] = [
  {
    chiave: 'den-bosch',
    breve: 'Parco',
    alt: 'Panorama aereo di un parco con un lago, tra quartieri e campi.',
    yaw: 0.6,
    segnaposto: true,
  },
];

/** I file di una sfera, serviti da public/sfere/. */
export const fileSfera = (chiave: string) => ({
  grande: `/sfere/${chiave}-3072.webp`,
  piccola: `/sfere/${chiave}-2048.webp`,
  anteprima: `/sfere/${chiave}-anteprima.webp`,
});
