// Une coupe annoncée a toujours une fin dite (décision 215 d, complétée sur le constat de la réunion de T2b-9 et de T2b-4) : parée ; tombée d'elle-même (« Pas de coupe », « n'a pas coupé ») ; elle te sépare
// d'un morceau (« Rompu ici : coupe d'une rivale ») ; ou elle t'a pris des cellules sans rien séparer de gros (« Azur a coupé : tu perds N cellules. »). Avant : la dernière ne disait rien, 7 fins sur 28 dans
// cinq parties ; la perte ne se lisait qu'au panneau Économie. La vérité se lit ici dans le monde, l'annonce et la coupe, par un code qui n'est pas celui de l'écran.
// Mutations : tools/sondes/mutations-t2b9.mjs, W1 à W11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { evenements, soumettreJoueur } from '../src/jeu/partie.js';
import { joueurDePlan } from '../tools/sondes/plans-contact.mjs';
import { coupeAnnoncee, parade } from '../src/interface/parer.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerCarnet, avecAnnonces } from '../src/interface/carnet.js';
import { IA_ORG, IA_GENRE, IA_CIBLE, IA_T_EFFET, IA_LIGNES, IA_LARGEUR, GENRES_INTENTION, CAUSES_RUPTURE, SO_NUMERO, SO_SOUCHE, SO_LARGEUR } from '../src/interface/lecteur-trame.js';
import { CORPS, lire } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ');
/** Les quatre fins ; aucune ne ressemble à une autre. (T2b-14 : la fin d'une coupe tombée d'elle-même, moins de dix secondes après une vraie, dit « Pas d'autre coupe ». Forme d'avant : « Pas de coupe » et « n'a pas coupé », seules) */
// (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur parée », « Rompu ici : coupe d'une rivale »
const FINS = { paree: /^Tu as paré Azur : elle n'a rien tranché\.$/, tombee: /^(Pas de coupe : Azur .*\.|Azur n'a pas coupé : elle n'a rien tranché\.|Pas d'autre coupe.*\.)$/, rompu: /^Rompu ici : .*une rivale t'a coupé/, prise: /^Azur a coupé : tu perds (\d+) cellules?\.$/ };
const finDe = texte => Object.keys(FINS).filter(k => FINS[k].test(texte));

/** Une partie (`pare` : le joueur pare une annonce sur deux, deux secondes après elle) : ses coupes annoncées contre toi, `{ de, a, fins: [[tic, fin, texte]], pris }` (`pris` : ce que la règle dit que sa coupe t'a ôté) ; les fins dites hors de toute annonce. */
function partie(plan, graine, duree, pare = false) {
  const r = creerRessenti(), L = [], hors = []; let P = null, la = null;
  partieEcranJ2('contact', graine, { duree, decider: joueurDePlan(plan), suivre: p => { P = p; }, voir: v => {
    let fin = -1; for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) if (v.intentionsAutres[b + IA_ORG] === 2 && v.intentionsAutres[b + IA_GENRE] === GENRES_INTENTION.coupeEtrangere && Math.abs(v.intentionsAutres[b + IA_CIBLE]) === 1) fin = v.intentionsAutres[b + IA_T_EFFET];
    r.trame(v); const dites = r.annonces().map(a => [a, net(a.texte)]).filter(([, t]) => finDe(t).length > 0), pris = evenements(P).filter(e => e.type === 'coupe' && e.org === 1 && e.attaquant === 2).reduce((n, e) => n + e.cellules, 0);
    // la fin de l'une vient avant l'annonce de la suivante
    const d = la; if (d !== null && pris > 0) d.pris = pris;
    for (const [a, t] of dites) { assert.equal(a.presse, true, t); if (d === null || v.tic > d.a + 12) hors.push([v.tic, t]); else d.fins.push([v.tic, finDe(t).join(), t]); }
    if (fin >= 0 && (la === null || fin !== la.fin)) L.push(la = { de: v.tic, a: v.tic, fin, fins: [], pris: 0 }); else if (fin >= 0) la.a = v.tic;
    if (pare && fin >= 0 && L.length % 2 === 1 && v.tic - la.de === 20) { const c = coupeAnnoncee(v), q = c === null ? null : parade(v, c.org, c.x, c.y); if (q !== null && q.raison === 0) soumettreJoueur(P, q.commande); }
  } });
  return { L: L.filter(q => q.a < duree - 15), hors };
}

