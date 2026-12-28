// Sonde des décisions 215 (d) et 219 (f) du J3 (cahier, § 0.97 et § 0.101 ; critère 215-1) : ce que l'écran dit d'une coupe annoncée est-il vrai ? Un plan joue Premier contact, l'écran lit chaque
// trame (ressenti.js, parer.js, issues.js), et chaque phrase est relue dans le monde par un code qui n'est pas celui de l'écran :
//   le geste     « Touche les ciseaux : ta Lame la pare » : la partie est copiée, la Lame de ce toucher y est jouée, et l'annonce y tombe sans avoir coupé ; à la première trame qui le dit, deux secondes
//                après, et à la dernière ;
//   l'empêchement  « Aucun Appel libre » : le monde n'a pas de jeton libre ; « Trop loin », « Son cœur » : aucun des huit traits de quatre cellules à travers elle, joués sur une copie, ne la tranche ;
//   l'issue      « parée » : à cet instant, ta coupe, faite pendant l'annonce, a tué la cellule qui la portait, ou l'a coupée de son cœur (au pas de corps d'après) ; « perdue » : morte ou coupée sans elle, depuis
//                l'annonce ; « n'a pas coupé » : la règle l'a refusée à son échéance, la cellule vivante, et reliée ou grise dès l'annonce ; et jamais une cellule prise par une coupe d'Azur au tic où l'une d'elles se dit ;
//   la fin       toute coupe annoncée en a une à l'écran, une seule, dans la seconde qui suit son échéance ou sa chute : parée, tombée, « Rompu ici : une rivale t'a coupé », ou « Azur a coupé : tu perds N cellules. » ;
//                N est ce que la règle dit avoir ôté ; les deux dernières veulent une cellule prise, les deux premières aucune ; et aucune fin ne se dit sans coupe annoncée ;
//   la suivante  « Pas d'autre coupe » : elle t'a pris des cellules il y a moins de dix secondes (`suivantes`) ;
//   la suite     « Elle ne recommence pas ici avant 18 s » : après une annonce tombée avec sa cellule (une coupe que la règle refuse à son échéance n'est pas parée), aucune autre dont le milieu soit à deux cases du même endroit pendant 180 tics.
//   node tools/sondes/verite-215.mjs [--graines 1-10] [--plans trancher,assaut+pare,vivres…]   (+pare : le même joueur, qui touche les ciseaux deux secondes après chaque annonce)
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, COUPE = GENRES_INTENTION.coupeEtrangere, REACTION = 20, PRIS = 180, net = t => t.replaceAll('\u00a0', ' ');
const lieu = lireLieu('contact');
const FINS = { paree: /^Tu as paré Azur : /, tombee: /^(Pas de coupe : Azur|Azur n'a pas coupé : |Pas d'autre coupe)/, rompu: /^Rompu ici : .*une rivale t'a coupé/, prise: /^Azur a coupé : tu perds (\d+) cellules?\.$/ };
const finDe = t => Object.keys(FINS).find(k => FINS[k].test(t));
/** Relue ici : la cellule i d'Azur est-elle reliée à un de ses cœurs ? De case en case ; une diagonale est fermée si l'un de ses deux coins est de la pierre ou la cellule d'une autre. */
const ferme = (m, k) => m.mur[k] !== 0 || (m.proprio[k] !== 0 && m.proprio[k] !== AZUR);
function reliee(m, i) {
  if (m.proprio[i] !== AZUR) return false;
  const vu = new Set([i]), file = [i], coeurs = new Set(m.organismes[AZUR].etat.coeurs.map(h => h.cellule));
  for (const j of file) { if (coeurs.has(j)) return true; for (let d = 0; d < 8; d++) { const k = j + m.voisin[d]; if (vu.has(k) || m.proprio[k] !== AZUR || (d >= 4 && (ferme(m, j + m.pasX[d]) || ferme(m, j + m.pasY[d])))) continue; vu.add(k); file.push(k); } }
  return false;
}
const lire = m => m.organismes[AZUR]?.etatJ2.telegraphes.find(l => l.genre === COUPE && l.cible === JOUEUR) ?? null;
/** La commande jouée sur une copie de la partie : l'annonce tombe-t-elle avant de couper, et la cellule `i` est-elle tranchée ? */
function essayer(P, c, i) {
  const m0 = mondeDe(P), T = new ArrayBuffer(tailleEtat(P)); copierEtat(P, T);
  const Q = restaurerPartie(lieu, T, { queue: [{ tic: m0.tic, commande: { org: JOUEUR, ...c } }] }), m = mondeDe(Q); let coupee = false, tombee = false;
  for (let k = 0; k < 12 && !coupee && !tombee; k++) { avancerPartie(Q, 1); for (const e of evenements(Q)) { if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR) coupee = true; if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE) tombee = true; } }
  return { pare: tombee && !coupee, morte: m.proprio[i] !== AZUR };
}
/** Une partie : { annonces, dites (ce que l'écran a dit, combien), relues, faux ([tic, quoi]), issues, reprises }. */
export function mesurer(plan, graine) {
  const [nom, pare] = plan.split('+'), decider = joueurDePlan(nom), r = creerRessenti(), faux = [], dites = {}, issues = {}, fermes = [], fins = {}, coupes = [];
  let P0 = null, m = null, a = null, annonces = 0, relues = 0, suivantes = 0, reprises = 0, lame = -99, coupeAzur = -99, lue = null, derniere = null, refusee = -99;
  const dire = (t, quoi) => faux.push([t, quoi]), compter = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  const relireGeste = (P, vue, quand) => { const c = coupeAnnoncee(vue), q = c === null ? null : parade(vue, c.org, c.x, c.y); relues++; if (q === null || q.commande === null || !essayer(P, q.commande, c.y * m.L + c.x).pare) dire(vue.tic, `le geste ne pare pas (${quand})`); };
  const p = partieEcranJ2('contact', graine, { decider, suivre: P => {
    P0 = P; m = mondeDe(P); const t = m.tic - 1, clore = n => { const c = coupes.at(-1); if (c === undefined || (c.clos >= 0 && c.clos !== t)) dire(t, 'une coupe sans annonce'); else { c.clos = t; c.pris += n; } };
    for (const e of evenements(P)) {
      if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR) lame = t;
      if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR && e.cellules > 0) coupeAzur = t;   // arrêtée par ton cœur avant ta première cellule, elle n'a rien coupé
      if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR) clore(e.cellules);
      if (e.type === 'refus' && e.org === AZUR && e.commande === 'couper') refusee = t;
      if (e.type === 'telegraphe' && e.org === AZUR && e.genre === COUPE && e.cible === JOUEUR) {
        const l = lire(m); if (l === null) continue; annonces++; coupes.push({ ne: t, clos: -1, pris: 0, dites: [] }); const x = Math.round((l.x + l.x1) / 2), y = Math.round((l.y + l.y1) / 2);
        if (fermes.some(f => t < f.fin && Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= 2)) { reprises++; dire(t, 'elle recommence au même endroit'); }
        a = { i: m.organismes[AZUR].etatJ2.coupe.porteuse, x, y, grise: false, lue: -1, ne: t, quand: t + REACTION, faite: false }; a.grise = !reliee(m, a.i);
      }
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE) clore(0);
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE && a !== null && refusee !== t) fermes.push({ x: a.x, y: a.y, fin: t + PRIS });
    }
  }, voir: vue => {
    m = mondeDe(P0); const t = vue.tic; if (t !== m.tic - 1) return;
    const avant = r.modele.parees.length; r.trame(vue); const M = r.modele;
    for (const o of r.annonces()) { const d = net(o.texte), k = finDe(d); if (k === undefined) continue; const c = coupes.findLast(q => q.clos >= 0); if (c === undefined || t - c.clos > 10) dire(t, `${d} : sans coupe`); else c.dites.push([k, d]);
      // (T2b-14) « Pas d'autre coupe » : elle t'a pris des cellules il y a moins de dix secondes, et la cause est celle de l'issue ; sinon, la phrase d'avant
      if (k === 'tombee') { const e = M.parees.find(q => q.t0 === t), suite = /^Pas d'autre coupe/.test(d); relues++; if (suite) suivantes++; if (suite !== (t - coupeAzur < 100) || (e !== undefined && ['perdu', 'assez près'].some(w => d.includes(w) !== net(e.texte).includes(w)))) dire(t, `${d} : sa dernière coupe, ${t - coupeAzur} tics avant`); } }
    // l'issue, relue dans le monde au tic où elle se dit
    for (const o of M.parees) if (o.t0 === t && /coup/i.test(o.texte) && !/Ordre|Morsure/.test(o.texte)) {
      const d = net(o.texte), i = o.y * m.L + o.x, morte = m.proprio[i] !== AZUR, seule = !morte && !reliee(m, i); compter(issues, d); relues++;
      if (coupeAzur === t) dire(t, `${d} : elle a coupé`);
      const parLame = a !== null && lame >= a.ne && ((morte && lame === t) || (seule && t - lame <= 10));   // une coupe faite avant l'annonce ne l'a pas parée
      if (/^Tu as paré/.test(d) && !parLame) dire(t, `parée ? morte ${morte} seule ${seule} lame ${lame}`);
      if (/perdu/.test(d) && (!(morte || seule) || parLame || refusee === t)) dire(t, `perdue ? morte ${morte} seule ${seule} lame ${lame} refusée ${refusee === t}`);
      if (/n'a pas coupé|assez près/.test(d) && a !== null && i === a.i && (morte || (seule && !a.grise) || refusee !== t)) dire(t, `${d} : morte ${morte} seule ${seule} refusée ${refusee === t}`);
    }
    if (avant > 9) dire(t, 'trop de mots');
    const l = lire(m), dit = M.parades.length > 0 ? net(M.parades[0].texte) : '';
    if (l !== null && a !== null && lue !== a) { lue = a; derniere = null; }
    if (dit !== '' && l === null) dire(t, `${dit} : sans annonce`);
    if (dit !== '' && l !== null) {
      const i = M.parades[0].y * m.L + M.parades[0].x; if (dit !== derniere) { compter(dites, dit); derniere = dit; a.lue = -1; }
      const vrai = t === l.tEffet - 1 || a.lue < 0 || (t === l.tEffet - 60 + REACTION);
      if (vrai) {
        a.lue = t; const libres = m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length;
        if (/^Touche/.test(dit)) relireGeste(P0, vue, l.tEffet - t);
        else if (/^Aucun/.test(dit)) { relues++; if (libres !== 0) dire(t, `${dit} : ${libres} libres`); }
        else { relues++; const x = i % m.L, y = (i - x) / m.L; for (let k = 0; k < 8; k++) { const u = Math.cos(k * Math.PI / 8), w = Math.sin(k * Math.PI / 8); if (essayer(P0, { type: 'couper', cible: AZUR, x0: Math.round(x - 2 * u), y0: Math.round(y - 2 * w), x1: Math.round(x + 2 * u), y1: Math.round(y + 2 * w) }, i).morte) { dire(t, `${dit} : un trait la tranche`); break; } } }
      }
    }
    // une annonce qui se voit et se tranche a toujours son mot, sauf le geste après une parade
    if (l !== null && dit === '') { const c = coupeAnnoncee(vue); if (c !== null && parade(vue, c.org, c.x, c.y).raison !== 0) dire(t, 'un empêchement tu'); }
    if (pare === 'pare' && l !== null && a !== null && !a.faite && t >= a.quand) { a.faite = true; const c = coupeAnnoncee(vue), q = c === null ? null : parade(vue, c.org, c.x, c.y); compter(issues, q === null ? 'pas de ciseaux' : q.raison === 0 ? 'geste joué' : `geste empêché ${q.raison}`); if (q !== null && q.raison === 0) soumettreJoueur(P0, q.commande); }
  } });
  const fin = mondeDe(P0).tic - 1;
  for (const c of coupes) {
    if (c.clos < 0 || fin - c.clos <= 10) continue;   // la partie s'est arrêtée avant sa fin
    relues++; if (c.dites.length !== 1) { compter(fins, `${c.dites.length} fin`); dire(c.clos, `${c.dites.length} fin, ${c.pris} prises : ${c.dites.map(q => q[1]).join(' | ')}`); continue; }
    const [k, d] = c.dites[0]; compter(fins, k); if ((k === 'rompu' || k === 'prise') !== (c.pris > 0) || (k === 'prise' && +FINS.prise.exec(d)[1] !== c.pris)) dire(c.clos, `${d} : ${c.pris} prises`);
  }
  return { plan, graine, etat: p.issue.etat, annonces, relues, dites, issues, fins, suivantes, reprises, faux };
}
if (process.argv[1]?.endsWith('verite-215.mjs')) {
  const arg = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = arg('graines', '1').split('-').map(Number);
  for (const plan of arg('plans', 'trancher').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g)));
}
