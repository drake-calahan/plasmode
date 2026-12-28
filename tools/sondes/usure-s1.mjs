// Sonde du sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 2.4 et § 4.9, critère S1-10 ; décision 151 h ; sa fumée :
// tests/sondes-s1.test.mjs) : les jetons reviennent-ils ? Elle joue un lieu, à l'écran (la politique du lieu sur
// observer(), par gestes : partieEcranJ2 de tools/arene-ecran.mjs pour l'acte I, partieEcranActe2 de
// tools/verifier-ecran.mjs pour Le dédale et Carmin) ou avec son Scripté (jouerScripte), et relève chaque seconde (après
// l'étape du tic ≡ 9), pour chaque épingle du joueur qui attire (types 1, 2 et 4), sans rien changer à la partie :
//   - sa distance au corps par le chemin (géodésique, chanfrein 5-7, murs compris, bornée à 400 cellules), sur un
//     calculateur propre à la sonde, et les cellules tenues sur son gisement : un record de l'une ou de l'autre depuis la
//     pose est un progrès (la règle du § 2.4), sinon son compteur avance de 10 tics ;
//   - sa distance à vol d'oiseau (Chebyshev), avec le même compteur sur ses seuls records : la règle écartée par la
//     contre-épreuve (contre-cahier.md, D1), pour comparaison.
// Une ligne par partie : epingles (posées et vues), usees (événements epingleUsee : ce que la règle a retiré), useesGeo et
// useesVol (les épingles restées 300 tics sans progrès, par le chemin ou à vol d'oiseau, que la règle les retire ou non),
// sansProgres30 (tics où au moins une épingle n'a pas progressé depuis 300 tics ou plus) ; puis un résumé par lieu :
// part = sansProgres30 / tics (S1-10 : ≤ 5 %).
//   nice -n 19 node tools/sondes/usure-s1.mjs [--lieux a,b] [--graines a-b] [--joueur ecran|scripte]
//     [--donnees avant|lieu|s1] [--usure n] [--duree n] [--causes] [--json]
// --causes ajoute à chaque ligne d'où viennent ces épingles (docs/v2/s1/contre-s1-1a.md, m4). « Au corps » : la cible est une cellule du
// joueur et l'épingle Prendre ne tient aucune cellule de son gisement (un morceau coupé du cœur) : ni distance à gagner, ni cellule
// tenue. auCorps : tics où une telle épingle au moins est posée ; useesAuCorps : les épingles usées qui l'étaient à leur dernier
// relevé ; retenues : les épingles encore posées après 300 tics sans progrès (celles qui font sansProgres30) ; parmi elles,
// retenuesAuCorps, au corps à ce moment-là, et retenuesPoussee, vers lesquelles une Poussée a couru depuis leur dernier progrès.
// --usure n remplace le délai d'usure du lieu (une mesure pour le directeur ; les données livrées ne changent pas) ;
// sansProgres30 se compte toujours à 300 tics.
// --donnees : « lieu », le fichier livré ; « avant », sans les données S1 (sansS1) ; « s1 », service relatif, usure de 300
// tics et notion priorite forcés (Le dédale et Carmin, dont les données viennent en T2 ; leurs jetons restent ceux du
// fichier). Sans --duree : à l'écran, la fin du lieu + 60 ; en Scripté, 7 200 tics (ceux de la contre-épreuve).
import { fileURLToPath } from 'node:url';
import { mondeDe, evenements } from '../../src/jeu/partie.js';
import { creerDistances, PAS, LOIN } from '../../src/logique/distances.js';
import { tenuesDe } from '../../src/logique/tenue.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { partieEcranActe2, POLITIQUES_ECRAN_ACTE2 } from '../verifier-ecran.mjs';
import { jouerScripte, lireLieu, SCRIPTES } from '../automates/scriptes.mjs';
import { avant263, sansS1 } from '../moteurs/lieux-s1.js';

export const USURE = 300, BORNE = 400;
export const DONNEES = Object.freeze(['avant', 'lieu', 's1', 'libre']);

/** Les données du lieu `nom` : « avant », « lieu », « s1 » (voir l'en-tête) ou « libre » (celles du lot S1-1d : le lieu livré sans
 * `pousseChoisie` ni `usureMorsure`, décisions 154 a et e, ni `conduite`, venue après, décision 162 ; ni `coeurFixe` à Premier contact, décision 191 a ; ni `appelDroit`, décision 199 b ; à Carmin, le lieu d'avant la décision 263) ; `usure` (tics) remplace leur délai
 * d'usure. */
