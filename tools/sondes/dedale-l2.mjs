// PLASMODE v2 — sonde du lot L2, tâche 2 (cahier du jalon 3, partie 4 § 3.5 ; J3-68 ; décisions 78 f et 86 j : une sonde
// dont un rapport cite les chiffres est au dépôt, avec son essai de fumée). Elle joue le Scripté du Dédale (variante
// `complet` de tools/verif-dedale.mjs, politique-dedale.js) sur des données d'essai tenues EN MÉMOIRE (jamais écrites :
// dedale.json n'est pas touché), pour chiffrer au directeur la cause d'un J3-68 manqué : le budget de sucre du lieu.
//
//   nice -n 19 node tools/sondes/dedale-l2.mjs [--donnees base,relais,…] [--graines 1-10] [--duree t]
//        [--scripte 'aucun;garde;sansGrandir,traine,garde;econome'] [--variante complet,sansDeplacer,autoCoupe]
//        [--copie <dossier> --prix <n>]
//
// Lot L2R (décision 108) : --scripte, des listes (séparées par « ; ») de morceaux de la marche économe (options remplir,
// sansGrandir, traine, garde du Scripté, politique-dedale.js ; « aucun », « econome » : les quatre) ; --variante, les
// variantes de jouerDedale (complet, sansDeplacer, autoCoupe) ; --copie et --prix, le levier 3 mesuré sans toucher au
// dépôt : la sonde réécrit PRIX_PAS_COEUR dans src/logique/coeur.js d'une copie jetable (src/, tools/, package.json ; le
// dépôt de la sonde est refusé, code 2), y joue sa propre copie avec les autres options et ajoute `prix` à chaque ligne et
// `prixAvant` au résumé.
//
// Lot L2D (décision 112) : dedale.json porte la refonte adoptée (b1, b2 et G3 déplacés, relais 7 à 9 de 598 S). Les données
// du lot L2R ci-dessous se jouent sur le lieu d'avant la refonte (lieuAvant : dedale.json, les gisements 1 à 3 remis aux
// places du § 3.5 et les relais ôtés), si bien que leurs noms rejouent les mêmes parties ; les parties sont jouées brutes
// (jouerDedale, `brut` : le lieu tel quel, les leviers 1 et 2 de « leviers » appliqués par la sonde). Neuf :
//   adopte        dedale.json tel quel (la refonte adoptée) ;
//   <variante>    une variante écrite « geom:morceau:… » (varianteL2d), sur le lieu d'avant ; geom : base (le lieu
//                 d'avant), ne, nne (la brèche C au nord-est, G3 hors d'elle), est (la brèche C plus large, à l'est) ;
//                 morceaux : r<pas>-<pas>…@<S> (relais 7, 8, … aux pas du plus court chemin, sur la cellule la plus proche
//                 au disque de rayon 3 libre de mur, S chacun), g3@<pas> (G3 posé ainsi au pas donné), b1@x,y et b2@x,y
//                 (b1, b2 déplacés), odorat<n> (de b1 et b2), fin<t>, plafond<S> ([S, 60]). Une liste de variantes
//                 écrites se sépare par « ; » (--donnees 'adopte;base:r40-75-110@598:g3@130:b1@84,58:b2@31,66') ;
//   le morceau dehors du Scripté (politique-dedale.js, lot L2D) s'ajoute aux quatre de L2R (« econome » : les quatre) ;
//   chaque ligne porte tenusFin (b1, b2 tenus à la dernière fin de pouls), l'empreinte finale, prixJeu (le prix d'un pas
//   lu par la sonde) et sauts (les déplacements du cœur de départ, rang 0, par cause de coeurDeplace : commande,
//   faim — la migration de faim —, morceau — le saut vers le plus grand morceau, coeurMorceau = 1 —, refuge) ; le résumé, culsDeSac (parties où b1 ou b2 est tenu) et fracMediane (tic de victoire médian / fin) ;
//   m3 de contre-l2r.md : --copie rend à la copie son prix d'avant après la passe (prixAvant est le prix d'origine même
//   quand la copie sert deux fois).
//
// Données d'essai (DONNEES_SONDE) :
//   base          dedale.json tel quel ;
//   leviers       les leviers 1 et 2 du registre (brèche C à y 68, G3 en richesse 2,5) ensemble ;
//   triple        G0, b1 et b2 à 3 fois leur quantité (parCellule 23 → 69) ;
//   relais        trois gisements de plus sur le chemin (gisements 7, 8, 9 de 299 S, comme b1, aux pas 40, 75 et 140 du
//                 plus court chemin : (55, 77), (37, 46), (92, 61) ; disques de rayon 2 libres de mur) ;
//   relaisTriple  relais et triple ensemble ;
//   g3Dedans      G3 (1 404 S, richesse 2) déplacé dans le dédale, au pas 142 du chemin, en (94, 63), avant la brèche C ;
//   g3DedansRelais  g3Dedans et les relais 7 et 8 (le relais 9, au pas 140, est alors à côté de G3) ;
//   relaisRiches  les trois relais à 897 S chacun (parCellule 69) ;
//   relaisRichesG3  g3Dedans et les relais 7 et 8 à 897 S chacun ;
//   relaisDoubles   les trois relais à 598 S chacun (parCellule 46 ; lot L2R) ;
//   relaisDoublesG3 g3Dedans et les relais 7 et 8 à 598 S chacun (lot L2R).
// Les relais à 299, 598 et 897 S sont le levier 5 de tools/verif-dedale.mjs (donneesEssai, { relais }) ; la variante « G3
// dedans » (décision 108 b, permise) ôte le relais 9, à côté de G3.
// Une ligne JSON par partie : la ligne de jouerDedale réduite (issue, tic de victoire, avance et tic100, pas, r) et le
// budget de sucre de l'organisme du joueur sur la partie (cumul de l'état : extrait, entretien, pompe, construit, pertes,
// périssable ; S), le trésor le plus haut aux fins de pouls, les cellules au plus haut et le plus grand rayon du cœur de
// départ (rayonCoeurMax, cellules depuis (62, 62) ; il sort au-delà de 42) ; puis une ligne de résumé
// (victoires, avance médiane et extrêmes, extrait et entretien médians). Aucun état neuf : la sonde lit le monde à la fin.
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { jouerDedale, lieuDedale } from '../verif-dedale.mjs';
import { creerScripteLieu } from '../automates/scriptes.mjs';
import { mondeDe, etatPartie } from '../../src/jeu/partie.js';
import { gisementTenu, PRIX_PAS_COEUR } from '../../src/logique/coeur.js';
import { chargerLieu } from '../../src/logique/lieux/charger.js';
import { longueursSortie } from '../../src/logique/lieux/objectifs-acte2.js';

