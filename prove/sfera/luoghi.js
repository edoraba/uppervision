/**
 * Panorami di prova da Wikimedia Commons, scaricati a 3840 x 1920 per il lab.
 * NON sono del cliente: si sostituiscono con gli sferici esportati dall'app
 * DJI di Uppervision (JPG equirettangolare 2:1).
 */
export const LUOGHI = [
  {
    chiave: 'den-bosch',
    nome: 'De IJzeren Vrouw, ’s-Hertogenbosch',
    src: 'sfera/den-bosch.jpg',
    autore: 'Daanvr',
    licenza: 'CC0',
    url: 'https://commons.wikimedia.org/wiki/File:Drone_sphere_De_IJzeren_Vrouw,_Den_Bosch_2023_3_of_4.jpg',
  },
  {
    chiave: 'colonia',
    nome: 'Colonia, il centro dal Reno',
    src: 'sfera/colonia.jpg',
    autore: 'Maximilian Schönherr',
    licenza: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:K%C3%B6ln_Zentrum_%E2%80%93_Kugelpanorama_aus_der_Luft,_2020.jpg',
  },
];

export const credito = (l) => `Foto ${l.autore}, ${l.licenza}, <a href="${l.url}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
export const gradi = (rad) => Math.round((((rad * 180) / Math.PI) % 360 + 360) % 360);
