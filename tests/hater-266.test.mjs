// Décisions 260 (b) et 266 du cahier du J3 (§ 0.142 et § 0.148, lot T2b-22) : [Hâter]. Ce qui porte un compte à rebours au joueur, un Appel qui revient ou une plaie contre son corps, se paie en S pour finir
// plus tôt, au prix par seconde du lieu (`hater`, en centièmes de S ; 75 à Premier contact, absent ailleurs : la commande est fermée).
// - le prix est en S entiers, comme le Trésor s'écrit : ce que l'écran dit est ce qui part ;
// - un Trésor qui n'en paie qu'une part en ôte une part ; jamais plus que ce que le bouton disait (`s`) ;
// - une rivale ne hâte jamais ; ce qui n'a pas de compte à rebours se refuse, l'état intact ;
// - et Premier contact commence avec 8 S de Trésor (266 b), aucun autre lieu.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b22.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { creerMonde, avancer, instantane, soumettre, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { appelerEpingle, LIBRE, PRIS, IMMOBILISE, VERROUILLE, CAUSE_POUSSEE, TYPE_ETENDUE } from '../src/logique/intention.js';
import { cicatriser, naissanceCicatrice } from '../src/logique/coupe.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import * as F from '../src/logique/trame-format.js';
import { lireLieu } from './aides/s1.mjs';

