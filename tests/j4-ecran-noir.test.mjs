// PLASMODE v2 — l'écran U1 du Noir et sa politique à l'écran (cahier du J4, § 5.1, § 5.2 « Le noir », § 3.12.2 ; J4-59
// volet 1, J4-61, J4-62, J4-64, J4-65 pour le Noir ; lot L11, tâche 5). Points éprouvés :
//   (1) la logique écrit au champ 44 les comptes de l'objectif `revele` (type 20) : type, millièmes, tenus, n, gisements
//       révélés de la liste, calcites reliées, 100 × taille de la liste + nombre de calcites, tic de fin (Choix de ce lot,
//       au directeur : le cahier, § 3.3, prévoyait un champ 73 lieuJ4) ; les comptes sont ceux de l'évaluation ;
//   (2) les lecteurs des champs neufs (ecran-j4.js) : l'odeur d'une cellule (champ 61, bits 4 à 7), la nature d'un
//       gisement (champ 64), l'objectif des actes III et IV (champ 44, type 20) ;
//   (3) la ligne d'objectif chiffrée « Gisements révélés n sur 8 · calcites reliées n sur 2 » au bandeau, et le panneau
//       Objectif d'U1 (titre, but, condition, temps, pastilles, barre) sur la première trame du Noir : aucun nombre de 4
//       chiffres ou plus ; plus la ligne d'Éveil « Flocons tenus 0/1 000 » ;
//   (4) la Menace dès la première trame : Azur dans le noir (ecranDuLieu de la page en porte la menace datée) ;
//   (5) le noir à l'écran (lentilles-j4.js, voileNoirDans) : une cellule non révélée est voilée, une révélée ne l'est pas,
//       une odeur se voit, voilée ou non, dans une teinte qui n'est ni l'or de l'objectif ni le rouge de la menace ;
//       ecranDuLieu dit le lieu sombre (sa `vue` de lieu) ;
//   (6) le cône de l'Œil (§ 3.12.2) : rayon 25 cellules, demi-angle arccos 0,7 ;
//   (7) l'Œil (trame fabriquée : la logique n'a pas encore l'Œil, point 4 de L11-1b) : la puce (portée et état, actif ou
//       étiolé), la feuille de l'organe Œil (rayon, gisements révélés autour, [Tourner] grisé) ;
//   (8) les bulles (rencontres-j4.js) : celle de l'Œil au premier événement oeilRevele (100) ; celle d'Azur passe par
//       les bulles d'avant, une seule fois (masque des vues) ;
//   (9) la politique à l'écran du Noir : creerPolitiqueEcran('noir') ; observer() rend ce que le Scripté du Noir lit
//       (odeurs, natures des gisements vus, sites, intentions des autres) ; la vue observée le refait ; à la première fin de
//       pouls, la politique à l'écran décide les mêmes commandes que le Scripté sur la trame.
// Mutations qui doivent faire échouer ces essais : le champ 44 laissé à 0 pour le type 20 ; vus et reliées échangés ; la
// liste comptée à n ; l'odeur lue aux bits 0 à 3 ; la ligne d'Éveil gardée ; la menace d'Azur ôtée ; le voile posé sur
// une cellule révélée ; l'odeur en or ; le cône à cos 0,5 ; l'état étiolé lu actif ; la bulle de l'Œil sans l'événement ;
// la vue observée sans le champ 61.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  creerLecteur, OA_TYPE, OA_PROGRES, OA_SEUIL, OA_FIN, GJ_LARGEUR, GJ_NATURE, GI_NUMERO, GI_LARGEUR, GI_LIGNES, MJ_ODEUR,
  SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_VOCATION, SG_ETAT, SG_LARGEUR, EV_TYPE, EV_LARGEUR, ETATS_SITE, EVENEMENTS,
  SO_NUMERO, SO_SOUCHE, SO_LARGEUR, SO_LIGNES, SOUCHE_AZUR, VIDE,
} from '../src/interface/lecteur-trame.js';

const racine = new URL('../', import.meta.url);
const noir = () => JSON.parse(readFileSync(new URL('src/logique/lieux/noir.json', racine), 'utf8'));
const EJ = () => import('../src/interface/ecran-j4.js');
const LJ = () => import('../src/interface/lentilles-j4.js');
const RJ = () => import('../src/interface/rencontres-j4.js');
const QUATRE_CHIFFRES = /\d{4,}|\d[  ]\d{3}/;