const RELAIS = Object.freeze([[7, 55, 77], [8, 37, 46], [9, 92, 61]]);
const triple = l => { for (const g of l.gisements) if (g.numero <= 2) g.parCellule *= 3; return l; };
const g3Dedans = l => { const g = l.gisements.find(x => x.numero === 3); g.x = 94; g.y = 63; return l; };
const relais = (l, numeros = [7, 8, 9], parCellule = 23) => { for (const [numero, x, y] of RELAIS.filter(r => numeros.includes(r[0]))) l.gisements.push({ numero, x, y, rayon: 2, parCellule, richesse10: 15, odorat: 6 }); return l; };

/** Le lieu d'avant la refonte L2D (lot L2R) : dedale.json, b1 en (70, 44), b2 en (40, 84), G3 en (110, 72), sans relais. */
export function lieuAvant() {
  const l = lieuDedale();
  l.gisements = l.gisements.filter(g => g.numero <= 6);
  for (const [n, x, y] of [[1, 70, 44], [2, 40, 84], [3, 110, 72]]) { const g = l.gisements.find(v => v.numero === n); g.x = x; g.y = y; }
  return l;
}
// les leviers 1 et 2 de tools/verif-dedale.mjs, appliqués à un lieu joué brut
const leviers = (l, { brecheC, richesseG3 }) => {
  if (brecheC !== undefined) Object.assign(l.murs.anneaux[2].breches[0], { y0: brecheC, y1: brecheC + 4 });
  if (richesseG3 !== undefined) l.gisements.find(g => g.numero === 3).richesse10 = richesseG3;
  return l;
};

