// J3-34 (b) relu sur la scène tenue (décision 133 (a) du cahier du J3, § 0.27 ; lot R9b ; Choix R9b-2 adopté par la décision 139 (a)). Le raid doit pouvoir se parer :
// sur sceneRaid({ tenu: true }) (le joueur ne perd pas son tissu avant t_A, son second chemin tenu : src/logique/scenes.js),
// graines 1 à 10,
//   - sans parade (`aucune`), le pont tombe (raidFini, sauve faux) sur 8 graines sur 10 au moins ;
//   - avec la parade écrite complète (`complete` : second chemin avant, contre-Poussée à t_A + 180, contre-Morsure à
//     t_A + 240 ; partie 2 § 2.9, sans soin), le pont est sauvé sur 8 graines sur 10 au moins. Le pont est sauvé quand
//     raidFini le dit, ou, si Carmin ne lance aucun raid, quand la règle « Pont sauvé » du § 2.8 tient au tic du
//     raidFini de la même graine sans parade : le gisement de P de la salle est (celui que le pont servait) reste relié à
//     un cœur non provisoire, aucun cœur perdu.
// Cette lecture (« sans raid, relié » compte comme sauvé) est le **Choix R9b-2, adopté par la décision 139 (a) du cahier
// du J3** (§ 0.29) : une parade qui ôte au raid sa valeur (U 322 → −21 à la graine 1, sonde raid-tenue-r9b) et que le
// joueur voit agir (le raid ne vient pas) est une parade. La décision 133 (b) (règle de la coupe 2) n'est pas faite. (Lot
// R9c, n1 de contre-r9b.md : l'en-tête d'avant ne nommait pas ce Choix, alors en attente.) La lecture d'arène est autre :
// J3-35 reste tel qu'écrit (une graine sans raid y compte comme échec dans les deux bras, décision 139 b).
// (Lot R9c, n2 de contre-r9b.md : l'en-tête d'avant disait « le second chemin ôte le Pont du squelette du joueur : plus
// rien à viser ». C'est faux : avec la parade complète, le candidat raid existe toujours (le couloir sud reste un Pont
// visible qui isole un gisement), mais sa valeur tombe sous celle du meilleur Appel d'étendue, et Carmin ne raide pas.)
// Et la scène tient ce qu'elle dit : avec la parade complète, le second chemin a, au tic de ce verdict, au moins 90 % de
// ses cellules du tic 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouerRaid } from './aides/raid.mjs';
import { PLAN_RAID } from '../src/logique/scenes.js';
import { pontSauve } from '../src/logique/rivales/carmin.js';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SEUIL = 8;

// les cellules du joueur dans le second chemin (y de PLAN_RAID.second.y0 à y1)
const secondChemin = monde => { let n = 0; const { y0, y1 } = PLAN_RAID.second; for (let i = 0; i < monde.N; i++) { const y = (i / monde.L) | 0; if (monde.proprio[i] === 1 && y >= y0 && y <= y1) n++; } return n; };

test('J3-34 (b), décision 133 (a) : sur sceneRaid tenue, le pont tombe sans parade (≥ 8 sur 10) et la parade écrite complète le sauve (≥ 8 sur 10)', { timeout: 600000 }, () => {
  let perdus = 0, sauves = 0;
  const lignes = [];
  for (const g of GRAINES) {
    const A = jouerRaid({ graine: g, parade: 'aucune', tenu: true, sonde: false });
    assert.ok(A.tA >= 0 && A.fini === A.tA + 420, `graine ${g} : sans parade, un raid entier (t_A ${A.tA}, raidFini ${A.fini})`);
    const fa = A.evs.find(x => x.e.type === 'raidFini').e;
    if (!fa.sauve) perdus++;
    // avec la parade complète, jouée jusqu'au tic qui suit le verdict de la partie sans parade
    let n0 = -1;
    const B = jouerRaid({ graine: g, parade: 'complete', tenu: true, sonde: false, jusqua: A.fini + 1, monter: s => { n0 = secondChemin(s.monde); } });
    const fb = B.evs.find(x => x.e.type === 'raidFini');
    const { monde, joueur } = B.s, L = monde.L, gEst = monde.gisement[PLAN_RAID.est.y * L + PLAN_RAID.est.x];
    let sauve;
    if (fb) sauve = fb.e.sauve === true;
    else sauve = B.tA < 0 && pontSauve(monde, { coeurs: 1, nGisements: 1, gisements: [gEst] }) && joueur.etat.coeurs.length >= 1;
    if (sauve) sauves++;
    const n1 = secondChemin(monde);
    assert.ok(n0 > 0 && n1 >= 0.9 * n0, `graine ${g} : le second chemin tenu (${n1} cellules sur ${n0} au tic ${monde.tic})`);
    lignes.push(`g${g} sans parade ${fa.sauve ? 'S' : 'T'}, complète ${fb ? (sauve ? 'S' : 'T') : (sauve ? 'sans raid, relié' : 'sans raid, délié')}`);
  }
  assert.ok(perdus >= SEUIL, `sans parade, pont perdu sur ${perdus} graines sur 10 (seuil ${SEUIL}) : ${lignes.join(' ; ')}`);
  assert.ok(sauves >= SEUIL, `parade écrite complète, pont sauvé sur ${sauves} graines sur 10 (seuil ${SEUIL}) : ${lignes.join(' ; ')}`);
});