// la partie du Noir lancée seule (graine 1, porté type) et sa première trame, lue
async function premiereTrame(graine = 1) {
  const { partieSeuleActes34 } = await import('../src/jeu/campagne-actes34.js');
  const { avancerPartie, prendreTrame, rendreTrame } = await import('../src/jeu/partie.js');
  const P = partieSeuleActes34(noir(), { graine });
  avancerPartie(P, 1);
  const t = prendreTrame(P), lecteur = creerLecteur(), vue = lecteur.lire(t.buffer);
  return { P, vue, t, lecteur, avancerPartie, prendreTrame, rendreTrame };
}
// une copie lue d'une trame (les champs se changent sans toucher la partie)
const copie = t => creerLecteur().lire(t.buffer.slice(0));

test('(1) le champ 44 porte les comptes de l\'objectif revele (type 20), ceux de l\'évaluation', async () => {
  const { P, vue, avancerPartie, prendreTrame, rendreTrame, t } = await premiereTrame(1);
  const { mondeDe } = await import('../src/jeu/partie.js');
  const OA = vue.objectifActe;
  assert.equal(OA[OA_TYPE], 20, 'type 20 au champ 44');
  assert.equal(OA[OA_SEUIL], 6, 'n = 6');
  assert.equal(OA[6], 8 * 100 + 2, 'liste de 8 gisements, 2 calcites');
  assert.equal(OA[OA_FIN], noir().fin, 'tic de fin');
  rendreTrame(P, t.buffer);
  // à la trame qui suit une évaluation, les comptes sont ceux de L.etatObjectif
  for (let k = 0; k < 120; k++) { avancerPartie(P, 1); for (let p = prendreTrame(P); p; p = prendreTrame(P)) rendreTrame(P, p.buffer); }
  avancerPartie(P, 1);
  const p = prendreTrame(P), v = creerLecteur().lire(p.buffer), E = mondeDe(P).etat.lieu.etatObjectif;
  assert.equal(v.objectifActe[4], E.vus, 'vus');
  assert.equal(v.objectifActe[5], E.reliees, 'reliées');
  assert.equal(v.objectifActe[OA_PROGRES], E.progres, 'millièmes');
  assert.ok(E.vus >= 0 && E.vus <= 8);
});

test('(2) les lecteurs des champs 61, 64 et 44', async () => {
  const { odeurDe, natureGisement, objectifActes34De } = await EJ();
  const { t } = await premiereTrame(1);
  const vue = copie(t);
  vue.marquesJ4[10] = (9 << MJ_ODEUR) | 3;
  assert.equal(odeurDe(vue, 10), 9, 'bits 4 à 7');
  vue.marquesJ4[11] = 3;
  assert.equal(odeurDe(vue, 11), 0, 'les bits 0 à 3 ne sont pas l\'odeur');
  assert.equal(natureGisement(vue, 9), 1, 'le gisement 9 est une calcite');
  assert.equal(natureGisement(vue, 1), 0, 'le gisement 1 est ordinaire');
  vue.gisementsJ4[3 * GJ_LARGEUR + GJ_NATURE] = 1;
  assert.equal(natureGisement(vue, 3), 1);
  const o = objectifActes34De(vue);
  assert.deepEqual({ type: o.type, n: o.n, liste: o.liste, nc: o.nc, vus: o.vus, reliees: o.reliees }, { type: 20, n: 6, liste: 8, nc: 2, vus: 0, reliees: 0 });
  vue.objectifActe[OA_TYPE] = 9;
  assert.equal(objectifActes34De(vue), null, 'un objectif de l\'acte II n\'est pas lu ici');
});

test('(3) la ligne d\'objectif chiffrée et le panneau Objectif d\'U1 du Noir', async () => {
  const hud = await import('../src/interface/hud.js');
  const { ligneObjectifActes34 } = await EJ();
  const { t } = await premiereTrame(1);
  const vue = copie(t);
  const b = hud.bandeau(vue, 0, { j2: true });
  assert.ok(Array.isArray(b.objectif), 'une ligne d\'objectif');
  assert.equal(b.objectif[0], 'Gisements révélés 0 sur 8 · calcites reliées 0 sur 2');
  assert.ok(!/Flocons/.test(b.objectif.join(' ')), 'plus la ligne d\'Éveil');
  assert.ok(b.panneau !== null, 'un panneau Objectif');
  const textes = [b.objectif[0], b.objectif[1], b.panneau.titre, b.panneau.but, b.panneau.condition, b.panneau.temps, b.panneau.etape];
  for (const s of textes) assert.ok(!QUATRE_CHIFFRES.test(s ?? ''), `pas de nombre de 4 chiffres : « ${s} »`);
  assert.equal(b.panneau.pastilles.total, 8); assert.equal(b.panneau.pastilles.faites, 0);
  assert.ok(b.panneau.progres >= 0 && b.panneau.progres <= 1000);
  assert.match(b.panneau.temps, /10:00/);
  // les nombres suivent la trame
  vue.objectifActe[4] = 3; vue.objectifActe[5] = 1;
  assert.equal(hud.bandeau(vue, 0, { j2: true }).objectif[0], 'Gisements révélés 3 sur 8 · calcites reliées 1 sur 2');
  assert.equal(ligneObjectifActes34({ vus: 5, liste: 8, reliees: 2, nc: 2 }), 'Gisements révélés 5 sur 8 · calcites reliées 2 sur 2');
});

