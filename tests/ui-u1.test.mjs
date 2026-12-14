// Lot U1a du J3 (décisions 125 et 126 ; audit-design.md § 3 et § 5) : la passe d'interface de l'acte I, sous Node.
// U1-1 l'échelle et les variables de style ; U1-2 le panneau Objectif ; U1-3 la cible de l'objectif (OB_GISEMENT, champ
// 14) ; U1-4 le panneau Menace et une seule heure partout. Le rendu à l'œil est vu au banc (tools/banc/ui-u1-captures.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument } from './aides/dom.mjs';
import { disposition, creerHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { echelleEcran, taillesEcran } from '../src/interface/echelle.js';
import { policeToile } from '../src/interface/lentilles.js';

// U1-1 (125 e ; audit § 3.3, D10). Mutations qui doivent faire échouer l'essai : l'échelle non arrondie au vingtième ;
// le portrait mis à l'échelle ; les boutons à 76 px (56 × 1,35 arrondi) au lieu du pas de 8 ; une place qui garde sa
// taille de 823 × 707 en 1400 × 966 ; la variable --t non posée sur la racine du HUD.
test('U1-1 : l\'échelle e = clamp(1, H/707, 1,4) au vingtième ; 823 × 707 garde ses tailles, 1400 × 966 passe à 19 px et 72 px', () => {
  assert.equal(echelleEcran(823, 707), 1);
  assert.equal(echelleEcran(1400, 966), 1.35, '966 / 707 = 1,366, arrondi au vingtième');
  assert.equal(echelleEcran(1280, 720), 1, '720 / 707 = 1,018 : 1');
  assert.equal(echelleEcran(2560, 1440), 1.4, 'au plus 1,4');
  assert.equal(echelleEcran(640, 480), 1, 'au moins 1');
  assert.equal(echelleEcran(369, 905), 1, 'portrait : 1 (Choix au directeur, rapport lot-u1a)');
  assert.equal(echelleEcran(0, 0), 1);
  assert.deepEqual(taillesEcran(1), { e: 1, texte: 14, titre: 16, gros: 18, bouton: 56 });
  assert.deepEqual(taillesEcran(1.35), { e: 1.35, texte: 19, titre: 22, gros: 24, bouton: 72 }, 'le pas de 8 le plus proche de 75,6 : 72');
  // 823 × 707 : e = 1, les places d'aujourd'hui
  for (const j2 of [false, true]) {
    const d = disposition(823, 707, { j2 });
    assert.equal(d.e, 1); assert.deepEqual(d.tailles, taillesEcran(1));
    assert.deepEqual(d.places.lentille, { x: 0, y: 651, l: 56, h: 56 });
    assert.deepEqual(d.places.temps, { x: 711, y: 651, l: 112, h: 56 });
    assert.deepEqual(d.places.feuille, j2 ? { x: 64, y: 507, l: 583, h: 200 } : { x: 64, y: 507, l: 639, h: 200 });
  }
  // 1400 × 966 : e = 1,35 ; boutons de 72, étages de 54, feuille de 270, ligne du carnet de 54
  const d = disposition(1400, 966, { j2: true }), P = d.places;
  assert.equal(d.e, 1.35); assert.deepEqual(d.tailles, taillesEcran(1.35));
  assert.deepEqual(P.lentille, { x: 0, y: 894, l: 72, h: 72 });
  assert.deepEqual(P.pouls, { x: 0, y: 822, l: 72, h: 72 });
  assert.deepEqual(P.temps, { x: 1256, y: 894, l: 144, h: 72 });
  assert.deepEqual(P.plus, { x: 1328, y: 822, l: 72, h: 72 });
  assert.deepEqual(P.lame, { x: 1184, y: 894, l: 72, h: 72 });
  assert.equal(P.feuille.h, 270); assert.equal(P.feuille.y, 966 - 270);
  assert.equal(P.carnet.h, 54);
  // le portrait ne change pas
  assert.equal(disposition(369, 905, { j2: true }).e, 1);
  // la feuille de style lit les variables ; la racine du HUD les porte après disposer
  for (const v of ['--t', '--t-titre', '--t-gros', '--bouton']) assert.ok(STYLE.includes(`var(${v}`), v);
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle }).disposer(1400, 966);
  hud.disposer(1400, 966);
  const s = hud.racine.style;
  assert.deepEqual([s['--t'], s['--t-titre'], s['--t-gros'], s['--bouton'], s['--e']], ['19px', '22px', '24px', '72px', '1.35']);
  hud.disposer(823, 707);
  assert.deepEqual([s['--t'], s['--bouton'], s['--e']], ['14px', '56px', '1']);
  // la toile écrit ses étiquettes à la même échelle
  assert.match(policeToile(1), /^600 14px /);
  assert.match(policeToile(1.35), /^600 19px /);
});
