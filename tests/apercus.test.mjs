// Essais des aperçus des réglages (cahier du jalon 2, § 3.10.13 ; § 5.3 ; J2-25 ; lot 0b, tâche 5) : les formules du cran,
// de la Curiosité et de la Garde sur des états fabriqués de la place de référence (joueur scripté de la scène), le champ 29
// de la trame, l'organisme 1 seul, rien quand aucun réglage n'est ouvert (le tic et l'empreinte du J1 inchangés), l'état
// déclaré (reprise d'un instantané et copie au milieu d'un pouls) et zéro allocation de calculerApercus.
//
// Lecture du lot (Choix, au rapport du lot 0b, § 12) :
// - l'entretien du dernier pouls (Entretien du bilan, ligne L2, moins le brûlé du contact) se partage entre les veines et le
//   tissu au prorata, à la fin du pouls, de Σ u1·vol·s et de Σ u0·m·s (s = φ/(Kh + φ), nutriment 0) ;
// - « les cellules d'une exploratrice au dernier pouls » : les cellules gagnées par le corps pendant le dernier pouls (0 au
//   premier), divisées par les pointes servies et les exploratrices du dernier tic (au moins 1) ; « l'entretien d'une
//   cellule par pouls » : l'entretien du tissu du dernier pouls divisé par les cellules ;
// - le prélèvement prévu du cœur, par pouls : Σ sur les cœurs hors détresse et hors repu (repu et trésor à 0,9 du plafond)
//   de prelevement·max(0 ; φ_c − φC')·60·dt, l'onde du pouls comptée pour sa moyenne sur un pouls (1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { harnaisPrises } from './aides.mjs';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { avancer, instantane, restaurer, copierMondeDans, empreinteMonde, matiere } from '../src/logique/monde.js';
import { calculerApercus, APERCUS } from '../src/logique/apercus.js';
import { blocDe } from '../src/logique/pointes.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { appliquerReglage } from '../src/logique/parametres.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const ALLOC = fileURLToPath(new URL('./aides/allocations-apercus.mjs', import.meta.url));
const LONGUEURS = { 1: 293, 2: 387, 4: 554 }, CRANS = [1, 2, 4], FU = [1, 1, 1.15], BLOCS = [0, 16, 12], GARDES = [0.45, 0.6, 0.8];
const proche = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} : ${a} au lieu de ${b}`);

/** La place de référence et son joueur scripté (graine 7), jouée jusqu'au tic `fin` ; à chaque fin de pouls (tic ≡ 59,
 * après le tic) le relevé des cumuls que la formule lit : rend { monde, org, releves } (releves[tic] après le tic). */
function jouer(fin, { graine = 7, notions = null, cran = null } = {}) {
  const { monde, org } = sceneReference({ graine, notions });
  if (cran !== null) { appliquerReglage(org.P, 'cran', cran, org.etat.entretien1); org.etat.cran = cran; }
  const j = creerJoueurPrototype(monde, org), releves = new Map();
  while (monde.tic < fin) {
    j.tic(); avancer(monde);
    const t = monde.tic - 1;
    if (t % 60 === 59) releves.set(t, { entretien: org.etat.cumul.entretien[0], contact: org.etatJ2.contact.brule[0], n: org.n });
  }
  return { monde, org, releves };
}

/** Ce que la formule attend, recalculé à la main sur l'état de fin du pouls fini au tic t (le monde est à t + 1). */
function attendu(monde, org, releves, t) {
  const P = org.P, E = org.etat, dt = monde.dt, a = releves.get(t), p = releves.get(t - 60) ?? { entretien: 0, contact: 0, n: org.n };
  const tot = (a.entretien - p.entretien) - (a.contact - p.contact);
  const phi = monde.phi[0], Kh = P.demiSaturation[0], u0 = P.entretien[0], u1 = P.entretienVeine[0];
  let V = 0, T = 0;
  for (let k = 0; k < org.n; k++) {
    const i = org.liste[k], f = phi[i] > 0 ? phi[i] : 0, s = f / (Kh + f);
    V += u1 * monde.vol[i] * s; T += u0 * monde.m[i] * s;
  }
  const Ev = V + T > 0 ? tot * V / (V + T) : 0, Et = tot - Ev;
  const c = E.cran, cu = E.curiosite;
  const X = BLOCS.map(b => {
    if (b === 0) return 0;
    const vus = new Set();
    for (let k = 0; k < org.n; k++) { const i = org.liste[k]; if (monde.front[i] === 1) vus.add(blocDe(monde, i, b)); }
    return vus.size;
  });
  const gagne = releves.has(t - 60) ? Math.max(0, a.n - p.n) : 0, cX = gagne / Math.max(1, E.pointes + E.exploratrices);
  const parCellule = org.n > 0 ? Et / org.n : 0;
  const garde = GARDES.map(g => {
    let s = 0;
    for (let h = 0; h < E.coeurs.length; h++) {
      const H = E.coeurs[h];
      if (H.detresse === 1) continue;
      if (H.repu[0] === 1 && H.tresor[0] >= 0.9 * plafondCoeur(monde, org, 0, h)) continue;
      const f = phi[H.cellule] - g;
      if (f > 0) s += P.prelevement[0] * f * 60 * dt;
    }
    return s;
  });
  return {
    Ev, Et,
    cran: CRANS.map(k => Ev * LONGUEURS[k] / LONGUEURS[c]),
    curiosite: [0, 1, 2].map(k => Et * FU[k] / FU[cu] + (X[k] - X[cu]) * cX * parCellule),
    exploratrices: X, garde,
  };
}

test('aperçus (§ 3.10.13) : les constantes du cahier (L(1) 293, L(2) 387, L(4) 554 ; fu 1, 1, 1,15 ; blocs 16 et 12 ; Garde 0,45, 0,6, 0,8)', () => {
  assert.deepEqual({ ...APERCUS.longueurs }, LONGUEURS);
  assert.deepEqual([...APERCUS.fu], FU);
  assert.deepEqual([...APERCUS.blocs], BLOCS);
  assert.deepEqual([...APERCUS.garde], GARDES);
});

test('aperçus (§ 3.10.13) : cran, Curiosité, exploratrices et Garde, recalculés à la main sur trois fins de pouls de la place de référence', () => {
  const { monde, org, releves } = jouer(1500);
  // la fin de pouls du tic 1 499 vient d'être faite : la sortie est celle de ce pouls
  const s = monde.travail.apercus, A = attendu(monde, org, releves, 1499);
  assert.ok(A.Ev > 0 && A.Et > 0, `entretien des veines ${A.Ev} et du tissu ${A.Et} positifs`);
  proche(s[F.TB_ENTRETIEN_VEINES], A.Ev, 1e-5, 'entretien des veines du dernier pouls');
  proche(s[F.TB_ENTRETIEN_TISSU], A.Et, 1e-5, 'entretien du tissu du dernier pouls');
  for (let k = 0; k < 3; k++) {
    proche(s[F.TB_APERCU_CRAN + k], A.cran[k], 1e-5, `cran ${CRANS[k]}`);
    proche(s[F.TB_APERCU_CURIOSITE + k], A.curiosite[k], 1e-5, `Curiosité ${k}`);
    assert.equal(s[F.TB_APERCU_EXPLORATRICES + k], A.exploratrices[k], `exploratrices prévues, Curiosité ${k}`);
    proche(s[F.TB_APERCU_GARDE + k], A.garde[k], 1e-5, `Garde ${GARDES[k]}`);
  }
  assert.ok(A.exploratrices[1] > 0 && A.exploratrices[2] >= A.exploratrices[1], `exploratrices prévues ${A.exploratrices}`);
  // le cran courant (Calme) rend l'entretien du dernier pouls ; Franc et Fort au prorata des longueurs
  proche(s[F.TB_APERCU_CRAN], s[F.TB_ENTRETIEN_VEINES], 1e-6, 'cran courant');
  // au Fort, puis à la Curiosité 2 : la même formule, rapportée au réglage courant
  const b = jouer(1200, { cran: 4 });
  appliquerReglage(b.org.P, 'curiosite', 2, b.org.etat.entretien1); b.org.etat.curiosite = 2;
  while (b.monde.tic < 1320) {
    avancer(b.monde); const t = b.monde.tic - 1;
    if (t % 60 === 59) b.releves.set(t, { entretien: b.org.etat.cumul.entretien[0], contact: b.org.etatJ2.contact.brule[0], n: b.org.n });
  }
  const B = attendu(b.monde, b.org, b.releves, 1319), sb = b.monde.travail.apercus;
  for (let k = 0; k < 3; k++) {
    proche(sb[F.TB_APERCU_CRAN + k], B.cran[k], 1e-5, `Fort : cran ${CRANS[k]}`);
    proche(sb[F.TB_APERCU_CURIOSITE + k], B.curiosite[k], 1e-5, `Curiosité 2 : Curiosité ${k}`);
  }
  proche(sb[F.TB_APERCU_CRAN + 2], sb[F.TB_ENTRETIEN_VEINES], 1e-6, 'cran courant (Fort)');
});

test('aperçus (§ 3.10.13) : la Garde sur un état fabriqué (φ du cœur à 0,9 ; cœur repu et plein ; cœur en détresse)', () => {
  const { monde, org } = jouer(600), H = org.etat.coeurs[0], gC = org.P.prelevement[0], dt = monde.dt;
  const s = new Float32Array(24);
  monde.phi[0][H.cellule] = 0.9; H.repu[0] = 0; H.detresse = 0;
  calculerApercus(monde, 1, s);
  for (let k = 0; k < 3; k++) proche(s[F.TB_APERCU_GARDE + k], gC * (0.9 - GARDES[k]) * 60 * dt, 1e-5, `Garde ${GARDES[k]}`);
  // sous φC' : rien
  monde.phi[0][H.cellule] = 0.5;
  calculerApercus(monde, 1, s);
  assert.equal(s[F.TB_APERCU_GARDE + 1], 0); assert.equal(s[F.TB_APERCU_GARDE + 2], 0);
  proche(s[F.TB_APERCU_GARDE], gC * 0.05 * 60 * dt, 1e-5, 'Garde Forte, φ 0,5');
  // repu et trésor à 0,9 du plafond : le puits est éteint
  monde.phi[0][H.cellule] = 0.9; H.repu[0] = 1; H.tresor[0] = plafondCoeur(monde, org, 0, 0);
  calculerApercus(monde, 1, s);
  for (let k = 0; k < 3; k++) assert.equal(s[F.TB_APERCU_GARDE + k], 0, 'cœur repu');
  H.repu[0] = 0; H.detresse = 1;
  calculerApercus(monde, 1, s);
  for (let k = 0; k < 3; k++) assert.equal(s[F.TB_APERCU_GARDE + k], 0, 'cœur en détresse');
});

test('aperçus : l\'organisme 1 seul (un autre laisse la sortie intacte) ; aucun réglage ouvert, rien n\'est calculé et l\'empreinte reste celle du J1', () => {
  const { monde } = jouer(300), s = new Float32Array(24).fill(7);
  calculerApercus(monde, 2, s);
  assert.ok(s.every(v => v === 7), 'organisme 2 : sortie intacte');
  // notions de l'Éveil (appel seul) : aucun réglage ouvert
  const e = jouer(600, { notions: ['appel'] });
  assert.ok(e.monde.travail.apercus.every(v => v === 0), 'aucun aperçu sans réglage ouvert');
  assert.ok(e.org.apercus.every(v => v === 0), 'l\'état déclaré des aperçus reste à sa valeur de chargement');
});

test('aperçus : champ 29 de la trame, écrit depuis la dernière fin de pouls (entretiens et aperçus), réglages par-dessus', () => {
  // (la place de référence de partie.js n'ouvre que appel et visee : aucun réglage, donc aucun aperçu ; duelMiroir ouvre
  // le cran)
  const P = creerPartie({ scene: 'duelMiroir' }, { graine: 1 });
  avancerPartie(P, 1201);   // tics 0 à 1 200 : la dernière fin de pouls est celle du tic 1 199
  const monde = mondeDe(P), org = monde.organismes[1], t = prendreTrame(P);
  const v = creerLecteur().lire(t.buffer), T = v.tableauBord;
  for (let c = F.TB_ENTRETIEN_VEINES; c < F.TB_CRAN; c++) assert.equal(T[c], Math.fround(org.apercus[c]), `colonne ${c}`);
  assert.ok(T[F.TB_APERCU_CRAN] > 0 && T[F.TB_APERCU_CURIOSITE + 1] > 0, 'aperçus non nuls');
  assert.equal(T[F.TB_CRAN], org.etat.cran);
  rendreTrame(P, t.buffer);
});

test('aperçus : état déclaré — un instantané ou une copie pris au milieu d\'un pouls rend les mêmes aperçus et la même empreinte', () => {
  const creer = () => { const { monde, org } = sceneReference({ graine: 7 }); const j = creerJoueurPrototype(monde, org); return { monde, avantTic: () => j.tic() }; };
  const h = harnaisPrises(creer, { prises: [1230, 1290], duree: 150, pas: 10 });
  assert.equal(h.prises, 2);
  assert.deepEqual(h.ecarts, []);
  // la sortie lue par la trame : refaite depuis l'état déclaré à la reprise
  const a = jouer(1230), s = instantane(a.monde);
  const b = sceneReference({ graine: 7 }); restaurer(b.monde, JSON.parse(JSON.stringify(s)));
  assert.deepEqual(Array.from(b.monde.travail.apercus), Array.from(a.monde.travail.apercus), 'reprise : champ 29');
  const c = sceneReference({ graine: 7 }); copierMondeDans(c.monde, a.monde);
  assert.deepEqual(Array.from(c.monde.travail.apercus), Array.from(a.monde.travail.apercus), 'copie : champ 29');
  // puis, à la fin du pouls suivant, les mêmes aperçus que la partie continue
  const ja = creerJoueurPrototype(a.monde, a.org), jb = creerJoueurPrototype(b.monde, b.org), jc = creerJoueurPrototype(c.monde, c.monde.organismes[1]);
  while (a.monde.tic < 1260) { ja.tic(); avancer(a.monde); jb.tic(); avancer(b.monde); jc.tic(); avancer(c.monde); }
  assert.deepEqual(Array.from(b.monde.travail.apercus), Array.from(a.monde.travail.apercus), 'reprise : fin du pouls suivant');
  assert.deepEqual(Array.from(c.monde.travail.apercus), Array.from(a.monde.travail.apercus), 'copie : fin du pouls suivant');
  assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde));
  assert.ok(Math.abs(matiere(b.monde, 0) - matiere(a.monde, 0)) < 1e-12 * Math.max(1, matiere(a.monde, 0)));
});

test('aperçus : calculerApercus n\'alloue rien (2 000 appels après 4 000 de chauffe, processus à part)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const l = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(l.ramassages, 0, JSON.stringify(l));
  assert.ok(l.nouveaux <= 0, JSON.stringify(l));
});