test('(4) la Menace dès la première trame : Azur dans le noir', async () => {
  const { ecranDuLieu } = await import('../src/jeu/page.js');
  const { marqueurMenace } = await import('../src/interface/hud.js');
  const { t } = await premiereTrame(1);
  const vue = copie(t), e = ecranDuLieu(noir());
  assert.ok(e.menaces.some(m => m.genre === 'azur'), 'une menace d\'Azur datée du départ');
  const m = marqueurMenace(vue, e.menaces);
  assert.ok(m !== null, 'une menace');
  assert.equal(m.genre, 'azur');
  assert.match(m.titre, /Azur/);
  assert.ok(m.mot.length > 0 && m.ligne.length > 0);
  // Éveil, Le détour : pas de menace d'Azur
  const eveil = JSON.parse(readFileSync(new URL('src/logique/lieux/eveil.json', racine), 'utf8'));
  assert.ok(!ecranDuLieu(eveil).menaces.some(x => x.genre === 'azur'));
});

test('(5) le noir à l\'écran : voile des cellules non révélées, odeurs visibles, lieu sombre', async () => {
  const { voileNoirDans } = await LJ();
  const { ecranDuLieu } = await import('../src/jeu/page.js');
  assert.equal(ecranDuLieu(noir()).sombre, true);
  const eveil = JSON.parse(readFileSync(new URL('src/logique/lieux/eveil.json', racine), 'utf8'));
  assert.equal(ecranDuLieu(eveil).sombre, false);
  const { t } = await premiereTrame(1);
  const vue = copie(t), N = vue.N;
  let cache = -1, vu = -1;
  for (let i = 0; i < N && (cache < 0 || vu < 0); i++) {
    if (vue.revele[i] === 0 && (vue.marquesJ4[i] >> MJ_ODEUR) === 0 && cache < 0) cache = i;
    if (vue.revele[i] === 1 && (vue.marquesJ4[i] >> MJ_ODEUR) === 0 && vu < 0) vu = i;
  }
  assert.ok(cache >= 0 && vu >= 0);
  const px = voileNoirDans(vue, new Uint8ClampedArray(4 * N));
  assert.ok(px[4 * cache + 3] >= 120, 'une cellule non révélée est voilée');
  assert.equal(px[4 * vu + 3], 0, 'une cellule révélée ne l\'est pas');
  // une odeur se voit, cachée ou non ; sa teinte n'est ni or ni rouge (le bleu domine le rouge, le vert reste sous le rouge)
  vue.marquesJ4[cache] = 15 << MJ_ODEUR; vue.marquesJ4[vu] = 15 << MJ_ODEUR;
  const q = voileNoirDans(vue, new Uint8ClampedArray(4 * N));
  for (const i of [cache, vu]) {
    const r = q[4 * i], g = q[4 * i + 1], b = q[4 * i + 2], a = q[4 * i + 3];
    assert.ok(a > 0, 'l\'odeur se voit');
    assert.ok(b > r && b > g + 40, `teinte de l'odeur (${r}, ${g}, ${b}) : ni or ni rouge`);
  }
  assert.ok(q[4 * vu + 3] < q[4 * cache + 3], 'une odeur révélée reste plus claire qu\'une odeur dans le noir');
});

