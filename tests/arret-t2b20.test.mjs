// Lot T2b-20, point 4 (décision 254 b du cahier du J3) : un ordre donné à l'arrêt a la réponse qu'il aurait en marche, au toucher : refusé tout de suite s'il l'est, montré s'il est pris. Un joueur neuf, 27/12, le temps
// arrêté : son cœur confirmé ne laissait aucun signe ; un Appel trop loin posait son épingle, prenait un Appel, et tout était rendu quand le temps repartait.
// - la séance répond avant que l'ordre ne parte (`juger`) : la règle elle-même, jouée sur une copie de la partie, les ordres déjà donnés à cet arrêt compris ; rien de la partie ne change ;
// - refusé, il ne part pas : ni épingle, ni Appel pris, et la ligne dit pourquoi ; [Remplacer] garde l'épingle qu'il devait lever ;
// - pris, il se voit jusqu'à ce que le temps avance : le trajet du cœur reste tracé, et la ligne nomme l'ordre qui part.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b20.mjs (A).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSeance } from '../src/jeu/page.js';
import { avancerPartie, empreintePartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, versEcran } from '../src/interface/camera.js';
import { CO_X, CO_Y, COMMANDES, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, JE_LIBRES, JOUEUR, RAISONS, TJ_ETAT, creerLecteur } from '../src/interface/lecteur-trame.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { texteGeste, tousLesTextesDeGeste } from '../src/interface/textes/ressenti.js';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), donnees = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale'].map(n => [n, donnees(n)]));

/** Une vraie séance et son écran, le lieu `nom` joué `tics` tics : ce que la page branche, sans navigateur. `sansJuge` : l'écran d'avant, à qui la séance ne répond pas. */
function page(nom, { graine = 4501, tics = 60, sansJuge = false } = {}) {
  const S = creerSeance({ lieux: LIEUX, graine, lieu: nom }), P = S.partie(), L = donnees(nom), lecteur = creerLecteur(), soumis = [];
  const b = { S, P, L, soumis, vue: null }; let prise = null, t = 1000;
  const lire = () => { const q = prendreTrame(P); if (q === null) return; if (prise !== null) rendreTrame(P, prise.buffer); prise = q; b.vue = lecteur.lire(q.buffer); };
  avancerPartie(P, tics); lire();
  const camera = b.camera = creerCamera({ largeur: b.vue.W, hauteur: b.vue.H, j2: true }); redimensionner(camera, 1400, 966);
  const ctl = b.ctl = creerControle({ camera, notions: [...L.notions, ...(L.aides ?? [])], actes: L.actes, seuilPoussee: L.tresorMinJoueur, appelDroit: L.appelDroit === 1, coeurFixe: L.coeurFixe === 1, coeurCourt: L.coeurCourt === 1,
    soumettre: c => { soumis.push(c); S.soumettre(c); }, lancerFantome: c => { S.lancerFantome(c); lire(); }, annulerFantome: () => S.annulerFantome(), confirmerFantome: c => S.confirmerFantome(c), ...(sansJuge ? null : { juger: (c, sans) => S.juger(c, sans) }), retirer: c => S.retirer(c) });
  ctl.trame(b.vue);
  b.image = () => { t += 700; ctl.image(t, 0.7); if (S.pause() === 'fantome') { for (let k = 0; k < 400 && S.stats().fantome.statut !== 'pret'; k++) S.image({ intervalle: 40, rendu: 0 }); lire(); ctl.trame(b.vue); } return b; };
  b.jouer = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); lire(); ctl.trame(b.vue); } return b; };
  b.toucher = ([x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5), p = phase => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); p('bas'); t += 40; ctl.image(t, 0.04); p('haut'); return b.image(); };
  b.coeur = () => [b.vue.coeurs[CO_X], b.vue.coeurs[CO_Y]]; b.libres = () => b.vue.jetons[JE_LIBRES]; b.epingles = () => { let n = 0; for (let r = 0; r < EP_LIGNES; r++) if (b.vue.epingles[r * EP_LARGEUR + EP_NUMERO] > 0) n++; return n; };
  b.ligne = () => net(modeleHud({ vue: b.vue, etat: ctl.etat(), camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: [...L.notions, ...(L.aides ?? [])] }).refus?.texte ?? null);
  return b;
}
// un sol nu que la règle refuse à un Appel, trop loin de ton corps (`loin`), ou qu'elle prend ; cherché par la règle elle-même
function sol(b, loin) {
  const { W, H, proprio } = b.vue, [cx, cy] = b.coeur(), l = [];
  for (let y = 4; y < H - 4; y += 3) for (let x = 4; x < W - 4; x += 3) if (proprio[y * W + x] === 0) l.push([x, y, Math.hypot(x - cx, y - cy)]);
  l.sort((p, q) => (loin ? q[2] - p[2] : p[2] - q[2]));
  for (const [x, y, d] of l) { if (!loin && d < 14) continue; const r = b.S.juger({ type: 'appeler', x, y, typeAppel: 'etendue' }); if (loin ? r?.raison === RAISONS.horsDePortee : r === null) return [x, y]; }
  return assert.fail('aucun sol pour cet essai');
}

