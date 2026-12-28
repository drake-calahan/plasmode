// Décision 172 (c), point 2 : la Lame montre où elle coupe. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md, § 5) a tracé 40 traits, 23
// refusés, dont 19 « Trop loin » : rien ne montrait où elle porte. La trame porte désormais cette zone (champ 53), écrite par la règle elle-même
// (coupe.js, caseAcceptee) ; l'écran l'éclaire Lame armée, et juge le trait dans elle seule. Ses quarante traits se rejouent ici (critère 172-3).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerJumelle, copierDans, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import { annulerFantome, lancerFantome } from '../src/jeu/fantome.js';
import { TYPE_MORSURE } from '../src/logique/intention.js';
import { prises } from './aides/lame.mjs';
import { brasDeMorsure, refusCoupe } from '../src/interface/offre.js';
import { tracerLumiereLame, COULEURS_LUMIERE } from '../src/interface/lumiere-lame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerBarre } from '../src/interface/barre.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { caseDe, casesBarre } from '../src/interface/ordres.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { REFUS_ECRAN, texteCoupeRefusee, texteRefus } from '../src/interface/textes/ressenti.js';
import { chercher, creerDocument, role } from './aides/dom.mjs';
import { partieNeuve, rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { porteeLameDe } from './aides/portee-lame.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';

const { couper } = F.COMMANDES, R = F.RAISONS, AZUR = 2, net = t => t.replaceAll('\u00a0', ' ');
const LIBRE = 0;

// les cases du trait, comme la règle les lit : d'un bout à l'autre, par demi-pas ; `bout` pour les deux extrémités
function cases([x0, y0, x1, y1], W) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), l = [];
  for (let s = 0; s <= n; s++) l.push({ i: Math.round(y0 + (y1 - y0) * s / n) * W + Math.round(x0 + (x1 - x0) * s / n), bout: s === 0 || s === n });
  return l;
}
const commande = ([x0, y0, x1, y1]) => ({ type: 'couper', x0, y0, x1, y1, cible: AZUR });
const jugement = (P, t) => { const S = lancerFantome(P, commande(t), { mode: 'complet', tics: 1 }), r = S.refus; annulerFantome(S); return r; };

/** Ses deux parties, `voir(v, trait, P, graine)` à chacun de ses quarante traits, la trame comme il la voyait. */
function sesTraits(voir) {
  for (const graine of [21, 22]) {
    const T = partieNeuve(graine, 'e').traits, lecteur = F.creerLecteur();
    rejouerNeuf(graine, { joueur: 'e', fin: T.at(-1)[0] + 1, suivre(m, P) {
      const ici = T.filter(t => t[0] === m.tic); if (ici.length === 0) return;
      const t = prendreTrame(P), v = lecteur.lire(t.buffer);
      for (const [tic, trait, dit] of ici) voir(v, trait, P, { graine, tic: tic - 1, dit });
      rendreTrame(P, t.buffer);
    } });
  }
}

test('172-3 : ses quarante traits, graines 21 et 22 — aucun trait qui passe par une cellule éclairée n\'est refusé « Trop loin », aucun trait accepté ne passe hors d\'elles', () => {
  const faux = [], compte = { n: 0, eclaires: 0, loin: 0, siens: 0 };
  sesTraits((v, trait, P, o) => {
    const c = cases(trait, v.W), eclaire = c.some(({ i, bout }) => (v.porteeLame[i] & (bout ? F.PL_BOUT : F.PL_TRAIT)) !== 0), refus = jugement(P, trait);
    compte.n++; compte.siens += o.dit === 'loin' ? 1 : 0; compte.eclaires += eclaire ? 1 : 0; compte.loin += refus === R.horsTerritoire ? 1 : 0;
    if (eclaire === (refus === R.horsTerritoire)) faux.push([o.graine, o.tic, trait, eclaire, refus]);
  });
  assert.deepEqual(faux, []);
  assert.equal(compte.n, 40); assert.equal(compte.siens, 19, 'il a lu dix-neuf fois « Trop loin »');
  assert.ok(compte.eclaires >= 15 && compte.loin >= 15, JSON.stringify(compte));
});