test('(6) le cône de l\'Œil : 25 cellules, demi-angle arccos 0,7', async () => {
  const { dansCone, RAYON_OEIL, COS_OEIL } = await EJ();
  assert.equal(RAYON_OEIL, 25); assert.equal(COS_OEIL, 0.7);
  assert.ok(dansCone(50, 50, 1, 0, 74, 50));
  assert.ok(!dansCone(50, 50, 1, 0, 76, 50), 'au-delà du rayon');
  assert.ok(!dansCone(50, 50, 1, 0, 30, 50), 'derrière');
  const a40 = 40 * Math.PI / 180, a50 = 50 * Math.PI / 180;
  assert.ok(dansCone(50, 50, 1, 0, 50 + 20 * Math.cos(a40), 50 + 20 * Math.sin(a40)), '40° dedans');
  assert.ok(!dansCone(50, 50, 1, 0, 50 + 20 * Math.cos(a50), 50 + 20 * Math.sin(a50)), '50° dehors');
  assert.ok(dansCone(50, 50, 0, 1, 50, 50), 'l\'origine');
});

// un Œil fabriqué à la ligne 0 du champ 41 (vocation 7, la logique ne l'a pas encore)
function poserOeil(vue, etat, x = 57, y = 57) {
  const G = vue.sitesOrgane;
  G[SG_PISTE] = 1; G[SG_TYPE] = 1; G[SG_X] = x; G[SG_Y] = y; G[SG_MATURITE] = 10; G[SG_VOCATION] = 7; G[SG_ETAT] = etat;
}

test('(7) la puce et la feuille de l\'Œil (trame fabriquée)', async () => {
  const { oeilsDe, puceOeil, feuilleOeil } = await EJ();
  const { feuilleDe } = await import('../src/interface/hud.js');
  const { t } = await premiereTrame(1);
  const vue = copie(t);
  assert.equal(oeilsDe(vue).length, 0, 'aucun Œil sans vocation 7');
  poserOeil(vue, ETATS_SITE.actif);
  const L = oeilsDe(vue);
  assert.equal(L.length, 1);
  const p = puceOeil(L[0]);
  assert.match(p.texte, /Œil/); assert.match(p.texte, /actif/); assert.match(p.texte, /25/);
  poserOeil(vue, ETATS_SITE.etiole);
  assert.match(puceOeil(oeilsDe(vue)[0]).texte, /étiolé/);
  poserOeil(vue, ETATS_SITE.actif);
  const f = feuilleOeil(vue, oeilsDe(vue)[0]);
  assert.ok(f.texte.vu.join(' ').includes('Œil'));
  assert.ok(f.texte.vu.join(' ').includes('rayon 25'));
  assert.ok(f.texte.pourquoi.join(' ').match(/Gisements révélés/));
  const tourner = f.decisions.find(d => d.nom === 'tourner');
  assert.ok(tourner && tourner.inactif === true, '[Tourner] grisé (aucune commande à ce lot)');
  // la feuille de l'organe, par le HUD
  const h = feuilleDe(vue, { genre: 'organe', numero: 0 }, { notions: noir().notions, u1: true });
  assert.ok(h !== null && h.vu.join(' ').includes('Œil'), 'la feuille de l\'organe Œil');
  assert.ok(h.decisions.some(d => d.nom === 'tourner'));
});

test('(8) les bulles : l\'Œil au premier oeilRevele, Azur une seule fois', async () => {
  const { creerRencontresJ4, BULLES_J4 } = await RJ();
  const { BULLES } = await import('../src/interface/rencontres.js');
  assert.deepEqual(BULLES_J4, [...BULLES, 'oeil']);
  assert.equal(EVENEMENTS.oeilRevele, 100);
  const { t } = await premiereTrame(1);
  const vue = copie(t);
  const R = creerRencontresJ4({ vues: 0, lieu: 'noir', notions: noir().notions });
  R.trame(vue, 0, null);
  assert.ok(R.bulle() === null || R.bulle().id !== 'oeil', 'pas de bulle de l\'Œil sans l\'événement');
  vue.evenements[EV_TYPE] = 100; vue.evenements[1] = 57; vue.evenements[2] = 57;
  R.trame(vue, 1, null);
  for (let k = 0; k < 8 && (R.bulle() === null || R.bulle().id !== 'oeil'); k++) R.avancer(2 + 11 * (k + 1));
  assert.equal(R.bulle()?.id, 'oeil', 'la bulle de l\'Œil');
  assert.match(R.bulle().texte, /Œil/);
  assert.ok((R.vues() & (1 << BULLES_J4.indexOf('oeil'))) !== 0);
  // Azur : une cellule d'Azur visible déclenche la bulle d'avant ; déjà vue (masque), plus jamais
  // (corrigé avant le commit du code : le champ 23 ne porte Azur qu'une fois vue, la ligne est fabriquée ; forme d'avant :
  // la ligne d'Azur cherchée au champ 23 de la première trame, « assert.ok(azur > 0, 'Azur au champ 23') », qui échouait)
  const v2 = copie(t);
  let libre = -1;
  for (let r = 0; r < SO_LIGNES && libre < 0; r++) if (v2.souches[r * SO_LARGEUR + SO_NUMERO] === VIDE) libre = r;
  const azur = 2;
  v2.souches[libre * SO_LARGEUR + SO_NUMERO] = azur; v2.souches[libre * SO_LARGEUR + SO_SOUCHE] = SOUCHE_AZUR;
  for (let i = 0; i < v2.N; i++) if (v2.proprio[i] === 0) { v2.proprio[i] = azur; break; }
  const R2 = creerRencontresJ4({ vues: 0, lieu: 'noir', notions: noir().notions });
  R2.trame(v2, 0, null);
  assert.equal(R2.bulle()?.id, 'azur');
  const R3 = creerRencontresJ4({ vues: 1 << BULLES_J4.indexOf('azur'), lieu: 'noir', notions: noir().notions });
  R3.trame(v2, 0, null);
  assert.ok(R3.bulle() === null || R3.bulle().id !== 'azur', 'Azur déjà connue : pas de bulle');
});

