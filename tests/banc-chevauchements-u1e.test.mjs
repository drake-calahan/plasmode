// Lot U1e du J3 (décision 138 d) : le banc mesurait mal les chevauchements. Le relevé de u1d ne comptait ni la carte de
// lecture, ni la loupe de lecture, ni les cartes pleines (titre, fin) : il donnait 0 sur detour-1400-28-feuille-gisement,
// où la carte de lecture couvre les panneaux Objectif et Menace, 0 sur detour-28 (la loupe sur l'Objectif) et 0 sur
// lampe-30 (la bulle sur la carte de fin). La mesure corrigée relève ces places ; une carte pleine couvre tout l'écran
// par dessein, et seul ce qui est peint au-dessus d'elle (sa liste `dessus`, lue dans la page) est une faute.
// Mutations qui doivent faire échouer l'essai : ROLES_PLACES sans 'carte' ou sans 'loupe-lecture' ; une carte pleine
// comptée contre chaque panneau qu'elle couvre (dessous compris) ; une carte pleine jamais comptée.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('U1e (d) : le relevé du banc compte la carte de lecture, la loupe et les cartes pleines', async () => {
  const m = await import('../tools/banc/ui-u1-captures.mjs');
  for (const role of ['carte', 'loupe-lecture']) assert.ok(m.ROLES_PLACES.includes(role), `${role} est une place relevée`);
  for (const role of ['titre', 'fin', 'titre-j2', 'fin-j2', 'fin-acte', 'page-carnet']) assert.ok(m.CARTES_PLEINES.includes(role), `${role} est une carte pleine`);
  assert.doesNotThrow(() => new Function(`return ${m.RELEVE}`), 'RELEVE se lit');
  assert.match(m.RELEVE, /dessus/, 'le relevé dit ce qui est peint au-dessus d\'une carte pleine');
  // (vu au banc final-2) un texte qui sort de son bouton compte comme coupé : « Reprendre » débordait du bouton de 56 px
  assert.match(m.RELEVE, /closest\('button'\)/, 'le relevé compare un texte à son bouton');
  assert.match(m.RELEVE, /deborde: true/, 'le relevé marque le débord');
});

test('U1e (d) : la carte de lecture sur les panneaux Objectif et Menace (detour-1400-28) est une faute ; une carte pleine ne l\'est que sous ce qui est peint au-dessus d\'elle', async () => {
  const { chevauchements } = await import('../tools/banc/ui-u1-captures.mjs');
  // detour-1400-28-feuille-gisement, relevé à l'œil sur la capture finale de u1d : la carte de lecture à droite du doigt,
  // sur le bas de l'Objectif et le haut de la Menace
  const R = [{ role: 'objectif', x: 12, y: 12, l: 300, h: 178 }, { role: 'menace', x: 12, y: 200, l: 300, h: 140 },
    { role: 'carte', x: 250, y: 150, l: 230, h: 120 }, { role: 'loupe-lecture', x: 120, y: 150, l: 120, h: 120 }];
  assert.deepEqual(chevauchements(R), [['objectif', 'carte', 62, 40], ['objectif', 'loupe-lecture', 120, 40], ['menace', 'carte', 62, 70], ['menace', 'loupe-lecture', 120, 70]]);
  // lampe-30 : la carte de fin couvre tout ; l'Objectif est dessous (pas de faute), la bulle dessus (une faute)
  const F = [{ role: 'objectif', x: 12, y: 12, l: 262, h: 126 }, { role: 'bulle', x: 300, y: 200, l: 270, h: 90 },
    { role: 'fin-j2', x: 0, y: 0, l: 823, h: 707, plein: true, dessus: ['bulle'] }];
  assert.deepEqual(chevauchements(F), [['bulle', 'fin-j2', 270, 90]]);
  // une carte pleine sous laquelle rien n'est peint : aucune faute
  assert.deepEqual(chevauchements([F[0], { ...F[2], dessus: [] }]), []);
  // deux places qui se touchent par un bord : pas un chevauchement (la règle d'avant, gardée)
  assert.deepEqual(chevauchements([{ role: 'a', x: 0, y: 0, l: 10, h: 10 }, { role: 'b', x: 10, y: 0, l: 10, h: 10 }]), []);
});

// (corrections d'U1e, m2 de contre-u1e) Le débord d'un texte hors de son bouton n'était essayé que par une recherche de
// texte dans RELEVE (`closest('button')`, `deborde: true`) : la mutation M15 (la condition de débord remplacée par
// `if (false)`) survivait. La comparaison des rectangles sort dans debordeBouton(texte, bouton), essayée ici sous Node sur
// les mesures du banc final-2, et RELEVE l'embarque telle quelle (sa source) et s'en sert.
test('U1e (m2 de contre-u1e) : debordeBouton compare le rectangle d\'un texte à celui de son bouton ; RELEVE s\'en sert', async () => {
  const m = await import('../tools/banc/ui-u1-captures.mjs');
  assert.equal(typeof m.debordeBouton, 'function', 'debordeBouton exporté par ui-u1-captures.mjs');
  const { debordeBouton } = m;
  // « Reprendre » (9 signes, 61 px) centré dans le bouton de 56 px en (711, 651) : il sort des deux côtés
  const bouton = { left: 711, right: 767 };
  assert.equal(debordeBouton({ left: 708.5, right: 769.5 }, bouton), true, '« Reprendre » sort du bouton de 56 px');
  // « Jouer » (5 signes, 34 px) tient
  assert.equal(debordeBouton({ left: 722, right: 756 }, bouton), false, '« Jouer » tient');
  // sortir d'un seul côté suffit
  assert.equal(debordeBouton({ left: 712, right: 770 }, bouton), true, 'à droite');
  assert.equal(debordeBouton({ left: 708, right: 760 }, bouton), true, 'à gauche');
  // la tolérance d'un px des arrondis du navigateur (la règle du relevé : plus de 1 px)
  assert.equal(debordeBouton({ left: 710.2, right: 767.8 }, bouton), false, 'moins d\'un px de chaque côté');
  assert.equal(debordeBouton({ left: 711, right: 768.5 }, bouton), true, 'plus d\'un px à droite');
  // RELEVE embarque la même fonction, et la condition du débord passe par elle
  assert.ok(m.RELEVE.includes(debordeBouton.toString()), 'RELEVE embarque la source de debordeBouton');
  assert.match(m.RELEVE, /if \(debordeBouton\(re, rb\)\)/, 'le débord est décidé par debordeBouton');
  assert.doesNotThrow(() => new Function(`return ${m.RELEVE}`), 'RELEVE se lit');
});
