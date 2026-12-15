// Le pilote de la page en mode fil (cahier du J3, partie 1 § 5.5 ; lot C4 ; J3-13 b). La page du banc du J1
// (src/jeu/principal.js, ?banc&fil=1) ne joue plus les tics elle-même : l'horloge reste au fil principal et demande
// avancer(n) au fil de la logique ; l'automate du banc (politique de B0) décide sur la trame de chaque tic où l'arène le
// fait décider. Le pilote (src/jeu/pilote-fil.js, sans DOM) porte cette part de la boucle pour qu'elle s'essaie sous Node :
// - prochaineDecision : les tics à jouer jusqu'au prochain tic de décision de la politique (n est coupé là) ;
// - le pilote, sur un fil Node (tools/fil-node.mjs) puis sur le portail local, rend les mêmes trames, octet par octet,
//   que la boucle du J1 (un tic, la trame, la politique, ses commandes) aux tics 600 et 1 200, graines 1 à 3, quelle que
//   soit la façon de découper les tics (n irréguliers) ; le même journal ;
// - le pilote rend chaque tampon de trame qu'il a fini de lire (aucun tampon perdu : le fil n'attend jamais) et garde
//   l'état et les mesures de la dernière réponse (la page les lit pour info() et la carte de fin).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ouvrirPortail } from '../src/jeu/portail.js';
import { filNode } from '../tools/fil-node.mjs';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, journal } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { politiqueMinimale } from '../src/interface/automates/politique-minimale.js';
import { creerPiloteFil, prochaineDecision, POLITIQUES_BANC } from '../src/jeu/pilote-fil.js';

const hache = u8 => createHash('sha256').update(u8).digest('hex');
const REFERENCE = Object.freeze({ scene: 'reference', joueur: false });

// la boucle du J1 (principal.js, jouerTic et decider) : un tic, la trame lue, la politique minimale aux tics ≡ 9 mod 10
function boucleJ1(graine, jalons) {
  const P = creerPartie(REFERENCE, { graine });
  const lecteur = creerLecteur(), distances = new Int32Array(1 << 16), sortie = [];
  let prise = null;
  const empreintes = {};
  for (let k = 0; k <= jalons[jalons.length - 1]; k++) {
    if (avancerPartie(P, 1, { auDela: true }) === 0) break;
    const t = prendreTrame(P);
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t;
    const vue = lecteur.lire(t.buffer);
    if (vue.tic % 10 === 9) {
      distancesCorps(vue, distances);
      const n = politiqueMinimale(vue, distances, sortie);
      for (let a = 0; a < n; a++) soumettreJoueur(P, sortie[a]);
    }
    if (jalons.includes(vue.tic)) empreintes[vue.tic] = hache(new Uint8Array(t.buffer));
  }
  return { empreintes, journal: journal(P) };
}

test('prochaineDecision : les tics jusqu\'au prochain tic de décision (au moins 1), Infinity sans politique', () => {
  const m = POLITIQUES_BANC.minimal, e = POLITIQUES_BANC.eveil;
  assert.deepEqual([m.periode, m.reste, e.periode, e.reste], [10, 9, 60, 59]);
  assert.equal(prochaineDecision(0, m), 9);
  assert.equal(prochaineDecision(5, m), 4);
  assert.equal(prochaineDecision(9, m), 10);
  assert.equal(prochaineDecision(18, m), 1);
  assert.equal(prochaineDecision(59, e), 60);
  assert.equal(prochaineDecision(60, e), 59);
  assert.equal(prochaineDecision(123, null), Infinity);
});

for (const mode of ['fil', 'local']) {
  test(`le pilote (${mode}) rend les trames et le journal de la boucle du J1, politique minimale, graines 1 à 3, tics 600 et 1 200`, async () => {
    const jalons = [600, 1200];
    for (const graine of [1, 2, 3]) {
      const attendu = boucleJ1(graine, jalons);
      const portail = await ouvrirPortail({ mode, fabrique: filNode });
      try {
      assert.equal(portail.mode, mode);
      const vus = {};
      const pilote = creerPiloteFil({
        portail, politique: POLITIQUES_BANC.minimal, auDela: true,
        surTrame: (vue, prise) => { if (jalons.includes(vue.tic)) vus[vue.tic] = hache(new Uint8Array(prise.buffer)); },
      });
      await pilote.demarrer(REFERENCE, { graine });
      assert.equal(pilote.vue().tic, 0, 'la trame du tic 0');
      // des n irréguliers : la politique coupe chaque demande à son prochain tic de décision
      const pas = [1, 7, 60, 13, 250, 2];
      let k = 0;
      while (pilote.vue().tic < 1200) {
        // chaque demande s'arrête au plus au jalon suivant (600, puis 1 200), où la trame est relevée
        const jalon = jalons.find(t => t > pilote.vue().tic);
        const demande = Math.min(pas[k++ % pas.length], jalon - pilote.vue().tic);
        const r = await pilote.avancer(demande);
        assert.ok(r.joues > 0 && r.joues <= demande, 'des tics joués, pas plus que demandé');
        if (r.joues < demande) assert.equal(pilote.vue().tic % 10, 9, `une demande coupée s'arrête à un tic de décision (tic ${pilote.vue().tic})`);
      }
      for (const t of jalons) assert.equal(vus[t], attendu.empreintes[t], `graine ${graine}, mode ${mode} : trame du tic ${t}`);
      assert.deepEqual(await portail.journal(), attendu.journal, `graine ${graine} : même journal`);
      assert.equal(pilote.etat().tic, 1200, 'l\'état de la dernière réponse');
      assert.equal(typeof pilote.mesures().tramesSautees, 'number', 'les mesures de la dernière réponse');
      assert.ok(pilote.duree() >= 0, 'la durée des tics dans le fil');
      } finally { await portail.fermer(); }   // un échec ne laisse pas le fil ouvert (le fichier d'essais sort)
    }
  });
}

test('le pilote rend chaque tampon lu : 200 demandes d\'un tic sur un fil à 3 tampons n\'attendent jamais', async () => {
  const portail = await ouvrirPortail({ mode: 'fil', fabrique: filNode });
  const pilote = creerPiloteFil({ portail, politique: null, auDela: true });
  await pilote.demarrer(REFERENCE, { graine: 1 });
  for (let i = 0; i < 200; i++) {
    const r = await Promise.race([pilote.avancer(1), new Promise(ok => setTimeout(() => ok(null), 5000))]);
    assert.notEqual(r, null, `la demande ${i} répond (aucun tampon perdu)`);
  }
  assert.equal(pilote.vue().tic, 200);
  assert.equal(pilote.occupe(), false);
  await portail.fermer();
});

test('le pilote refuse deux demandes à la fois (la page attend la réponse avant d\'en faire une autre)', async () => {
  const portail = await ouvrirPortail({ mode: 'local' });
  const pilote = creerPiloteFil({ portail, politique: null });
  await pilote.demarrer(REFERENCE, { graine: 1 });
  const a = pilote.avancer(5);
  assert.equal(pilote.occupe(), true);
  await assert.rejects(pilote.avancer(1), /déjà/);
  await a;
  assert.equal(pilote.occupe(), false);
  await portail.fermer();
});
