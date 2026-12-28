// PLASMODE v2 — décision 236 (d) du cahier du J3 (§ 0.118) : ce que l'écran propose, un doigt l'obtient. Le joueur simulé écrit sa commande, avec sa cible et ses cases ; une main, elle, touche et
// trace. À des instants de vraies parties, chaque geste que l'écran propose est donc joué deux fois : la commande du programme, et celle que le contrôle de la page (src/interface/controle.js)
// envoie quand un doigt fait ce geste sur la carte entière, aux trois tailles de page, à `ecart` px près. Une seule partie, celle du programme : le doigt ne joue que sur une trame, sans rien changer.
//   coupe   : le trait proposé (coupe-proposee.js), Lame armée, tracé dans les deux sens, puis [Confirmer] ; la même commande, à la case près ;
//   parade  : un toucher sur les ciseaux de la coupe annoncée (parer.js) ; la même commande, à la case près ;
//   paradeTrait : le trait de cette parade, à la Lame, dans les deux sens ; pareil : la même rivale, et la cellule des ciseaux sous la Lame ;
//   relier  : [Relier] armé, le bout d'un bras touché, puis l'autre (brasARelier) ; les mêmes deux cases, ou les deux cases que la page a visées à leur place, acceptées par la règle ;
//   coeur   : [Cœur] armé, l'endroit marqué touché (conseilCoeur) ; la même case ;
//   poussee, lever : la tête d'une épingle touchée, là où sa goutte est dessinée, puis [Poussée ici] et [Confirmer], ou [Lever] ; la même épingle.
//
//   node tools/sondes/doigt-236.mjs [--plans assaut,trancher] [--lieu contact] [--graines 501-520] [--ecarts 0,8] [--fin 6000] [--pas 50]     une ligne JSON par partie
//   node tools/sondes/doigt-236.mjs --resumer f.jsonl [g.jsonl …]     par geste, par taille et par écart : pareils sur joués, et à combien de cases tombent les autres
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerCamera, redimensionner, versEcran } from '../../src/interface/camera.js';
import { creerControle } from '../../src/interface/controle.js';
import { traitQuiAffame } from '../../src/interface/coupe-proposee.js';
import { brasARelier, conseilCoeur } from '../../src/interface/propositions.js';
import { surLaLame, traitALaPortee } from '../../src/interface/offre.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { TETE_EPINGLE } from '../../src/interface/selection.js';
import { EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, VIDE } from '../../src/interface/lecteur-trame.js';

