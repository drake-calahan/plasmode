// PLASMODE v2 — la sonde du lot L2-5 du J3 (lot-l2-5.md, décision 118 b : 8 victoires sur 10 par gestes au Dédale, graines
// 6 et 9 perdues, alors que le Scripté gagne 10 sur 10 et que l'ombre ne montre aucun écart), versée au dépôt par les
// décisions 78 (f) et 86 (j). Pour une graine, deux parties jouées pas à pas, en même temps :
//   - les gestes : la politique écran du Dédale (creerPolitiqueEcran('dedale')) jouée par gestes à travers controle.js,
//     comme partieEcranActe2 de tools/verifier-ecran.mjs (même caméra 823 × 707, même contrôle, même automate parGestes,
//     même ordre : avancer d'un tic, puis chaque trame prise est lue par le contrôle puis par l'automate) ;
//   - le Scripté du Dédale (creerScripteLieu('dedale'), tools/automates/scriptes.mjs) sur la même graine.
// À chaque tic, l'empreinte des deux mondes (empreintePartie) est comparée : le premier tic où elles diffèrent est la
// première divergence d'état ; le premier rang où les journaux des commandes diffèrent dit la commande en cause. Puis les
// deux parties vont à leur issue (sans plus comparer).
// Options : `bruit` (px, 12 par défaut, celui de J3-100 ; 0 : gestes exacts), `bruitGraine` (la graine du bruit des gestes,
// celle de la partie par défaut, comme verifier-ecran), `exact` (types de commande dont la commande soumise par le contrôle
// est remplacée par celle que la politique a décidée : isole l'effet du bruit d'un type), `duree` (tics ; la fin du lieu +
// 60 par défaut), `comparer` (faux : aucune empreinte, l'issue seule).
//
// Usage : nice -n 19 node tools/sondes/divergence-l25.mjs [--graines a-b] [--bruit n] [--bruit-graine g] [--exact t1,t2]
//         [--duree t] [--sans-empreinte] [--json]
//   Une ligne par graine : { graine, bruit, bruitGraine, exact, premierTic, premierEcart, gestes, scripte, ms } (temps
//   sous charge). Code 0, 2 sur un argument mal formé.
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, choisirCarte, journal, evenements, empreintePartie } from '../../src/jeu/partie.js';
import { disposition } from '../../src/interface/hud.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../../src/interface/camera.js';
import { creerAutomateEcran } from '../../src/interface/automates/ecran.js';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { creerScripteLieu } from '../automates/scriptes.mjs';
import { lireLieuActe2 } from '../arene-acte2.mjs';

const cle = x => JSON.stringify(x ?? null);
// les types de commande que la politique du Dédale fait jouer par gestes (--exact n'en prend pas d'autre)
const TYPES_GESTES = Object.freeze(['appeler', 'remplacer', 'rappeler', 'regler', 'rendre', 'deplacerCoeur', 'couper']);

