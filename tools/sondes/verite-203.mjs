// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-1) : ce que l'écran dit d'une part détachée est-il vrai ? Un plan joue Premier contact, l'écran lit chaque trame
// (ressenti.js, seconds.js), et chaque marque, chaque compte et chaque fin est relu dans le monde, par un code qui n'est pas celui de l'écran :
//   le compte   la part existe là, sans cœur, avec son droit et un flocon ; le tic promis est sa coupure plus 180, ou, pour celle d'Azur, le dernier pas où tu l'as touchée plus 180 (décisions 210-3 et 215 b) ; son nombre de cellules, s'il est dit, est le sien ; « tranchée » :
//               une coupe du joueur chez Azur dans les dix tics d'avant ;
//   le contact  « Tu bloques son second cœur » (249 a ; avant, « Garde le contact : pas de second cœur ») : une cellule à toi la touche, ou la touchait il y a une seconde au plus (l'attente se lit d'un pas à l'autre), et aucun second cœur n'y naît tant que le mot est là ;
//   les fins    recousue : le corps qui porte la place a un cœur, et il n'y est pas né à l'instant ; second cœur : un cœur provisoire y bat ; perdue : moins de quinze cellules, ou plus de flocon ;
//   l'avance    chaque naissance que la règle fait : depuis combien de tics la marque de cette part (le même tic promis) était là, et depuis combien le joueur voyait la part ;
//   les cœurs   à chaque trame, tout cœur né d'une part d'Azur et vu du joueur a sa marque (la sienne, ou celle du champ 51), et n'est dit « second » que si le vrai cœur vit ;
//   la butée    le cœur montré par une coupe « arrêtée au cœur » en est un.
//   node tools/sondes/verite-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { joueurALame } from './recousues-203.mjs';
import { partsSansCoeur, partTouchee } from './second-203.mjs';

const JOUEUR = 1, AZUR = 2, DELAI = 180, DROIT = 15;

/** Le cœur de la cellule i a sa marque sur la carte : la sienne, ou l'anneau du cœur du champ 51. */
const montre = (v, M, org, i) => M.nes.some(h => h.org === org && h.y * v.W + h.x === i) || v.vivres[1] * v.W + v.vivres[0] === i;