/** Les données d'essai de la sonde : { lieu (transformation d'une copie du lieu d'avant), donnees (leviers de l'outil) }. */
export const DONNEES_SONDE = Object.freeze({
  base: { lieu: l => l, donnees: {} },
  leviers: { lieu: l => l, donnees: { brecheC: 68, richesseG3: 25 } },
  triple: { lieu: triple, donnees: {} },
  relais: { lieu: relais, donnees: {} },
  relaisTriple: { lieu: l => relais(triple(l)), donnees: {} },
  g3Dedans: { lieu: g3Dedans, donnees: {} },
  g3DedansRelais: { lieu: l => g3Dedans(relais(l, [7, 8])), donnees: {} },
  relaisRiches: { lieu: l => relais(l, [7, 8, 9], 69), donnees: {} },
  relaisRichesG3: { lieu: l => g3Dedans(relais(l, [7, 8], 69)), donnees: {} },
  // (lot L2R, décision 108 b : le levier 5, les relais à 598 S, avec ou sans G3 dedans ; 299 S : relais et g3DedansRelais ;
  // 897 S : relaisRiches et relaisRichesG3)
  relaisDoubles: { lieu: l => relais(l, [7, 8, 9], 46), donnees: {} },
  relaisDoublesG3: { lieu: l => g3Dedans(relais(l, [7, 8], 46)), donnees: {} },
});

// --------------------------------------------------------------------------- variantes écrites (lot L2D)

// le plus court chemin à pied du départ à la sortie (cellules), sur la grille chargée
function cheminSortie(l) {
  const m = chargerLieu(structuredClone(l), { graine: 1 }), L = m.L, ls = longueursSortie(m, l.objectif.zone);
  let i = l.depart.y * L + l.depart.x; const ch = [i];
  while (ls[i] > 0) {
    let s = -1;
    for (let d = 0; d < 8 && s < 0; d++) { const j = i + m.voisin[d]; if ((m.mur[i + m.pasX[d]] | m.mur[i + m.pasY[d]] | m.mur[j]) !== 0) continue; if (ls[j] === ls[i] - 1) s = j; }
    if (s < 0) break;
    i = s; ch.push(i);
  }
  return { m, ch };
}
const libre = (m, x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r && m.mur[(y + dy) * m.L + x + dx]) return false; return true; };
// la place d'un gisement au pas k du chemin : la cellule la plus proche (anneaux carrés) dont le disque de rayon 3 est libre
function placeAuPas(l, k) {
  const { m, ch } = cheminSortie(l), L = m.L, c = ch[Math.min(k, ch.length - 1)], cx = c % L, cy = (c - cx) / L;
  for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && libre(m, cx + dx, cy + dy, 3)) return [cx + dx, cy + dy];
  throw new RangeError(`dedale-l2 : aucune place libre au pas ${k}`);
}
const gis = (l, n) => l.gisements.find(g => g.numero === n);
const brecheC = b => l => { l.murs.anneaux[2].breches[0] = b; return l; };
const GEOM = Object.freeze({
  base: l => l,
  ne: l => { brecheC({ x0: 88, y0: 29, x1: 95, y1: 36 })(l); Object.assign(gis(l, 3), { x: 98, y: 26 }); return l; },
  nne: l => { brecheC({ x0: 78, y0: 20, x1: 84, y1: 28 })(l); Object.assign(gis(l, 3), { x: 86, y: 14 }); return l; },
  est: brecheC({ x0: 96, y0: 58, x1: 106, y1: 64 }),
});
/** Une variante écrite « geom:morceau:… » (voir l'en-tête), sur le lieu d'avant ; RangeError sur un nom inconnu. */
export function varianteL2d(spec) {
  const [g, ...morceaux] = spec.split(':');
  if (!Object.hasOwn(GEOM, g)) throw new RangeError(`dedale-l2 : géométrie ${g} (${Object.keys(GEOM).join(', ')})`);
  const l = GEOM[g](lieuAvant());
  for (const m of morceaux) {
    let v;
    if ((v = /^r(\d+(?:-\d+)*)@(\d+)$/.exec(m))) {
      const S = Number(v[2]), premier = Math.max(...l.gisements.map(x => x.numero)) + 1;
      v[1].split('-').map(Number).forEach((k, a) => { const [x, y] = placeAuPas(l, k); l.gisements.push({ numero: premier + a, x, y, rayon: 2, parCellule: S / 13, richesse10: 15, odorat: 6 }); });
    } else if ((v = /^g3@(\d+)$/.exec(m))) { const [x, y] = placeAuPas(l, Number(v[1])); Object.assign(gis(l, 3), { x, y }); }
    else if ((v = /^b([12])@(\d+),(\d+)$/.exec(m))) Object.assign(gis(l, Number(v[1])), { x: Number(v[2]), y: Number(v[3]) });
    else if ((v = /^odorat(\d+)$/.exec(m))) { for (const n of [1, 2]) gis(l, n).odorat = Number(v[1]); }
    else if ((v = /^fin(\d+)$/.exec(m))) l.fin = Number(v[1]);
    else if ((v = /^plafond(\d+)$/.exec(m))) l.plafond = [Number(v[1]), 60];
    else throw new RangeError(`dedale-l2 : morceau ${m} de ${spec}`);
  }
  return l;
}
// le lieu joué pour le nom `nom` : une donnée du lot L2R, adopte, ou une variante écrite
function lieuDe(nom) {
  if (Object.hasOwn(DONNEES_SONDE, nom)) { const D = DONNEES_SONDE[nom]; return leviers(D.lieu(lieuAvant()), D.donnees); }
  if (nom === 'adopte') return lieuDedale();
  if (nom.includes(':') || Object.hasOwn(GEOM, nom)) return varianteL2d(nom);
  throw new RangeError(`dedale-l2 : données ${nom} (${Object.keys(DONNEES_SONDE).join(', ')}, adopte, ou une variante écrite geom:…)`);
}