export function donneesDe(nom, donnees, usure = null) {
  if (!DONNEES.includes(donnees)) throw new RangeError(`usure-s1 : données « ${donnees} » (${DONNEES.join(', ')})`);
  const lieu = donnees === 'avant' ? sansS1(lireLieu(nom)) : donnees === 'libre' ? avant263(lireLieu(nom)) : lireLieu(nom);
  if (donnees === 's1') {
    lieu.service = 'relatif'; lieu.usure = USURE;
    if (Array.isArray(lieu.notions) && !lieu.notions.includes('priorite')) lieu.notions.push('priorite');
  }
  if (donnees === 'libre') { delete lieu.pousseChoisie; delete lieu.usureMorsure; delete lieu.conduite; delete lieu.appelDroit; if (nom === 'contact') delete lieu.coeurFixe; }
  if (usure !== null) lieu.usure = usure;
  return lieu;
}

/** Le relevé d'une partie : `suivre(P, evenements)` après chaque tic, `bilan()` à la fin (`causes` : voir l'en-tête). */
export function releveurUsure({ causes = false } = {}) {
  const suivi = new Map(), champs = new Map();
  let calcul = null, tics = 0, epingles = 0, usees = 0, useesGeo = 0, useesVol = 0, sansProgres30 = 0;
  const C = { auCorps: 0, useesAuCorps: 0, retenues: 0, retenuesAuCorps: 0, retenuesPoussee: 0 };
  const champDe = (M, c) => {
    if (!champs.has(c)) {
      calcul ??= creerDistances(M.L, M.H);
      calcul.calculer(M.mur, Int32Array.of(c), 1, BORNE * PAS, M.bruitLongueur > 0 ? M.facteurLongueur : null);
      champs.set(c, calcul.dist.slice());
    }
    return champs.get(c);
  };
  const suivre = (P, publies) => {
    const M = mondeDe(P);
    tics++;
    for (const e of publies) {
      if (e.type !== 'epingleUsee' || e.org !== 1) continue;
      usees++;
      const s = suivi.get(e.epingle);
      if (s?.auCorps) C.useesAuCorps++;
      if (s === undefined || !s.geo) useesGeo++;  // (retirée par la règle à l'étape même où son compteur arrive au bout)
      suivi.delete(e.epingle);
    }
    if (M.tic % 10 !== 0) return;
    const org = M.organismes[1], vues = new Set();
    let coincee = false, auCorps = false;
    for (const p of org.etat.intentions) {
      if (p.type !== 1 && p.type !== 2 && p.type !== 4) continue;
      vues.add(p.n);
      const c = p.y * M.L + p.x, dist = champDe(M, c), g = M.gisement[c], tenues = p.type === 1 && g !== 0 ? tenuesDe(M, org, g) : 0;
      let dg = LOIN, dv = LOIN;
      for (let a = 0; a < org.n; a++) {
        const i = org.liste[a], x = i % M.L, y = (i - x) / M.L;
        if (dist[i] < dg) dg = dist[i];
        dv = Math.min(dv, Math.max(Math.abs(x - p.x), Math.abs(y - p.y)));
      }
      const s = suivi.get(p.n), ici = p.type === 1 && M.proprio[c] === org.id && tenues === 0;
      auCorps ||= ici;
      if (s === undefined) { suivi.set(p.n, { c, dg, dv, tenues, sg: 0, sv: 0, geo: false, vol: false, auCorps: ici, poussee: false }); epingles++; continue; }
      if (s.c !== c) { Object.assign(s, { c, dg: LOIN, dv: LOIN, tenues: 0 }); }  // (épingle déplacée : le record repart)
      s.sg = dg < s.dg || tenues > s.tenues ? 0 : s.sg + 10;
      s.sv = dv < s.dv ? 0 : s.sv + 10;
      s.dg = Math.min(s.dg, dg); s.dv = Math.min(s.dv, dv); s.tenues = Math.max(s.tenues, tenues);
      s.auCorps = ici;
      s.poussee = s.sg > 0 && (s.poussee || M.etatJ2.poussees.some(q => q.org === org.id && q.epingle === p.n && q.fin > M.tic - 1));
      if (s.sg >= USURE) { coincee = true; if (!s.geo) { s.geo = true; useesGeo++; C.retenues++; if (ici) C.retenuesAuCorps++; if (s.poussee) C.retenuesPoussee++; } }
      if (s.sv >= USURE && !s.vol) { s.vol = true; useesVol++; }
    }
    for (const n of suivi.keys()) if (!vues.has(n)) suivi.delete(n);
    if (coincee) sansProgres30 += 10;
    if (auCorps) C.auCorps += 10;
  };
  return { suivre, bilan: () => ({ tics, epingles, usees, useesGeo, useesVol, sansProgres30, ...(causes ? C : {}) }) };
}

/** Une partie de `nom` à l'écran sur les données `donnees` (`usure` : donneesDe) ; `suivre(monde, partie, evenements)` après chaque tic. */
export function jouerEcranS1(nom, { graine = 1, duree = null, donnees = 'lieu', usure = null, suivre }) {
  const source = donneesDe(nom, donnees, usure);
  if (nom in POLITIQUES_ECRAN_ACTE2) {
    return partieEcranActe2({ source, graine, decider: POLITIQUES_ECRAN_ACTE2[nom](), duree, suivre: (P, ev) => suivre(mondeDe(P), P, ev) });
  }
  return partieEcranJ2(nom, graine, { source, duree, suivre: P => suivre(mondeDe(P), P, evenements(P)) });
}

