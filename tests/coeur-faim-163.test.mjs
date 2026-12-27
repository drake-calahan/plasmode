// Décision 163 (k) du J3 (cahier, § 0.45) : « Cœur affamé » ne se dit que d'un cœur qui a faim. Le quatrième joueur neuf, graine 13, à 1:52, a
// lu « Cœur affamé » sous un cœur de 10 S de Trésor dans un corps qui gagnait 20 S par pouls (docs/v2/s1/neuf-s1-1-d.md, N° 3 ; capture
// neuf-s1-1-d/g13-0152-coeur-affame-tresor-10.jpg). Un cœur a faim quand son Trésor est vide et que son corps ne gagne rien, aux nombres
// que l'écran montre. En route, sans flocon révélé où aller, il cherche à manger, et l'étiquette le dit.
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-163b.mjs) : « Cœur affamé » dit malgré un Trésor ; malgré un corps qui
// gagne ; l'étiquette au cœur qui ne lit ni l'un ni l'autre ; la feuille qui ne lit que le gain.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { feuilleDe, disposition } from '../src/interface/hud.js';
import { feuilleCoeur } from '../src/interface/textes/eveil.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const CHERCHE = 'Ton cœur cherche à manger', AFFAME = 'Cœur affamé', CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
// (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : VERS « Ton cœur a faim : il part vers ce qui te nourrit », VERS_COURT « Ton cœur a faim : il part manger », de tout cœur en route)
const VERS = 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit', VERS_COURT = 'Ton cœur part manger', VERS_AFFAME = 'Ton cœur a faim : il part vers ce qui te nourrit';
/** Un cœur en marche depuis 5 pouls, son Trésor et le gain de son corps ; `cible` : où il va (sans elle, rien à montrer). */
const lire = ({ tresor, surplus, cible = null, faim = 5, x = 52, y = 52 }) => creerLecteur().lire(trameEveil({ corps: CORPS, tic: 300, bilan: { S: { surplus } },
  coeurs: [{ x, y, tresor: [tresor, 0, 0], plafond: [60, 0, 0], faim, ...(cible ? { cible } : {}) }] }));
const cameraDe = (L, H, options = {}) => { const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, L, H, disposition(L, H, { j2: true, ...options }).marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };
const fleche = (v, c = cameraDe(1400, 966), options = {}) => scene(v, { lentille: 0 }, c, options).fleche;
const vu = o => feuilleDe(lire(o), { genre: 'coeur', rang: 0, puces: [] }).vu.join(' ');

test('163 (k) : au cœur en route sans rien à montrer, « Cœur affamé » d\'un Trésor vide dans un corps qui ne gagne rien, sinon « Ton cœur cherche à manger »', () => {
  const dit = o => { const f = fleche(lire(o)); assert.equal(f.trait, false); return f.texte; };
  assert.equal(dit({ tresor: 10, surplus: 20 }), CHERCHE, 'ce que le joueur neuf a vu à 1:52');
  assert.equal(dit({ tresor: 0, surplus: 20 }), CHERCHE);
  assert.equal(dit({ tresor: 10, surplus: -3 }), CHERCHE);
  assert.equal(dit({ tresor: 0, surplus: -3 }), AFFAME);
  // aux nombres que l'écran montre : moins d'un demi S est un Trésor vide, un gain nul
  assert.equal(dit({ tresor: 0.4, surplus: 0.4 }), AFFAME); assert.equal(dit({ tresor: 0.6, surplus: 0 }), CHERCHE); assert.equal(dit({ tresor: 0, surplus: 0.6 }), CHERCHE);
  for (const t of [CHERCHE, AFFAME]) assert.equal(relever(t).length, 0, decrireManques(t, relever(t)));
});

test('163 (k) : un cœur qui sait où il va garde sa flèche et son nom (157 e), affamé ou non', () => {
  for (const [tresor, surplus, dit] of [[10, 20, VERS], [0, -3, VERS_AFFAME]]) {   // (181 a : chacun son mot ; forme d'avant : le même pour les deux)
    assert.deepEqual([fleche(lire({ tresor, surplus, cible: [68, 52] })).texte, fleche(lire({ tresor, surplus, cible: [40, 40] })).texte], [dit, dit]);   // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « ['Ton cœur → flocon', 'Ton cœur → ce qui te nourrit'] »
  }
});