/** Les deux parties de la graine `graine` (voir l'en-tête) ; rend la ligne de la sonde. */
export function divergence(graine, { bruit = 12, bruitGraine = graine, exact = [], duree = null, comparer = true } = {}) {
  const t0 = Date.now(), source = lireLieuActe2('dedale');
  // les gestes (partieEcranActe2)
  const lieu = structuredClone(source), P = creerPartie(lieu, { graine }), lecteur = creerLecteur();
  const notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, 823, 707, disposition(823, 707, { j2: true }).marges); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  let decidees = [];
  const soumettre = c => {
    // la commande décidée du même type, dans l'ordre de la décision ; `exact` la soumet à la place de celle des gestes
    const k = decidees.findIndex(d => d.type === c.type), d = k >= 0 ? decidees.splice(k, 1)[0] : null;
    const s = d !== null && exact.includes(c.type) ? { ...d } : c;
    if (s.type === 'pioche') choisirCarte(P, { carte: s.carte }); else soumettreJoueur(P, s);
  };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  const pe = creerPolitiqueEcran('dedale');
  const automate = creerAutomateEcran({ controle, camera, graine: bruitGraine, bruit, notions, parGestes: true,
    decider: (o, s) => { const n = pe.decider(o, s); decidees = s.slice(0, n).map(c => ({ ...c })); return n; } });
  // le Scripté
  const Q = creerPartie(structuredClone(source), { graine }), A = creerScripteLieu('dedale');
  const fin = duree ?? (lieu.fin ?? 0) + 60;
  let premierTic = null, ticG = null, ticS = null;
  evenements(P);
  const enCours = X => etatPartie(X).etat === 'enCours' || etatPartie(X).pioche;
  for (let tic = 0; tic < fin; tic++) {
    const p = enCours(P), q = enCours(Q);
    if (!p && !q) break;
    if (p) {
      avancerPartie(P, 1);
      for (const ev of evenements(P)) if (ev.type === 'lieuGagne' && ticG === null) ticG = ev.tic;
      for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) { const vue = lecteur.lire(pris.buffer); controle.trame(vue); automate.trame(vue); rendreTrame(P, pris.buffer); }
    }
    if (q) {
      avancerPartie(Q, 1);
      for (const ev of evenements(Q)) if (ev.type === 'lieuGagne' && ticS === null) ticS = ev.tic;
      A.apres(Q);
    }
    if (comparer && premierTic === null && empreintePartie(P) !== empreintePartie(Q)) premierTic = etatPartie(P).tic;
  }
  const jP = journal(P), jQ = journal(Q);
  let premierEcart = null;
  for (let i = 0; i < Math.max(jP.length, jQ.length) && premierEcart === null; i++) {
    if (cle(jP[i]) !== cle(jQ[i])) premierEcart = { rang: i, gestes: jP[i] ?? null, scripte: jQ[i] ?? null };
  }
  const b = automate.bilan(), parType = {};
  for (const m of b.manques) parType[m.type] = (parType[m.type] ?? 0) + 1;
  return { graine, bruit, bruitGraine, exact, premierTic: comparer ? premierTic : undefined, premierEcart,
    gestes: { gagne: ticG !== null, ticGagne: ticG, issue: etatPartie(P).etat, commandes: jP.length, manques: b.manques.length, manquesParType: parType },
    scripte: { gagne: ticS !== null, ticGagne: ticS, issue: etatPartie(Q).etat, commandes: jQ.length }, ms: Date.now() - t0 };
}

function principal(args) {
  const o = { a: 1, b: 1, bruit: 12, bruitGraine: null, exact: [], duree: null, comparer: true, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i], v = args[i + 1] ?? '';
    if (x === '--json') o.json = true;
    else if (x === '--sans-empreinte') o.comparer = false;
    else if (x === '--graines' && /^\d+-\d+$/.test(v)) { [o.a, o.b] = v.split('-').map(Number); i++; }
    else if (x === '--bruit' && /^\d+$/.test(v)) { o.bruit = Number(v); i++; }
    else if (x === '--bruit-graine' && /^\d+$/.test(v)) { o.bruitGraine = Number(v); i++; }
    else if (x === '--exact' && /^[a-zA-Z]+(,[a-zA-Z]+)*$/.test(v)) { o.exact = v.split(','); i++; }
    else if (x === '--duree' && /^\d+$/.test(v)) { o.duree = Number(v); i++; }
    else return null;
  }
  if (o.a < 1 || o.b < o.a || (o.duree !== null && o.duree < 1) || !o.exact.every(x => TYPES_GESTES.includes(x))) return null;
  for (let g = o.a; g <= o.b; g++) {
    const l = divergence(g, { bruit: o.bruit, bruitGraine: o.bruitGraine ?? g, exact: o.exact, duree: o.duree, comparer: o.comparer });
    if (o.json) console.log(JSON.stringify(l));
    else console.log(`graine ${g} (bruit ${l.bruit} px, graine du bruit ${l.bruitGraine}${l.exact.length ? `, exactes : ${l.exact.join(', ')}` : ''}) : première divergence d'état au tic ${l.premierTic ?? 'aucune'} ; premier écart du journal ${l.premierEcart ? `au rang ${l.premierEcart.rang} : gestes ${cle(l.premierEcart.gestes)}, Scripté ${cle(l.premierEcart.scripte)}` : 'aucun'} ; gestes ${l.gestes.gagne ? `gagnée au tic ${l.gestes.ticGagne}` : l.gestes.issue}, ${l.gestes.manques} manquée(s) ; Scripté ${l.scripte.gagne ? `gagnée au tic ${l.scripte.ticGagne}` : l.scripte.issue} ; ${l.ms} ms (sous charge)`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const c = principal(process.argv.slice(2));
  if (c === null) { console.error('usage : node tools/sondes/divergence-l25.mjs [--graines a-b] [--bruit n] [--bruit-graine g] [--exact t1,t2] [--duree t] [--sans-empreinte] [--json]'); process.exitCode = 2; } else process.exitCode = c;
}