test('172 (c) 2 : la zone de la trame est celle de la règle, cellule par cellule — ton territoire, 2 cellules de ton corps sans passer un mur, et le couloir d\'une Morsure qui a pris', () => {
  let bras = 0, vus = 0; const ecarts = [];
  for (const graine of [21, 22]) {
    const lecteur = F.creerLecteur();
    rejouerNeuf(graine, { joueur: 'e', fin: 3000, suivre(m, P) {
      if (m.tic % 150 !== 1) return;
      const t = prendreTrame(P), v = lecteur.lire(t.buffer), o = m.organismes[1];
      const zone = porteeLameDe({ W: v.W, H: v.H, proprio: m.proprio.map((p, i) => (m.mur[i] ? 255 : p)), territoire: i => m.territoire[i], seul: true });
      for (let i = 0; i < v.N; i++) {
        const attendu = o.couloir[i] !== 0 ? 7 : zone[i];
        // (refondu à la décision 185, cahier du J3, § 0.67 : PL_PLAIE, dans le même octet, n'est pas de la zone ; tests/plaie-185.test.mjs le juge. Forme d'avant : l'octet entier)
        // (204 a : PL_RENDUE non plus ; tests/poussee-rentre-204.test.mjs. Forme d'avant : `~F.PL_PLAIE`)
        const zoneDite = v.porteeLame[i] & ~(F.PL_PLAIE | F.PL_RENDUE | F.PL_SOL_EN_PLAIE);   // (décision 211-5 : le sol qu'une plaie ferme non plus, tests/plaie-211.test.mjs ; forme d'avant : `& ~F.PL_PLAIE`)
        if (zoneDite !== attendu) ecarts.push([graine, m.tic, i % v.W, Math.floor(i / v.W), zoneDite, attendu]);
        bras += o.couloir[i] !== 0 ? 1 : 0;
      }
      assert.equal(brasDeMorsure(v), o.couloir.some(b => b !== 0)); vus++;
      rendreTrame(P, t.buffer);
    } });
  }
  assert.deepEqual(ecarts.slice(0, 5), [], `${ecarts.length} écarts`); assert.ok(vus >= 30 && bras > 100, `${vus} trames, ${bras} cellules de couloir`);
});

test('172 (c) 2 : l\'écran juge le trait comme la règle, Morsure posée comprise ; le long d\'une Morsure qui n\'a pas pris, il dit dans combien de secondes', () => {
  const faux = [], dits = [], courts = [];
  sesTraits((v, trait, P, o) => {
    // (refondu, décision 224 a : la Lame s'arrête où s'arrête la portée ; un trait qui n'y touche rien d'elle ne part pas, et la règle n'en ôterait rien. Forme d'avant : il partait)
    const ecran = refusCoupe(v, commande(trait)), regle = jugement(P, trait); if (ecran === REFUS_ECRAN.courte) { courts.push([o.graine, o.tic, regle === R.horsTerritoire, prises(P, commande(trait))]); return; }
    const attente = ecran > REFUS_ECRAN.pasPrise && ecran <= REFUS_ECRAN.pasPrise + 6;
    if (!(attente ? regle === R.horsTerritoire : ecran === regle)) faux.push([o.graine, o.tic, trait, ecran, regle]);
    if (!attente) return;
    const secondes = ecran - REFUS_ECRAN.pasPrise, texte = net(texteCoupeRefusee(ecran, true));
    assert.ok(texte.startsWith(`Ta Morsure n'a pas encore pris : ${secondes} s`), texte);
    // et c'est vrai : dans ce temps-là, sans rien d'autre, la règle accepte le même trait
    const refuseA = s => {
      const J = creerJumelle(P); copierDans(J, P); for (let k = 0; k < 10 * s; k++) { avancer(J.monde); J.monde.evenements.length = 0; }
      soumettre(J.monde, { ...commande(trait), org: 1 }); avancer(J.monde); return J.monde.evenements.some(e => e.type === 'refus' && e.code === R.horsTerritoire);
    };
    dits.push([o.graine, o.tic, refuseA(secondes), refuseA(secondes - 1)]);
  });
  assert.deepEqual(faux, []); assert.ok(courts.length >= 5 && courts.every(c => c[2] === false && c[3] === 0), JSON.stringify(courts));
  assert.deepEqual(dits, [[21, 2140, false, true], [22, 2710, false, true], [22, 2710, false, true]], 'ses trois traits le long d\'une Morsure posée au même pouls');
});

