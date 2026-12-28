// Lot T2b-16 (docs/v2/s1/lot-t2b-16.md, décisions 238 et 241) : ce que les mots des signes disent est-il vrai, et ont-ils leur place ? Dans de vraies parties, l'écran sans page.
//   nice -n 19 node tools/sondes/mots-t2b16.mjs <eveil|lampe|detour|contact:<plan>> <a-b> [1400x966,823x707,390x844]
// Une ligne par partie et par taille. `mots` : par sorte, les images où le mot est dû (`du`), celles où il est écrit (`dit`), et celles où il manque, trois mots déjà là, ceux de l'écran compris (`trois`), ou sans place (`place`).
// `ecrits` : les images à 0, 1, 2, 3, 4 et 5 mots ou plus ; `melee` : de même, celles où une flèche de combat est là ; `genres` : celles où chaque sorte de signe écrit le sien.
// (Réunion avec T2b-15) `mots` compte aussi ceux de tes bras, par état (`bras.finit`, `bras.usure`, `bras.bloque`, `bras.dabord`, `bras.sucre`), « Bras coupé » (`coupe`) et le mot du combat (`combat`) ; `parle` :
// « S'use contre Azur » se tait exprès, le mot du combat le dit à côté, et le bras n'est pas arrêté depuis dix secondes. Un bras n'est dû que si son épingle est à l'écran, hors des panneaux.
// `cede` : le mot d'un bras, déjà lu, a laissé sa place à un bras qui n'avait pas parlé ; il ne revient pas pour la même cause.
// `coeur` : les images où son cœur est en vue, celles où son losange est montré, et sur sa cellule. `epingle` : les images d'une épingle bleue, sur sa case ou à côté de la tienne.
// À la première taille seulement, car la règle ne dépend pas de la taille : `naissances`, chaque « dans N s » d'une part, jugé au tic où son cœur naît (écart au plus d'une seconde), et comment les parts
// finissent ; `mercis`, de même pour « À ta merci dans N s » ; `departs`, pour « Ton cœur part dans N s » ; `force`, à chaque trame où tes cellules touchent son cœur : la règle le compte pressé, et l'écran dit
// qu'il en faut plus, ou l'inverse. `seuls` : une image sans son mot, ce que la décision interdit ; elle doit rester à zéro.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import * as F from '../../src/interface/lecteur-trame.js';
import { coeurAzur, marcheDuCoeur } from '../../src/interface/vue-ecran.js';
import { TEXTES_MAX } from '../../src/interface/signes.js';
import { COMBAT_PARLE } from '../../src/interface/etat-bras.js';
import { versEcran } from '../../src/interface/camera.js';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';

