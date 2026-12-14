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
import { gisementTenu } from '../../src/logique/coeur.js';

const RELAIS = Object.freeze([[7, 55, 77], [8, 37, 46], [9, 92, 61]]);
const triple = l => { for (const g of l.gisements) if (g.numero <= 2) g.parCellule *= 3; return l; };
const g3Dedans = l => { const g = l.gisements.find(x => x.numero === 3); g.x = 94; g.y = 63; return l; };
const relais = (l, numeros = [7, 8, 9], parCellule = 23) => { for (const [numero, x, y] of RELAIS.filter(r => numeros.includes(r[0]))) l.gisements.push({ numero, x, y, rayon: 2, parCellule, richesse10: 15, odorat: 6 }); return l; };

/** Les données d'essai de la sonde : { lieu (transformation d'une copie de dedale.json), donnees (leviers de l'outil) }. */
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

/** Les morceaux de la marche économe (décision 108 a ; options du Scripté, politique-dedale.js) ; « econome » : les quatre. */
export const MORCEAUX = Object.freeze(['remplir', 'sansGrandir', 'traine', 'garde']);
/** Les options du Scripté pour la liste `texte` de morceaux (« » : aucun ; « econome » : les quatre). */
export function optionsScripte(texte) {
  const noms = texte === '' || texte === 'aucun' ? [] : texte === 'econome' ? MORCEAUX : texte.split(',');
  const o = {};
  for (const n of noms) { if (!MORCEAUX.includes(n)) throw new RangeError(`dedale-l2 : morceau ${n} (${MORCEAUX.join(', ')}, econome)`); o[n] = true; }
  return o;
}

const mediane = v => { const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length ? (s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2) : null; };
const CUMULS = ['extrait', 'entretien', 'pompe', 'construit', 'pertes', 'perissable'];

/** Joue une partie du Scripté complet sur les données `nom` à la graine `graine` ; rend sa ligne (voir l'en-tête). */
export function jouerSonde(nom, graine, duree = null, { variante = 'complet', scripte = {} } = {}) {
  if (!Object.hasOwn(DONNEES_SONDE, nom)) throw new RangeError(`dedale-l2 : données ${nom} (${Object.keys(DONNEES_SONDE).join(', ')})`);
  if (!['complet', 'sansDeplacer', 'autoCoupe'].includes(variante)) throw new RangeError(`dedale-l2 : variante ${variante} (complet, sansDeplacer, autoCoupe)`);
  const D = DONNEES_SONDE[nom], lieu = D.lieu(structuredClone(lieuDedale()));
  let P = null, nMax = 0, A = null;
  const tenus = { b1: null, b2: null };
  const politique = options => {
    A = creerScripteLieu('dedale', { ...options, ...scripte });
    return {
      avant(p) { P = p; },
      apres(p, ev) {
        const m = mondeDe(p), org = m.organismes[1];
        if (org.n > nMax) nMax = org.n;
        if (m.tic % 60 === 0 && org.n > 0) for (const [k, g] of [['b1', 1], ['b2', 2]]) if (tenus[k] === null && gisementTenu(m, org, g + 1)) tenus[k] = m.tic;
        A.apres(p, ev);
      },
    };
  };
  const l = jouerDedale({ graine, variante, donnees: D.donnees, lieu, duree, politique });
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
  const r = spawnSync(process.execPath, [sonde, ...reste], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { process.stderr.write(r.stderr); process.exitCode = r.status ?? 1; return; }
  for (const l of r.stdout.split('\n').filter(Boolean)) { const o = JSON.parse(l); console.log(JSON.stringify(o.resume ? { ...o, prix, prixAvant } : { ...o, prix })); }
}

function principal(args) {
  const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  for (const a of args) if (a.startsWith('--') && !['--donnees', '--graines', '--duree', '--variante', '--scripte', '--copie', '--prix'].includes(a)) throw new RangeError(`dedale-l2 : option inconnue ${a}`);
  if (args.includes('--copie') || args.includes('--prix')) { dansCopie(args, val); return; }
  const noms = val('--donnees', 'base').split(','), [a, b] = val('--graines', '1-10').split('-').map(Number), d = val('--duree', null);
  const variantes = val('--variante', 'complet').split(','), scriptes = val('--scripte', 'aucun').split(';').map(optionsScripte);
  for (const nom of noms) for (const scripte of scriptes) for (const variante of variantes) {
    const lignes = [];
    for (let g = a; g <= (b ?? a); g++) { const l = jouerSonde(nom, g, d === null ? null : Number(d), { variante, scripte }); lignes.push(l); console.log(JSON.stringify(l)); }
    console.log(JSON.stringify(resumer(lignes)));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { principal(process.argv.slice(2)); } catch (e) { if (e instanceof RangeError) { console.error(e.message); process.exitCode = 2; } else throw e; }
}