test('215 (d) : sur cinq parties, chaque coupe annoncée a exactement une fin à l\'écran, la bonne, dans la seconde ; et aucune fin ne se dit sans annonce', () => {
  const n = { paree: 0, tombee: 0, rompu: 0, prise: 0 }; let sans = 0;
  // (T2b-20, décision 260 e : le sol à côté d'Azur ouvre la loupe, l'automate à l'écran vise mieux et ses parties changent) forme d'avant : la graine 1 de trancher, où Azur n'annonce plus qu'une coupe ; la 4 en a neuf
  for (const [plan, g, pare] of [['trancher', 4, false], ['trancher', 2, false], ['trancher', 3, true], ['assaut', 2, false], ['assaut', 3, true]]) {
    const { L, hors } = partie(plan, g, 3600, pare); assert.deepEqual(hors, [], `${plan}, ${g}`); assert.ok(L.length >= 3, `${plan}, ${g} : ${L.length}`);
    for (const q of L) {
      const ou = `${plan}, ${g}, tic ${q.de} : ${JSON.stringify(q)}`; if (q.fins.length === 0) { sans++; continue; } assert.equal(q.fins.length, 1, ou); const [t, k, texte] = q.fins[0];
      assert.ok(t - q.a <= 10, ou); assert.equal(k === 'rompu' || k === 'prise', q.pris > 0, ou); if (k === 'prise') assert.equal(+FINS.prise.exec(texte)[1], q.pris, ou); n[k]++;
    }
  }
  assert.equal(sans, 0, `${sans} annonces sans fin dite ; ${JSON.stringify(n)}`); for (const k in n) assert.ok(n[k] > 0, `${k} : ${JSON.stringify(n)}`);
});

const AZUR = 2, coupe = (n, qui = AZUR, partiel = 0) => ({ type: 'coupe', a1: 1, a2: n, a3: partiel + 2 * (qui === 1 ? 0 : qui) }), rupture = { type: 'rupture', a1: 1, a2: 52 * 104 + 58, a3: CAUSES_RUPTURE.coupeEtrangere };
const corps = CORPS.filter(([x, y]) => x !== 58 || y !== 52);
/** Ce que le ressenti dit au carnet après `evts`, la trame d'avant et celle d'après sans rien. */
const dire = (evts, o = {}) => { const r = creerRessenti(), l = []; for (const [tic, e] of [[359, []], [360, evts], [361, []]]) { r.trame(lire([], { corps, tic, evenements: e, ...o })); l.push(...r.annonces().filter(a => /coup/i.test(a.texte))); } return l; };
test('215 (d) : « Azur a coupé : tu perds N cellules. », le nombre de la règle, au singulier pour une ; elle passe devant comme « Rompu ici », qui la remplace ; ta propre coupe ne la dit pas', () => {
  const seule = n => { const l = dire([coupe(n)]); assert.equal(l.length, 1); assert.equal(l[0].presse, true); return net(l[0].texte); };
  assert.deepEqual([1, 2, 12].map(seule), ['Azur a coupé : tu perds 1 cellule.', 'Azur a coupé : tu perds 2 cellules.', 'Azur a coupé : tu perds 12 cellules.']);
  assert.deepEqual(dire([coupe(4, AZUR, 1)]).map(a => net(a.texte)), ['Azur a coupé : tu perds 4 cellules.'], 'arrêtée par ton cœur, elle a coupé quand même');
  assert.deepEqual(dire([coupe(3), rupture]).map(a => net(a.texte).slice(0, 36)), ['Rompu ici : une rivale t\'a coupé. Ce']);
  assert.deepEqual(dire([coupe(5, 1)]), [], 'ta Lame sur ton corps');
  // qui a coupé : la rivale que dit la trame, même quand une autre est là
  const deux = lire([], { corps, tic: 360, evenements: [coupe(2, 3, 1)] }); deux.souches.fill(-1); [[2, 2], [3, 3]].forEach(([n, code], k) => { deux.souches[k * SO_LARGEUR + SO_NUMERO] = n; deux.souches[k * SO_LARGEUR + SO_SOUCHE] = code; });
  const q = creerRessenti(); q.trame(deux); assert.deepEqual(q.annonces().filter(a => a.cle === 'coupee').map(a => net(a.texte)), ['Carmin a coupé : tu perds 2 cellules.']);
  // elle n'a trouvé aucune cellule à toi : la phrase d'avant, une fois, que la règle ait refusé la coupe ou non
  const RIEN = ['Azur n\'a pas coupé : elle n\'a rien tranché.'], tombee = { type: 'annonceTombee', a1: AZUR, a2: 52 * 104 + 67, a3: GENRES_INTENTION.coupeEtrangere };
  assert.deepEqual(dire([coupe(0)]).map(a => net(a.texte)), RIEN); assert.deepEqual(dire([coupe(0, AZUR, 1), tombee]).map(a => net(a.texte)), RIEN);
  // la part que tenait une cellule tombe après le coup : pas de seconde fin ; une partie recommencée redit la sienne
  const r = creerRessenti(), l = []; for (const [tic, e] of [[359, []], [360, [coupe(3)]], [365, [rupture]], [359, []], [360, [coupe(3)]]]) { r.trame(lire([], { corps, tic, evenements: e })); l.push(...r.annonces().filter(a => finDe(net(a.texte)).length > 0).map(a => finDe(net(a.texte))[0])); } assert.deepEqual(l, ['prise', 'prise']);
  // la page : sa ligne prend la place tout de suite
  const c = avecAnnonces(creerCarnet()); c.commencer?.(0); c.annoncer({ cle: 'usure', texte: 'Une épingle est usée.' }, 1); for (const a of dire([coupe(2)])) c.annoncer(a, 2); c.avancer(2); assert.equal(net(c.ligne().texte), 'Azur a coupé : tu perds 2 cellules.');
});
