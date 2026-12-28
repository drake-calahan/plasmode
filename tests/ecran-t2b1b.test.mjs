// Lot T2b-1b (décisions 190, 191 c et 192 c du cahier du J3), points 3 à 5 : ce que l'écran dit et propose.
// - 3 : la fin d'une Route suit une odeur : l'écran dit « ta Route », au flocon et au carnet. Forme d'avant : « ton Appel » pour tout ordre. Deux
//   ordres qui suivent la même odeur au même tic : une seule étiquette au flocon, une seule ligne au carnet.
// - le septième joueur neuf (contact 42, 8:14) : [D'abord], puis un toucher sur la tête d'un jalon de la Route qu'il vient d'envoyer, encore en
//   attente du tic : l'écran répondait « Un mur : aucun chemin par là » (« aucun bras n'y passe », depuis 241 d), la cellule sous la tête étant un mur. La tête touchée est celle qu'on voit.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS, AZUR, JALONS, banc, resume, route } from './aides/ordres-s2c1.mjs';
import { TETE_JALON, RAYON_JALON } from '../src/interface/selection.js';
import { echelleEcran } from '../src/interface/echelle.js';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Un ressenti nourri de trames fabriquées, tic après tic : `lire({ … })` rend la vue du tic suivant. */
function fil(base = {}) {
  const r = creerRessenti(), lecteur = creerLecteur(); let tic = 300;
  return { r, lire(o = {}, pas = 1) { tic += pas; const v = lecteur.lire(trameEveil({ corps: CORPS, tic, ...base, ...o })); r.trame(v); return v; } };
}
/** Les étiquettes du ressenti `r`, posées sur une page de 823 × 707. */
function posees(r) {
  const camera = creerCamera({ largeur: W, hauteur: W, j2: true });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  return { camera, l: placerRessenti(r.modele, camera, (x, y) => versEcran(camera, x + 0.5, y + 0.5), { mesurer: t => 8 * t.length }).etiquettes };
}

test('T2b-1b, 3 : une Route dont la fin suit une odeur — l\'étiquette et le carnet disent « ta Route » ; un Appel garde ses mots (161 k)', () => {
  const dits = type => {
    const f = fil({ epingles: [{ numero: 4, x: 68, y: 50, t0: 100, type }], ...(type === 4 ? { s1: { ordres: [[4, 0, 1, 0, 0, 1, 2, 60, 44, 68, 50, -1, -1, -1, -1, 1, 600]] } } : {}) });
    f.lire(); assert.deepEqual(f.r.annonces().filter(a => /odeur/.test(a.texte)), []);
    f.lire({ evenements: [{ type: 'odeurSuivie', a1: 4, a2: 1, a3: 50 * W + 68 }] });
    const l = [...posees(f.r).l.map(e => net(e.texte)), ...f.r.annonces().map(a => net(a.texte))].filter(t => /odeur/.test(t));
    for (const t of l) conforme(t);
    return l;
  };
  assert.deepEqual(dits(4), ['L\'odeur menait ici : ta Route finit à ce flocon', 'L\'odeur que suivait ta Route s\'est montrée : elle finit maintenant à ce flocon.']);
  assert.deepEqual(dits(1), ['L\'odeur menait ici : ton Appel prend ce flocon', 'L\'odeur que suivait ton Appel s\'est montrée : il va maintenant à ce flocon.']);
});

test('T2b-1b, 3 et 199 (f) : deux ordres suivent la même odeur au même tic — une étiquette au flocon, une ligne au carnet ; deux flocons, chacun la sienne', () => {
  const jalons = n => [[n, 0, 1, 0, 0, 1, 2, 60, 44, 68, 50, -1, -1, -1, -1, 1, 600], [n + 1, 0, 1, 0, 0, 1, 2, 76, 44, 68, 50, -1, -1, -1, -1, 1, 600]];
  const dits = evenements => {
    const f = fil({ epingles: [{ numero: 4, x: 60, y: 44, t0: 100, type: 4 }, { numero: 5, x: 76, y: 44, t0: 100, type: 4 }], s1: { ordres: jalons(4) } });
    f.lire(); f.lire({ evenements }); return [posees(f.r).l.map(e => net(e.texte)), f.r.annonces().map(a => net(a.texte))].map(l => l.filter(t => /odeur/.test(t)).length);
  };
  assert.deepEqual(dits([{ type: 'odeurSuivie', a1: 4, a2: 1, a3: 50 * W + 68 }, { type: 'odeurSuivie', a1: 5, a2: 1, a3: 51 * W + 69 }]), [1, 1]);
  assert.equal(dits([{ type: 'odeurSuivie', a1: 4, a2: 1, a3: 50 * W + 68 }, { type: 'odeurSuivie', a1: 5, a2: 2, a3: 20 * W + 30 }])[0], 2);
});

test('T2b-1b : [D\'abord] sur la tête d\'un jalon d\'une Route envoyée, encore en attente — elle passera d\'abord, un mur sous la tête ou non, aux trois tailles et sur un grand écran', () => {
  for (const [largeur, hauteur, genre] of [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt'], [2560, 1440, 'souris']]) for (const mur of [true, false]) for (const [k, j] of JALONS.slice(0, 3).entries()) {
    const ou = `${largeur}, jalon ${k + 1}, ${mur ? 'mur' : 'sol'}`, b = banc({ largeur, hauteur, genre }), haut = (TETE_JALON + RAYON_JALON - 2) * echelleEcran(largeur, hauteur), p = b.ecran(j), tete = { x: p.x, y: p.y - haut };
    // le haut de la tête, dessinée à l'échelle de l'écran ; la cellule dessous, et ses voisines, sont des murs ; le jalon, non
    const c = [j[0], Math.floor(j[1] + 0.5 - haut / b.camera.echelle)], murs = []; if (mur) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (c[1] + dy < j[1]) murs.push([c[0] + dx, c[1] + dy, 255]);
    const monde = { etrangers: [...AZUR, ...murs], jetons: { libres: 1 } }; b.trame(monde); assert.equal(b.vue.proprio[c[1] * W + c[0]] === 255, mur, ou);
    b.ordre('route'); for (const q of JALONS.slice(0, 3)) b.clic(q); b.ordre('route');
    assert.deepEqual([b.soumis.length, resume(b)], [1, 'repos'], ou); assert.deepEqual(b.soumis[0], route(JALONS.slice(0, 3)), ou);
    b.ordre('dabord'); b.clicEn(tete);
    assert.deepEqual([resume(b), b.ligne(), b.soumis.length], ['repos', null, 1], `${ou} : la tête est prise, aucun refus, rien de plus soumis`);
    // la trame montre la Route : elle passe d'abord
    b.trame({ ...monde, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 9, x: 30, y: 84, t0: 200 }, { numero: 11, x: JALONS[0][0], y: JALONS[0][1], t0: 300, type: 4 }] });
    assert.deepEqual(b.soumis.slice(1), [{ type: 'prioriser', epingle: 11 }], ou);
  }
  // à côté des têtes, un mur reste un mur
  const b = banc(); b.trame({ jetons: { libres: 1 } }); b.ordre('route'); for (const q of JALONS.slice(0, 2)) b.clic(q); b.ordre('route'); b.ordre('dabord'); b.clic([52, 1]);
  assert.match(net(b.ligne()), /mur/); assert.equal(b.soumis.length, 1);
});
