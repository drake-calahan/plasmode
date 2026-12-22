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
// (Corrections après la contre-épreuve, docs/v2/j4/contre-l11-5.md ; essais ajoutés, aucun d'avant changé)
//   (10) m1 : les colonnes 4 et 5 du champ 44 quand vus ≠ reliées (la mutation M2 survivait : (1) les comparait à
//        vus = reliées = 0) ;
//   (11) m2, X1 : le cône sur 200 positions tirées, directions quelconques (J4-63 c ; (6) n'avait que d = (1, 0)) ;
//   (12) m2, X4 : l'ordre du panneau Menace : annonce de la trame, scalpel daté, raid, puis Azur dans le noir, puis Vigilance ;
//   (13) m2, X6 : la vue observée remet à −1 les natures des gisements non vus, à chaque lecture ;
//   (14) m2, X7 : le bit de l'Œil des vues sauvées est gardé : plus de bulle de l'Œil (J4-62 d) ;
//   (15) m3 : la Menace d'Azur suit Azur au champ 23 (vivante, morte, vue puis disparue), au Noir seulement ;
//   (16) m4 : la bulle de l'Œil ancrée sur le site a1 (champ 41) ou le gisement a2 (champ 7) de l'événement 100 ;
//   (17) D1, J4-61 (a) : les lecteurs du champ 60 (CM_MT, CM_SAT, CM_STOCK) et des colonnes 1 à 3 du champ 64 ;
//   (18) m7 : la politique à l'écran décide dès la première trame (tic 1 200, départ pré-simulé), comme le Scripté ;
//   (19) m7 : l'automate à l'écran (option premiereTrame, que la page et la sonde passent au Noir) l'observe et la décide
//        (ajouté après le code de (18) : la sonde rejouée y décidait encore au tic 1 259, l'automate filtrant la trame) ;
//   (20) m7, garde : après la première trame, ni la politique ni l'automate ne décident hors des fins de pouls
//        (mutations : `premiere` jamais remise à faux, dans la politique ou dans l'automate).
// Mutations ajoutées : M2 ; X1 (signe du terme y du cône) ; X4 (Azur avant les annonces de la trame) ; Azur avant le raid ;
// X6 (natures non remises à −1) ; X7 (`let vu = 0`) ; la menace d'Azur qui ne lit pas le champ 23 ; l'ancre (a1, a2) prise
// pour une case ; un lecteur du champ 60 ou 64 sur la mauvaise colonne ; la première trame non décidée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  creerLecteur, OA_TYPE, OA_PROGRES, OA_SEUIL, OA_FIN, GJ_LARGEUR, GJ_NATURE, GI_NUMERO, GI_LARGEUR, GI_LIGNES, MJ_ODEUR,
  SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_VOCATION, SG_ETAT, SG_LARGEUR, EV_TYPE, EV_LARGEUR, ETATS_SITE, EVENEMENTS,
  SO_NUMERO, SO_SOUCHE, SO_LARGEUR, SO_LIGNES, SOUCHE_AZUR, VIDE,
  EV_A1, EV_A2, GI_X, GI_Y, SO_ETAT, SO_VIVANT, GENRES_ANNONCE, GENRES_INTENTION, CM_MT, CM_SAT, CM_STOCK, CM_LARGEUR,
  GJ_ODORAT, GJ_EXTRACTIBLE, GJ_PLAFOND,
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

// ——— Corrections après la contre-épreuve (docs/v2/j4/contre-l11-5.md) ———

