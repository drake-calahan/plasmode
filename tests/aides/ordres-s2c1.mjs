// Aide des essais de la barre d'ordres (tâche S1-2c1, décision 161 du cahier du J3) : le contrôle joué par ses gestes et ses boutons
// sur des trames fabriquées (tests/aides/eveil-trame.mjs), avec toutes les notions d'ordre ouvertes ; et son état en une ligne.
import assert from 'node:assert/strict';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../../src/interface/hud.js';
import { codeAzur } from './gestes-s1.mjs';
import { trameEveil, segment, goutte } from './eveil-trame.mjs';

const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 64, 52) };
const DELTA = { numero: 9, t: 'delta', cellules: [[64, 50], [65, 50], [66, 51], [66, 52], [66, 53], [65, 54], [64, 54]] };
export const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53]];
export const AZUR = [...segment(72, 70, 84, 70)].map(([x, y]) => [x, y, 2]);
export const COEUR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] };
/** Toutes les notions d'ordre, comme à La lampe : la barre pleine, sept cases. (Refondu, S1-2c3 : 'relier' ouvert, sa case est écrite. Forme d'avant : sans lui) */
export const TOUT = Object.freeze(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'route', 'relier', 'deplacerCoeur']);
export const PIOCHE_OUVERTE = [1, 4, 0, 1, 0, 1, 2, 0, 2, 0, 0, 3, 1, 0, -1, 0, 0, -1, -1, -1];
/** Les points du lieu : une épingle posée sur le sol, le bout du bras, un flocon tenu, une tache, le sol nu. */
export const EPINGLE = [60, 40], DEPART = [56, 52], FLOCON = [69, 52], TACHE = [72, 30], NU = [40, 30], CORPS_NU = [60, 52], VIDE_GLISSE = [30, 40];
/** Quatre jalons sur le sol, à moins de 60 cellules l'un de l'autre ; un point à plus de 60 cellules du premier ; un mur de la boîte. */
export const JALONS = [[76, 40], [76, 24], [60, 14], [44, 16]], LOIN = [8, 70], MUR = [52, 1];

export const appeler = ([x, y], typeAppel, ordre) => ({ type: 'appeler', x, y, typeAppel, ...(ordre ? { ordre } : null) });
export const route = jalons => ({ type: 'appeler', ordre: 'route', jalons });

/** Une seconde épingle (numéro 9), à l'écart : ce qui attire ailleurs. */
export const SECONDE = [30, 84];
/**
 * Le banc : une page de 823 × 707, deux épingles posées (numéros 3 et 9) et un jeton libre, sauf si la description dit autrement.
 * (refondu à la fusion de la décision 163 dans la barre de 161 : « d'abord » sur un Appel seul se refuse, 163 e, et les essais de la case
 * [D'abord] y donnent un ordre servi. Forme d'avant : la seule épingle 3) `reprise` : la page sait reprendre une commande que rien n'a jouée (T2b-2, défaut 4).
 */