test('172 (c) 2 : un trait qui passe par un mur près de ton corps sans y finir est refusé à l\'écran comme par la règle ; s\'il y finit, accepté', () => {
  const lecteur = F.creerLecteur(); let vus = 0;
  rejouerNeuf(21, { joueur: 'e', fin: 2862, suivre(m, P) {
    if (m.tic !== 2861) return;
    // (décision 211-5 : le sol qu'une plaie ferme, dans le même octet, n'est pas de la zone ; forme d'avant : `Z = v.porteeLame`)
    // le mur (80, 60) est à deux cellules de son bras : un trait qui finit là barre la brèche ; un trait qui ne fait qu'y passer, venu du vide, non
    const t = prendreTrame(P), v = lecteur.lire(t.buffer), Z = v.porteeLame.map(o => o & ~F.PL_SOL_EN_PLAIE), passe = [76, 53, 85, 67], finit = [76, 53, 80, 60], l = cases(passe, v.W);
    assert.equal(Z[60 * v.W + 80], F.PL_BOUT); assert.ok(l.some(c => Z[c.i] === F.PL_BOUT) && l.every(c => Z[c.i] === 0 || (!c.bout && Z[c.i] === F.PL_BOUT)));
    assert.deepEqual([refusCoupe(v, commande(passe)), jugement(P, passe)], [R.horsTerritoire, R.horsTerritoire]);
    // (224 a) accepté, et arrêté là : elle n'y a aucune cellule, l'écran ne la lance pas
    assert.equal(refusCoupe(v, commande(finit)), REFUS_ECRAN.courte); assert.equal(prises(P, commande(finit)), 0); assert.notEqual(jugement(P, finit), R.horsTerritoire);
    rendreTrame(P, t.buffer); vus++;
  } });
  assert.equal(vus, 1);
});

