// Essais du lexique (src/interface/textes/lexique.js) : la liste close de l'annexe [lexique] de la conception, la table
// de renommage, les termes que le carnet n'emploie jamais, l'outil de relevé (tests/aides/lexique.mjs) et les textes déjà
// écrits (ceux des structures). Le test des textes de chaque lieu (J1-16 pour Éveil) passe les siens par le même relevé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEXIQUE, TERMES, RENOMMAGE, INTERDITS_CARNET } from '../src/interface/textes/lexique.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { phraseStructure, decrire, decrireStructure, CLASSES } from '../src/interface/textes/structures.js';
import { avancer } from '../src/logique/monde.js';
import { lireStructures, TYPES, CAPS } from '../src/logique/structures/index.js';
import { sceneJeu } from './aides-structures.mjs';

const FAMILLES = ['Structures', 'Formes du corps', 'Organes et tissus', 'Tableau de bord', 'Commandes et boutons',
  'Actes propres à un lieu', 'Lentilles', 'Bandeau, feuille du bilan et états du cœur', 'Feuille du bas et carte de lecture',
  'Écrans', 'Crans et réglages', 'Classes de tache', 'Nutriments et sources', 'Lieux', 'Rivales et souches',
  'Pulsions des rivales', 'Observateurs et interventions', 'Relations', 'Victoires', 'Fins de campagne',
  'Catégories de marques', 'Locus', 'Allèles', 'Héritages', 'Modes', 'Archétypes'];
const conforme = (texte, options) => { const m = relever(texte, options); assert.equal(m.length, 0, decrireManques(texte, m)); };
function refuse(texte, regle, forme, options) {
  const m = relever(texte, options);
  assert.ok(m.some(x => x.regle === regle && (forme === undefined || x.forme === forme)),
    `« ${texte} » : ${regle} « ${forme ?? ''} » attendu ; relevé : ${JSON.stringify(m)}`);
}
const autreCasse = s => (s[0] === s[0].toUpperCase() ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);

// les textes d'Éveil que fixe le cahier du J1 (§ 5.2, carnet ; § 5.3, conseils) : le relevé doit les accepter
const CARNET_EVEIL = [
  'Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas encore.',
  'Elle a senti un grain avant de le toucher.', 'Le centre ne grossit plus. Le reste pousse.',
  'Le centre se met en marche vers ce qu\'elle mange.', 'Un de ses chemins épaissit. Tout passe par lui.',
  'Trois grains tenus à la fois. Elle ne lâche plus rien.', 'Le soir est venu. Elle n\'a pas tenu ses grains.',
  'Boîte 7 inerte ce matin. Je réensemence.',
];
const CONSEILS_EVEIL = [
  'Glisse depuis ton corps vers un flocon.',
  'Deux Appels au plus. Touche une épingle pour la lever, ou glisse encore pour en remplacer une.',
  'Ton Appel est atteint, son jeton revient. Glisse depuis ton corps pour le reposer.',
  'Appui long (au doigt) ou survol (à la souris) : lire ce qui est sous le pointeur.',
  'Tab ou le bouton Lentille : voir ce que portent les veines.',
];