test('163 (k) : la feuille du cœur ne le dit affamé que de même', () => {
  assert.equal(vu({ tresor: 3, surplus: -3 }), 'Trésor 3 / 60 S'); assert.equal(vu({ tresor: 0, surplus: 20 }), 'Trésor 0 / 60 S');
  assert.equal(vu({ tresor: 0, surplus: -3 }), 'Trésor 0 / 60 S · Cœur affamé'); assert.equal(vu({ tresor: 0, surplus: -3, faim: 2 }), 'Trésor 0 / 60 S');
  assert.equal(feuilleCoeur({ tresor: 0, plafond: 60, repu: true, faim: 5, surplus: -3 }).vu, 'Trésor 0 / 60 S · ton cœur n’en prend plus', '(refondu, décision 249 c, T2b-19) forme d\'avant : « Cœur repu »');
});

// (refondu à la décision 172 (c), point 6, cahier du J3, § 0.54 : la trame porte le chemin du cœur, donc l'écran sait toujours où il va ; forme
// d'avant : « dit à 1:52 que son cœur cherche à manger », l'étiquette d'un cœur dont la trame ne disait pas la cible)
test('163 (k) et 172 (c) 6 : rejouée, sa partie de la graine 13 dit à 1:52 que son cœur part vers ce qui le nourrit, et jamais « Cœur affamé »', () => {
  let lire13 = null, c = null, quand = -1;
  rejouerNeuf(13, { fin: 3100, suivre(m) {
    lire13 ??= lecteurDuMonde(m);
    const v = lire13();
    if (c === null) { c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, 1400, 966); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); }
    const f = fleche(v, c);
    if (f === null) return;
    assert.notEqual(f.texte, AFFAME, `tic ${v.tic} : Trésor ${v.coeurs[F.CO_TRESOR]}, gain ${v.bilan[F.BI_SURPLUS]}`);
    if (f.texte === VERS && quand < 0) { quand = v.tic; assert.equal(f.trait, true); }
  } });
  assert.ok(quand > 0 && quand <= 1120, `dit au tic ${quand} (1:52 : 1120)`);
});

test('163 (k) : l\'étiquette, plus longue, tient à l\'écran et hors du bandeau aux trois tailles', () => {
  // les places que la page évite (principal.js, BANDEAU), à la disposition de ses lieux (u1), au portrait dans ses deux formes
  for (const [L, H, portraitU1] of [[1400, 966, false], [823, 707, false], [390, 844, false], [390, 844, true]]) {
    const d = disposition(L, H, { j2: true, u1: true, portraitU1 }), eviter = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean), c = cameraDe(L, H, { u1: true, portraitU1 });
    for (const [x, y] of [[52, 52], [70, 12], [30, 20]]) {
      const f = fleche(lire({ tresor: 10, surplus: 20, x, y }), c, { eviter });
      assert.equal(f.texte, CHERCHE);
      assert.ok(f.x - f.l / 2 >= 0 && f.x + f.l / 2 <= L, `${L} × ${H}, cœur en ${x}, ${y} : de ${f.x - f.l / 2} à ${f.x + f.l / 2}`);
      for (const q of eviter) assert.ok(f.x + f.l / 2 <= q.x || f.x - f.l / 2 >= q.x + q.l || f.y + f.h / 2 <= q.y || f.y - f.h / 2 >= q.y + q.h, `${L} × ${H} : sur ${JSON.stringify(q)}`);
    }
  }
});

test('163 (k) : près d\'un bord, l\'étiquette du cœur rentre toute à l\'écran ; un cœur hors de la vue ne l\'y ramène pas', () => {
  // vu sur la vraie page (graine 13, 1:48, portrait 390) : elle commençait au ras du bord gauche ; un cœur trois cellules plus à gauche la coupait
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const c = cameraDe(L, H, { u1: true });
    for (const x of [6, 14, 20, 84, 98]) {
      for (const [o, texte] of [[{}, CHERCHE], [{ cible: [40, 40] }, L === 390 ? VERS_COURT : VERS]]) {   // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → ce qui te nourrit' »
        const f = fleche(lire({ tresor: 10, surplus: 20, x, y: 60, ...o }), c);
        assert.equal(f.texte, texte); assert.equal(relever(texte).length, 0);
        assert.ok(f.x - f.l / 2 >= 0 && f.x + f.l / 2 <= L, `${L} × ${H}, « ${texte} », cœur en ${x} : de ${f.x - f.l / 2} à ${f.x + f.l / 2}`);
      }
    }
  }
  const c = cameraDe(390, 844, { u1: true }); poserBoite(c, { cx: 80, cy: 52, rayon: 12 });
  const f = fleche(lire({ tresor: 10, surplus: 20, x: 20, y: 52 }), c);
  assert.ok(f.x < 0, `cœur hors de la vue : l'étiquette à ${f.x}`);
});