/** Les morceaux de la marche économe (décision 108 a ; options du Scripté, politique-dedale.js) ; « econome » : les quatre. */
export const MORCEAUX = Object.freeze(['remplir', 'sansGrandir', 'traine', 'garde']);
/** Les morceaux acceptés : les quatre et dehors (lot L2D). */
export const MORCEAUX_L2D = Object.freeze([...MORCEAUX, 'dehors']);
/** Tous les morceaux posés faux (décision 115 a : la politique prend garde et dehors par défaut). */
const SANS_MORCEAU = Object.freeze(Object.fromEntries(MORCEAUX_L2D.map(n => [n, false])));
/** Les options du Scripté pour la liste `texte` de morceaux (« » : aucun ; « econome » : les quatre). */
export function optionsScripte(texte) {
  const noms = texte === '' || texte === 'aucun' ? [] : texte === 'econome' ? MORCEAUX : texte.split(',');
  const o = {};
  for (const n of noms) { if (!MORCEAUX_L2D.includes(n)) throw new RangeError(`dedale-l2 : morceau ${n} (${MORCEAUX_L2D.join(', ')}, econome)`); o[n] = true; }
  return o;
}

const mediane = v => { const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length ? (s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2) : null; };
const CUMULS = ['extrait', 'entretien', 'pompe', 'construit', 'pertes', 'perissable'];