const W = 60, H = 40, ix = (x, y) => y * W + x;
/** Un corps de 5 × 5 autour de (10, 20), trois Appels ; une rivale autour de (40, 20). `hater` : la donnée du lieu. */
function scene({ tresor = 15, hater = 75 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  if (hater !== undefined) monde.etatJ2.lieu.hater = hater;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' }); b.etatJ2.souche = 2;
  for (const [org, x0] of [[a, 8], [b, 38]]) { for (let y = 18; y <= 22; y++) for (let x = x0; x < x0 + 5; x++) naitre(monde, org, ix(x, y), 1); placerCoeur(monde, org, ix(x0 + 2, 20)); org.etat.coeurs[0].tresor[0] = tresor; }
  composerCorps(monde); monde.evenements.length = 0;
  return { monde, a, b, T: () => a.etat.coeurs[0].tresor[0] };
}
/** L'Appel de rang j bloqué comme par la Lame (cause 2) ou par une Poussée. */
const bloquer = (s, j, tics, cause = 2, org = s.a) => { const J = org.etat.jetons[j], fin = s.monde.tic + tics; J.etat = IMMOBILISE; J.fin = fin; org.etatJ2.jetons[j].cause = cause; org.etatJ2.jetons[j].fin = fin; return J; };
const verrouiller = (s, j, tics, x = -1, y = -1) => { const J = s.a.etat.jetons[j]; J.etat = VERROUILLE; J.fin = s.monde.tic + tics; J.x = x; J.y = y; J.type = x < 0 ? 0 : TYPE_ETENDUE; return J; };
const plaie = (s, ...cellules) => { s.monde.travail.coupees.set(cellules); cicatriser(s.monde, cellules.length); return s.monde.cicatrice[cellules[0]]; };
const exec = (s, c) => { s.monde.evenements.length = 0; s.monde.executeurs.hater(s.monde, { type: 'hater', org: 1, ...c }); return s; };
const refus = s => s.monde.evenements.filter(e => e.type === 'refus').map(e => [e.org, e.code]), hates = s => s.monde.evenements.filter(e => e.type === 'hate').map(({ org, sorte, tics, prix }) => ({ org, sorte, tics, prix }));
const etat = m => { const t = JSON.parse(JSON.stringify(instantane(m))); delete t.evenements; return JSON.stringify(t); };
const pres = (a, b, dit) => assert.ok(Math.abs(a - b) < 1e-9, `${dit ?? ''} ${a} au lieu de ${b}`);

test('266 (a) : 0,75 S par seconde ôtée, en S entiers comme le Trésor s\'écrit, 1 S au moins ; ce que l\'écran calcule est ce que la règle prend', () => {
  assert.deepEqual([180, 60, 100, 360, 20, 10, 4].map(t => F.prixHate(75, t)), [14, 5, 8, 27, 2, 1, 1]);   // 18 s : 13,5 ; 6 s : 4,5 ; 10 s : 7,5 ; 36 s : 27 ; 2 s : 1,5 ; 1 s : 0,75 ; 0,4 s : 0,3
  assert.deepEqual([1, 3, 7, 15].map(s => F.ticsHates(75, s)), [13, 40, 93, 200]);
  for (const reste of [180, 173, 120, 61, 60, 33, 11, 5]) for (let t10 = 5; t10 <= 200; t10++) {
    const tresor = t10 / 10, s = scene({ tresor }), J = bloquer(s, 1, reste), h = F.jugerHate({ s: 0, ote: 0, entier: false }, 75, tresor, reste);
    exec(s, { jeton: 1 });
    const dit = `${reste} tics, ${tresor} S`, avant = Math.round(tresor);
    assert.deepEqual(refus(s), [], dit); assert.equal(hates(s)[0].prix, h.s, dit); assert.equal(hates(s)[0].tics, h.ote, dit);
    assert.equal(J.fin, reste - h.ote, dit); assert.equal(h.entier, J.fin === 0, dit); assert.ok(J.fin >= 0, dit);
    assert.equal(Math.round(s.T()), avant - h.s, `${dit} : le nombre affiché baisse de ce que le bouton disait`); assert.ok(s.T() >= 0, dit);
    assert.equal(h.entier, avant >= F.prixHate(75, reste), `${dit} : tout, dès que le Trésor affiché vaut le prix affiché`);
  }
});

test('266 (a) : un Appel qui revient (la Lame, une Poussée, [Lever]) est libre au tic suivant ; le S est brûlé, rien ne se perd', () => {
  for (const [nom, poser, sorte, prix] of [['la Lame', s => bloquer(s, 1, 180), 3, 14], ['une Poussée', s => bloquer(s, 1, 60, CAUSE_POUSSEE), 2, 5], ['[Lever]', s => verrouiller(s, 1, 60), 0, 5]]) {
    const s = scene(); poser(s); const M = matiere(s.monde, 0), b0 = s.monde.brule[0];
    soumettre(s.monde, { type: 'hater', org: 1, jeton: 1 }); avancer(s.monde);
    assert.deepEqual(hates(s), [{ org: 1, sorte, tics: { 14: 180, 5: 60 }[prix], prix }], nom);
    avancer(s.monde);
    assert.equal(s.a.etat.jetons[1].etat, LIBRE, nom); assert.equal(s.a.etat.jetons[1].fin, -1, nom); assert.equal(s.a.etatJ2.jetons[1].cause, 0, nom); assert.equal(s.a.etatJ2.jetons[1].fin, -1, nom);
    assert.ok(s.monde.brule[0] - b0 >= prix, nom); pres(matiere(s.monde, 0), M, nom);
  }
});

// (vu en écrivant l'écran) par `depenser`, le prix entrait aux Échanges, que l'écran nomme « Pris par Azur », et au surplus, qui dit qu'un cœur sans Trésor a faim
test('266 (a) : son prix est ta dépense, comme celle d\'une Poussée (198 c) : ni une perte, ni un échange ; le gain du pouls est celui de la même partie qui ne hâte pas', () => {
  const lire = hate => {
    const s = scene({ tresor: 9 }), l = []; bloquer(s, 1, 600); for (let t = 0; t < 180; t++) { if (hate && t === 70) soumettre(s.monde, { type: 'hater', org: 1, jeton: 1, s: 5 }); avancer(s.monde); const B = s.a.etat.bilan; if (t % 60 === 59) l.push([Array.from(B.termes.slice(0, 4)), B.surplus[0], Math.round(1e6 * B.arrondi[0])]); }
    return { l, T: s.T(), brule: s.monde.brule[0] };
  }, sans = lire(false), avec = lire(true);
  assert.deepEqual(avec.l, sans.l); assert.ok(sans.l.some(x => x[1] !== 0), 'un vrai gain'); pres(avec.T, sans.T - 5); pres(avec.brule, sans.brule + 5, 'il brûle');
});

test('266 (a) : une épingle qui se pose, hâtée, se pose au tic suivant, où elle allait', () => {
  const s = scene(); verrouiller(s, 1, 60, 30, 20);
  soumettre(s.monde, { type: 'hater', org: 1, jeton: 1 }); avancer(s.monde); assert.equal(s.a.etat.intentions.length, 0); assert.equal(hates(s)[0].sorte, 1);
  avancer(s.monde); assert.equal(s.a.etat.jetons[1].etat, PRIS); assert.deepEqual(s.a.etat.intentions.map(e => [e.x, e.y]), [[30, 20]]);
});

test('266 (d) : un Trésor qui ne paie qu\'une part en ôte une part, et rien de plus ; `s`, ce que le bouton disait, est un plafond', () => {
  const s = scene({ tresor: 7 }), J = bloquer(s, 1, 180); exec(s, { jeton: 1 });
  assert.deepEqual(hates(s), [{ org: 1, sorte: 3, tics: 93, prix: 7 }]); assert.equal(J.fin, 87); assert.equal(s.a.etatJ2.jetons[1].fin, 87, 'l\'écran lit la même fin'); assert.equal(J.etat, IMMOBILISE); pres(s.T(), 0);
  const u = scene({ tresor: 15 }), K = bloquer(u, 1, 180); exec(u, { jeton: 1, s: 7 }); assert.equal(K.fin, 87); pres(u.T(), 8);
  const v = scene({ tresor: 15 }); bloquer(v, 1, 60); exec(v, { jeton: 1, s: 14 }); pres(v.T(), 10, 'le prix a baissé pendant qu\'on pressait : on paie le prix');
  for (const s1 of [0, -3, 2.5, '7', null]) { const w = scene(), avant = (bloquer(w, 1, 180), etat(w.monde)); exec(w, { jeton: 1, s: s1 }); assert.deepEqual(refus(w), [[1, 5]], String(s1)); assert.equal(etat(w.monde), avant, String(s1)); }
});

test('266 (a) : une plaie contre ton corps se ferme, et le sol s\'ouvre ; son cercle à l\'écran finit au même tic', () => {
  const s = scene({ tresor: 30 }), m = s.monde, i = ix(15, 20); plaie(s, i);
  assert.equal(naissanceCicatrice(m, 1, i), false); const l = m.etatJ2.cicatrices.find(c => c.fin === 360);
  exec(s, { x: 15, y: 20 }); assert.deepEqual(hates(s), [{ org: 1, sorte: 9, tics: 360, prix: 27 }]); pres(s.T(), 3);
  assert.ok(l.fin <= m.tic); for (let c = 0; c < m.N; c++) assert.equal(naissanceCicatrice(m, 1, c), true, `case ${c}`);
});

test('266 (d) : une plaie payée en partie se ferme plus tôt, toute et à la fois', () => {
  const s = scene({ tresor: 12 }), m = s.monde; plaie(s, ix(15, 20), ix(15, 21)); const sol = [...m.cicatrice].flatMap((c, i) => (c !== 0 ? [i] : [])); assert.ok(sol.length > 20);
  exec(s, { x: 17, y: 20 }); assert.deepEqual(hates(s), [{ org: 1, sorte: 9, tics: 160, prix: 12 }]);
  assert.deepEqual([...new Set(sol.map(i => m.cicatrice[i]))], [200]); assert.deepEqual(m.etatJ2.cicatrices.filter(c => c.fin > 0).map(c => c.fin), [200]);
  m.tic = 199; assert.equal(naissanceCicatrice(m, 1, sol[0]), false); m.tic = 200; assert.equal(naissanceCicatrice(m, 1, sol[0]), true);
});

test('266 (a) : seulement celle que tu touches : une autre du même tic reste ouverte, comme son cercle ; et la partie que cette coupe a gardée loin de toi se ferme avec le reste', () => {
  const s = scene({ tresor: 30 }), m = s.monde; plaie(s, ix(15, 20)); plaie(s, ix(35, 20));
  exec(s, { x: 15, y: 20 }); assert.equal(hates(s).length, 1); assert.equal(m.cicatrice[ix(15, 20)], 0); assert.equal(m.cicatrice[ix(35, 20)], 360);
  assert.deepEqual(m.etatJ2.cicatrices.filter(c => c.fin > m.tic).map(c => [c.x, c.fin]), [[35, 360]]);
  // tout près, en biais : leurs cercles ne se touchent pas, leurs carrés si
  const w = scene({ tresor: 30 }), p = w.monde; plaie(w, ix(15, 20)); plaie(w, ix(21, 26)); const soeur = [...p.cicatrice].flatMap((c, i) => { const x = i % W, y = (i - x) / W; return c !== 0 && (x - 15) ** 2 + (y - 20) ** 2 > p.etatJ2.cicatrices[0].rayon ** 2 ? [i] : []; });
  assert.ok(soeur.some(i => i % W <= 19 && Math.floor(i / W) <= 24), 'une case de la sœur dans le carré de l\'autre'); exec(w, { x: 15, y: 20 }); assert.ok(soeur.every(i => p.cicatrice[i] === 360), 'la sœur reste entière');
  // une plaie neuve par-dessus coupe l'ancienne en deux : ses deux restes sont la même plaie
  const u = scene({ tresor: 30 }), n = u.monde; plaie(u, ix(15, 20), ix(16, 20), ix(17, 20), ix(18, 20), ix(19, 20), ix(20, 20), ix(21, 20), ix(22, 20)); n.tic = 10; plaie(u, ix(19, 20));
  assert.equal(n.cicatrice[ix(24, 20)], 360); exec(u, { x: 13, y: 20 }); assert.equal(hates(u)[0].tics, 350); assert.equal(n.cicatrice[ix(24, 20)], 0, 'l\'autre reste'); assert.equal(n.cicatrice[ix(19, 20)], 370, 'la neuve reste ouverte');
});

test('266 : la fin d\'une plaie se lit modulo 65 536 : une part payée au passage du compte reste une fin', () => {
  const s = scene({ tresor: 12 }), m = s.monde; m.tic = 65536 - 200; plaie(s, ix(15, 20)); assert.equal(m.cicatrice[ix(15, 20)], 160);
  exec(s, { x: 15, y: 20 }); assert.equal(m.cicatrice[ix(15, 20)], 1, 'le tic 65 536 s\'écrit 1, jamais 0 : elle resterait fermée pour toujours'); assert.equal(m.etatJ2.cicatrices.find(c => c.rayon > 0).fin, 65536);
});

test('266 : ce qui n\'a pas de compte à rebours, ou n\'est pas à toi, se refuse et ne prend rien', () => {
  const cas = [
    ['un lieu sans la donnée', s => { delete s.monde.etatJ2.lieu.hater; bloquer(s, 1, 180); return { jeton: 1 }; }, [1, 1]],
    ['une rivale', s => { bloquer(s, 1, 180, 2, s.b); return { org: 2, jeton: 1 }; }, [2, 1]],
    ['un Appel libre', () => ({ jeton: 1 }), [1, 5]],
    ['un Appel posé', s => { appelerEpingle(s.monde, s.a, 30, 20, TYPE_ETENDUE); return { jeton: 0 }; }, [1, 5]],
    ['un Appel posé, dont un vieux compte court encore', s => { appelerEpingle(s.monde, s.a, 30, 20, TYPE_ETENDUE); s.a.etat.jetons[0].fin = s.monde.tic + 50; return { jeton: 0 }; }, [1, 5]],
    ['une Morsure qui tient', s => { bloquer(s, 1, 180, 3); s.a.etat.jetons[1].fin = -1; return { jeton: 1 }; }, [1, 5]],
    ['un compte fini', s => { bloquer(s, 1, 0); return { jeton: 1 }; }, [1, 5]],
    ['aucun Appel de ce rang', () => ({ jeton: 9 }), [1, 5]], ['un rang qui n\'en est pas un', () => ({ jeton: 'etat' }), [1, 5]],
    ['rien', () => ({}), [1, 5]],
    ['hors de la maille', () => ({ x: 900, y: 3 }), [1, 5]],
    ['du sol sain', () => ({ x: 16, y: 20 }), [1, 5]],
    ['une plaie loin de ton corps', s => { plaie(s, ix(28, 20)); return { x: 28, y: 20 }; }, [1, 10]],
    ['un Trésor à zéro', s => { s.a.etat.coeurs[0].tresor[0] = 0.4; bloquer(s, 1, 180); return { jeton: 1 }; }, [1, 17]],
  ];
  for (const [nom, preparer, attendu] of cas) {
    const s = scene(), c = preparer(s), avant = etat(s.monde); exec(s, c);
    assert.deepEqual(refus(s), [attendu], nom); assert.equal(etat(s.monde), avant, `${nom} : état intact`); assert.deepEqual(hates(s), [], nom);
  }
});

// (décision 270 a, § 0.152) les plaies prenaient 98 [Hâter] sur 100, au prix d'un Appel : leur prix se règle à part
test('270 (a) : une plaie a son prix à elle, `haterPlaie`, et l\'Appel garde le sien ; sans cette donnée, elle se paie comme lui', () => {
  for (const [haterPlaie, prix, part] of [[undefined, 27, 200], [100, 36, 150], [125, 45, 120]]) {
    const s = scene({ tresor: 60 }), m = s.monde, L = m.etatJ2.lieu; if (haterPlaie !== undefined) L.haterPlaie = haterPlaie; bloquer(s, 1, 180); plaie(s, ix(15, 20));
    exec(s, { jeton: 1 }); assert.deepEqual(hates(s), [{ org: 1, sorte: 3, tics: 180, prix: 14 }], 'l\'Appel');
    exec(s, { x: 15, y: 20 }); assert.deepEqual(hates(s), [{ org: 1, sorte: 9, tics: 360, prix }]); pres(s.T(), 60 - 14 - prix); assert.equal(m.cicatrice[ix(15, 20)], 0);
    const p = scene({ tresor: 15 }); if (haterPlaie !== undefined) p.monde.etatJ2.lieu.haterPlaie = haterPlaie; plaie(p, ix(15, 20)); exec(p, { x: 15, y: 20 }); assert.deepEqual(hates(p), [{ org: 1, sorte: 9, tics: part, prix: 15 }], 'une part');
  }
  const d = lireLieu('contact'), m = chargerLieu({ ...d, haterPlaie: 125 }, { graine: 1 }); assert.deepEqual([m.etatJ2.lieu.hater, m.etatJ2.lieu.haterPlaie], [75, 125]);
  for (const v of [1, 100, 1000]) assert.equal(verifierLieu({ ...d, haterPlaie: v }), true, String(v));
  for (const v of [0, -1, 7.5, 1001, '75', null]) assert.throws(() => verifierLieu({ ...d, haterPlaie: v }), /haterPlaie/, String(v));
  const { hater, haterPlaie, ...sans } = d; assert.throws(() => verifierLieu({ ...sans, haterPlaie: 100 }), /haterPlaie/, 'sans [Hâter], aucun prix de plaie');
});

test('266 : le Trésor qui paie est celui que l\'écran montre, celui de ton premier cœur', () => {
  const s = scene({ tresor: 15 }); bloquer(s, 1, 60); s.a.etat.coeurs.push({ ...JSON.parse(JSON.stringify(s.a.etat.coeurs[0])), cellule: ix(11, 20), tresor: [9, 0, 0] });
  exec(s, { jeton: 1 }); pres(s.a.etat.coeurs[0].tresor[0], 10); pres(s.a.etat.coeurs[1].tresor[0], 9);
  // le premier est mort : c'est le second qui vit, et qui paie
  s.a.etat.coeurs[0].cellule = -1; bloquer(s, 1, 60); exec(s, { jeton: 1 }); assert.equal(hates(s).length, 1); pres(s.a.etat.coeurs[0].tresor[0], 10); pres(s.a.etat.coeurs[1].tresor[0], 4);
});

test('266 (a) et (b) : Premier contact hâte à 75 et commence à 8 S, sous le plafond de son cœur ; aucun autre lieu ; le chargeur refuse le reste en le nommant', () => {
  const d = lireLieu('contact'), m = chargerLieu(d, { graine: 1 }), o = m.organismes[1], az = m.organismes[2];
  assert.deepEqual([d.hater, d.tresorDepart], [75, 8]); assert.equal(m.etatJ2.lieu.hater, 75); assert.equal(o.etat.coeurs[0].tresor[0], 8); assert.equal(az.etat.coeurs[0].tresor[0], 0, 'Azur n\'en reçoit pas');
  for (const f of readdirSync(new URL('../src/logique/lieux/', import.meta.url))) { if (!f.endsWith('.json') || f === 'contact.json') continue; const q = lireLieu(f.slice(0, -5)); assert.ok(!('hater' in q) && !('tresorDepart' in q), f); }
  const sans = { ...d }; delete sans.hater; delete sans.tresorDepart; const n = chargerLieu(sans, { graine: 1 }); assert.ok(!('hater' in n.etatJ2.lieu)); assert.equal(n.organismes[1].etat.coeurs[0].tresor[0], 0);
  for (const v of [1, 75, 1000]) assert.equal(verifierLieu({ ...d, hater: v }), true, String(v));
  for (const v of [0, -1, 7.5, 1001, '75', null]) assert.throws(() => verifierLieu({ ...d, hater: v }), /hater/, String(v));
  for (const v of [1, 8, 15]) assert.equal(verifierLieu({ ...d, tresorDepart: v }), true, String(v));
  for (const v of [0, -1, 2.5, 16, '8', null]) assert.throws(() => verifierLieu({ ...d, tresorDepart: v }), /tresorDepart/, String(v));
});

test('266 : la commande et son événement ont leur code, le même des deux côtés de la trame', async () => {
  const { COMMANDES, RAISONS } = await import('../src/logique/commandes.js'), { creerEcrivain, ecrireTrame, validerEvenements } = await import('../src/logique/trame.js'), { creerLecteur } = await import('../src/interface/lecteur-trame.js');
  assert.equal(COMMANDES.hater, 20); assert.equal(F.COMMANDES.hater, 20); assert.equal(F.EVENEMENTS.hate, 70); assert.equal(RAISONS['hors de portée'], F.RAISONS.horsDePortee);
  const s = scene(), m = s.monde, tampon = new ArrayBuffer(F.tailleTrame(W, H)), E = creerEcrivain(m, [tampon]);
  bloquer(s, 1, 180); exec(s, { jeton: 1 }); validerEvenements(E, ecrireTrame(E, 0));
  const ev = creerLecteur().lire(tampon).evenements; assert.deepEqual(Array.from(ev.subarray(0, F.EV_LARGEUR)), [70, 3, 180, 14]);
});