test('lexique : la liste close de l\'annexe, 26 familles dans son ordre, figée, sans doublon dans une famille', () => {
  assert.deepEqual(Object.keys(LEXIQUE), FAMILLES);
  for (const [f, termes] of Object.entries(LEXIQUE)) {
    assert.ok(termes.length > 0 && new Set(termes).size === termes.length, `${f} : des termes, chacun une fois`);
    for (const t of termes) assert.ok(typeof t === 'string' && t === t.trim() && !/\s{2}/.test(t), `${f} : « ${t} »`);
  }
  assert.ok(Object.isFrozen(LEXIQUE) && Object.isFrozen(LEXIQUE.Structures) && Object.isFrozen(TERMES)
    && Object.isFrozen(RENOMMAGE) && Object.isFrozen(RENOMMAGE[1].refuses[2]) && Object.isFrozen(INTERDITS_CARNET), 'figé');
  assert.throws(() => LEXIQUE.Structures.push('Morceau'), TypeError);
  assert.equal(new Set(TERMES).size, TERMES.length);
  assert.deepEqual([...TERMES].sort(), [...new Set(Object.values(LEXIQUE).flat())].sort(), 'TERMES est l\'union des familles');
  assert.equal(LEXIQUE.Structures.length, 17, 'les dix-sept structures de la conception');
  for (const t of ['Tronc', 'Avancée', 'Fourche', 'Charnière', 'Fragment', 'Appel', 'Lever', 'Remplacer', 'Lentille', 'Flux',
    'Trésor', 'Cœur repu', 'Cœur affamé', 'Stock', 'Grenier', 'Lobe gras', 'Éveil', 'flocon', 'épingle', 'Jour', 'Commencer',
    'Continuer', 'Temps', 'Pouls', 'carte de lecture', 'Objectif']) assert.ok(TERMES.includes(t), `terme du J1 : ${t}`);
  for (const ancien of ['Muer', 'Morceau', 'Épargne', 'Échange', 'Steiner', 'articulation', 'Front', 'Réserve', 'Souche'])
    assert.ok(!TERMES.includes(ancien), `ancien nom absent : ${ancien}`);
});