/** Joue une partie du Scripté complet sur les données `nom` à la graine `graine` ; rend sa ligne (voir l'en-tête). */
export function jouerSonde(nom, graine, duree = null, { variante = 'complet', scripte = {} } = {}) {
  if (!['complet', 'sansDeplacer', 'autoCoupe'].includes(variante)) throw new RangeError(`dedale-l2 : variante ${variante} (complet, sansDeplacer, autoCoupe)`);
  const lieu = lieuDe(nom);
  let P = null, nMax = 0, A = null;
  const tenus = { b1: null, b2: null }, tenusFin = { b1: false, b2: false }, sauts = { commande: 0, faim: 0, morceau: 0, refuge: 0 };
  const politique = options => {
    // (décision 115 a : garde et dehors sont vrais par défaut dans la politique) les morceaux non nommés sont posés faux, pour
    // que « aucun » reste le Scripté sans morceau. Forme d'avant : creerScripteLieu('dedale', { ...options, ...scripte })
    A = creerScripteLieu('dedale', { ...SANS_MORCEAU, ...options, ...scripte });
    return {
      avant(p) { P = p; },
      apres(p, ev) {
        const m = mondeDe(p), org = m.organismes[1];
        if (org.n > nMax) nMax = org.n;
        for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && e.coeur === 0 && Object.hasOwn(sauts, e.cause)) sauts[e.cause]++;
        if (m.tic % 60 === 0 && org.n > 0) for (const [k, g] of [['b1', 1], ['b2', 2]]) { const t = gisementTenu(m, org, g + 1); if (tenus[k] === null && t) tenus[k] = m.tic; tenusFin[k] = t; }
        A.apres(p, ev);
      },
    };
  };
  // (lot L2D) les variantes du Scripté de la sonde gardent leurs seules options (forme d'avant : les options de jouerDedale,
  // qui n'en avait aucune) : la fabrique reçoit celles de la variante, sans garde ni dehors, plus --scripte
  const l = jouerDedale({ graine, variante, lieu, duree, politique: o => politique({ sansDeplacer: !!o.sansDeplacer, autoCoupe: !!o.autoCoupe }), brut: true });
  const M = A.memoire;
  const cu = mondeDe(P).organismes[1].etat.cumul, budget = {};
  for (const k of CUMULS) budget[k] = +cu[k][0].toFixed(1);
  const tresors = l.tresor.filter(x => x !== null);
  return {
    donnees: nom, variante, scripte: Object.keys(scripte).filter(k => scripte[k]).join(',') || 'aucun',
    graine, issue: l.issue.etat, cause: l.issue.cause, tic: l.issue.tic, ticGagne: l.ticGagne, ticSortie: l.ticSortie,
    avance: l.avance.max, tic100: l.avance.tic100, l0: l.l0, pas: l.deplacer.pas, r: l.traversee ? +l.traversee.r.toFixed(4) : null,
    tresorMax: tresors.length ? +Math.max(...tresors).toFixed(1) : 0, cellulesMax: nMax,
    rayonCoeurMax: +Math.sqrt(l.coeurDepart.rayon2Max).toFixed(1), rayon2Max: l.coeurDepart.rayon2Max, budget, etat: etatPartie(P).etat,
    // (lot L2R) le cœur sorti du disque ; les rendre de l'étape 3 et de la traîne ; b1 et b2 tenus (premier tic) ; le
    // premier deplacerCoeur ; les commandes par type
    coeurSorti: l.coeurDepart.sortie !== null, rendre3: M.rendre3 ?? 0, rendreTraine: M.rendreTraine ?? 0, tenus,
    premierDeplacer: l.deplacer.premiereCommande, commandes: l.commandes,
    // (lot L2D) b1 et b2 tenus à la dernière fin de pouls, l'empreinte finale, le prix d'un pas lu, la fin du lieu
    tenusFin, empreinte: l.empreinteFin, prixJeu: PRIX_PAS_COEUR, fin: l.fin, sauts,
  };
}

/** Le résumé d'un ensemble de lignes d'une même donnée. */
export function resumer(lignes) {
  const a = lignes.map(l => l.avance);
  return {
    resume: true, donnees: lignes[0]?.donnees ?? null, parties: lignes.length, victoires: lignes.filter(l => l.ticGagne !== null).length,
    avance: { mediane: mediane(a), min: Math.min(...a), max: Math.max(...a) }, tic100: lignes.filter(l => l.tic100 !== null).length,
    extrait: mediane(lignes.map(l => l.budget.extrait)), entretien: mediane(lignes.map(l => l.budget.entretien)),
    tresorMax: Math.max(...lignes.map(l => l.tresorMax)), pas: mediane(lignes.map(l => l.pas)),
    rayonCoeurMax: mediane(lignes.map(l => l.rayonCoeurMax)),
    // (lot L2R) le seuil (g) de la décision 108 : victoires avant 7 200, tic de sortie médian, r moyen (une partie sans pas :
    // 0), cœurs sortis ; rendre de l'étape 3 (somme) ; b1 et b2 tenus (parties)
    variante: lignes[0]?.variante ?? null, scripte: lignes[0]?.scripte ?? null,
    avant7200: lignes.filter(l => l.ticGagne !== null && l.ticGagne < 7200).length,
    ticSortieMedian: mediane(lignes.filter(l => l.ticGagne !== null).map(l => l.ticGagne)),
    rMoyen: lignes.length ? +(lignes.reduce((a, l) => a + (l.r ?? 0), 0) / lignes.length).toFixed(4) : null,
    coeursSortis: lignes.filter(l => l.coeurSorti).length,
    rendre3: lignes.reduce((a, l) => a + l.rendre3, 0), rendreTraine: lignes.reduce((a, l) => a + l.rendreTraine, 0),
    b1Tenu: lignes.filter(l => l.tenus.b1 !== null).length, b2Tenu: lignes.filter(l => l.tenus.b2 !== null).length,
    // (lot L2D) le seuil 112 (e) : parties où un cul-de-sac est tenu ; le tic de victoire médian en fraction de la fin
    culsDeSac: lignes.filter(l => l.tenus.b1 !== null || l.tenus.b2 !== null).length,
    fracMediane: lignes.some(l => l.ticGagne !== null) ? +(mediane(lignes.filter(l => l.ticGagne !== null).map(l => l.ticGagne)) / (lignes[0].fin ?? 7200)).toFixed(4) : null,
  };
}