test('254 b 4 : la séance dit d\'avance la réponse de la règle, et c\'est celle du tic suivant ; la partie n\'en change pas d\'un octet', () => {
  const b = page('dedale'), { W, H } = b.vue, [cx, cy] = b.coeur(); let refus = 0, pris = 0;
  for (let k = 0; k < 20; k++) {   // en spirale autour de ton cœur, jusqu'au bord du lieu
    const x = Math.max(0, Math.min(W - 1, Math.round(cx + 4 * k * Math.cos(2.4 * k)))), y = Math.max(0, Math.min(H - 1, Math.round(cy + 4 * k * Math.sin(2.4 * k)))), c = { type: 'appeler', x, y, typeAppel: 'etendue' }, e = empreintePartie(b.P), r = b.S.juger(c); assert.equal(empreintePartie(b.P), e, 'juger ne joue rien');
    const J = page('dedale'); J.S.soumettre(c); const n = mondeDe(J.P).evenements.length; avancerPartie(J.P, 1); const f = mondeDe(J.P).evenements.slice(n).find(q => q.type === 'refus' && q.org === JOUEUR) ?? null;
    assert.equal(r?.raison ?? 0, f?.code ?? 0, `${x}, ${y}`); if (r === null) pris++; else refus++;
  }
  assert.ok(refus >= 3 && pris >= 3, `${refus} refusés, ${pris} pris`);
});

test('254 b 4 : elle compte les ordres déjà donnés à cet arrêt : l\'Appel de trop n\'est pas pris', () => {
  const b = page('dedale'), libres = b.libres(), [x, y] = sol(b, false); assert.ok(libres >= 1);
  for (let k = 0; k < libres; k++) { const c = { type: 'appeler', x: x + (k % 2), y: y + (k >> 1), typeAppel: 'etendue' }; assert.equal(b.S.juger(c), null, `Appel ${k + 1}`); b.S.soumettre(c); }
  assert.equal(b.S.juger({ type: 'appeler', x: x - 1, y, typeAppel: 'etendue' })?.raison, RAISONS.aucunJeton);
});

test('254 b 4 : un ordre d\'avant, que la règle refusera, n\'est pas le refus du tien', () => {
  const b = page('dedale'), bon = sol(b, false), loin = sol(b, true); b.S.soumettre({ type: 'appeler', x: loin[0], y: loin[1], typeAppel: 'etendue' });
  assert.equal(b.S.juger({ type: 'appeler', x: bon[0], y: bon[1], typeAppel: 'etendue' }), null, 'le sien est bon'); assert.equal(b.S.juger({ type: 'appeler', x: loin[0], y: loin[1], typeAppel: 'etendue' })?.raison, RAISONS.horsDePortee);
});

test('254 b 4 : plus un Appel libre : à un endroit que la règle refuse, son refus, et pas « Remplacer quelle épingle ? » ; à un endroit qu\'elle prend, la question', () => {
  for (const loin of [true, false]) {
    const b = page('contact'), c = sol(b, loin), libres = b.libres(), [x, y] = sol(b, false); for (let k = 0; k < libres; k++) b.S.soumettre({ type: 'appeler', x: x + (k % 2), y: y + (k >> 1), typeAppel: 'etendue' }); b.jouer(3); assert.equal(b.libres(), 0);
    b.toucher(loin ? c : [x + 3, y + 3]); const e = b.ctl.etat(); assert.deepEqual(b.soumis, []); assert.deepEqual([e.question === null, e.refus?.raison ?? null], loin ? [true, RAISONS.horsDePortee] : [false, null], loin ? 'loin' : 'près');
  }
});

for (const nom of ['dedale', 'contact']) test(`254 b 4 (${nom}) : à l'arrêt, un Appel trop loin se refuse au toucher, comme en marche : rien ne part, aucune épingle ne se dessine, aucun Appel n'est pris`, () => {
  const mots = [];
  for (const arret of [true, false]) {
    const b = page(nom), c = sol(b, true), libres = b.libres(); if (arret) b.ctl.bouton('pause'); assert.equal(b.ctl.etat().pause, arret);
    b.toucher(c); const e = b.ctl.etat(); assert.deepEqual(b.soumis, []); assert.deepEqual(e.attendus, []); assert.equal(e.refus?.raison, RAISONS.horsDePortee); assert.equal(e.refus.commande, COMMANDES.appeler); mots.push(b.ligne());
    if (arret) b.ctl.bouton('pause'); b.jouer(3); assert.equal(b.libres(), libres); assert.equal(b.epingles(), 0);
  }
  assert.equal(mots[0], 'Trop loin : pose d\'abord un Appel plus près.'); assert.equal(mots[1], mots[0], 'la même réponse');
  // l'écran d'avant, à qui la séance ne répond pas : l'épingle se posait
  const v = page(nom, { sansJuge: true }), c = sol(v, true); v.ctl.bouton('pause'); v.toucher(c); assert.equal(v.ctl.etat().attendus.length, 1);
});