/** La ligne d'une partie (voir l'en-tête). */
export function mesurerUsure(nom, graine, { joueur = 'ecran', donnees = 'lieu', duree = null, usure = null, causes = false } = {}) {
  const rel = releveurUsure({ causes });
  let issue, ticGagne;
  if (joueur === 'scripte') {
    ({ issue, ticGagne } = jouerScripte(nom, { graine, source: donneesDe(nom, donnees, usure), duree: duree ?? 7200, suivre: (P, ev) => rel.suivre(P, ev) }));
  } else if (joueur === 'ecran') {
    ({ issue, ticGagne } = jouerEcranS1(nom, { graine, duree, donnees, usure, suivre: (M, P, ev) => rel.suivre(P, ev) }));
  } else throw new RangeError(`usure-s1 : joueur « ${joueur} » (ecran, scripte)`);
  return { lieu: nom, graine, joueur, donnees, usure: donneesDe(nom, donnees, usure).usure ?? null, ...rel.bilan(), issue: issue.etat, cause: issue.cause ?? null, ticGagne };
}

const CAUSES = ['auCorps', 'useesAuCorps', 'retenues', 'retenuesAuCorps', 'retenuesPoussee'];
/** Le résumé d'un lieu sur ses parties. */
export function resumer(nom, lignes) {
  const L = lignes.filter(l => l.lieu === nom), somme = cle => L.reduce((a, l) => a + l[cle], 0), tics = somme('tics');
  return { resume: true, lieu: nom, parties: L.length, gagnees: L.filter(l => l.ticGagne !== null).length, epingles: somme('epingles'), usees: somme('usees'),
    useesGeo: somme('useesGeo'), useesVol: somme('useesVol'), sansProgres30: somme('sansProgres30'), tics, part: tics > 0 ? somme('sansProgres30') / tics : 0,
    ...(L.length > 0 && 'auCorps' in L[0] ? Object.fromEntries(CAUSES.map(c => [c, somme(c)])) : {}) };
}

function options(args) {
  const o = { lieux: ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'], a: 1, b: 10, joueur: 'ecran', donnees: 'lieu', usure: null, duree: null, causes: false, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i], v = args[i + 1] ?? '';
    if (x === '--json') { o.json = true; continue; }
    if (x === '--causes') { o.causes = true; continue; }
    i++;
    if (x === '--lieux' && v.split(',').every(l => SCRIPTES.includes(l))) o.lieux = v.split(',');
    else if (x === '--graines' && /^\d+-\d+$/.test(v)) [o.a, o.b] = v.split('-').map(Number);
    else if (x === '--joueur' && (v === 'ecran' || v === 'scripte')) o.joueur = v;
    else if (x === '--donnees' && DONNEES.includes(v)) o.donnees = v;
    else if (x === '--usure' && /^[1-9]\d*$/.test(v)) o.usure = Number(v);
    else if (x === '--duree' && /^[1-9]\d*$/.test(v)) o.duree = Number(v);
    else return null;
  }
  return o.a >= 1 && o.b >= o.a ? o : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = options(process.argv.slice(2));
  if (o === null) {
    console.error('usage : usure-s1.mjs [--lieux a,b] [--graines a-b] [--joueur ecran|scripte] [--donnees avant|lieu|s1] [--usure n] [--duree n] [--causes] [--json]');
    process.exit(2);
  }
  const lignes = [];
  for (const nom of o.lieux) {
    for (let g = o.a; g <= o.b; g++) {
      const l = mesurerUsure(nom, g, o);
      lignes.push(l);
      console.log(o.json ? JSON.stringify(l) : `${nom} graine ${g} (${l.joueur}, données ${l.donnees}) : ${l.epingles} épingles, ${l.usees} usées (sans progrès 300 tics : ${l.useesGeo} par le chemin, ${l.useesVol} à vol d'oiseau) ; ${l.sansProgres30} tics sur ${l.tics} ; ${l.issue}`);
    }
    const r = resumer(nom, lignes);
    console.log(o.json ? JSON.stringify(r) : `résumé ${nom} : ${r.usees} usées sur ${r.epingles} épingles (${r.useesGeo} par le chemin, ${r.useesVol} à vol d'oiseau) ; ${(100 * r.part).toFixed(1)} % du temps avec une épingle sans progrès depuis 30 s ; ${r.gagnees} gagnées sur ${r.parties}${o.causes ? ` ; au corps sans rien tenir : ${r.useesAuCorps} des usées, ${r.auCorps} tics sur ${r.tics} ; ${r.retenues} posées après 300 tics sans progrès, dont ${r.retenuesAuCorps} au corps et ${r.retenuesPoussee} retenues par une Poussée` : ''}`);
  }
}
