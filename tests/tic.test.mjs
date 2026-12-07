// Le tic n'alloue rien par cellule et ne déclenche aucun ramassage (consigne 10 b) ; aucune de ses fonctions n'est
// désoptimisée après le 1 000e tic (consigne 10 c). Les deux mesures tournent dans un processus à part (options de V8).
// Les essais de désoptimisation sont faits deux fois : le corps seul (tools/desopt.mjs sans --structures), puis le tic
// entier, passe des structures comprise (--structures), que sa chauffe au démarrage fait passer avec lui. Les allocations
// des 5 000 tics : le corps seul, puis, dans un essai à part, le tic entier, ses événements comptés (cahier du jalon 1,
// § 7.4, lot 0b, tâche 12 ; la passe a aussi ses propres essais d'allocation, tests/structures-moteur.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { desoptimisations } from '../tools/desopt.mjs';

const ALLOC = fileURLToPath(new URL('../tools/alloc.mjs', import.meta.url));

const AVEC = [false, true], nomPasse = structures => structures ? 'avec la passe des structures' : 'corps seul';

// La partie graine 8 fait la première reprise d'identité de la passe des structures vers le tic 2 200 (une structure
// latente reprise par la piste qui la retrouve) : la chauffe n'en fait aucune depuis la tâche 13 du lot 0b, et reprendre
// s'y désoptimisait (« Insufficient type feedback for unary operation »).
test('désoptimisations : aucune après le 1 000e tic (partie de référence graines 1 et 8, exploration sans cible graine 8, 6 000 tics ; corps seul, puis avec la passe des structures)', () => {
  for (const structures of AVEC) for (const cas of [{ scene: 'partie', graine: 1 }, { scene: 'partie', graine: 8 }, { scene: 'explo', graine: 8 }]) {
    const liste = desoptimisations({ ...cas, tics: 6000, apres: 1000, structures });
    assert.deepEqual(liste, [], `${cas.scene} graine ${cas.graine}, ${nomPasse(structures)} : ${JSON.stringify(liste)}`);
  }
});

// La scène disque (J1-13a), graine 1, 7 000 tics, avec la passe des structures : depuis que la cellule d'un cœur repu garde
// son tissu (correction 3 du lot A, point 2), le squelette y porte vers le tic 6 400 un premier segment dont aucune
// cellule n'a de section ; sectionSegment prenait alors une branche jamais parcourue (« Insufficient type feedback for
// generic keyed access ») et, interprétée, mettait en boîte 42 Kio par passe (683 octets par tic au lieu de 53 sur la
// mesure 2 de tools/alloc.mjs). Elle calcule désormais ses deux voies à chaque segment.
test('désoptimisations : aucune après le 1 000e tic (scène disque graine 1, 7 000 tics, avec la passe des structures)', () => {
  const liste = desoptimisations({ scene: 'disque', graine: 1, tics: 7000, apres: 1000, structures: true });
  assert.deepEqual(liste, [], JSON.stringify(liste));
});

// La première commande d'une partie peut venir tard (ici au tic 3 000, dans l'exploration, qui n'en a reçu aucune) : elle
// ne doit désoptimiser ni la boucle des étapes, ni les fonctions qui lisent l'état des organismes, ni le calcul de
// l'attrait. Avant correction : avancer (« Insufficient type feedback for call »), neuf fonctions qui lisent l'état
// (« wrong map » : le champ smax, créé entier, devenait à virgule) et le calcul des distances, à chaque commande.
// Avec la passe des structures, avant la tâche 12 du lot 0b : avancees (« lost precision » : une division que la chauffe
// n'avait vue rendre que des entiers).
test('désoptimisations : aucune après une première commande tardive (exploration graine 8, appeler au tic 3 000 ; corps seul, puis avec la passe des structures)', () => {
  for (const structures of AVEC) {
    const liste = desoptimisations({ scene: 'explo', graine: 8, tics: 6000, apres: 1000, appel: 3000, structures });
    assert.deepEqual(liste, [], `${nomPasse(structures)} : ${JSON.stringify(liste)}`);
  }
});

// La mesure des allocations se fait avec --no-concurrent-recompilation : le compilateur optimisant travaille alors au
// moment où une fonction devient chaude, et non dans un fil d'arrière-plan qu'une machine chargée (les autres fichiers de
// tests, qui tournent en même temps) retarde. Sinon, du code reste interprété plus longtemps et met des nombres en boîte :
// six mesures lancées ensemble ont donné une fois 1,29 Mo de tas en plus pendant les 2 000 tics au lieu de 0,37 Mo, et
// un ramassage dans une suite complète ; avec l'option, les six donnent 0,37 Mo à l'octet près.
test('allocations : aucun ramassage pendant 2 000 tics de la partie de référence, et rien d\'alloué par cellule', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, '--scene', 'partie', '--graine', '1', '--chauffe', '2000', '--tics', '2000'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const ramassages = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
  const parTic = Number(r.stdout.match(/alloué pendant le tic : ([\d.]+) octets par tic/)[1]);
  assert.equal(ramassages, 0, r.stdout);
  // environ 1 000 cellules : un seul nombre mis en boîte par cellule et par tic ferait 16 000 octets ; ce qui reste vient
  // des morts, traitées par l'interpréteur tant que mourir() n'est pas assez appelée pour être optimisée
  assert.ok(parTic < 1000, `${parTic} octets par tic\n${r.stdout}`);
});