// --copie et --prix : le prix d'un pas réécrit dans la copie (comme tools/sondes/prix-pas-l2.mjs), la sonde de la copie jouée
function dansCopie(args, val) {
  const copie = val('--copie', null), prix = Number(String(val('--prix', '')).replace(',', '.'));
  if (copie === null || !(prix > 0 && Number.isFinite(prix))) throw new RangeError('dedale-l2 : --copie <dossier> et --prix <n> vont ensemble');
  const depot = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
  let racine;
  try { racine = realpathSync(copie); } catch { throw new RangeError(`dedale-l2 : copie introuvable : ${copie}`); }
  if (racine === depot) throw new RangeError('dedale-l2 : refusé, la copie est le dépôt de la sonde (une copie jetable seulement)');
  const fichier = join(racine, 'src/logique/coeur.js'), sonde = join(racine, 'tools/sondes/dedale-l2.mjs');
  if (!existsSync(fichier) || !existsSync(sonde)) throw new RangeError(`dedale-l2 : copie sans src/logique/coeur.js ou tools/sondes/dedale-l2.mjs : ${racine}`);
  const texte = readFileSync(fichier, 'utf8'), motif = /^export const PRIX_PAS_COEUR = ([0-9.]+);$/gm, vus = [...texte.matchAll(motif)];
  if (vus.length !== 1) throw new RangeError(`dedale-l2 : texte attendu trouvé ${vus.length} fois dans ${fichier} : export const PRIX_PAS_COEUR = <n>;`);
  const prixAvant = Number(vus[0][1]);
  if (prixAvant !== prix) writeFileSync(fichier, texte.replace(motif, `export const PRIX_PAS_COEUR = ${prix};`));
  const reste = [];
  for (let k = 0; k < args.length; k++) { if (args[k] === '--copie' || args[k] === '--prix') { k++; continue; } reste.push(args[k]); }
  let r;
  try { r = spawnSync(process.execPath, [sonde, ...reste], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 28 }); }
  finally { if (prix !== prixAvant) writeFileSync(fichier, texte); }   // (m3 de contre-l2r.md) la copie rendue à son prix d'avant
  if (r.status !== 0) { process.stderr.write(r.stderr); process.exitCode = r.status ?? 1; return; }
  for (const l of r.stdout.split('\n').filter(Boolean)) { const o = JSON.parse(l); console.log(JSON.stringify(o.resume ? { ...o, prix, prixAvant } : { ...o, prix })); }
}

function principal(args) {
  const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  for (const a of args) if (a.startsWith('--') && !['--donnees', '--graines', '--duree', '--variante', '--scripte', '--copie', '--prix'].includes(a)) throw new RangeError(`dedale-l2 : option inconnue ${a}`);
  if (args.includes('--copie') || args.includes('--prix')) { dansCopie(args, val); return; }
  const dn = val('--donnees', 'base'), noms = dn.includes(':') ? dn.split(';') : dn.split(','), [a, b] = val('--graines', '1-10').split('-').map(Number), d = val('--duree', null);
  const variantes = val('--variante', 'complet').split(','), scriptes = val('--scripte', 'aucun').split(';').map(optionsScripte);
  for (const nom of noms) lieuDe(nom);   // (refus avant toute partie)
  for (const nom of noms) for (const scripte of scriptes) for (const variante of variantes) {
    const lignes = [];
    for (let g = a; g <= (b ?? a); g++) { const l = jouerSonde(nom, g, d === null ? null : Number(d), { variante, scripte }); lignes.push(l); console.log(JSON.stringify(l)); }
    console.log(JSON.stringify(resumer(lignes)));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { principal(process.argv.slice(2)); } catch (e) { if (e instanceof RangeError) { console.error(e.message); process.exitCode = 2; } else throw e; }
}