test('254 b 4 : pris, l\'Appel se montre comme avant ; à la reprise il est posé', () => {
  const b = page('dedale'), c = sol(b, false); b.ctl.bouton('pause'); b.toucher(c); assert.equal(b.soumis.length, 1); assert.deepEqual(b.ctl.etat().attendus.map(a => [a.genre, a.x, a.y]), [['appel', ...c]]); assert.equal(b.ctl.etat().refus, null);
  b.ctl.bouton('pause'); b.jouer(2); assert.equal(b.epingles(), 1); assert.deepEqual(b.ctl.etat().attendus, []);
});

test('254 b 4 : [Remplacer] vers un endroit refusé garde l\'épingle, et le dit', () => {
  const b = page('dedale'), a = sol(b, false); b.toucher(a); b.jouer(2); assert.equal(b.epingles(), 1); const c = sol(b, true); b.soumis.length = 0; b.ctl.bouton('pause');
  b.toucher(a); assert.equal(b.ctl.etat().feuille?.genre, 'epingle'); assert.ok(b.ctl.bouton('remplacerEpingle')); b.toucher(c); assert.deepEqual(b.soumis, []); assert.equal(b.ctl.etat().refus?.raison, RAISONS.horsDePortee);
  b.ctl.bouton('pause'); b.jouer(3); assert.equal(b.epingles(), 1, 'elle est toujours là');
});

// (réunion avec T2b-2, décision 260 a : une épingle n'a qu'un ordre par tic, le dernier) le second se juge comme si le premier n'était pas parti ; refusé, il ne l'efface pas
test('254 b 4 : à l\'arrêt, la même épingle remplacée une seconde fois : l\'ordre est pris et remplace le premier ; remplacée une troisième vers un endroit refusé, elle garde le second', () => {
  const b = page('dedale'), a = sol(b, false); b.toucher(a); b.jouer(2); assert.equal(b.epingles(), 1); b.soumis.length = 0; b.ctl.bouton('pause');
  const vers = c => { b.toucher(a); assert.equal(b.ctl.etat().feuille?.genre, 'epingle'); assert.ok(b.ctl.bouton('remplacerEpingle')); b.toucher(c); return b.ctl.etat().attendus.map(q => [q.x, q.y]); };
  const un = [a[0] + 6, a[1] + 6], deux = [a[0] - 6, a[1] + 6]; assert.deepEqual(vers(un), [un]); assert.deepEqual(vers(deux), [deux], 'le dernier ordre seul'); assert.equal(b.ctl.etat().refus, null);
  assert.deepEqual(vers(sol(b, true)), [deux], 'refusé, il ne touche pas au second'); assert.equal(b.ctl.etat().refus?.raison, RAISONS.horsDePortee); assert.equal(mondeDe(b.P).attente.length, 1);
  b.ctl.bouton('pause'); b.jouer(65); assert.equal(b.epingles(), 1, 'posée après son verrou de 60 tics'); let ou = null; for (let r = 0; r < EP_LIGNES; r++) if (b.vue.epingles[r * EP_LARGEUR + EP_NUMERO] > 0) ou = [b.vue.epingles[r * EP_LARGEUR + EP_X], b.vue.epingles[r * EP_LARGEUR + EP_Y]]; assert.deepEqual(ou, deux);
});