test('lexique : les termes uniques de la table de renommage sont des termes de la liste', () => {
  // « Veines » (ancien étage Réseau) manque à l'annexe de la conception : les étages viennent avec les organes, et l'annexe
  // l'aura avec eux ; c'est le seul terme unique qui y manque
  const manquants = [];
  for (const r of RENOMMAGE) for (const morceau of r.unique.split(' ; ')) {
    for (const t of morceau.replace(/\s*\(.*$/, '').replace(/\s*:.*$/, '').split(' et ')) if (!TERMES.includes(t)) manquants.push(t);
  }
  assert.deepEqual(manquants, ['Veines']);
  assert.equal(RENOMMAGE.length, 16);
});

test('lexique : chaque forme refusée par la table de renommage l\'est en mot entier, dans les deux casses de la première lettre', () => {
  for (const r of RENOMMAGE) for (const f of r.refuses) {
    const forme = typeof f === 'string' ? f : f.forme;
    refuse(forme, 'renommage', forme);
    refuse(`Une ${forme} ici.`, 'renommage', forme);
    refuse(`Une ${autreCasse(forme)} ici.`, 'renommage', autreCasse(forme));
    for (const voisin of [`une ${forme}x ici`, `une x${forme} ici`])
      assert.ok(!relever(voisin).some(m => m.regle === 'renommage' && m.forme.toLowerCase() === forme.toLowerCase()), `mot entier seulement : « ${voisin} »`);
  }
  // les tournures permises, et Autotomie sur les cartes de la pioche et du génome
  conforme('Le Front commun tient.');
  conforme('Tu entres dans La réserve.');
  conforme('Il porte Accoutumance vive.');
  conforme('Autotomie', { cartes: true });
  refuse('Autotomie', 'renommage', 'Autotomie');
  refuse('Le Front avance, pas le Front commun.', 'renommage', 'Front');
  refuse('la réserve de la cellule', 'renommage', 'réserve');
  refuse('Accoutumance, puis Accoutumance vive.', 'renommage', 'Accoutumance');
  conforme('Les Échanges du pouls.');   // le pluriel est la ligne du bandeau
  conforme('La Mémoire, la Curiosité et le Réseau restent permis seuls.');
  // blancs insécables, apostrophe courbe
  refuse('le point d’articulation', 'renommage');
  refuse('la Jonction\u00a0de Steiner', 'renommage');
});

test('lexique : un mot à majuscule au milieu d\'une phrase est un terme de la liste, les termes de plusieurs mots lus d\'abord', () => {
  conforme('Ton Appel est atteint. Touche le bouton Lentille, puis Flux.');
  conforme('Deux Appels au plus ; trois Troncs.');   // pluriels
  conforme('Le Cœur repu laisse le Surplus au corps ; les Cœurs affamés se mettent en marche.');
  conforme('Une boîte d\'Éveil, puis Le grand bac et L\'étau.');
  conforme('Le tronc T1 et la charnière CH2 tiennent ; 12,5 % du flux.');   // noms de structure et nombres
  conforme('« Boîte 7, premier jour. » Une goutte. (Elle pousse.) — Vraiment ? Oui… Encore.\nNouvelle ligne.');
  conforme('Le Cœur\u00a0repu.');
  refuse('Le Cœur seul.', 'hors-lexique', 'Cœur');
  refuse('Une boîte d\'Azurite.', 'hors-lexique', 'Azurite');
  refuse('Le corps du PLASMODE pousse.', 'hors-lexique', 'PLASMODE');
  refuse('cap NE', 'hors-lexique', 'NE');
  refuse('Un flocon Nord-Est.', 'hors-lexique', 'Nord');
  refuse('Il pousse : Vite.', 'hors-lexique', 'Vite');   // deux-points ne termine pas une phrase
});

test('lexique : la voix du carnet n\'emploie aucun terme interdit, au singulier ni au pluriel ; les textes d\'Éveil passent', () => {
  for (const t of INTERDITS_CARNET) {
    const pl = t.endsWith('eau') ? t + 'x' : t + 's';
    for (const forme of [t, pl, autreCasse(t)]) refuse(`Ce matin, ${forme} encore.`, 'carnet', forme, { carnet: true });
    assert.ok(!relever(`Ce matin, ${t} encore.`).some(m => m.regle === 'carnet'), `hors du carnet, « ${t} » n'est pas un interdit`);
  }
  for (const t of CARNET_EVEIL) conforme(t, { carnet: true });
  for (const t of CONSEILS_EVEIL) conforme(t);
  refuse(CONSEILS_EVEIL[2], 'carnet', 'jeton', { carnet: true });   // « jeton » : permis au conseil, jamais au carnet
});

test('lexique : les textes des structures n\'emploient que le lexique (noms, descriptions, phrases d\'une partie entière)', () => {
  for (const [nom, le] of Object.values(CLASSES)) { conforme(nom); conforme(`Voici ${le}.`); }
  const exemples = {
    tronc: { longueur: 35, part: 0.13 }, delta: { gisement: 2, rayons: 5 }, boucle: { aire: 2280, perimetre: 181.2, enferme: 'obstacle' },
    pont: { longueur: 12, isole: 2 }, charniere: { groupes: 3, gisement: 2 }, plexus: { jonctions: 4, branches: 5 },
    fragment: { taille: 9, nourri: 1 }, avancee: { taille: 6, rythme: 2, cap: 'NE' }, fourche: {}, etoile: { branches: 4 },
    empreinte: { longueur: 20, empreinte: 0.4 }, isthme: { part: 0.2, largeur: 1.5 },
  };
  for (const t of TYPES) for (const cl of t.classes) conforme(decrire(t.nom, cl, exemples[t.nom] || {}));
  for (const cap of CAPS.filter(Boolean)) conforme(decrire('avancee', 'avancee', { taille: 7, rythme: 1.25, cap }));
  const { monde, org, joueur } = sceneJeu({ graine: 7 }); let n = 0;
  for (let t = 0; t < 3000; t++) {
    joueur.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'structure') { conforme(phraseStructure(e)); n++; }
    monde.evenements.length = 0;
  }
  assert.ok(n >= 15, `${n} phrases du journal`);
  const s = [], nv = lireStructures(monde, org, s);
  assert.ok(nv >= 3, `${nv} structures visibles`);
  for (let i = 0; i < nv; i++) conforme(decrireStructure(s[i]));
});

test('lexique : des données seules, sans import ni accès au monde ou au navigateur', () => {
  const src = readFileSync(new URL('../src/interface/textes/lexique.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/^\s*import\s/m.test(src) && !/\bimport\s*\(|\bdocument\b|\bwindow\b|\bmonde\b/.test(src), 'ni import, ni DOM, ni monde');
});