const PAS = 5, POULS = 60, SECONDE = 10, net = t => t.replaceAll('\u00a0', ' '), dans = t => { const m = / dans (\d+) s$/.exec(net(t)); return m === null ? null : +m[1]; };
const prov = (vue, r) => (vue.coeurs[r * F.CO_LARGEUR + F.CO_REPU] & F.REPU_PROVISOIRE) !== 0;
/** Une épingle à toi est-elle à moins de six cases de (x, y) ? */
const visee = (vue, x, y) => { const P = vue.epingles; for (let r = 0; r < F.EP_LIGNES; r++) { const b = r * F.EP_LARGEUR; if (P[b + F.EP_NUMERO] !== F.VIDE && (P[b + F.EP_X] - x) ** 2 + (P[b + F.EP_Y] - y) ** 2 < 36) return true; } return false; };
export async function mesurerMots(joueur, graine, { tailles = TAILLES, duree = null } = {}) {
  const [lieu, plan = null] = joueur.split(':'), M = await chargerEcran204(), manque = new Map();
  const R = tailles.map(() => ({ images: 0, seuls: 0, ecrits: [0, 0, 0, 0, 0, 0], melee: [0, 0, 0, 0, 0, 0], genres: {}, mots: {}, coeur: { vu: 0, montre: 0, dessus: 0 }, epingle: { la: 0, cote: 0 } })), J = { naissances: { dits: 0, justes: 0, faux: 0, sansSuite: 0, fins: {} }, mercis: { dits: 0, justes: 0, faux: 0, rompus: 0, atteints: 0 }, departs: { dits: 0, justes: 0, faux: 0, finis: 0 }, force: { trames: 0, presse: 0, dit: 0, fauxDit: 0, fauxTu: 0 } };
  const parts = new Map(), places = new Map(); let merci = [], depart = [], derniere = null, compteAvant = 0, dernierTic = -1;
  const suivre = ({ k, vue, signes, scene, ressenti, camera }) => {
    const c = R[k], pose = signes.pose, tic = vue.tic; c.images++; derniere = vue; const n = signes.ecrits(); c.ecrits[Math.min(n, 5)]++; if (signes.front.fleches.some(q => q.vive)) c.melee[Math.min(n, 5)]++; for (const o of pose) if (o.texte !== null) c.genres[o.genre] = (c.genres[o.genre] ?? 0) + 1;
    const noter = (sorte, du, dit, parle = false, cede = false) => { if (!du) return; const s = c.mots[sorte] ??= { du: 0, dit: 0, trois: 0, place: 0, parle: 0, cede: 0 }; s.du++; if (dit) s.dit++; else if (parle) s.parle++; else if (cede) s.cede++; else if (n >= TEXTES_MAX) s.trois++; else s.place++; };
    const la = (genre, plus = () => true) => pose.some(o => o.genre === genre && o.texte !== null && plus(o));
    for (const q of ressenti.parts) if (q.fin === '') noter(q.mien ? 'part.toi' : 'part.azur', true, la('part', o => o.numero === q.numero));
    for (let r = 0; r < F.CO_LIGNES; r++) {
      const b = r * F.CO_LARGEUR; if (vue.coeurs[b + F.CO_X] < 0) continue; if (prov(vue, r)) { noter('second', true, la('secondCoeur')); continue; }
      const m = (vue.coeurs[b + F.CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r), cle = `${k}:${r}`; if (m === null || m === 0 || m < -1) { manque.delete(cle); continue; }
      if (!manque.has(cle)) manque.set(cle, tic); noter('sucre', tic - manque.get(cle) >= POULS, la('coeur'));
    }
    const vu = (x, y) => { const q = versEcran(camera, x + 0.5, y + 0.5); return q.x > 0 && q.y > 0 && q.x < camera.largeurEcran && q.y < camera.hauteurEcran; }, combat = pose.some(o => o.genre === 'perte');
    for (const q of ressenti.services) {
      if ((q.coupe ?? null) !== null && q.rompu === true) continue; const f = ressenti.causes.find(o => o.numero === q.numero) ?? null, etat = q.dans !== null && q.dans <= 100 ? 'finit' : q.type === F.TYPE_MORSURE ? null : f?.mot ?? null;
      noter(`bras.${etat}`, etat !== null && vu(q.x1, q.y1), la('bras', o => o.numero === q.numero), etat === 'usure' && combat && tic - f.depuis < COMBAT_PARLE, signes.aCede(q.numero));
    }
    const croix = [...ressenti.services.filter(q => (q.coupe ?? null) !== null && q.rompu === true).map(q => q.coupe), ...ressenti.ruptures.filter(q => q.coupe === true)]; noter('coupe', croix.some(q => vu(q.x, q.y)), la('brasCoupe'));
    noter('combat', signes.front.fleches.some(q => q.vive && q.mot), combat);
    const p = ressenti.pression; noter('merci', coeurAzur(vue) >= 0 && p.compte > 0 && (p.sens !== 0 || p.compte >= p.pas), la('coeurAzur'));
    if (scene.azur && scene.azur.perdu) noter('age', visee(vue, scene.azur.wx, scene.azur.wy), la('coeurPerdu'));
    if (coeurAzur(vue) >= 0) { const o = pose.find(q => q.genre === 'coeurAzur'); c.coeur.vu++; if (o !== undefined) { c.coeur.montre++; const x = o.x + (o.dx >= 0 ? -1 : 1) * (o.l / 2 - o.large); if (Math.hypot(x - o.ax, o.y - o.ay) < 1) c.coeur.dessus++; } }
    for (const o of pose) { if (o.texte === null && (o.genre === 'part' || o.genre === 'secondCoeur' || (o.genre === 'coeurAzur' && o.compte > 0))) c.seuls++; if (o.genre === 'ordreAzur') { c.epingle.la++; if (Math.abs(o.dx) > 1) c.epingle.cote++; } }
    if (k === 0) juger(vue, pose, ressenti);
  };
  const clore = (L, t, S) => { for (const [tic, s] of L) { S.dits++; if (Math.abs(tic + SECONDE * s - t) <= SECONDE) S.justes++; else S.faux++; } };
  function juger(vue, pose, ressenti) {
    const tic = vue.tic; if (tic === dernierTic) return; dernierTic = tic;
    for (const o of pose) if (o.genre === 'part' && o.texte !== null) { const s = dans(o.texte); if (s !== null) { let q = parts.get(o.numero); if (q === undefined) parts.set(o.numero, q = []); q.push([tic, s]); } }
    for (const q of ressenti.parts) if (q.touche && parts.has(q.numero)) { J.naissances.sansSuite += parts.get(q.numero).length; parts.set(q.numero, []); }   // tu la touches : son attente recommence
    for (const q of ressenti.parts) if (q.fin !== '' && parts.has(q.numero)) { const L = parts.get(q.numero); parts.delete(q.numero); J.naissances.fins[q.fin] = (J.naissances.fins[q.fin] ?? 0) + 1; if (q.fin === 'ne') clore(L, tic, J.naissances); else J.naissances.sansSuite += L.length; }
    // la tienne s'en va des parts le tic où son cœur naît : elle est jugée là, à sa place
    for (const [n, L] of parts) if (!ressenti.parts.some(q => q.numero === n)) { const q = places.get(n); let ne = false; for (let r = 0; r < F.CO_LIGNES; r++) { const b = r * F.CO_LARGEUR; if (vue.coeurs[b + F.CO_X] === q.x && vue.coeurs[b + F.CO_Y] === q.y && prov(vue, r)) ne = true; } parts.delete(n); if (ne) { J.naissances.fins.toi = (J.naissances.fins.toi ?? 0) + 1; clore(L, tic, J.naissances); } else J.naissances.sansSuite += L.length; }
    for (const q of ressenti.parts) places.set(q.numero, { x: q.x, y: q.y });
    const p = ressenti.pression, o = pose.find(q => q.genre === 'coeurAzur'), s = o === undefined || o.texte === null ? null : dans(o.texte);
    if (p.pas > 0 && p.compte >= p.pas && merci.length > 0) { clore(merci, tic, J.mercis); J.mercis.atteints++; merci = []; } else if ((p.compte < compteAvant || p.sens <= 0) && merci.length > 0) { J.mercis.rompus++; merci = []; }
    compteAvant = p.compte; if (s !== null) merci.push([tic, s]);
    const c = pose.find(q => q.genre === 'coeur'), d = c === undefined ? null : dans(c.texte), m = marcheDuCoeur(vue, 0);
    if (m === 0 && depart.length > 0) { clore(depart, tic, J.departs); depart = []; } else if (d === null && depart.length > 0) { J.departs.finis += depart.length; depart = []; } if (d !== null) depart.push([tic, d]);
    const P = vue.presse; if (P !== undefined && P[F.PR_CELLULES] > 0) { const f = J.force, assez = P[F.PR_FORCE] >= P[F.PR_TENUE] + 1, dit = /il en faut/.test(p.texte) && !p.chute; f.trames++; if (P[F.PR_PRESSE] === 1) f.presse++; if (dit) f.dit++; if (dit && (assez || P[F.PR_PRESSE] === 1)) f.fauxDit++; if (P[F.PR_PRESSE] === 1 && !assez) f.fauxTu++; }
  }
  const ecran = ecranSansPage(M, { lieu, tailles, signes: true, serre: PAS, suivre, rendre() {} });
  const p = partieEcranJ2(lieu, graine, { duree, ...(plan === null ? {} : { decider: joueurDePlan(plan) }), voir: ecran });
  return tailles.map((t, k) => ({ quoi: 'mots', joueur, graine, taille: t.join('x'), issue: p.issue.etat, tic: derniere === null ? 0 : derniere.tic, ...R[k], ...(k === 0 ? J : {}) }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , joueur = '', graines = '', T = ''] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/mots-t2b16.mjs <joueur> <a-b> [tailles]'); process.exit(2); }
  const tailles = T === '' ? TAILLES : T.split(',').map(t => t.split('x').map(Number));
  for (let g = +q[1]; g <= +q[2]; g++) for (const l of await mesurerMots(joueur, g, { tailles })) console.log(JSON.stringify(l));
}
