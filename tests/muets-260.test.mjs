// Décision 260 (a, 3) du cahier du J3, la passe des deux joueurs neufs sur T2b-2 (docs/v2/s1/lot-t2b-2.md, § 9), défaut 7 : à 390 px, un toucher près d'Azur, une feuille ouverte, la fermait sans un mot,
// et l'ordre semblait perdu. La règle : aucun toucher ne se perd sans un mot. L'essai balaie la carte tous les 14 px autour d'Azur, quoi qu'il y ait d'ouvert, et compte les silences : 0.
// (Relevé avant : 1 858 touchers muets sur 18 420, un sur dix, avec une feuille ouverte ou la Lame armée ; aucun au repos ni sous un ordre armé.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { doigt, RATES, GESTES_F, vueRatee, vueGeste } from './aides/viser-163.mjs';
import { banc, resume, ETATS, EPINGLE, CORPS_NU, MUR, NU, AZUR, TOUT } from './aides/ordres-s2c1.mjs';
import { MESSAGES_GESTE } from '../src/interface/textes/ressenti.js';
import { relever } from './aides/lexique.mjs';

const VUES = [...[0, 2, 4, 6].map(k => [`viser-163, ${k}`, vueRatee(RATES[k])]), ['sans Appel libre', vueRatee(RATES[0], { libres: 0 })], ...GESTES_F.slice(0, 3).map((e, k) => [`viser-192, ${k}`, vueGeste(e)])];
const sur = (p, a) => { p('bas', a); p('haut', a); };
const coeur = (ctl, p, d) => sur(p, d.ecran(d.vue.coeurs[0], d.vue.coeurs[1])), azur = (ctl, p, d) => sur(p, d.elle), epingle = (ctl, p, d) => sur(p, d.ecran(d.vue.epingles[1], d.vue.epingles[2]));
const ordre = nom => ctl => ctl.bouton('ordre', nom);
/** Ce qui est ouvert avant le toucher. */
const OUVERTS = {
  rien: null, 'ta feuille': coeur, 'sa feuille': azur, 'la feuille d\'une épingle': epingle, 'le Pouls': ctl => ctl.bouton('pouls'), 'le bilan': ctl => ctl.bouton('bilan'), 'la Lame': ctl => ctl.bouton('lame'),
  'l\'aperçu d\'une Morsure': (ctl, p, d) => { azur(ctl, p, d); ctl.bouton('morsure'); }, '[Remplacer]': (ctl, p, d) => { epingle(ctl, p, d); ctl.bouton('remplacerEpingle'); }, '[Déplacer le cœur]': (ctl, p, d) => { coeur(ctl, p, d); ctl.bouton('deplacerCoeur'); },
  Tenir: ordre('tenir'), 'D\'abord': ordre('dabord'), Route: ordre('route'), Relier: ordre('relier'), Coeur: ordre('coeur'),
};
/** Un toucher a-t-il eu une réponse ? Un ordre, un aperçu, un mot, un refus, une question, une loupe, une feuille qui s'ouvre, un jalon. */
const repondu = (r, avant) => { const e = r.etat; return r.soumis.length > 0 || r.lances.length > avant.lances || (e.message !== null && JSON.stringify(e.message) !== JSON.stringify(avant.message)) || (e.refus ?? null) !== null || (e.feuille !== null && e.feuille !== avant.feuille)
  || (e.question !== null && e.question !== avant.question) || e.loupe !== null || e.jalons.length !== avant.jalons.length || (e.jalonRefuse ?? null) !== null; };

test('260 (a, 3) : à 390 × 844, autour d\'Azur, aucun toucher ne se perd sans un mot, quoi qu\'il y ait d\'ouvert', () => {
  let n = 0; const muets = [];
  for (const [nom, vue] of VUES) {
    const d = doigt(vue, { genre: 'doigt', taille: [390, 844], camera: { cx: 52, cy: 52, rayon: 50 }, notions: TOUT, page: {} }), P = [];
    for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 2 && vue.revele[i]) P.push(d.ecran(i % vue.W, Math.floor(i / vue.W)));
    assert.ok(P.length > 0, nom); d.elle = P[P.length >> 1];
    const X = P.map(p => p[0]), Y = P.map(p => p[1]);
    for (const [ouvert, ouvrir] of Object.entries(OUVERTS)) for (let y = Math.max(100, Math.min(...Y) - 40); y <= Math.max(...Y) + 40; y += 14) for (let x = Math.max(4, Math.min(...X) - 40); x <= Math.min(386, Math.max(...X) + 40); x += 14) {
      let avant = null; const r = d.toucher([x, y], (ctl, p) => { if (ouvrir) ouvrir(ctl, p, d); avant = { ...ctl.etat(), lances: 0 }; });
      if (avant.fantome) avant.lances = 1;
      n++; if (!repondu(r, avant)) muets.push(`${nom}, ${ouvert}, ${Math.round(x)} ${Math.round(y)}`);
    }
  }
  assert.ok(n > 15000, `${n} touchers`); assert.deepEqual([muets.length, muets.slice(0, 5)], [0, []], `sur ${n}`);
});

test('260 (a, 3) : ce que dit le toucher qui ferme est vrai : « pour appeler » seulement là où le suivant appellerait ; un mur se dit comme au repos', () => {
  const E = MESSAGES_GESTE, suites = [['feuille', 'feuilleFermee'], ['apercu', 'apercuFerme'], ['lame', 'lameRangee']];
  for (const [etat, cle] of suites) {
    for (const [ou, dit] of [[NU, cle], [CORPS_NU, `${cle}Ici`], [AZUR[4].slice(0, 2), `${cle}Ici`], [MUR, 'mur']]) {
      const b = ETATS[etat](); b.clic(ou); assert.equal(b.etat().message?.cle, dit, `${etat}, ${ou}`); assert.equal(b.ligne(), E[dit]); assert.equal(resume(b), 'repos', `${etat}, ${ou}`);
      const n = b.soumis.length; b.attendre(600); b.clic(ou); assert.equal(b.soumis.length > n, dit === cle, `${etat}, ${ou} : le toucher d'après`);
    }
    assert.match(E[cle], /pour appeler\.$/); assert.equal(E[`${cle}Ici`], E[cle].replace(' pour appeler', '')); assert.deepEqual(relever(E[`${cle}Ici`]), []);
  }
  // sur l'épingle dont la feuille est ouverte : elle se ferme, et le dit
  const p = ETATS.feuille(); p.clic(EPINGLE); assert.deepEqual([resume(p), p.etat().message?.cle], ['repos', 'feuilleFermeeIci']);
  // la pioche ouverte prend tout toucher, où qu'il tombe
  const q = ETATS.pioche(); q.clic(AZUR[4].slice(0, 2)); assert.deepEqual([resume(q), q.etat().message?.cle], ['pioche', 'piocheDabord']);
});
