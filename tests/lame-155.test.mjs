// Décision 155 (g) du J3, défaut D6 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md) : à Premier contact, graine 11, tic 1025, la
// Lame tracée sur Azur ouvrait un aperçu et [Confirmer], puis « Refus : hors du territoire », sans remède. La Lame est refusée
// au tracé (le trait le montre avant qu'on relâche), sans aperçu ni [Confirmer], et la ligne dit où l'on peut couper.
// Mutations qui doivent faire échouer un essai : coupeTracee ne lit plus refusCoupe ; le trait reste plein ; la coupe permise refusée ;
// le remède ôté ; (décision 157 g) le tracé ne lit que les deux bouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { REFUS_ECRAN, texteRefus } from '../src/interface/textes/ressenti.js';
import { prises } from './aides/lame.mjs';
import { annulerFantome, lancerFantome } from '../src/jeu/fantome.js';
import { mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';

const { couper } = F.COMMANDES, R = F.RAISONS;

const morsure = v => [...Array(F.EP_LIGNES).keys()].some(r => v.epingles[r * F.EP_LARGEUR + F.EP_NUMERO] !== F.VIDE && v.epingles[r * F.EP_LARGEUR + F.EP_TYPE] === F.TYPE_MORSURE);

function banc(v, L) {
  const camera = creerCamera({ largeur: L, hauteur: L }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: L / 2, cy: L / 2, rayon: L / 2 - 2 });
  const d = lireLieu('contact'), soumis = [], lances = [];
  const ctl = creerControle({ camera, notions: [...d.notions, ...d.aides], actes: d.actes, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  ctl.trame(v);
  let t = 1000;
  const p = (phase, [x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5); ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 30; ctl.image(t, 0.03); };
  return { ctl, soumis, lances, tracer(a, b) { ctl.bouton('lame'); p('bas', a); p('bouge', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); p('bouge', b); const ruban = ctl.etat().ruban; p('haut', b); return ruban; } };
}

test('155 (g), D6 : Premier contact, graine 11, tic 1025 — la Lame tracée sur Azur hors de ta portée est refusée au tracé, avec le remède ; sur ton corps, elle ouvre son aperçu ; le tracé et la commande lisent le même refus', () => {
  // (décision 157 g) les longs traits, dont les bouts sont loin de toi, passent quand leur milieu est à portée
  const lecteur = F.creerLecteur(); let essais = 0, refuses = 0, milieu = 0, autres = 0, courts = 0;
  // (décision 197 a et b : la partie de la graine 11 change, aucun de ses longs traits n'y passe plus par son seul milieu ; la graine 10, qui en a, s'y
  // ajoute, mêmes essais. Forme d'avant : la graine 11 seule) (décision 199 b : de même, la graine 1 au lieu de la 10. Forme d'avant : [11, 10])
  for (const graine of [11, 1]) jouerScripte('contact', { graine, duree: 3000, suivre(P, ev, tic) {
    // (décision 171 : au tic 2 399 un jeton revenait au tic suivant, celui où la commande est jugée ; la trame, elle, dit encore « aucun ».
    // On regarde donc au milieu d'un pouls. Forme d'avant : tic % 600 = 599)
    if (tic !== 1025 && tic % 600 !== 569) return;
    const M = mondeDe(P), t = prendreTrame(P); if (t === null) return;
    const v = lecteur.lire(t.buffer), c = M.organismes[2].etat.coeurs[0].cellule, x = c % M.L, y = (c - x) / M.L;
    const h = M.organismes[1].etat.coeurs[0].cellule, hx = h % M.L, hy = (h - hx) / M.L;
    const cas = [[[x - 3, y - 3], [x + 3, y + 3]], [[x, y - 4], [x, y + 4]], [[hx + 3, hy - 3], [hx + 3, hy + 3]]];
    for (let i = 0, n = 0; i < v.N && n < 12; i++) if (v.proprio[i] === 2 && v.revele[i] && i % 7 === 0) { n++; const q = [i % v.W, Math.floor(i / v.W)]; cas.push([[q[0], q[1] - 3], [q[0], q[1] + 3]], [[q[0], q[1] - 8], [q[0], q[1] + 8]], [[q[0] - 8, q[1]], [q[0] + 8, q[1]]]); }
    for (const [a, b] of cas) {
      const e = banc(v, M.L), ruban = e.tracer(a, b), refus = e.ctl.etat().refus;
      if (e.lances.length === 0 && (refus === null || refus.raison === R.invalide)) continue;   // rien de vu sous le trait
      essais++; const loin = ([u, w]) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (v.proprio[(w + j) * v.W + u + i] === 1 || v.territoire[w * v.W + u] === 1) return false; return true; };
      // (décision 224 a : arrêté à sa portée, le trait n'y touche rien d'elle ; l'écran ne le lance pas, et la règle n'en ôterait rien. Forme d'avant : il partait, et coupait plus loin)
      if (refus?.raison === REFUS_ECRAN.courte) { courts++; assert.deepEqual([e.lances, ruban.valide, e.ctl.etat().lame], [[], false, true]); assert.equal(prises(P, { type: 'couper', x0: a[0], y0: a[1], x1: b[0], y1: b[1], cible: 2 }), 0); if (loin(a) && loin(b)) milieu++; continue; }
      const commande = e.lances[0] ?? { type: 'couper', x0: a[0], y0: a[1], x1: b[0], y1: b[1], cible: 2 };
      const S = lancerFantome(P, commande, { mode: 'complet', tics: 1 }), attendu = S.refus; annulerFantome(S);
      // une Morsure posée ouvre son couloir, que la trame ne porte pas : l'aperçu le juge, et se ferme en le disant (offres-155)
      if (attendu === R.horsTerritoire && e.lances.length === 1 && morsure(v)) { assert.equal(e.lances[0].cible, 2); continue; }
      if (attendu === R.horsTerritoire) {
        refuses++;
        assert.deepEqual(e.lances, [], `tic ${v.tic}, ${JSON.stringify([a, b])} : aucun aperçu`);
        assert.equal(e.ctl.etat().fantome, null); assert.equal(e.ctl.bouton('confirmer'), false); assert.deepEqual(e.soumis, []);
        assert.equal(ruban.valide, false, `le trait le montre avant qu'on relâche (tic ${v.tic}, ${JSON.stringify([a, b, ruban, refus])})`); assert.equal(e.ctl.etat().lame, true, 'elle reste armée (décision 157 k ; avant : rangée sans un mot)');
        assert.deepEqual([refus.commande, refus.raison], [couper, R.horsTerritoire]);
      } else if (attendu === R.aucunJeton) {
        // (décision 162 : le Scripté tient plus d'Appels, et n'a plus de jeton libre au tic 1 199 ; le tracé et la commande le disent pareil,
        // sans aperçu. Forme d'avant : pas de branche, le cas ne se présentait pas)
        // (décision 236 b : le trait qui croise aussi ton corps garde Azur à l'aperçu, qui le dit, avec le bouton de l'autre corps ; rien ne s'y confirme. Forme d'avant : la ligne, comme les autres)
        if (e.lances.length === 1) { assert.equal(e.ctl.etat().sansAppel, true); assert.deepEqual(e.ctl.etat().autreCorps, { type: 'couper', x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); assert.equal(e.ctl.bouton('confirmer'), false); assert.deepEqual(e.soumis, []); autres++; continue; }
        assert.deepEqual(e.lances, [], `tic ${v.tic} : ${JSON.stringify([a, b, attendu, refus])}`); assert.deepEqual([refus.commande, refus.raison], [couper, attendu]); autres++;
      } else {
        assert.equal(e.lances.length, 1, `tic ${v.tic} : ${JSON.stringify([a, b, attendu, refus])}`); assert.equal(ruban.valide, true);
        if (commande.cible === 2 && loin(a) && loin(b)) milieu++;
      }
    }
    rendreTrame(P, t.buffer);
  } });
  assert.ok(refuses >= 3 && essais > refuses + autres + courts, `${refuses} refus de portée et ${autres} faute de jeton sur ${essais} tracés`);
  assert.ok(milieu >= 1, 'au moins un trait accepté par son seul milieu');
  const dit = texteRefus(couper, R.horsTerritoire);
  assert.doesNotMatch(dit, /^Refus|territoire/); assert.match(dit, /à 2 cellules de ton corps/);   // (157 k : la distance dite ; avant : « près de ton corps »)
  assert.match(dit, /Morsure/);
});

test('155 (b, g) : une Lame tracée dans le vide le dit, au lieu de se ranger sans un mot', () => {
  jouerScripte('contact', { graine: 11, duree: 121, suivre(P, ev, tic) {
    if (tic !== 119) return;
    const t = prendreTrame(P), e = banc(F.creerLecteur().lire(t.buffer), mondeDe(P).L);
    e.tracer([50, 20], [56, 20]);
    assert.deepEqual([e.lances, e.soumis], [[], []]);
    const r = e.ctl.etat().refus;
    assert.ok(r); assert.deepEqual([r.commande, r.raison], [couper, R.invalide]); assert.match(texteRefus(r.commande, r.raison), /traverse une veine/);
    rendreTrame(P, t.buffer);
  } });
});

// (suite de la contre-mesure des essais I7, tests/automate-ecran-lieux-j2.test.mjs) À la brèche d'Azur, un mur sépare le bout du
// tracé et ton corps : la commande mesure ses 2 cellules en contournant les murs (coupe.js, chercherBorne), le tracé les mesurait
// à vol d'oiseau. L'automate à l'écran y lançait encore des coupes refusées (graine 7 du lieu livré : 3 sur 5).
// Mutation qui doit faire échouer l'essai : le mur ne bloque plus, ou son coin ne ferme plus la diagonale.
test('155 (g), D6 : à la brèche d\'Azur, un bout à 2 cellules de ton corps mais derrière un mur est refusé au tracé, comme par la commande', () => {
  // (refondu à la décision 162 : sous `conduite: 1` le Scripté ne se bat plus à la brèche ; la partie se joue sans cette donnée, la même
  // qu'avant à l'octet. Forme d'avant : le lieu livré) (refondu, lot T2b-1a, décision 191 a : sans `coeurFixe` non plus, elle est encore la même ; avec elle, 8 coupes permises
  // seulement sur 204 tracés. Forme d'avant : « const { conduite, ...source } »)
  // (refondu, lot T2b-1c, décision 199 b : sans `appelDroit` non plus, elle est encore la même. Forme d'avant : « const { conduite, coeurFixe, ...source } »)
  // (refondu, lot T2b-22, décision 266 : sans `hater` ni `tresorDepart` non plus, elle est encore la même. Forme d'avant : « const { conduite, coeurFixe, appelDroit, ...source } »)
  const lecteur = F.creerLecteur(); let essais = 0, refuses = 0, permis = 0, courts = 0; const ecarts = [], { conduite, coeurFixe, appelDroit, hater, tresorDepart, ...source } = lireLieu('contact');
  assert.deepEqual([conduite, coeurFixe, appelDroit, hater, tresorDepart], [1, 1, 1, 75, 8]);
  jouerScripte('contact', { graine: 7, duree: 3100, source, suivre(P, ev, tic) {
    if (tic < 1739 || tic % 240 !== 59) return;
    const L = mondeDe(P).L, t = prendreTrame(P); if (t === null) return;
    const v = lecteur.lire(t.buffer);
    if (!morsure(v)) for (let x = 77; x <= 83; x++) for (const [y0, y1] of [[53, 57], [55, 58], [57, 60], [60, 56]]) for (const pente of [0, 2]) {
      const a = [x, y0], b = [x + pente, y1], e = banc(v, L), ruban = e.tracer(a, b), refus = e.ctl.etat().refus;
      if (e.lances.length === 0 && (refus === null || refus.raison === R.invalide)) continue;
      if (e.lances.length === 1 && e.lances[0].cible !== 2) continue;   // ta propre veine
      const S = lancerFantome(P, { type: 'couper', x0: a[0], y0: a[1], x1: b[0], y1: b[1], cible: 2 }, { mode: 'complet', tics: 1 }), attendu = S.refus; annulerFantome(S);
      // (224 a) de même ici
      if (refus?.raison === REFUS_ECRAN.courte) { courts++; if (attendu === R.horsTerritoire || prises(P, { type: 'couper', x0: a[0], y0: a[1], x1: b[0], y1: b[1], cible: 2 }) !== 0) ecarts.push([v.tic, a, b, attendu, 'court']); continue; }
      essais++; if (attendu === R.horsTerritoire) refuses++; else if (attendu === 0) permis++;
      if ((attendu === R.horsTerritoire) !== (e.lances.length === 0) || ruban.valide !== (e.lances.length === 1)) ecarts.push([v.tic, a, b, attendu, e.lances.length]);
    }
    rendreTrame(P, t.buffer);
  } });
  assert.ok(refuses >= 10 && permis >= 10, `${refuses} refus et ${permis} coupes permises sur ${essais} tracés`);
  assert.deepEqual(ecarts, [], `${ecarts.length} écarts sur ${essais}`);
});
