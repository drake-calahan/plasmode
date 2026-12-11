// La sonde de Premier contact des essais E-D du J3 (cahier du J3, § 0.9, décision 64 h ; branche essais/detour-3,
// jamais fusionnée) : une partie du Scripté de Premier contact à une graine de lieu (celle d'une campagne :
// graineDuLieu(graine de campagne, 2), ou --campagne g pour la jouer avec l'état porté de sa campagne, Éveil et Le détour
// joués d'abord par leurs Scriptés), et ce qu'il faut pour dire où et pourquoi elle se perd. Tous les 300 tics : cellules
// du joueur et d'Azur, F2 tenu par le joueur, cellules d'Azur à 2 au plus du centre de F2, cellules d'Azur dans la brèche,
// distance (pas de 8 voisines) du corps du joueur à la brèche, plus grand compte de merci, drapeaux E et C de la brèche,
// jetons libres, épingles (x, y, type). Puis les commandes du Scripté par type (nombre, premier tic), les refus, les
// premiers événements utiles et l'empreinte finale.
//   node essais/outils/sonde-contact.mjs --graine g | --campagne g  [--duree t] [--fin t]
import { creerPartie, avancerPartie, evenements, etatPartie, mondeDe, empreintePartie } from '../../src/jeu/partie.js';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../../src/jeu/campagne.js';
import { creerScripteLieu, lireLieu, jouerScripte } from '../../tools/automates/scriptes.mjs';

const a = process.argv.slice(2), val = (k, v) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : v; };
const duree = Number(val('--duree', 7200)), campagne = val('--campagne', null);
let graine = Number(val('--graine', 1)), porte, avant = [];
if (campagne !== null) {
  const lieux = {}; for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
  const c = creerCampagne({ graine: Number(campagne), lieux });
  while (LIEUX_ACTE_I[c.rang] !== 'contact') {
    const nom = LIEUX_ACTE_I[c.rang], r = jouerScripte(nom, { graine: graineDuLieu(Number(campagne), c.rang), duree: 7200, porte: c.porte ?? undefined });
    avant.push({ lieu: nom, issue: r.issue });
    if (r.issue.etat !== 'gagne') break;
    finirLieu(c, r.P);
  }
  graine = graineDuLieu(Number(campagne), c.rang); porte = c.porte ?? undefined;
}
const source = lireLieu('contact');
if (val('--fin', null) !== null) source.fin = Number(val('--fin'));
const B = source.objectif.breche, F2 = source.gisements.find(g => g.numero === 2);
const P = creerPartie(source, { graine, porte }), A = creerScripteLieu('contact');
const releves = [], evs = {}, refus = {}, pas = Math.min(300, duree);
const UTILES = new Set(['gisementAtteint', 'floconTenu', 'contactNoue', 'coupe', 'entaille', 'delie', 'coeurAMerci', 'devore', 'epargne', 'coeurTue', 'lieuGagne', 'lieuPerdu', 'coeurAffame']);
function releve(m) {
  const o = m.organismes[1], az = m.organismes[2], L = m.L;
  let azF2 = 0, azBreche = 0, dB = Infinity;
  if (az) for (let k = 0; k < az.n; k++) {
    const i = az.liste[k], x = i % L, y = (i / L) | 0;
    if (Math.abs(x - F2.x) <= 2 && Math.abs(y - F2.y) <= 2) azF2++;
    if (x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1) azBreche++;
  }
  for (let k = 0; k < o.n; k++) {
    const i = o.liste[k], x = i % L, y = (i / L) | 0;
    const dx = x < B.x0 ? B.x0 - x : x > B.x1 ? x - B.x1 : 0, dy = y < B.y0 ? B.y0 - y : y > B.y1 ? y - B.y1 : 0;
    dB = Math.min(dB, Math.max(dx, dy));
  }
  let merci = 0; for (const l of m.etatJ2.mercis) if (l.org === 2 && l.attaquant === 1 && l.compte > merci) merci = l.compte;
  const f2 = m.travail.lieuTenu ? m.travail.lieuTenu[F2.numero + 1] : 0;
  return {
    t: m.tic, n: o.n, azur: az ? az.n : 0, f2, azF2, azBreche, dBreche: dB === Infinity ? null : dB, merci, E: m.etatJ2.brecheE, C: m.etatJ2.brecheC,
    libres: o.etat.jetons.filter(j => j.etat === 0).length, epingles: o.etat.intentions.map(e => [e.x, e.y, e.type]),
  };
}
evenements(P); A.avant(P);
for (let t = 0; t < duree; t++) {
  if (avancerPartie(P, 1) === 0) break;
  const ev = evenements(P);
  for (const e of ev) {
    if (e.type === 'refus' && e.org === 1) refus[e.code] = (refus[e.code] ?? 0) + 1;
    if (!UTILES.has(e.type)) continue;
    const k = `${e.type}${e.org !== undefined ? ':' + e.org : ''}${e.attaquant !== undefined ? '<' + e.attaquant : ''}`;
    const q = (evs[k] ??= { n: 0, tics: [] }); q.n++; if (q.tics.length < 4) q.tics.push(e.tic);
  }
  A.apres(P, ev);
  if ((t + 1) % pas === 0) releves.push(releve(mondeDe(P)));
  if (etatPartie(P).etat !== 'enCours') break;
}
const commandes = {};
for (const d of A.decisions) for (const c of d.commandes) { const k = c.type + (c.typeAppel ? ':' + c.typeAppel : ''); const q = (commandes[k] ??= { n: 0, premier: d.tic }); q.n++; }
const e = etatPartie(P);
console.log(JSON.stringify({ campagne: campagne === null ? null : Number(campagne), avant, graine, fin: source.fin, issue: { etat: e.etat, cause: e.cause ?? null, tic: e.tic }, empreinte: empreintePartie(P), fini: releve(mondeDe(P)), commandes, refus, evenements: evs, releves }));