// Sur 5 000 tics, sans option qui change le compilateur (--expose-gc sert seulement à la mesure) : le tic seul n'alloue
// que les événements qu'il publie et ce qu'alloue le moteur en installant le code des fonctions qu'il optimise pendant la
// mesure (quelques kilo-octets en tout : tools/alloc.mjs, mesure 2), et aucun ramassage, pas plus que la partie entière
// avec son joueur scripté (mesure 1). Un seul nombre mis en boîte par tic ferait 80 000 octets ; avant correction, les
// étapes d'une fois par seconde (bilans, cœurs, sol), interprétées, en allouaient 0,7 Mo (exploration graine 8) et
// 1,4 Mo (partie graine 1).
// Arbitrage 4 du directeur sur le lot 0a : l'essai compte les événements, au plus 16 Ko hors des événements, chaque
// événement publié compté à 100 octets (mesurés de 80 à 88 par objet) : seuil 16 384 + 100 × événements. Mesuré à la
// correction du corps : 14 144 octets pour 127 événements (partie graine 1, seuil 29 084), 240 pour 4 (exploration graine 8).
test('allocations : sur 5 000 tics après 2 000 de chauffe, aucun ramassage, et le tic seul alloue moins de 16 Ko hors de ses événements, chacun compté à 100 octets (partie graine 1, exploration graine 8)', () => {
  for (const [scene, graine] of [['partie', 1], ['explo', 8]]) {
    const r = spawnSync(process.execPath, ['--expose-gc', ALLOC, '--scene', scene, '--graine', String(graine), '--chauffe', '2000', '--tics', '5000', '--profil', '0'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const partie = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
    const seul = r.stdout.match(/le tic seul.*ramassages : (\d+) ; objets jeunes alloués par le tic : (-?\d+) octets, pour (\d+) événements publiés/);
    assert.ok(seul, `la mesure 2 donne les octets et les événements\n${r.stdout}`);
    assert.equal(partie, 0, r.stdout);
    assert.equal(Number(seul[1]), 0, r.stdout);
    const octets = Number(seul[2]), nev = Number(seul[3]), seuil = 16384 + 100 * nev;
    assert.ok(octets < seuil, `${scene} graine ${graine} : ${octets} octets pour ${nev} événements (seuil ${seuil})\n${r.stdout}`);
  }
});

// Le même essai avec la passe des structures (tools/alloc.mjs --structures). La passe n'alloue rien hors de ses
// événements, mais ceux-ci ne tiennent pas dans 16 Ko : 86 événements des structures dans la fenêtre de la partie graine 1
// (en plus des 127 du corps), de 0,4 à 0,8 Kio chacun. Comme le veut l'arbitrage 4 du directeur sur le lot 0a (au plus
// 16 Ko hors des événements, chaque événement compté), le seuil compte chaque événement du corps à 100 octets (mesurés de
// 80 à 88) et chaque événement des structures à 1 Kio : deux objets (l'événement, 13 champs ; ses valeurs, jusqu'à 13),
// leurs nombres décimaux, son nom et sa place dans la liste, faits par du code que le moteur ne compile pas (un événement
// est rare, chaque nombre lu y est mis en boîte : 16 octets). Avant la tâche 12 : 313 504 octets (cahier), puis 121 608
// pour 213 événements, dont 86 des structures, quand l'événement passait encore par publier (copie champ par champ).
test('allocations avec la passe des structures : sur 5 000 tics après 2 000 de chauffe, aucun ramassage, et le tic seul alloue moins de 16 Ko hors de ses événements (partie graine 1, exploration graine 8)', () => {
  for (const [scene, graine] of [['partie', 1], ['explo', 8]]) {
    const r = spawnSync(process.execPath, ['--expose-gc', ALLOC, '--scene', scene, '--graine', String(graine), '--chauffe', '2000', '--tics', '5000', '--profil', '0', '--structures'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const partie = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
    const seul = r.stdout.match(/le tic seul.*ramassages : (\d+) ; objets jeunes alloués par le tic : (-?\d+) octets, pour (\d+) événements publiés, dont (\d+) des structures/);
    assert.equal(partie, 0, r.stdout);
    assert.equal(Number(seul[1]), 0, r.stdout);
    const octets = Number(seul[2]), nev = Number(seul[3]), nst = Number(seul[4]), seuil = 16384 + 100 * (nev - nst) + 1024 * nst;
    assert.ok(octets < seuil, `${scene} graine ${graine} : ${octets} octets pour ${nev} événements, dont ${nst} des structures (seuil ${seuil})\n${r.stdout}`);
  }
});
