// Aide des essais de la barre d'ordres (tâche S1-2c1, corrections après contre-épreuve) : le contrôle branché sur une vraie partie, tic à
// tic. Une trame fabriquée dit ce que l'essai suppose ; ici la règle répond : l'épingle « d'abord », le verrou d'un pouls, Azur à merci.
import { readFileSync } from 'node:fs';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, retirerJoueur, mondeDe } from '../../src/jeu/partie.js';
import { creerLecteur, OR_DABORD, OR_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, JE_LIBRES, VIDE } from '../../src/interface/lecteur-trame.js';

const lire = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));

/** La partie du lieu `lieu` à la graine `graine`, jouée jusqu'au tic `tic` (`journal` : un relevé de tests/donnees), une page de 823 × 707 devant elle. */
export function bancPartie({ lieu = 'contact', graine = 1, journal = null, tic = 1, sans = [] } = {}) {
  const livre = lire(`../../src/logique/lieux/${lieu}.json`), source = Object.fromEntries(Object.entries(livre).filter(([cle]) => !sans.includes(cle))), notions = [...source.notions, ...(source.aides ?? [])];
  const P = creerPartie(source, { graine, journal: journal === null ? [] : lire(`../donnees/${journal}.json`).journal });
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), lecteur = creerLecteur(), soumis = [];
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const ctl = creerControle({ camera, notions, priorite: true, soumettre: c => { soumis.push(c); soumettreJoueur(P, c); }, retirer: c => retirerJoueur(P, c) });
  let t = 1000, tampon = null;
  const lireTrame = () => { const f = prendreTrame(P); if (tampon !== null) rendreTrame(P, tampon); tampon = f.buffer; b.vue = lecteur.lire(tampon); ctl.trame(b.vue); };
  const b = {
    P, ctl, camera, soumis, vue: null,
    /** Joue n tics ; le contrôle lit la trame de chacun. */
    jouer(n = 1) {
      for (let k = 0; k < n; k++) { avancerPartie(P, 1, { auDela: true }); lireTrame(); b.attendre(100); }
      return b;
    },
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); return b; },
    clic([x, y]) {
      const q = versEcran(camera, x + 0.5, y + 0.5), p = phase => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 });
      p('bas'); b.attendre(40); p('haut'); return b.attendre(40);
    },
    survol([x, y]) { const q = versEcran(camera, x + 0.5, y + 0.5); ctl.gestes.pointeur({ phase: 'bouge', id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: -1 }); return b.attendre(20); },
    ordre: nom => ctl.bouton('ordre', nom),
    etat: () => ctl.etat(),
    message: () => ctl.etat().message?.cle ?? null,
    /** Les épingles posées, `[numéro, x, y, « d'abord »]`, et l'épingle « d'abord » de la règle. */
    epingles() { const l = []; for (let r = 0; r < EP_LIGNES; r++) { const e = r * EP_LARGEUR, E = b.vue.epingles; if (E[e + EP_NUMERO] !== VIDE) l.push([E[e + EP_NUMERO], E[e + EP_X], E[e + EP_Y], b.vue.ordres[r * OR_LARGEUR + OR_DABORD] === 1]); } return l; },
    premiere: () => mondeDe(P).organismes[1].epingleDabord[0],
    libres: () => b.vue.jetons[JE_LIBRES],
  };
  avancerPartie(P, tic, { auDela: true }); lireTrame();
  return b;
}