export const TAILLES = Object.freeze([[1400, 966], [823, 707], [390, 844]]);
const retourne = c => ({ ...c, x0: c.x1, y0: c.y1, x1: c.x0, y1: c.y0 }), pareilles = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
/** Une main devant une trame : la carte entière à l'écran, le contrôle de la page, un doigt à `ecart` px près (sa direction change à chaque toucher, toujours la même suite, à partir de `depart`). `juger` : (T2b-27) la réponse de la règle à une commande, comme la page la donne au contrôle. */
export function main(vue, lieu, [l, h], ecart = 0, depart = 0, juger = null) {
  const j2 = lieu !== 'eveil', camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2 }); redimensionner(camera, l, h);   // (T2b-26) à l'Éveil, le contrôle du J1, sans notions, comme la page
  const L = lireLieu(lieu), soumis = [], lances = []; let t = 1000, tour = depart;
  const ctl = creerControle({ camera, notions: j2 ? [...L.notions, ...(L.aides ?? [])] : null, actes: L.actes, seuilPoussee: L.seuilPoussee, appelDroit: L.appelDroit === 1, coeurFixe: L.coeurFixe === 1, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), ...(juger === null ? null : { juger }) });
  ctl.trame(vue);
  const p = (phase, q) => { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 }); t += 30; ctl.image(t, 0.03); };
  const vise = (x, y, haut = 0) => { const q = versEcran(camera, x + 0.5, y + 0.5), a = 2.4 * ++tour; return { x: q.x + ecart * Math.cos(a), y: q.y - haut + ecart * Math.sin(a) }; };
  return {
    ctl, soumis, lances, camera,
    toucher(x, y, haut) { this.toucherEcran(vise(x, y, haut)); },
    toucherEcran(q) { this.dernier = q; p('bas', q); p('haut', q); t += 700; ctl.image(t, 0.7); },   // `dernier` : (T2b-27) où le doigt s'est posé
    vise, erreur() { const a = 2.4 * ++tour; return [ecart * Math.cos(a), ecart * Math.sin(a)]; },
    tracer(c) { const a = vise(c.x0, c.y0), b = vise(c.x1, c.y1); p('bas', a); for (let k = 1; k <= 6; k++) p('bouge', { x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 }); p('haut', b); },
    confirmer() { return ctl.etat().fantome !== null && ctl.bouton('confirmer') === true; },
  };
}
// ce que la page montre quand aucun ordre n'est parti : son refus, la loupe (deux choses sous le doigt : un second toucher choisit), la feuille d'autre chose
const ouSuisJe = e => e.refus?.raison ?? (e.loupe ? 'loupe' : e.question ? 'question' : e.feuille ? `feuille ${e.feuille.genre}` : e.message?.cle ?? null);
const GESTES = Object.freeze(['coupe', 'parade', 'relier', 'coeur', 'epingles']), NOTION = Object.freeze({ coupe: 'coupe', parade: 'coupe', relier: 'relier', coeur: 'deplacerCoeur' });
/** Ce que le doigt obtient de chaque geste proposé à cette trame : [{ geste, l, ecart, sens, pareil, voulue, faite }] ; `sauf` : les gestes à laisser. */
export function gestes(vue, lieu, { ecarts = [0], tailles = TAILLES, sauf = [] } = {}) {
  const l = [], L = lireLieu(lieu), notions = [...L.notions, ...(L.aides ?? [])], voulus = new Set(GESTES.filter(g => !sauf.includes(g) && (NOTION[g] === undefined || notions.includes(NOTION[g]))));
  for (const T of tailles) for (const ecart of ecarts) {
    const M = () => main(vue, lieu, T, ecart), noter = (geste, sens, voulue, m, pareil) => { const faite = m.soumis[0] ?? null; l.push({ geste, l: T[0], ecart, sens, pareil: faite !== null && pareil(faite), voulue, faite, refus: faite === null ? ouSuisJe(m.ctl.etat()) : null }); };
    if (voulus.has('coupe')) {
      const q = traitQuiAffame(vue, null, M().camera.echelle);
      if (q !== null) for (const [sens, c] of [[1, q.coupe], [-1, retourne(q.coupe)]]) { const m = M(); m.ctl.proposer(q.coupe); m.ctl.bouton('lame'); m.tracer(c); m.confirmer(); noter('coupe', sens, q.coupe, m, f => pareilles(f, q.coupe)); }
    }
    if (voulus.has('parade')) {
      const a = coupeAnnoncee(vue), p = a === null ? null : parade(vue, a.org, a.x, a.y);
      if (p !== null && p.raison === 0) {
        const m = M(); m.toucher(a.x, a.y); noter('parade', 0, p.commande, m, f => pareilles(f, p.commande));
        for (const [sens, c] of [[1, p.commande], [-1, retourne(p.commande)]]) { const n = M(); n.ctl.bouton('lame'); n.tracer(c); n.confirmer(); noter('paradeTrait', sens, p.commande, n, f => { const court = f.type === 'couper' && f.cible === c.cible ? traitALaPortee(vue, f) : null; return court !== null && surLaLame(court, a.x, a.y); }); }
      }
    }
    if (voulus.has('relier')) {
      const b = brasARelier(vue);
      if (b !== null) for (const [sens, x, y] of [[1, b.a, b.b], [-1, b.b, b.a]]) { const m = M(), voulue = { type: 'appeler', ordre: 'relier', x: b.a[0], y: b.a[1], x2: b.b[0], y2: b.b[1] }; m.ctl.bouton('ordre', 'relier'); m.toucher(...x); m.toucher(...y); m.confirmer(); noter('relier', sens, voulue, m, f => f.ordre === 'relier' && ((f.x === x[0] && f.y === x[1] && f.x2 === y[0] && f.y2 === y[1]) || pareilles(f, voulue))); }
    }
    if (voulus.has('coeur')) {
      const c = conseilCoeur(vue);
      if (c !== null) { const m = M(), voulue = { type: 'deplacerCoeur', coeur: c.coeur, x: c.x, y: c.y }; m.ctl.bouton('ordre', 'coeur'); m.toucher(c.x, c.y); m.confirmer(); noter('coeur', 0, voulue, m, f => f.type === 'deplacerCoeur' && f.x === c.x && f.y === c.y); }
    }
    if (voulus.has('epingles')) for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, numero = vue.epingles[b + EP_NUMERO]; if (numero === VIDE) continue; const x = vue.epingles[b + EP_X], y = vue.epingles[b + EP_Y];
      const m = M(); m.toucher(x, y, TETE_EPINGLE); m.ctl.bouton('lever'); noter('lever', 0, { type: 'rappeler', epingle: numero }, m, f => f.type === 'rappeler' && f.epingle === numero);
      const n = M(); n.toucher(x, y, TETE_EPINGLE); if (n.ctl.bouton('poussee') !== false) n.confirmer(); const refus = n.soumis.length === 0 && n.ctl.etat().feuille?.numero === numero; if (!refus) noter('poussee', 0, { type: 'pousser', epingle: numero }, n, f => f.type === 'pousser' && f.epingle === numero);   // (une Poussée que la règle refuse là n'est pas un écart du doigt)
    }
  }
  return l;
}

