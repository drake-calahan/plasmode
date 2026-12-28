// Décision 154 (i) du J3 (sprint S1, lot S1-1f) : le critère du joueur, essayé par le contrôle (gestes à la souris sur la vraie
// partie de Premier contact, comme la page : trames lues, commandes par soumettre), pas par des commandes directes.
// - à toute minute où aucun Appel n'est actif, aucune cellule du joueur ne naît hors d'un flocon ;
// - des suites de gestes au hasard (Appels, Morsures, remplacements, rappels, « d'abord », coupes ; graines 1 à 20) ne laissent
//   jamais un jeton immobilisé ou pris sans épingle vivante.
// Mutations qui doivent faire échouer un essai : la portée seule d'un corps sans notion rendue à 2 (pointes.js) ; le jeton d'une
// Morsure retirée laissé immobilisé (intention.js, lacher).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, etatPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, VIDE } from '../src/interface/lecteur-trame.js';
import { creerAlea } from '../src/logique/alea.js';
import { PRIS, IMMOBILISE, CAUSE_MORSURE, TYPE_MORSURE } from '../src/logique/intention.js';
import { lireLieu } from './aides/s1.mjs';

const AZUR = lireLieu('contact').rivales[0].depart;
/** Une partie de Premier contact jouée par le contrôle : `gestes(b, tic)` à chaque tic, `voir(M, tic)` après lui. */
function jouer(graine, duree, gestes, voir) {
  const lieu = lireLieu('contact'), P = creerPartie(lieu, { graine }), M = mondeDe(P), lecteur = creerLecteur(), envoyees = {};
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur }), R = lieu.murs.boiteRonde;
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: R.cx, cy: R.cy, rayon: R.rayon });
  const soumettre = c => { envoyees[c.type] = (envoyees[c.type] ?? 0) + 1; soumettreJoueur(P, c); };
  const ctl = creerControle({ camera, notions: [...lieu.notions, ...(lieu.aides ?? [])], actes: lieu.actes ?? [], priorite: true, soumettre });
  let t = 1000, vue = null;
  const b = {
    ctl, envoyees, vue: () => vue,
    glisser(de, a) {
      const p = versEcran(camera, de[0] + 0.5, de[1] + 0.5), q = versEcran(camera, a[0] + 0.5, a[1] + 0.5), e = (phase, z) => { ctl.gestes.pointeur({ phase, id: 1, x: z.x, y: z.y, t, genre: 'souris', bouton: 0 }); t += 20; ctl.image(t, 0.02); };
      e('bas', p); for (let k = 1; k <= 4; k++) e('bouge', { x: p.x + (q.x - p.x) * k / 4, y: p.y + (q.y - p.y) * k / 4 }); e('haut', q); t += 400; ctl.image(t, 0.4);
    },
    clic(c) { const q = versEcran(camera, c[0] + 0.5, c[1] + 0.5); for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 40; ctl.image(t, 0.04); } t += 400; ctl.image(t, 0.4); },
  };
  for (let tic = 0; tic < duree && etatPartie(P).etat === 'enCours'; tic++) {
    if (vue !== null) gestes(b, tic);
    if (avancerPartie(P, 1) === 0) break;
    for (let p = prendreTrame(P); p; p = prendreTrame(P)) { vue = lecteur.lire(p.buffer ?? p); ctl.trame(vue); rendreTrame(P, p.buffer ?? p); }
    voir(M, M.tic - 1);
  }
  return b;
}
const cellules = (v, org) => { const l = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === org && (org === 1 || v.revele[i] !== 0)) l.push([i % v.W, (i / v.W) | 0]); return l; };
const appels = org => org.etat.intentions.filter(e => e.type !== TYPE_MORSURE).length;

/** Les naissances hors d'un flocon pendant qu'aucun Appel n'est actif (depuis 5 tics : une pointe se note tous les 4). */
function releveSeul() {
  const r = { tics: 0, nees: 0, hors: [] }; let depuis = 0;
  r.voir = (M, tic) => {
    const org = M.organismes[1];
    if (appels(org) > 0) { depuis = 0; return; }
    if (++depuis <= 5) return;
    r.tics++;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.ne[i] === tic) { r.nees++; if (M.gisement[i] === 0) r.hors.push([tic, i % M.L, (i / M.L) | 0]); } }
  };
  return r;
}

test('154 i : à Premier contact, sans aucun geste pendant toute la partie, aucune cellule du joueur ne naît hors d\'un flocon (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const r = releveSeul(); jouer(graine, 6000, () => {}, r.voir);
    assert.ok(r.tics > 5000, `graine ${graine} : ${r.tics} tics sans Appel`);
    assert.deepEqual(r.hors.slice(0, 3), [], `graine ${graine}`);
  }
});