/** Une partie : { plan, graine, marques, comptes (trames relues), faux ([tic, quoi]), fins, touches (trames où un mot dit le contact), naissances: [{ org, tic, avance, vue, tranchee }], mots, butees }. */
export function mesurerVerite(plan, graine) {
  const J = joueurALame(plan, graine), r = creerRessenti(), faux = [], suivies = new Map(), naissances = [], fins = {}, mots = {}, vues = new Map(), premiers = new Map(), touchees = new Map(), detachee = new Map(); let avant = null, P0 = null, m = null, coupes = [], comptes = 0, butees = 0, touches = 0, L = 0;
  const partDe = (org, i) => partsSansCoeur(m, org).find(q => q.cellules.includes(i));
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => {
    P0 = P; if (m === null) { m = mondeDe(P); const E = m.etapes.find(e => e.nom === 'contacts'), contacts = E.fonction; E.fonction = q => { if (q.tic % 10 === 1) avant = q.proprio.slice(); contacts(q); }; }
    m = mondeDe(P); L = m.L; const t = m.tic - 1;
    // depuis quand chaque cellule est coupée de son cœur : le calcul des corps qui l'a vu, pas l'attente que le contact recommence (décision 210-3)
    if (t % 10 === 9) for (let i = 0; i < m.N; i++) if (m.tDelie[i] < 0) detachee.delete(i); else if (!detachee.has(i)) detachee.set(i, m.tDelie[i]);
    for (const e of evenements(P)) {
      if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR) coupes.push(t);
      if (e.type === 'coeurProvisoire') { naissances.push({ org: e.org, tic: t, i: e.cellule }); for (const [p, s] of touchees) if (s.org === e.org && t - s.t <= 2 && s.cellules.includes(e.cellule)) faux.push([t, 'né malgré le contact', p.org, p.x, p.y, p.tic]); }
    }
  }, voir: v => {
    m = mondeDe(P0); J.voir(v, m); const t = v.tic; if (t !== m.tic - 1) return;
    r.trame(v); const M = r.modele, dire = (quoi, p) => faux.push([t, quoi, p.org, p.x, p.y, p.tic]);
    // les parts du monde, et depuis quand le joueur en voit une cellule
    if (t % 10 === 9) for (const org of [JOUEUR, AZUR]) if (m.organismes[org]) for (const q of partsSansCoeur(m, org)) { if (!q.droit) continue; const k = `${org}/${q.depuis}`; if (!vues.has(k) && (org === JOUEUR || q.cellules.some(i => v.proprio[i] === org))) vues.set(k, t); }
    for (const p of M.parts) {
      const i = p.y * L + p.x, o = m.organismes[p.org]; if (p.fin !== '') touchees.delete(p);
      if (p.fin === '') {
        let s = suivies.get(p); if (s === undefined) suivies.set(p, s = { depuis: premiers.get(`${p.org}/${p.tic}`) ?? t, fin: false }); if (!premiers.has(`${p.org}/${p.tic}`)) premiers.set(`${p.org}/${p.tic}`, t); comptes++;
        const q = partDe(p.org, i);
        if (q === undefined) { dire('aucune part ici', p); continue; }
        if (!q.droit) dire('sans droit', p); if (q.flocon === 0) dire('sans flocon', p); if (q.depuis + DELAI !== p.tic) dire(`tic ${q.depuis + DELAI}`, p);
        if (p.n > 0 && p.n !== q.cellules.length) dire(`${p.n} dites, ${q.cellules.length} vraies`, p);
        const de = Math.min(...q.cellules.map(i => detachee.get(i) ?? Infinity));
        if (!p.mien && p.coupee !== coupes.some(c => c <= de && c > de - 10) && !s.dit) { s.dit = true; dire(`tranchée ${p.coupee}, détachée au tic ${de}`, p); }
        if (p.mien && de < Infinity && de + DELAI !== p.tic) dire(`ta part, détachée au tic ${de}`, p);   // (215 b) la tienne garde son heure
        s.place = i; s.tic = p.tic; s.org = p.org; s.coupee = p.coupee;
        if (p.touche) { touches++; touchees.set(p, { org: p.org, cellules: q.cellules, t }); if (partTouchee(m, p.org, q.cellules) || (t % 10 === 1 && partTouchee(m, p.org, q.cellules, avant))) s.tt = t; else if (!(t - s.tt <= 10)) dire('personne ne la touche depuis une seconde', p); } else touchees.delete(p);
      } else if (!suivies.get(p)?.fin) {
        const s = suivies.get(p); if (s !== undefined) s.fin = true; const nom = `${p.mien ? 'mien' : p.coupee ? 'tranchee' : 'usee'}/${p.fin}${p.cause ? `/${p.cause}` : ''}`; fins[nom] = (fins[nom] ?? 0) + 1;
        const q = partDe(p.org, i), relie = m.proprio[i] === p.org && o.etat.coeurs.some(c => c.cellule >= 0 && m.corps[c.cellule] === m.corps[i]);
        // (un second cœur qui vient d'y naître, dans l'ombre, n'est pas une couture ; et l'inverse)
        const ne = naissances.some(n => n.org === p.org && t - n.tic <= 10 && m.corps[n.i] === m.corps[i]);
        if (p.fin === 'recousue' && (!relie || ne)) dire(ne ? 'recousue : né' : 'recousue ?', p); if (p.fin === 'ne' && !ne) dire('né ?', p);
        if (p.fin === 'perdue' && p.cause === 'petite' && !(m.proprio[i] !== p.org || (q !== undefined && q.cellules.length < DROIT))) dire(`petite ? ${q?.cellules.length}`, p);
        if (p.fin === 'perdue' && p.cause === 'flocon' && !(q !== undefined && q.flocon === 0)) dire('flocon ?', p);
      }
    }
    // (« second », « il ne nourrit que cette part » : tant que son vrai cœur vit ; après, la merci se compte sur lui)
    for (const h of M.nes) { const C = m.organismes[h.org].etat.coeurs; if (!C.some(c => c.provisoire === 1 && c.cellule === h.y * L + h.x)) dire('aucun second cœur ici', { ...h, tic: 0 }); else if (h.compte === C.some(c => c.provisoire !== 1 && c.cellule >= 0)) dire(`compte ${h.compte}`, { ...h, tic: 0 }); }
    if (m.organismes[AZUR]) {
      const C = m.organismes[AZUR].etat.coeurs, vrai = C.some(c => c.provisoire !== 1 && c.cellule >= 0);
      for (const c of C) if (c.provisoire === 1 && c.cellule >= 0 && v.revele[c.cellule] === 1 && !montre(v, M, AZUR, c.cellule)) dire('né, vu, sans marque', { org: AZUR, x: c.cellule % L, y: (c.cellule / L) | 0, tic: 0 });
      const mot = M.restes.find(o => /^Second cœur d.Azur$/.test((o.court ?? '').replaceAll('\u00a0', ' '))); if (!vrai && C.some(c => c.cellule >= 0 && v.revele[c.cellule] === 1) && mot) dire('dit second', { org: AZUR, x: mot.x, y: mot.y, tic: 0 });
    }
    for (const b of M.butes) if (b.t0 === t) { butees++; if (![JOUEUR, AZUR].some(o => m.organismes[o]?.etat.coeurs.some(c => c.cellule === b.y * L + b.x))) dire('aucun cœur ici', { ...b, org: 0, tic: 0 }); }
    for (const d of [...M.restes.filter(o => o.compte), ...M.coeurs.filter(o => o.second)]) { const k = d.texte.replaceAll('\u00a0', ' ').replace(/\d+/g, 'N'); mots[k] = (mots[k] ?? 0) + 1; }
    for (const n of naissances) if (n.avance === undefined) {
      const s = [...suivies.values()].filter(s => s.org === n.org && n.tic >= s.tic && n.tic - s.tic <= 10 && (s.place % L - n.i % L) ** 2 + (((s.place / L) | 0) - ((n.i / L) | 0)) ** 2 <= 144).sort((a, b) => b.depuis - a.depuis)[0];
      const depuis = [...vues].filter(([k]) => k.startsWith(`${n.org}/`) && Math.abs(+k.split('/')[1] + DELAI - n.tic) <= 10).map(x => x[1]);
      n.avance = s === undefined ? null : n.tic - s.depuis; n.vue = depuis.length > 0 ? n.tic - Math.min(...depuis) : null; n.tranchee = s?.coupee ?? null; n.nomme = [...M.restes, ...M.coeurs].some(o => /[Ss]econd cœur/.test(o.texte));
      n.montre = n.org === JOUEUR ? true : v.proprio[n.i] === n.org ? montre(v, M, n.org, n.i) : null;
    }
  } });
  return { plan, graine, issue: p.issue.etat, marques: suivies.size, comptes, faux: faux.slice(0, 20), nFaux: faux.length, fins, naissances: naissances.map(({ i, ...n }) => ({ ...n, x: i % L, y: (i / L) | 0 })), mots, butees, touches };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerVerite(plan, g)));
}