/** Une partie du joueur de plans-contact.mjs, ou de l'automate du lieu : les gestes de chaque trame proposée, une fois tous les `pas` tics au plus par geste ; `gestesVus` : ceux qu'on joue. */
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 50, ecarts = [0, 8], tailles = TAILLES, gestesVus = GESTES } = {}) {
  const compte = {}, ecartsVus = [], dernier = {};
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: v => {
    if (v.tic % 10 !== 5) return; const sauf = GESTES.filter(g => !gestesVus.includes(g) || v.tic - (dernier[g] ?? -Infinity) < (g === 'epingles' ? 10 * pas : pas)); if (sauf.length === GESTES.length) return;
    const vus = new Set(); for (const q of gestes(v, lieu, { ecarts, tailles, sauf })) {
      const c = compte[`${q.geste} ${q.l} ${q.ecart}`] ??= [0, 0]; c[1]++; if (q.pareil) c[0]++; else if (ecartsVus.length < 2000) ecartsVus.push({ tic: v.tic, ...q });
      vus.add(q.geste === 'lever' || q.geste === 'poussee' ? 'epingles' : q.geste === 'paradeTrait' ? 'parade' : q.geste);
    }
    for (const g of vus) dernier[g] = v.tic;
  } });
  return { lieu, plan, graine, compte, ecarts: ecartsVus };
}
/** De combien de cases ce que le doigt obtient s'écarte de ce que l'écran propose : 0, les mêmes ; 'rien (…)', aucun ordre n'est parti, et ce que la page montre à la place ; 'autre', un autre ordre, ou une autre épingle. */
export function ecartDe({ voulue: v, faite: f, refus }) {
  if (f === null) return `rien (${refus})`; if (f.type !== v.type || f.ordre !== v.ordre || f.cible !== v.cible || f.epingle !== v.epingle) return 'autre';
  const bouts = q => (q.x2 !== undefined ? [[q.x, q.y], [q.x2, q.y2]] : q.x0 !== undefined ? [[q.x0, q.y0], [q.x1, q.y1]] : [[q.x, q.y]]), a = bouts(v), b = bouts(f), loin = c => Math.max(...a.map((p, k) => Math.hypot(p[0] - c[k][0], p[1] - c[k][1])));
  return Math.round(Math.min(loin(b), loin([...b].reverse())));
}
export function resumer(l) { const r = {}; for (const p of l) for (const [k, [a, b]] of Object.entries(p.compte)) { const c = r[k] ??= [0, 0]; c[0] += a; c[1] += b; } return Object.fromEntries(Object.entries(r).sort()); }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; };
  if (A.includes('--resumer')) { const lignes = A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x))), r = resumer(lignes); { const e = {}; for (const p of lignes) for (const q of p.ecarts) { const k = `${q.geste} ${q.l} ${q.ecart}`, d = ecartDe(q); (e[k] ??= {})[d] = (e[k][d] ?? 0) + 1; }
    for (const [k, [a, b]] of Object.entries(r)) console.log(`${k} : ${a}/${b}${e[k] ? `, sinon ${Object.entries(e[k]).map(([d, n]) => `${n} ${Number.isNaN(+d) ? d : `à ${d} case${d > 1 ? 's' : ''}`}`).join(', ')}` : ''}`); } }
  else {
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '501').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, fin: +lire('fin', '6000'), pas: +lire('pas', '50'), ecarts: lire('ecarts', '0,8').split(',').map(Number) })));
  }
}