// (refondu à la décision 162 : Azur quitte son flocon, et le hasard des graines 16 à 23 ne la croise plus assez pour la mordre ; la dernière
// file va jusqu'à la graine 24, qui mord. Forme d'avant : vingt suites, [16, 20] ; puis à la décision 171 : de 16 à 34 aucune suite ne la mord
// plus, la graine 35 oui, et la dernière file va de 27 à 35. Forme d'avant : [16, 24] ; puis à la décision 177 : aux graines 1 à 24, sans trou, mordent
// la 6, la 7, la 9, la 12, la 13 et la 24, une au moins par file. Forme d'avant : [1, 5], [6, 10], [11, 15], [27, 35], vingt-quatre suites aussi ;
// puis à la décision 199 b, l'Appel va droit : aux mêmes graines, mordent la 9, la 11, la 15, la 17 et la 18, une au moins par file. Forme d'avant : [1, 6], [7, 10], [11, 15], [16, 24])
for (const [a, z] of [[1, 9], [10, 11], [12, 15], [16, 24]]) test(`154 i : vingt-quatre suites de gestes au hasard, graines ${a} à ${z} — jamais un jeton pris ou immobilisé par une Morsure sans épingle vivante, et sans Appel actif rien ne naît hors d'un flocon`, () => {
  const total = {}; let seuls = 0, immobilises = 0;
  for (let graine = a; graine <= z; graine++) {
    const alea = creerAlea(154000 + graine), r = releveSeul(), un = l => l[alea.entier(l.length)];
    // des temps morts où tout est rappelé, pour que « sans Appel » arrive ; sinon un geste tous les 8 tics en moyenne
    const gestes = (b, tic) => {
      const v = b.vue(), e = b.ctl.etat(), corps = cellules(v, 1), azur = cellules(v, 2);
      if (corps.length === 0) return;
      if (graine % 2 === 1 && e.message !== null && e.message.cle === 'morsureDue') return;   // une partie sur deux, il laisse venir la Morsure notée
      const repos = tic % 900 >= 600, epingles = []; for (let k = 0; k < EP_LIGNES * EP_LARGEUR; k += EP_LARGEUR) if (v.epingles[k + EP_NUMERO] !== VIDE) epingles.push([v.epingles[k + EP_X], v.epingles[k + EP_Y], v.epingles[k + EP_NUMERO]]);
      if (e.fantome) { b.ctl.bouton('confirmer'); return; }
      if (e.question) { if (epingles.length) b.ctl.bouton('remplacer', un(epingles)[2]); else b.ctl.bouton('annuler'); return; }
      if (repos) { if (tic % 7 === 0 && epingles.length) { b.clic(un(epingles)); if (!b.ctl.bouton('lever')) b.ctl.bouton('fermer'); } else if (e.feuille) b.ctl.bouton('fermer'); return; }
      if (alea.entier(8) !== 0) return;
      const sol = () => { const p = un(corps); return [Math.max(1, Math.min(v.W - 2, p[0] + alea.entier(41) - 20)), Math.max(1, Math.min(v.H - 2, p[1] + alea.entier(41) - 20))]; };
      // un Appel sur deux va vers Azur : au hasard pur, une part des vingt parties ne la voyait presque jamais, et ne mordait pas
      const versAzur = () => { const p = un(corps), dx = AZUR.x - p[0], dy = AZUR.y - p[1], k = Math.min(1, (10 + alea.entier(11)) / Math.max(1, Math.hypot(dx, dy))); return [Math.round(p[0] + dx * k) + alea.entier(11) - 5, Math.round(p[1] + dy * k) + alea.entier(11) - 5]; };
      switch (alea.entier(6)) {
        case 0: b.glisser(un(corps), sol()); break;
        case 1: b.glisser(un(corps), versAzur()); break;
        case 2: if (azur.length) { b.clic(un(azur)); if (!b.ctl.bouton('morsure')) b.ctl.bouton('fermer'); } break;
        case 3: if (epingles.length) { b.clic(un(epingles)); if (b.ctl.bouton('remplacerEpingle')) b.clic(sol()); } break;
        case 4: if (epingles.length) { b.clic(un(epingles)); if (!b.ctl.bouton(alea.entier(2) ? 'lever' : 'dabord')) b.ctl.bouton('fermer'); } break;
        default: if (b.ctl.bouton('lame')) { const p = un(azur.length && alea.entier(2) ? azur : corps); b.glisser([p[0] - 3, p[1] - 3], [p[0] + 3, p[1] + 3]); } break;
      }
    };
    const b = jouer(graine, 2400, gestes, (M, tic) => {
      r.voir(M, tic);
      const org = M.organismes[1], J = org.etat.jetons, J2 = org.etatJ2.jetons, E = org.etat.intentions;
      const pris = J.filter(j => j.etat === PRIS).length, mord = J.filter((j, k) => j.etat === IMMOBILISE && J2[k].cause === CAUSE_MORSURE).length;
      immobilises += mord;
      assert.equal(mord, E.filter(x => x.type === TYPE_MORSURE).length, `graine ${graine}, tic ${tic} : jetons immobilisés par une Morsure`);
      assert.equal(pris, E.filter(x => x.type !== TYPE_MORSURE).length, `graine ${graine}, tic ${tic} : jetons pris`);
      // une immobilisation d'une autre cause a une fin datée
      J.forEach((j, k) => { if (j.etat === IMMOBILISE && J2[k].cause !== CAUSE_MORSURE) assert.ok(j.fin >= tic || J2[k].fin >= tic, `graine ${graine}, tic ${tic} : immobilisé sans fin`); });
    });
    for (const [k, n] of Object.entries(b.envoyees)) total[k] = (total[k] ?? 0) + n;
    seuls += r.tics; assert.deepEqual(r.hors.slice(0, 3), [], `graine ${graine} : nées hors d'un flocon, sans Appel`);
  }
  for (const c of ['appeler', 'mordre', 'remplacer', 'rappeler', 'couper', 'prioriser']) assert.ok(total[c] > 0, `${c} : ${JSON.stringify(total)}`);
  assert.ok(seuls > 300 && immobilises > 0, `${seuls} tics sans Appel, ${immobilises} jetons-tics de Morsure`);
});