test('172 (c) 2 : la Lame refusée le long d\'une Morsure trop jeune reste armée : le même trait se redonne au pouls suivant', () => {
  const b = banc(); b.trame({ epingles: [{ numero: 3, x: 78, y: 70, t0: 300, type: TYPE_MORSURE }] });
  b.ordre('lame'); assert.equal(b.etat().lame, true); b.glisser([74, 66], [74, 74]);
  const r = b.etat().refus; assert.ok(r && r.raison > REFUS_ECRAN.pasPrise && r.raison <= REFUS_ECRAN.pasPrise + 6, JSON.stringify(r));
  assert.equal(b.etat().lame, true, 'elle reste armée'); assert.match(net(b.ligne()), /^Ta Morsure n'a pas encore pris : \d s\. La Lame reste armée\.$/); assert.equal(b.soumis.length, 0);
});

test('172 (c) 2 : « ou le long du bras d\'une Morsure » ne se dit que si une Morsure a pris', () => {
  assert.match(net(texteCoupeRefusee(R.horsTerritoire, false, true)), /^Trop loin pour couper : passe à 2 cellules de ton corps, ou le long du bras d'une Morsure\.$/);
  assert.match(net(texteCoupeRefusee(R.horsTerritoire, false, false)), /^Trop loin pour couper : passe à 2 cellules de ton corps\.$/);
  assert.doesNotMatch(texteRefus(couper, R.horsTerritoire, 5, false), /Morsure/);
  // les deux refus gardent la Lame armée et le disent
  assert.match(net(texteCoupeRefusee(REFUS_ECRAN.pasPrise + 4, true)), /La Lame reste armée\.$/);
});

test('172 (c) 2 : sans Appel libre, le bouton de la Lame et sa ligne d\'aide le disent avant le trait ; avec un Appel, le prix', () => {
  const document = creerDocument(), parent = document.createElement('div'); document.body.appendChild(parent);
  const b = creerBarre({ document, parent, controle: { bouton() {} }, placer() {} }), arme = { arme: null, lame: true, jalons: [] }, repos = { ...arme, lame: false };
  b.disposer({ places: { cases: { lame: {} }, aide: {} } }, [{ nom: 'lame', ouverte: true }]);
  const mot = () => net(chercher(role(parent, 'ordre-lame'), e => e.className === 'mot')[0].textContent), aide = () => net(role(parent, 'aide-ordre').textContent);
  b.image(repos, false, 2); assert.equal(mot(), caseDe('lame').mot);
  // (208 b, 5, réponse du 26/12) la case garde son nom ; la ligne dit le reste (tests/mots-208.test.mjs) ; forme d'avant : « Lame chez toi » sur la case
  b.image(repos, false, 0); assert.equal(mot(), 'Lame');
  b.image(arme, false, 0); assert.equal(aide(), 'Sans Appel libre, la Lame ne coupe que ton corps.');
  b.image(arme, false, 1); assert.equal(mot(), 'Lame'); assert.match(aide(), /Le tien : gratuit\. Une rivale : 1 Appel\.$/);   // (refondu, décision 244)
  assert.equal(aideOrdre({ arme: null, lame: false, jalons: [] }, 0), null);
  // la case d'un lecteur d'écran garde le nom de l'ordre et la cause
  b.image(repos, false, 0); assert.match(net(role(parent, 'ordre-lame').getAttribute('aria-label') ?? ''), /^Lame, 0 Appel libre$/);   // (refondu, décision 249 c, 3, T2b-19) forme d'avant : « Lame, sans Appel libre »
});

// une toile qui note les rectangles pleins, et les cellules qu'ils couvrent
function toileFausse(camera, W) {
  const cellules = new Map(); let traits = 0;
  return { cellules, traits: () => traits, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() { traits++; }, stroke() {},
    fillRect(x, y, l, h) {
      const o = versEcran(camera, 0, 0), e = camera.echelle, i = Math.round((x - o.x) / e), j = Math.round((y - o.y) / e), n = Math.round(l / e), m = Math.round(h / e);
      for (let b = 0; b < m; b++) for (let a = 0; a < n; a++) { const k = (j + b) * W + i + a; assert.ok(!cellules.has(k), `la cellule ${i + a}, ${j + b} peinte deux fois`); cellules.set(k, this.fillStyle); }
    } };
}
test('172 (c) 2 : Lame armée, chaque cellule d\'Azur à portée est éclairée fort, le sol à portée faiblement, ton corps laissé tel quel ; rien hors de la zone', () => {
  const lecteur = F.creerLecteur(); let fortes = 0;
  rejouerNeuf(21, { joueur: 'e', fin: 2662, suivre(m, P) {
    if (m.tic !== 2541 && m.tic !== 2661) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer), camera = creerCamera({ largeur: v.W, hauteur: v.H });
    redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 });
    const toile = toileFausse(camera, v.W); tracerLumiereLame(toile, v, camera, 1);
    for (let i = 0; i < v.N; i++) {
      const p = v.proprio[i], zone = (v.porteeLame[i] & (F.PL_TRAIT | F.PL_BOUT)) !== 0, dit = toile.cellules.get(i);
      const attendu = !zone || p === F.JOUEUR || p === F.PROPRIO_MUR ? undefined : p === LIBRE ? COULEURS_LUMIERE.sol : COULEURS_LUMIERE.coupe;
      assert.equal(dit, attendu, `tic ${m.tic}, cellule ${i % v.W}, ${Math.floor(i / v.W)}`); fortes += attendu === COULEURS_LUMIERE.coupe ? 1 : 0;
    }
    assert.ok(toile.traits() > 20, 'le bord de la zone est tracé');
    // sans Appel libre, aucune cellule d'elle ne se coupe : rien ne s'éclaire
    const sans = toileFausse(camera, v.W); v.jetons[F.JE_LIBRES] = 0; tracerLumiereLame(sans, v, camera, 1); assert.equal(sans.cellules.size + sans.traits(), 0);
    rendreTrame(P, t.buffer);
  } });
  assert.ok(fortes >= 10, `${fortes} cellules d'Azur éclairées`);
});

