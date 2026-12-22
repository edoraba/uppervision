/**
 * Pagina di un lavoro e pagine interne: il titolo sale lettera per lettera
 * mentre l'otturatore si riapre, la foto si scopre dal basso e rallenta
 * mentre la pagina sale.
 *
 * Poi i blocchi animati del testo (luogo, consegna, sequenza, foto a strisce),
 * la galleria a provini e il prossimo lavoro a strati, in src/scripts/blocchi/. Nascono nell'ordine della
 * pagina, in un giro solo: ogni pin sposta i trigger creati dopo di lui, e
 * il cliente può mettere i blocchi in qualunque ordine.
 */
import { gsap, SplitText, $, $$, daNavigazione, onPage, quandoEntra, ridotto } from './motore';
import { luogo } from './blocchi/luogo';
import { consegna } from './blocchi/consegna';
import { sequenza } from './blocchi/sequenza';
import { provini } from './blocchi/provini';
import { strisce } from './blocchi/strisce';
import { dopo } from './blocchi/dopo';

const BLOCCHI = '[data-luogo], [data-consegna], [data-sequenza], .l-ricco .c-larga .c-foto-dentro, .l-ricco .c-piena .c-foto-dentro, [data-provini-lavoro], [data-dopo]';

onPage(() => {
  const fermo = ridotto();
  const pulizie: (() => void)[] = [];

  const titolo = $('[data-l-titolo]');
  const foto = $('[data-l-foto]');
  if (titolo && !fermo) {
    const img = foto ? $('img', foto) : null;
    const lettere = SplitText.create(titolo, { type: 'words,chars', mask: 'words' });
    const tl = gsap.timeline({ paused: true })
      .from(lettere.chars, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.02 }, 0.1)
      .from($$('[data-l-entra]'), { opacity: 0, y: 14, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0.25);
    if (foto && img) {
      tl.from(foto, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.2)
        .from(img, { scale: 1.35, duration: 2.2, ease: 'expo.out' }, 0.5);
      gsap.to(img, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: foto, start: 'top top', end: 'bottom top', scrub: true } });
    }
    // primo arrivo: parte subito; da un'altra pagina: con l'otturatore che si apre
    const via = daNavigazione() ? quandoEntra(() => tl.play()) : (tl.play(), undefined);
    pulizie.push(() => { via?.(); lettere.revert(); });
  }

  // i blocchi, dall'alto in basso; senza movimento restano statici, tranne
  // i provini che hanno un loro percorso fermo
  for (const el of $$(BLOCCHI)) {
    if (el.matches('[data-provini-lavoro]')) pulizie.push(provini(el));
    else if (fermo) continue;
    else if (el.matches('[data-luogo]')) pulizie.push(luogo(el));
    else if (el.matches('[data-consegna]')) pulizie.push(consegna(el));
    else if (el.matches('[data-sequenza]')) pulizie.push(sequenza(el));
    else if (el.matches('[data-dopo]')) pulizie.push(dopo(el));
    else pulizie.push(strisce(el));
  }

  if (!fermo) {
    $$('.l-galleria figure, .l-prossimo .f, .arrivo figure, [data-scopri]').forEach((f) => {
      if (f === foto) return;
      gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 88%', once: true } })
        .from(f, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' }, 0)
        .from($('img', f), { scale: 1.3, duration: 1.9, ease: 'expo.out' }, 0);
    });
  }
  return () => pulizie.reverse().forEach((f) => f());
});
