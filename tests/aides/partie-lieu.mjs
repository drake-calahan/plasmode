// Aide d'essai (lot T2b-27) : une vraie partie d'un des six lieux, jouée par son joueur scripté, sa trame, et la règle qui répond à une commande sans la jouer (refusPrevu), comme la page les branche.
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { refusPrevu } from '../../src/jeu/fantome.js';
import { creerScripteLieu, lireLieu } from '../../tools/automates/scriptes.mjs';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { modeleHud, disposition } from '../../src/interface/hud.js';
import * as F from '../../src/interface/lecteur-trame.js';

export const SIX_LIEUX = Object.freeze(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']);

export function partieLieu(nom, graine = 4601) {
  const L = lireLieu(nom), P = creerPartie(L, { graine }), joueur = creerScripteLieu(nom), lecteur = F.creerLecteur(), j2 = nom !== 'eveil', notions = j2 ? [...L.notions, ...(L.aides ?? [])] : null; let prise = null;
  const b = { L, notions, vue: null, juger: (c, sans = null) => refusPrevu(P, c, sans), soumettre: c => soumettreJoueur(P, c) };
  /** `n` tics de plus, joués par le Scripté ; la trame du dernier est dans `vue`. */
  b.jouer = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); if (k < n - 1) joueur.apres(P, []); } const q = prendreTrame(P); assert.ok(q !== null, nom); if (prise !== null) rendreTrame(P, prise.buffer); prise = q; b.vue = lecteur.lire(q.buffer); return b; };
  /** Une main devant cette trame, à `largeur` × `hauteur`, au doigt ou à la souris. */
  b.main = ([largeur, hauteur, genre]) => {
    const { vue } = b, camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2 }), B = L.murs.boiteRonde; redimensionner(camera, largeur, hauteur, disposition(largeur, hauteur, { j2 }).marges); poserBoite(camera, { cx: B.cx, cy: B.cy, rayon: B.rayon });
    const soumis = []; let t = 1000;
    const ctl = creerControle({ camera, notions, actes: L.actes, seuilPoussee: L.tresorMinJoueur, appelDroit: L.appelDroit === 1, coeurFixe: L.coeurFixe === 1, coeurCourt: L.coeurCourt === 1, soumettre: c => soumis.push(c), juger: b.juger }); ctl.trame(vue);
    return { ctl, camera, soumis,
      toucher([x, y]) { const q = versEcran(camera, x + 0.5, y + 0.5); for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04); } },
      feuille: () => modeleHud({ vue, etat: ctl.etat(), camera, disposition: disposition(largeur, hauteur, { j2, u1: j2 }), ...(j2 ? { notions } : null) }).feuille };
  };
  return b;
}