test('(9) la politique à l\'écran du Noir : observer, vue observée, mêmes décisions que le Scripté', async () => {
  const { creerPolitiqueEcran } = await import('../src/interface/automates/politiques-ecran.js');
  const { observer } = await import('../src/interface/observer.js');
  const { politiqueNoir, creerMemoireNoir, COMMANDES_NOIR } = await import('../src/interface/automates/politique-noir.js');
  const { creerVueObservee } = await import('../src/interface/automates/vue-observee.js');
  const { distancesCorps } = await import('../src/interface/vue-ecran.js');
  const { P, t, avancerPartie, prendreTrame, rendreTrame } = await premiereTrame(1);
  const pol = creerPolitiqueEcran('noir');
  rendreTrame(P, t.buffer);
  // jusqu'à la première fin de pouls (tic ≡ 59 mod 60)
  let vue = null, buf = null;
  for (let k = 0; k < 80 && vue === null; k++) {
    avancerPartie(P, 1);
    for (let p = prendreTrame(P); p; p = prendreTrame(P)) {
      const v = creerLecteur().lire(p.buffer.slice(0));
      if (vue === null && v.tic % 60 === 59) { vue = v; buf = p.buffer.slice(0); }
      rendreTrame(P, p.buffer);
    }
  }
  assert.ok(vue !== null, 'une fin de pouls');
  const o = observer(vue, { j2: true });
  assert.ok(o.actes34, 'observer rend la part des actes III et IV');
  const vo = creerVueObservee().lire(o);
  // la vue observée refait le champ 61 (odeurs), le 64 des gisements vus, le 41 et le 24
  let odeurs = 0, egales = 0;
  for (let i = 0; i < vue.N; i++) { if (vue.marquesJ4[i] >> MJ_ODEUR) odeurs++; if ((vue.marquesJ4[i] >> MJ_ODEUR) === (vo.marquesJ4[i] >> MJ_ODEUR)) egales++; }
  assert.ok(odeurs > 0); assert.equal(egales, vue.N, 'les odeurs refaites');
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = vue.gisements[r * GI_LARGEUR + GI_NUMERO];
    if (g === VIDE || g < 0) continue;
    assert.equal(vo.gisementsJ4[g * GJ_LARGEUR + GJ_NATURE], vue.gisementsJ4[g * GJ_LARGEUR + GJ_NATURE], `nature du gisement vu ${g}`);
  }
  assert.deepEqual(Array.from(vo.sitesOrgane), Array.from(vue.sitesOrgane), 'les sites');
  assert.deepEqual(Array.from(vo.intentionsAutres), Array.from(vue.intentionsAutres), 'les intentions des autres');
  // la politique à l'écran décide comme le Scripté sur la trame
  const sortie = [];
  const n = pol.decider(o, sortie);
  const brute = creerLecteur().lire(buf), attendu = [];
  politiqueNoir(brute, distancesCorps(brute, new Int32Array(brute.N)), attendu, creerMemoireNoir());
  assert.ok(n > 0, 'des commandes');
  for (const c of sortie) assert.ok(COMMANDES_NOIR.includes(c.type));
  assert.deepEqual(sortie, attendu, 'mêmes commandes que le Scripté');
});