test('(10) m1 : les colonnes 4 et 5 du champ 44 portent vus et reliées, quand ils diffèrent', async () => {
  const { colonnesObjectifActes34 } = await import('../src/logique/lieux/objectifs-actes34.js');
  const L = { objectif: { type: 'revele', n: 6, gisements: [0, 1, 2, 3, 4, 5, 6, 7], calcites: [8, 9] },
    etatObjectif: { progres: 512, tenus: 20, vus: 5, reliees: 1 }, fin: 7200 };
  const sortie = new Float64Array(8);
  colonnesObjectifActes34(L, 20, sortie, 0);
  assert.deepEqual(Array.from(sortie), [20, 512, 20, 6, 5, 1, 802, 7200]);
  // et lus tels quels à l'écran
  const { objectifActes34De } = await EJ();
  const { t } = await premiereTrame(1);
  const vue = copie(t);
  for (let k = 0; k < 8; k++) vue.objectifActe[k] = sortie[k];
  const o = objectifActes34De(vue);
  assert.equal(o.vus, 5); assert.equal(o.reliees, 1);
});

// un tirage déterministe (LCG de Park et Miller)
function tirage(graine) {
  let s = graine >>> 0 || 1;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

test('(11) m2, X1 : le cône de l\'Œil sur 200 positions tirées, directions quelconques (J4-63 c)', async () => {
  const { dansCone, RAYON_OEIL, COS_OEIL } = await EJ();
  const t = tirage(1);
  let dedans = 0, dehors = 0, horsAxe = 0;
  for (let k = 0; k < 200; k++) {
    const ox = 20 + Math.floor(60 * t()), oy = 20 + Math.floor(60 * t()), a = 2 * Math.PI * t(), l = 0.5 + 3 * t();
    const dx = l * Math.cos(a), dy = l * Math.sin(a);
    const vx = ox + Math.round(60 * t() - 30), vy = oy + Math.round(60 * t() - 30);
    // le calcul du § 3.12.2 : distance au plus 125 unités (25 cellules) et (v − o)·d ≥ 0,7·|v − o|·|d|
    const ax = vx - ox, ay = vy - oy, n = Math.hypot(ax, ay);
    const attendu = n <= 25 && (n === 0 || ax * dx + ay * dy >= 0.7 * n * Math.hypot(dx, dy));
    assert.equal(dansCone(ox, oy, dx, dy, vx, vy), attendu, `tirage ${k} : o (${ox}, ${oy}), d (${dx.toFixed(3)}, ${dy.toFixed(3)}), v (${vx}, ${vy})`);
    if (attendu) dedans++; else dehors++;
    if (Math.abs(ay * dy) > 1) horsAxe++;
  }
  assert.equal(RAYON_OEIL, 25); assert.equal(COS_OEIL, 0.7);
  assert.ok(dedans >= 20 && dehors >= 20, `des deux côtés (${dedans} dedans, ${dehors} dehors)`);
  assert.ok(horsAxe >= 100, 'le terme y compte');
});

test('(12) m2, X4 : l\'ordre du panneau Menace au Noir (trame, scalpel daté, raid, Azur, Vigilance)', async () => {
  const { ecranDuLieu } = await import('../src/jeu/page.js');
  const { marqueurMenace } = await import('../src/interface/hud.js');
  const { vueRivale } = await import('./aides/rivale-acte2.mjs');
  const { t } = await premiereTrame(1);
  // une annonce de la trame (le prélèvement, champ 26) passe avant Azur
  const v1 = copie(t);
  v1.annonces.fill(0);
  v1.annonces[0] = GENRES_ANNONCE.prelevement; v1.annonces[1] = v1.tic; v1.annonces[2] = v1.tic + 300; v1.annonces[3] = v1.tic + 300; v1.annonces[11] = 0;
  assert.equal(marqueurMenace(v1, ecranDuLieu(noir()).menaces)?.genre, 'scalpel', 'l\'annonce de la trame d\'abord');
  // un scalpel daté (avant son annonce) passe avant Azur
  const v2 = copie(t), datees = [{ genre: 'scalpel', annonce: v2.tic + 100, effet: v2.tic + 400 }, ...ecranDuLieu(noir()).menaces];
  assert.equal(marqueurMenace(v2, datees)?.genre, 'scalpel', 'le scalpel daté ensuite');
  // le raid d'une rivale (épingle de genre raid, champ 24) passe avant Azur
  const raid = vueRivale({ intentions: [[2, GENRES_INTENTION.raid, 7, 2, 1, 780]] });
  assert.equal(marqueurMenace(raid, ecranDuLieu(noir()).menaces)?.genre, 'raid', 'un raid daté passe avant la menace d\'Azur');
  // Azur passe avant la Vigilance
  const v3 = copie(t);
  v3.observateur[7] = 3;
  assert.equal(marqueurMenace(v3, ecranDuLieu(noir()).menaces)?.genre, 'azur', 'Azur avant la Vigilance');
  assert.equal(marqueurMenace(v3)?.genre, 'vigilance', 'sans Azur, la Vigilance');
});

test('(13) m2, X6 : la vue observée remet les natures des gisements non vus à −1, à chaque lecture', async () => {
  const { observer } = await import('../src/interface/observer.js');
  const { creerVueObservee } = await import('../src/interface/automates/vue-observee.js');
  const { t } = await premiereTrame(1);
  const vue = copie(t), o = observer(vue, { j2: true });
  const vus = new Set(o.actes34.natures.map(n => n.numero)), VO = creerVueObservee();
  let v = VO.lire(o);
  for (let g = 0; g < 32; g++) if (!vus.has(g)) assert.equal(v.gisementsJ4[g * GJ_LARGEUR + GJ_NATURE], -1, `gisement ${g} non vu : −1`);
  // un gisement vu à une lecture, plus vu à la suivante : −1 de nouveau
  const autre = [...Array(32).keys()].find(g => !vus.has(g));
  v = VO.lire({ ...o, actes34: { ...o.actes34, natures: [...o.actes34.natures, { numero: autre, nature: 1 }] } });
  assert.equal(v.gisementsJ4[autre * GJ_LARGEUR + GJ_NATURE], 1);
  v = VO.lire(o);
  assert.equal(v.gisementsJ4[autre * GJ_LARGEUR + GJ_NATURE], -1, 'remis à −1');
});

test('(14) m2, X7 : le bit de l\'Œil des vues sauvées est gardé (une seule bulle par sauvegarde, J4-62 d)', async () => {
  const { creerRencontresJ4, BULLES_J4 } = await RJ();
  const { t } = await premiereTrame(1);
  const vue = copie(t), bit = 1 << BULLES_J4.indexOf('oeil');
  vue.evenements[EV_TYPE] = 100; vue.evenements[EV_A1] = 0; vue.evenements[EV_A2] = 0;
  const R = creerRencontresJ4({ vues: bit, lieu: 'noir', notions: noir().notions });
  assert.ok((R.vues() & bit) !== 0, 'le bit sauvé est rendu');
  R.trame(vue, 1, null);
  for (let k = 0; k < 12; k++) { R.avancer(2 + 11 * (k + 1)); assert.ok(R.bulle() === null || R.bulle().id !== 'oeil', 'pas de seconde bulle de l\'Œil'); }
  R.trame(vue, 200, null);
  assert.ok(R.bulle() === null || R.bulle().id !== 'oeil');
  assert.ok((R.vues() & bit) !== 0);
});

// la ligne d'Azur au champ 23 d'une copie, d'état `etat` (bits SO_*)
function poserAzur(v, etat) {
  let r = 0;
  while (r < SO_LIGNES && v.souches[r * SO_LARGEUR + SO_NUMERO] !== VIDE && v.souches[r * SO_LARGEUR + SO_SOUCHE] !== SOUCHE_AZUR) r++;
  v.souches[r * SO_LARGEUR + SO_NUMERO] = 2; v.souches[r * SO_LARGEUR + SO_SOUCHE] = SOUCHE_AZUR; v.souches[r * SO_LARGEUR + SO_ETAT] = etat;
}

test('(15) m3 : la Menace « Azur dans le noir » suit Azur au champ 23, et n\'est posée qu\'au Noir', async () => {
  const { ecranDuLieu } = await import('../src/jeu/page.js');
  const { marqueurMenace } = await import('../src/interface/hud.js');
  const { t } = await premiereTrame(1);
  const jamais = copie(t);
  // jamais vue (sa ligne du champ 23 vide, comme à la première trame) : la menace
  assert.equal(marqueurMenace(jamais, ecranDuLieu(noir()).menaces)?.genre, 'azur', 'Azur jamais vue');
  const vivante = copie(t); poserAzur(vivante, SO_VIVANT);
  assert.equal(marqueurMenace(vivante, ecranDuLieu(noir()).menaces)?.genre, 'azur', 'Azur vue vivante');
  // morte au champ 23 (sa ligne sans SO_VIVANT) : plus de menace
  const morte = copie(t); poserAzur(morte, 0);
  assert.equal(marqueurMenace(morte, ecranDuLieu(noir()).menaces), null, 'Azur morte');
  // dévorée : vue vivante, puis sa ligne vide (dévorer retire toutes ses cellules ; repereAzur, décision 138 b) : plus de
  // menace sur le même écran du lieu
  const e = ecranDuLieu(noir());
  assert.equal(marqueurMenace(vivante, e.menaces)?.genre, 'azur');
  assert.equal(marqueurMenace(jamais, e.menaces), null, 'Azur vue, puis disparue');
  // au Noir seulement : un lieu d'acte III qui n'est pas dans le noir (sans `vue`) n'a pas cette menace
  const clair = noir(); delete clair.vue;
  assert.ok(!ecranDuLieu(clair).menaces.some(m => m.genre === 'azur'), 'pas dans le noir : pas d\'Azur dans le noir');
});

test('(16) m4 : la bulle de l\'Œil ancrée sur le site (a1, champ 41) ou le gisement (a2, champ 7) de l\'événement 100', async () => {
  const { creerRencontresJ4 } = await RJ();
  const { t } = await premiereTrame(1);
  const montrer = vue => {
    const R = creerRencontresJ4({ vues: 0, lieu: 'noir', notions: noir().notions });
    R.trame(vue, 1, null);
    for (let k = 0; k < 8 && (R.bulle() === null || R.bulle().id !== 'oeil'); k++) R.avancer(2 + 11 * (k + 1));
    assert.equal(R.bulle()?.id, 'oeil');
    return R.bulle().ancre;
  };
  const v = copie(t);
  let r = 0;
  while (v.gisements[r * GI_LARGEUR + GI_NUMERO] === VIDE || v.gisements[r * GI_LARGEUR + GI_NUMERO] < 0) r++;
  const g = v.gisements[r * GI_LARGEUR + GI_NUMERO], gx = v.gisements[r * GI_LARGEUR + GI_X], gy = v.gisements[r * GI_LARGEUR + GI_Y];
  // le site a1 est un Œil (ligne 3 du champ 41) : l'ancre est l'Œil
  const v1 = copie(t);
  const G = v1.sitesOrgane, b = 3 * SG_LARGEUR;
  G[b + SG_PISTE] = 1; G[b + SG_TYPE] = 1; G[b + SG_X] = 40; G[b + SG_Y] = 41; G[b + SG_MATURITE] = 10; G[b + SG_VOCATION] = 7; G[b + SG_ETAT] = ETATS_SITE.actif;
  v1.evenements[EV_TYPE] = 100; v1.evenements[EV_A1] = 3; v1.evenements[EV_A2] = g;
  const a1 = montrer(v1);
  assert.deepEqual({ genre: a1.genre, x: a1.x, y: a1.y }, { genre: 'monde', x: 40, y: 41 }, 'sur l\'Œil');
  // le site a1 ne se lit pas : l'ancre est le gisement a2, à sa place du champ 7 (pas la case (a1, a2))
  const v2 = copie(t);
  v2.evenements[EV_TYPE] = 100; v2.evenements[EV_A1] = 5; v2.evenements[EV_A2] = g;
  const a2 = montrer(v2);
  assert.deepEqual({ genre: a2.genre, x: a2.x, y: a2.y }, { genre: 'monde', x: gx, y: gy }, `sur le gisement ${g}`);
});

test('(17) D1, J4-61 (a) : les lecteurs du champ 60 et des colonnes 1 à 3 du champ 64', async () => {
  const { cellulesMDe, gisementJ4De } = await EJ();
  const { t } = await premiereTrame(1);
  const vue = copie(t), i = 1234;
  vue.cellulesM[i * CM_LARGEUR + CM_MT] = 1.5; vue.cellulesM[i * CM_LARGEUR + CM_SAT] = 0.25; vue.cellulesM[i * CM_LARGEUR + CM_STOCK] = 4;
  assert.deepEqual(cellulesMDe(vue, i), { mt: 1.5, satisfaction: 0.25, stock: 4 });
  const g = 9, b = g * GJ_LARGEUR;
  vue.gisementsJ4[b + GJ_NATURE] = 1; vue.gisementsJ4[b + GJ_ODORAT] = 25; vue.gisementsJ4[b + GJ_EXTRACTIBLE] = 1; vue.gisementsJ4[b + GJ_PLAFOND] = 120;
  assert.deepEqual(gisementJ4De(vue, g), { nature: 1, odorat: 2.5, extractible: true, plafond: 120 / 6000 });
  vue.gisementsJ4[b + GJ_EXTRACTIBLE] = 0; vue.gisementsJ4[b + GJ_PLAFOND] = 0;
  assert.deepEqual(gisementJ4De(vue, g), { nature: 1, odorat: 2.5, extractible: false, plafond: 0 });
  vue.gisementsJ4[b + GJ_NATURE] = -1;
  assert.equal(gisementJ4De(vue, g), null, 'une ligne vide');
  assert.equal(gisementJ4De(vue, 32), null, 'hors des lignes');
  assert.equal(cellulesMDe(vue, vue.N), null, 'hors de la maille');
});

test('(18) m7 : la politique à l\'écran du Noir décide dès la première trame (départ pré-simulé), comme le Scripté', async () => {
  const { creerPolitiqueEcran } = await import('../src/interface/automates/politiques-ecran.js');
  const { observer } = await import('../src/interface/observer.js');
  const { politiqueNoir, creerMemoireNoir } = await import('../src/interface/automates/politique-noir.js');
  const { distancesCorps } = await import('../src/interface/vue-ecran.js');
  const { P, t, avancerPartie, prendreTrame, rendreTrame } = await premiereTrame(1);
  const vue = copie(t);
  assert.equal(vue.tic % 60 === 59 || vue.tic === 0, false, `la première trame (tic ${vue.tic}) n'est pas une fin de pouls`);
  const pol = creerPolitiqueEcran('noir'), sortie = [];
  const n = pol.decider(observer(vue, { j2: true }), sortie);
  const brute = copie(t), attendu = [];
  politiqueNoir(brute, distancesCorps(brute, new Int32Array(brute.N)), attendu, creerMemoireNoir());
  assert.ok(attendu.length > 0, 'le Scripté décide sur sa première trame');
  assert.equal(n, attendu.length);
  assert.deepEqual(sortie, attendu, 'mêmes commandes que le Scripté sur la première trame');
  // la trame suivante (hors fin de pouls) : rien
  rendreTrame(P, t.buffer); avancerPartie(P, 1);
  let suivante = null;
  for (let p = prendreTrame(P); p; p = prendreTrame(P)) { if (suivante === null) suivante = creerLecteur().lire(p.buffer.slice(0)); rendreTrame(P, p.buffer); }
  assert.ok(suivante !== null && suivante.tic % 60 !== 59);
  assert.equal(pol.decider(observer(suivante, { j2: true }), sortie), 0, 'ensuite, aux fins de pouls seulement');
});

test('(19) m7 : l\'automate à l\'écran décide sur la première trame avec premiereTrame (la page et la sonde au Noir)', async () => {
  const { creerAutomateEcran } = await import('../src/interface/automates/ecran.js');
  const { creerControle } = await import('../src/interface/controle.js');
  const { creerCamera, redimensionner, poserBoite } = await import('../src/interface/camera.js');
  const { disposition } = await import('../src/interface/hud.js');
  const { t } = await premiereTrame(1);
  const lieu = noir(), notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const banc = premiere => {
    const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), b = lieu.murs.boiteRonde;
    redimensionner(camera, 823, 707, disposition(823, 707, { j2: true }).marges); poserBoite(camera, { cx: b.cx, cy: b.cy, rayon: b.rayon });
    const controle = creerControle({ camera, soumettre: () => {}, notions, actes: lieu.actes ?? [] });
    const tics = [];
    const decider = (o, s) => { tics.push(o.tic); s.length = 0; return 0; };
    const a = creerAutomateEcran({ controle, camera, graine: 1, notions, decider, parGestes: true, ...(premiere ? { premiereTrame: true } : {}) });
    const vue = copie(t);
    controle.trame(vue); a.trame(vue);
    return tics;
  };
  assert.deepEqual(banc(true), [1200], 'la première trame (tic 1 200) est observée et décidée');
  assert.deepEqual(banc(false), [], 'sans l\'option, comme avant : aux fins de pouls seulement');
});