export function banc({ notions = TOUT, monde = {}, genre = 'souris', largeur = 823, hauteur = 707, coeurFixe = false, coeurCourt = false, appelDroit = false, motSous = undefined, solidite = 0, reprise = false, juger = null } = {}) {   // (T2b-26) `juger` : la réponse de la règle, au contrôle
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: notions !== null });
  redimensionner(camera, largeur, hauteur); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], lances = [], annules = [];
  const ctl = creerControle({ camera, notions, priorite: true, coeurFixe, coeurCourt, appelDroit, motSous, solidite, soumettre: c => soumis.push(c), ...(juger ? { juger } : null), ...(reprise ? { retirer: c => { const k = soumis.lastIndexOf(c); if (k >= 0) soumis.splice(k, 1); return k >= 0; } } : null), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1) });
  const lecteur = creerLecteur();
  let t = 1000, tic = 300, maj = false, forme = genre;
  const b = {
    ctl, camera, soumis, lances, annules,
    genre(g) { forme = g; return b; },
    trame(o = {}, pioche = null, pas = 1) {
      const j2 = codeAzur(CORPS.length, AZUR.length); if (pioche) j2.pioche = [pioche];
      tic += pas; b.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 9, x: SECONDE[0], y: SECONDE[1], t0: 200 }], jetons: { libres: 1 }, coeurs: [COEUR], structures: [TRONC, DELTA], tic, j2, ...monde, ...o }));
      ctl.trame(b.vue); return b;
    },
    ecran: ([x, y]) => versEcran(camera, Number.isInteger(x) ? x + 0.5 : x, Number.isInteger(y) ? y + 0.5 : y),
    p: (phase, q, bouton = 0) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: forme, bouton, ...(maj ? { maj: true } : null) }),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); return b; },
    clicEn(q) { b.p('bas', q); b.attendre(40); b.p('haut', q); return b.attendre(40); },
    clic: c => b.clicEn(b.ecran(c)),
    survol(c) { b.p('bouge', b.ecran(c), -1); return b.attendre(20); },
    glisser: (de, a, bouton = 0) => b.glisserEn(b.ecran(de), b.ecran(a), bouton),
    glisserEn(d, f, bouton = 0) {
      b.p('bas', d, bouton);
      for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }, bouton); }
      b.p('haut', f, bouton); return b.attendre(10);
    },
    /** Une touche frappée (`Shift+` devant : Maj tenue) ; rend vrai si le jeu la prend au navigateur. */
    touche(code, { repete = false } = {}) {
      const avecMaj = code.startsWith('Shift+'), c = avecMaj ? code.slice(6) : code;
      const prise = ctl.gestes.touche({ phase: 'bas', code: c, t, repete, ...(avecMaj || maj ? { maj: true } : null) });
      ctl.gestes.touche({ phase: 'haut', code: c, t, repete: false }); b.attendre(20);
      return prise;
    },
    /** Maj enfoncée puis relâchée, comme la page les reçoit. */
    majBas() { maj = true; ctl.gestes.touche({ phase: 'bas', code: 'ShiftLeft', t, repete: false, maj: true }); return b; },
    majHaut() { maj = false; ctl.gestes.touche({ phase: 'haut', code: 'ShiftLeft', t, repete: false }); return b.attendre(20); },
    ordre: nom => ctl.bouton('ordre', nom),
    etat: () => ctl.etat(),
    /** La ligne de réponse de l'écran (hud.js) : le refus ou le message en mots. */
    ligne: () => modeleHud({ vue: b.vue, etat: ctl.etat(), camera, disposition: disposition(largeur, hauteur), notions: notions ?? undefined }).refus?.texte ?? null,
  };
  return b.trame();
}

/** Ce qui est ouvert ou armé, en une ligne : « repos », « feuille epingle », « route 2 », « tenir + feuille pouls »… */
export function resume(b) {
  const e = b.etat(), l = [];
  if (e.pioche) l.push('pioche'); if (e.loupe) l.push('loupe'); if (e.question) l.push('question'); if (e.fantome) l.push('apercu'); if (e.lame) l.push('lame');
  if (e.arme) l.push(e.arme === 'route' || e.arme === 'relier' ? `${e.arme} ${e.jalons.length}` : e.arme);
  if (e.feuille) l.push(`feuille ${e.feuille.genre}`);
  return l.length > 0 ? l.join(' + ') : 'repos';
}

/** Les états de la table de controle.js, chacun ouvert par les gestes ou les boutons du joueur. */
export const ETATS = Object.freeze({
  repos: () => banc(),
  feuille: () => { const b = banc(); b.clic(EPINGLE); assert.equal(resume(b), 'feuille epingle'); return b.attendre(600); },
  question: () => { const b = banc({ monde: { jetons: { libres: 0 } } }); b.glisser(DEPART, NU); assert.equal(resume(b), 'question'); return b; },
  loupe: () => { const b = banc(); b.clic([65.5, 52.5]); assert.equal(resume(b), 'loupe'); return b; },
  apercu: () => { const b = banc(); b.clic(EPINGLE); assert.ok(b.ctl.bouton('poussee')); assert.match(resume(b), /^apercu/); return b; },
  lame: () => { const b = banc(); assert.ok(b.ctl.bouton('lame')); assert.equal(resume(b), 'lame'); return b; },
  tenir: () => { const b = banc(); assert.ok(b.ordre('tenir')); assert.equal(resume(b), 'tenir'); return b; },
  dabord: () => { const b = banc(); assert.ok(b.ordre('dabord')); assert.equal(resume(b), 'dabord'); return b; },
  route: () => { const b = banc(); assert.ok(b.ordre('route')); assert.equal(resume(b), 'route 0'); return b; },
  // (S1-2c3) Relier armé, puis son premier bras marqué ; Cœur armé
  relier: () => { const b = banc(); assert.ok(b.ordre('relier')); assert.equal(resume(b), 'relier 0'); return b; },
  bras: () => { const b = banc(); b.ordre('relier'); b.clic(CORPS_NU); assert.equal(resume(b), 'relier 1'); assert.deepEqual(b.soumis, []); return b; },
  coeur: () => { const b = banc(); assert.ok(b.ordre('coeur')); assert.equal(resume(b), 'coeur'); return b; },
  jalons: () => { const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); assert.equal(resume(b), 'route 2'); assert.deepEqual(b.soumis, []); return b; },
  pioche: () => { const b = banc(); b.trame({}, PIOCHE_OUVERTE); assert.equal(resume(b), 'pioche'); return b; },
});
