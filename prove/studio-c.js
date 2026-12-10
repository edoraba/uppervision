// Studio C, Cartiglio: i fili si tracciano come a china, poi i valori cella per cella.
import { CLIENTI, LOGO, ridotto, cornice, motore, attendi } from './sezioni-comune.js';

const sezione = document.querySelector('#studio-fatti');
sezione.querySelector('[data-clienti]').innerHTML = CLIENTI.map((c) => `<li>${c}</li>`).join('');
sezione.querySelector('[data-logo]').src = LOGO;
cornice(sezione, 'studio');

await attendi();
await motore();
const { gsap } = window;
if (!ridotto) {
  const tavola = sezione.querySelector('[data-tavola]');
  const celle = [...tavola.children];
  gsap.set([tavola, ...celle], { '--x': 0, '--y': 0 });
  gsap.set(celle.map((c) => [...c.children]).flat(), { opacity: 0, y: 14 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: tavola, start: 'top 75%', once: true } });
  tl.to(celle, { '--x': 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.07 }, 0)
    .to(celle, { '--y': 1, duration: 0.9, ease: 'expo.inOut', stagger: 0.07 }, 0.25)
    .to(tavola, { '--x': 1, '--y': 1, duration: 1.1, ease: 'expo.inOut' }, 0.3)
    .to(celle.map((c) => [...c.children]).flat(), { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.05 }, 0.7)
    .fromTo(tavola.querySelector('.anello'), { rotate: -90 }, { rotate: 0, duration: 1.6, ease: 'expo.out' }, 0.9);
}