test('(20) m7, garde : après la première trame, plus de décision hors des fins de pouls (politique et automate)', async () => {
  const { creerPolitiqueEcran } = await import('../src/interface/automates/politiques-ecran.js');
  const { observer } = await import('../src/interface/observer.js');
  const { creerAutomateEcran } = await import('../src/interface/automates/ecran.js');
  const { creerControle } = await import('../src/interface/controle.js');
  const { creerCamera, redimensionner, poserBoite } = await import('../src/interface/camera.js');
  const { disposition } = await import('../src/interface/hud.js');
  const { P, t, avancerPartie, prendreTrame, rendreTrame } = await premiereTrame(1);
  const v0 = copie(t);
  rendreTrame(P, t.buffer);
  const suivantes = [];
  for (let k = 0; k < 3; k++) { avancerPartie(P, 1); for (let p = prendreTrame(P); p; p = prendreTrame(P)) { suivantes.push(creerLecteur().lire(p.buffer.slice(0))); rendreTrame(P, p.buffer); } }
  assert.ok(suivantes.length >= 2 && suivantes.every(v => v.tic % 60 !== 59 && v.tic !== 0));
  // la politique : la vue observée reste celle de la première trame
  const pol = creerPolitiqueEcran('noir'), sortie = [];
  assert.ok(pol.decider(observer(v0, { j2: true }), sortie) > 0);
  for (const v of suivantes) assert.equal(pol.decider(observer(v, { j2: true }), sortie), 0, `tic ${v.tic}`);
  assert.equal(pol.vue().tic, v0.tic, 'la politique n\'a observé que la première trame');
  // l'automate : la première trame seule est observée
  const lieu = noir(), notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), b = lieu.murs.boiteRonde;
  redimensionner(camera, 823, 707, disposition(823, 707, { j2: true }).marges); poserBoite(camera, { cx: b.cx, cy: b.cy, rayon: b.rayon });
  const controle = creerControle({ camera, soumettre: () => {}, notions, actes: lieu.actes ?? [] });
  const tics = [];
  const a = creerAutomateEcran({ controle, camera, graine: 1, notions, decider: (o, s) => { tics.push(o.tic); s.length = 0; return 0; }, parGestes: true, premiereTrame: true });
  for (const v of [v0, ...suivantes]) { controle.trame(v); a.trame(v); }
  assert.deepEqual(tics, [v0.tic]);
});