test('172 (c) 2 : sur l\'écran entier, sa partie de la graine 21 — la Lame armée éclaire la zone, rangée non ; sans Appel libre la case garde son nom ; le refus ne conseille un bras de Morsure que s\'il y en a un', () => {
  const lecteur = F.creerLecteur(); let vus = 0;
  rejouerNeuf(21, { joueur: 'e', fin: 2662, suivre(m, P) {
    if (m.tic !== 2541) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer), document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true, barre: casesBarre(TOUT) };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), D = disposition(1400, 966, d);
    hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
    const camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(camera, 1400, 966, D.marges); poserBoite(camera, { cx: 57, cy: 57.5, rayon: 50 });
    const image = etat => {
      for (const c of chercher(document.body, e => e.tagName === 'CANVAS')) c.getContext('2d').appels.length = 0;
      const e = { arme: null, lame: false, jalons: [], ...etat }, M = modeleHud({ vue: v, etat: e, camera, disposition: D, notions: TOUT }); hud.image(M); ecran.image(M, v, camera, e, {});
      const A = chercher(document.body, x => x.tagName === 'CANVAS').flatMap(c => c.getContext('2d').appels);
      return { eclaire: A.some(a => a[0] === '=fillStyle' && a[1] === COULEURS_LUMIERE.coupe), mot: net(chercher(chercher(document.body, x => x.getAttribute('data-ordre') === 'lame')[0], x => x.className === 'mot')[0].textContent), refus: net(M.refus?.texte ?? '') };
    };
    const libres = v.jetons[F.JE_LIBRES]; v.jetons[F.JE_LIBRES] = 1;
    assert.deepEqual([image({}).eclaire, image({ lame: true }).eclaire], [false, true], 'la zone, Lame armée seulement'); assert.equal(image({ lame: true }).mot, 'Lame');
    v.jetons[F.JE_LIBRES] = 0; assert.equal(image({}).mot, 'Lame'); v.jetons[F.JE_LIBRES] = libres;
    const loin = { lame: true, refus: { commande: couper, raison: R.horsTerritoire } }, zone = Uint8Array.from(v.porteeLame);
    for (let i = 0; i < v.N; i++) v.porteeLame[i] &= ~F.PL_BRAS;
    assert.doesNotMatch(image(loin).refus, /Morsure/); assert.match(image(loin).refus, /^Trop loin pour couper/);
    v.porteeLame[60 * v.W + 60] |= F.PL_BRAS; assert.match(image(loin).refus, /le long du bras d'une Morsure/); v.porteeLame.set(zone);
    rendreTrame(P, t.buffer); vus++;
  } });
  assert.equal(vus, 1);
});

test('172 (c) 2 : hors d\'un lieu où la Lame est ouverte, le champ est à 0 ; une Morsure ne change rien tant que son couloir n\'est pas tracé', () => {
  rejouerNeuf(22, { joueur: 'e', fin: 2711, suivre(m, P) {
    if (m.tic !== 2711) return;
    const o = m.organismes[1], I = o.etat.intentions.filter(e => e.type === TYPE_MORSURE);
    assert.ok(I.length >= 1, 'sa Morsure est posée'); assert.ok(o.couloir.every(b => b === 0), 'son couloir ne l\'est pas');
    const t = prendreTrame(P), v = F.creerLecteur().lire(t.buffer); assert.equal(brasDeMorsure(v), false); rendreTrame(P, t.buffer);
    const f = m.notions; assert.ok(f === null || f.includes('coupe'), 'la coupe est ouverte à Premier contact');
    m.notions = ['appel']; avancerPartie(P, 1); const u = prendreTrame(P), w = F.creerLecteur().lire(u.buffer);
    assert.ok(w.porteeLame.every(b => b === 0), 'la coupe fermée : rien à éclairer'); rendreTrame(P, u.buffer); m.notions = f;
    return false;
  } });
});