const tracer = b => ordresDans({}, b.vue, b.ctl.etat(), b.camera, t => 7 * String(t).length);
test('254 b 4 : le cœur confirmé à l\'arrêt garde son trajet tracé et « Ton cœur ira ici », et la ligne dit qu\'il part dès que le temps avance ; le temps repart, l\'ordre se voit comme avant', () => {
  const b = page('dedale'); b.ctl.bouton('pause'); const [x, y] = b.coeur(); b.toucher([x, y]); assert.equal(b.ctl.etat().feuille?.genre, 'coeur'); assert.ok(b.ctl.bouton('deplacerCoeur')); const but = sol(b, false); b.toucher(but);
  assert.equal(b.ctl.etat().fantome?.type, 'deplacerCoeur'); const avant = tracer(b).chemins.filter(c => /^coeur/.test(c.genre)).map(c => [c.genre, c.n]); assert.ok(avant.length > 0, 'l\'aperçu trace');
  assert.ok(b.ctl.bouton('confirmer')); assert.equal(b.soumis.at(-1).type, 'deplacerCoeur'); const o = tracer(b); assert.deepEqual(o.chemins.filter(c => /^coeur/.test(c.genre)).map(c => [c.genre, c.n]), avant, 'le même trajet, confirmé');
  assert.ok(o.demande !== null, 'où il va'); assert.equal(b.ligne(), 'Ton cœur part dès que le temps avance.');
  // un autre aperçu, refermé, n'efface pas l'ordre donné
  b.toucher([x, y]); b.ctl.bouton('deplacerCoeur'); b.toucher(sol(b, false).map(v => v + 1)); if (b.ctl.etat().fantome) { b.ctl.bouton('annulerDevis'); b.ctl.bouton('fermer'); } assert.deepEqual(tracer(b).chemins.filter(c => /^coeur/.test(c.genre)).map(c => [c.genre, c.n]), avant, 'toujours là');
  b.ctl.bouton('pause'); b.jouer(1); assert.equal(b.ctl.etat().envoye ?? null, null); assert.equal(b.ligne(), '', 'la trame le montre : la ligne se tait');
});

test('254 b 4 : chaque acte confirmé à l\'arrêt a sa ligne, sans un mot qu\'une feuille n\'explique pas ; en marche, aucune', () => {
  const LIGNES = { deplacerCoeur: 'Ton cœur part dès que le temps avance.', pousser: 'Ta Poussée part dès que le temps avance.', couper: 'Ta Lame coupe dès que le temps avance.', mordre: 'Ta Morsure part dès que le temps avance.', rendre: 'Ton bras se rétracte dès que le temps avance.', vouer: 'Ordre pris : il part dès que le temps avance.' };
  for (const [type, l] of Object.entries(LIGNES)) { const t = net(texteGeste({ cle: 'acteDu', type })); assert.equal(t, l); const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); if (type !== 'vouer') assert.ok(tousLesTextesDeGeste().map(net).includes(l), l); }
  const b = page('dedale'), [x, y] = b.coeur(); b.toucher([x, y]); b.ctl.bouton('deplacerCoeur'); b.toucher(sol(b, false)); assert.ok(b.ctl.bouton('confirmer')); assert.equal(b.ctl.etat().envoye ?? null, null); assert.equal(b.ligne(), '');
});

// (réunion avec T3-5, décision 261 f : toucher la case de son propre cœur efface son ordre) La ligne disait encore « Ton cœur part… » d'un cœur que l'on arrête
test('254 b 4 et 261 f : à l\'arrêt, un cœur que l\'on arrête : « Ton cœur s\'arrête dès que le temps avance. », et aucun trajet neuf ; le temps repart, il est arrêté et peut repartir ; sans ordre à effacer, la ligne se tait', () => {
  const b = page('dedale'), but = sol(b, false), vers = c => { b.ctl.bouton('ordre', 'coeur'); b.toucher(c); assert.equal(b.ctl.etat().fantome?.type, 'deplacerCoeur'); assert.ok(b.ctl.bouton('confirmer')); };
  vers(b.coeur()); assert.equal(b.ligne(), ''); b.ctl.bouton('pause'); vers(b.coeur()); assert.equal(b.ligne(), '', 'il y est déjà : rien ne part'); b.ctl.bouton('pause');
  vers(but); b.jouer(2); assert.ok(b.vue.trajets[TJ_ETAT] !== 0, 'son ordre court'); b.ctl.bouton('pause'); vers(b.coeur());
  const dit = 'Ton cœur s\'arrête dès que le temps avance.'; assert.equal(b.ligne(), dit); assert.deepEqual(relever(dit), []); assert.ok(tousLesTextesDeGeste().map(net).includes(dit)); assert.equal(b.ctl.etat().envoye.trajet, null); assert.notEqual(b.ctl.etat().arrete, null);
  b.ctl.bouton('pause'); b.jouer(2); assert.equal(b.vue.trajets[TJ_ETAT], 0, 'arrêté'); assert.equal(b.ligne(), ''); assert.ok(b.ctl.bouton('repartir')); b.jouer(2); assert.ok(b.vue.trajets[TJ_ETAT] !== 0, 'reparti');
  // envoyé puis arrêté au même arrêt du temps : le second ordre efface le premier, et son trajet
  const c = page('dedale'), loin = sol(c, false); c.ctl.bouton('pause'); for (const q of [loin, c.coeur()]) { c.ctl.bouton('ordre', 'coeur'); c.toucher(q); assert.ok(c.ctl.bouton('confirmer')); } assert.equal(c.ligne(), dit); assert.equal(c.ctl.etat().envoye.trajet, null);
});

test('254 b 4 : la page demande sa réponse à la séance', () => assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /juger: \(c, sans\) => \(J2 \? seance\.juger\(c, sans\) : null\)/));
