// J2-46 Sauvegarde et reprise (cahier du jalon 2, § 3.8 ; lot C2, tâche 1).
// - Le conteneur PLSM de version 2 (sauvegarde.js) : magie « PLSM », versionConteneur = 2, longueur, somme vérifiée ; puis
//   le bloc de campagne (58 octets, disposition du § 3.8, campagne.js) ; puis le tampon de copierEtat tel quel.
// - Dans chaque lieu de l'acte I, 10 tics tirés sur toute la partie enregistrée, et 10 sur toute une campagne : copierEtat
//   puis restaurerPartie, 600 tics rejoués, même empreinte (décision 91 a ; avant, dans [1 ; 1 200] seulement).
// - Une sauvegarde du J1 (version 1, Éveil, tests/donnees/sauvegarde-j1-eveil.plsm) se relit : campagne au rang 0, rien
//   de porté.
// - copierEtat n'alloue rien et tailleEtat est fixe par lieu (processus à part).
// - L'enregistrement de la page (enregistrement.js) écrit ce conteneur avec le bloc de la campagne en cours, le relit à la
//   reprise ; pendant une pause de fantôme ou de pioche, la sauvegarde garde l'état d'avant l'acte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  creerPartie, avancerPartie, copierEtat, tailleEtat, restaurerPartie, empreintePartie, etatPartie, soumettreJoueur, mondeDe,
} from '../src/jeu/partie.js';
import { VERSION_CREUX } from '../src/jeu/creux.js';
import { encoderPartie, decoderPartie, VERSION_CONTENEUR, ENTETE_CONTENEUR } from '../src/jeu/sauvegarde.js';
import { creerCampagne, ecrireBlocCampagne, TAILLE_BLOC_CAMPAGNE, LIEUX_ACTE_I, graineDuLieu, finirLieu } from '../src/jeu/campagne.js';
import { creerEnregistrement } from '../src/jeu/enregistrement.js';
import { creerStockage, supportMemoire } from '../src/jeu/stockage.js';
import { hache, empreinte } from '../src/logique/alea.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));
// Refonte (sprint S1, lot S1-1a) : les essais qui rejouent un journal gelé du J1 ou du J2 prennent les données d'avant S1
// (LIEUX_GELES) ; forme d'avant : LIEUX, partout. Les données livrées ont leur propre essai, « dans chaque lieu … sous les
// données de S1 », sur le journal du Scripté d'aujourd'hui.
const LIEUX_GELES = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, sansS1(LIEUX[n])]));
const journalDe = nom => lire(nom === 'eveil' ? './donnees/j1-01-g1.json' : `./donnees/j2-${nom}-g1.json`).journal;
const ALLOC = fileURLToPath(new URL('./aides/allocations-sauvegarde-j2.mjs', import.meta.url));

// une campagne au rang 3 (La lampe), avec un état porté complet
function campagneFabriquee() {
  const c = creerCampagne({ graine: 0xdeadbeef, lieux: LIEUX });
  c.rang = 3; c.essais = 7;
  c.porte = Object.freeze({
    genome: [0, 1, 0, 2, 0, 0, 1, 0], expressionEnAttente: { locus: 1, allele: 2 }, marques: [0, 0, 0, 0, 0, 0, 0, 3, 1, 0, 2, 0, 0, 1],
    profil: [1, 2, 3, 4, 5, 6, 0, 1, 0, 2, 0, 3], azur: { sort: 'epargnee', humeur: 3 }, devoresAPorter: 0,
  });
  return c;
}
function memoireLocale() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, m };
}

test('J2-46 : le conteneur PLSM 2 (magie, version 2, longueur, somme vérifiée, bloc de campagne, tampon de copierEtat tel quel)', () => {
  assert.equal(VERSION_CONTENEUR, 2);
  assert.equal(ENTETE_CONTENEUR, 16);
  const P = creerPartie(LIEUX.detour, { graine: 3 });
  avancerPartie(P, 40);
  const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon), etat = new Uint8Array(tampon, 0, n);
  const C = campagneFabriquee(), o = encoderPartie(C, etat), v = new DataView(o.buffer, o.byteOffset, o.byteLength);
  assert.ok(o instanceof Uint8Array);
  assert.deepEqual([...o.subarray(0, 4)], [0x50, 0x4C, 0x53, 0x4D], 'magie « PLSM »');
  assert.equal(v.getUint32(4, true), 2, 'versionConteneur = 2');
  assert.equal(v.getUint32(8, true), o.length, 'longueur totale');
  assert.equal(o.length, ENTETE_CONTENEUR + TAILLE_BLOC_CAMPAGNE + n);
  assert.equal(v.getUint32(12, true), empreinte(o.subarray(16)), 'somme vérifiée de tout ce qui suit l\'en-tête');
  // le bloc de campagne à sa disposition (celle d'ecrireBlocCampagne), puis le tampon tel quel
  const bloc = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
  ecrireBlocCampagne(C, bloc, 0);
  assert.deepEqual([...o.subarray(16, 16 + TAILLE_BLOC_CAMPAGNE)], [...new Uint8Array(bloc.buffer)]);
  assert.deepEqual(o.subarray(16 + TAILLE_BLOC_CAMPAGNE), etat);
  assert.equal(v.getUint8(16), 3); assert.equal(v.getUint32(17, true), 0xdeadbeef); assert.equal(v.getUint16(21, true), 7);
  // la relecture : l'en-tête de campagne relu, le tampon rendu en ArrayBuffer propre, l'en-tête de l'état lu
  const r = decoderPartie(o, { lieux: LIEUX });
  assert.equal(r.version, 2);
  assert.deepEqual({ rang: r.campagne.rang, graine: r.campagne.graine, essais: r.campagne.essais }, { rang: 3, graine: 0xdeadbeef, essais: 7 });
  assert.deepEqual(JSON.parse(JSON.stringify(r.campagne.porte)), JSON.parse(JSON.stringify(C.porte)));
  assert.equal(r.campagne.lieux, LIEUX, 'les données des lieux suivent la campagne relue');
  assert.ok(r.etat instanceof ArrayBuffer);
  assert.deepEqual(new Uint8Array(r.etat), etat);
  assert.deepEqual({ nom: r.nom, tic: r.tic }, { nom: 'detour', tic: 40 });
  const R = restaurerPartie(LIEUX.detour, r.etat);
  assert.equal(empreintePartie(R), empreintePartie(P));
  // ce qui est refusé : un octet changé (somme), un fichier tronqué ou trop long, une version inconnue, un bloc faux
  const abime = o.slice(); abime[o.length - 5] ^= 1;
  assert.throws(() => decoderPartie(abime), /somme de contrôle/);
  assert.throws(() => decoderPartie(o.subarray(0, o.length - 1)), /tronqué/);
  const long = new Uint8Array(o.length + 1); long.set(o);
  assert.throws(() => decoderPartie(long), /trop long/);
  const v9 = o.slice(); new DataView(v9.buffer).setUint32(4, 9, true);
  assert.throws(() => decoderPartie(v9), /version du format inconnue/);
  const faux = o.slice(); faux[16] = 9; new DataView(faux.buffer).setUint32(12, empreinte(faux.subarray(16)), true);
  assert.throws(() => decoderPartie(faux), /rang 9/);
  assert.throws(() => decoderPartie(new Uint8Array([1, 2, 3, 4, 5])), /signature/);
});

// Refondu à la décision 91 a (contrôle final du J2, défaut 2 : l'essai passait sur une propriété fausse). Forme d'avant :
// les 10 tics étaient tirés dans [1 ; 1 200] seulement, « const t = 1 + (hache(k, 0x4A2D46 + nom.length * 977 +
// nom.charCodeAt(0)) % 1200) » ; la sauvegarde de Premier contact ne divergeait qu'au-delà du tic 2 000 (sK). Ils sont
// tirés désormais par la même hache sur toute la partie enregistrée, [1 ; durée − 1] (durée du journal : Éveil 4 800,
// Le détour 6 291, Premier contact 4 021, La lampe 4 521) ; l'essai suivant fait de même sur une campagne.
const ticsTires = (graineTirage, duree) => {
  const tics = [];
  for (let k = 0; tics.length < 10; k++) { const t = 1 + (hache(k, graineTirage) % (duree - 1)); if (!tics.includes(t)) tics.push(t); }
  return tics.sort((a, b) => a - b);
};
// une partie jouée tic par tic, état copié aux tics `tics` (avant de les jouer) et empreinte 600 tics plus loin
function sauvegardesDe(P, tics) {
  const copies = new Map(), attendues = new Map(), tampon = new ArrayBuffer(tailleEtat(P));
  const fin = tics[tics.length - 1] + 600;
  for (let t = 0; t <= fin; t++) {
    if (tics.includes(t)) copies.set(t, tampon.slice(0, copierEtat(P, tampon)));
    if (tics.includes(t - 600)) attendues.set(t - 600, empreintePartie(P));
    if (t < fin) assert.equal(avancerPartie(P, 1, { auDela: true }), 1, `le tic ${t} se joue`);
  }
  return { copies, attendues };
}

test('J2-46 : dans chaque lieu, 10 tics tirés : copierEtat puis restaurerPartie, 600 tics rejoués, même empreinte', () => {
  for (const nom of LIEUX_ACTE_I) {
    const lieu = LIEUX_GELES[nom], d = lire(nom === 'eveil' ? './donnees/j1-01-g1.json' : `./donnees/j2-${nom}-g1.json`), journal = d.journal;
    // les 10 tics, tirés de la graine du lieu (hache), sur toute la partie enregistrée
    const tics = ticsTires(0x4A2D46 + nom.length * 977 + nom.charCodeAt(0), d.duree);
    assert.ok(tics[tics.length - 1] > 1200, `${nom} : des tics au-delà de 1 200 (${tics.join(', ')})`);
    const P = creerPartie(lieu, { graine: 1, journal });
    const { copies, attendues } = sauvegardesDe(P, tics);
    for (const t of tics) {
      // le conteneur entier : encodé, relu, restauré
      const r = decoderPartie(encoderPartie(creerCampagne({ graine: 1 }), new Uint8Array(copies.get(t))));
      assert.equal(r.tic, t, `${nom} : tic de l'en-tête`);
      const R = restaurerPartie(lieu, r.etat, { queue: journal.filter(e => e.tic >= t) });
      assert.equal(etatPartie(R).tic, t - 1);
      avancerPartie(R, 600, { auDela: true });
      assert.equal(empreintePartie(R), attendues.get(t), `${nom} : sauvegarde au tic ${t}, 600 tics rejoués`);
    }
  }
});

test('J2-46, S1-13 : dans chaque lieu, sous les données de S1 (service relatif, prise, usure), le journal du Scripté : 10 tics tirés, copierEtat puis restaurerPartie, 600 tics rejoués, même empreinte', () => {
  let usees = 0;
  for (const nom of LIEUX_ACTE_I) {
    const r = jouerScripte(nom, { graine: 1, suivre: (P, ev) => { for (const e of ev) if (e.type === 'epingleUsee') usees++; } });
    const lieu = LIEUX[nom], journal = r.journal, duree = r.issue.tic + 1;
    assert.equal(lieu.service, 'relatif', nom); assert.equal(r.issue.etat, 'gagne', nom);
    const tics = ticsTires(0x4A2D46 + nom.length * 977 + nom.charCodeAt(0), duree);
    const { copies, attendues } = sauvegardesDe(creerPartie(lieu, { graine: 1, journal }), tics);
    for (const t of tics) {
      const R = restaurerPartie(lieu, copies.get(t), { queue: journal.filter(e => e.tic >= t) });
      avancerPartie(R, 600, { auDela: true });
      assert.equal(empreintePartie(R), attendues.get(t), `${nom} : sauvegarde au tic ${t}, 600 tics rejoués`);
    }
  }
  assert.ok(usees > 0, 'des épingles usées dans ces parties');
});

test('J2-46 : une campagne (j2-campagne-g1, Éveil à La lampe, état porté composé par finirLieu), 10 tics tirés sur toute la campagne : le conteneur relu rend la partie 600 tics plus loin et le bloc de la campagne', () => {
  const c = lire('./donnees/j2-campagne-g1.json'), C = creerCampagne({ graine: c.campagne, lieux: LIEUX_GELES });
  const total = c.lieux.reduce((s, b) => s + b.duree, 0);
  const tirages = ticsTires(0x4A2D46 ^ 0xCA9, total);
  let debut = 0, vus = 0;
  for (const b of c.lieux) {
    const tics = tirages.filter(u => u > debut && u < debut + b.duree).map(u => u - debut);
    debut += b.duree;
    const lieu = LIEUX_GELES[b.lieu], bloc = { rang: C.rang, porte: JSON.stringify(C.porte) };
    assert.deepEqual(JSON.parse(bloc.porte), b.porte, `${b.lieu} : l'état porté est celui du journal`);
    if (tics.length > 0) {
      const { copies, attendues } = sauvegardesDe(creerPartie(lieu, { graine: b.graine, porte: C.porte, journal: b.journal }), tics);
      for (const t of tics) {
        const campagneDuLieu = creerCampagne({ graine: c.campagne, lieux: LIEUX_GELES });
        campagneDuLieu.rang = bloc.rang; campagneDuLieu.porte = JSON.parse(bloc.porte);
        const r = decoderPartie(encoderPartie(campagneDuLieu, new Uint8Array(copies.get(t))), { lieux: LIEUX_GELES });
        assert.deepEqual({ nom: r.nom, tic: r.tic, rang: r.campagne.rang }, { nom: b.lieu, tic: t, rang: b.rang }, `${b.lieu} : en-têtes`);
        assert.deepEqual(JSON.parse(JSON.stringify(r.campagne.porte)), JSON.parse(bloc.porte), `${b.lieu} : état porté du bloc`);
        const R = restaurerPartie(lieu, r.etat, { queue: b.journal.filter(e => e.tic >= t) });
        avancerPartie(R, 600, { auDela: true });
        assert.equal(empreintePartie(R), attendues.get(t), `campagne, ${b.lieu} : sauvegarde au tic ${t}, 600 tics rejoués`);
        vus++;
      }
    }
    // le lieu fini comme sur la page (durée enregistrée, puis le tic du choix de la pioche) : l'état porté du suivant
    const F = creerPartie(lieu, { graine: b.graine, porte: C.porte, journal: b.journal });
    avancerPartie(F, b.duree); avancerPartie(F, 1);
    finirLieu(C, F);
  }
  assert.equal(vus, 10);
  assert.equal(C.rang, 4, 'la campagne va jusqu\'au bout');
});

test('J2-46 : une sauvegarde du J1 (version 1, Éveil) se relit : campagne au rang 0, rien de porté', () => {
  const brut = readFileSync(new URL('./donnees/sauvegarde-j1-eveil.plsm', import.meta.url));
  const r = decoderPartie(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength), { lieux: LIEUX });
  assert.equal(r.version, 1);
  assert.deepEqual({ rang: r.campagne.rang, porte: r.campagne.porte, essais: r.campagne.essais }, { rang: 0, porte: null, essais: 0 });
  assert.equal(r.campagne.graine, 1);
  assert.equal(r.campagne.lieux, LIEUX);
  assert.deepEqual({ nom: r.nom, tic: r.tic }, { nom: 'eveil', tic: 600 });
  assert.equal(new DataView(r.etat).getUint32(4, true), 1, 'versionEtat 1');
  const journal = lire('./donnees/j1-01-g1.json').journal;
  const P = restaurerPartie(LIEUX.eveil, r.etat, { queue: journal.filter(e => e.tic >= 600) });
  assert.equal(etatPartie(P).tic, 599);
  avancerPartie(P, 60);
  assert.equal(etatPartie(P).tic, 659);
});

test('J2-46 : copierEtat n\'alloue rien et tailleEtat est fixe par lieu (processus à part, 200 copies par lieu)', () => {
  for (const nom of LIEUX_ACTE_I) {
    const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, nom, '200'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const m = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.ok(m.nouveaux <= 1024, `${nom} : copierEtat alloue ${m.nouveaux} octets sur 200 copies`);
    assert.equal(m.ramassages, 0, `${nom} : aucun ramassage`);
    assert.equal(new Set(m.tailles).size, 1, `${nom} : tailleEtat ${m.tailles.join(', ')} (tic 0, tic 300, autre graine)`);
  }
});

// une partie jouée tic par tic avec l'enregistrement, comme la boucle de la page
function jouer(P, n, E) { for (let i = 0; i < n; i++) { avancerPartie(P, 1); if (E) E.apresTic(P); } }

test('J2-46 : l\'enregistrement de la page écrit un PLSM 2 avec le bloc de la campagne en cours, et le relit à la reprise', async () => {
  const support = supportMemoire(), memoire = memoireLocale();
  let C = campagneFabriquee();
  const E = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'acte1', campagne: () => C });
  const P = creerPartie(LIEUX.lampe, { graine: 5 });
  soumettreJoueur(P, { type: 'appeler', x: 57, y: 60, typeAppel: 'etendue' });
  jouer(P, 120, E);
  await E.attendre();
  // la campagne change après la copie du tic 100 : la sauvegarde garde le bloc de l'instant de la copie
  C = creerCampagne({ graine: 2 });
  await E.attendre();
  const cle = E.derniere().cle, octets = await creerStockage(support).lire(cle);
  assert.ok(octets, `sauvegarde ${cle} écrite`);
  const R = await creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'acte1' }).charger({ lieux: LIEUX });
  assert.ok(R && R.sauvegarde instanceof ArrayBuffer);
  assert.equal(R.version, 2);
  assert.equal(R.tic, 100);
  assert.deepEqual({ rang: R.campagne.rang, graine: R.campagne.graine, essais: R.campagne.essais }, { rang: 3, graine: 0xdeadbeef, essais: 7 });
  assert.deepEqual(R.campagne.porte.azur, { sort: 'epargnee', humeur: 3 });
  assert.equal(R.campagne.lieux, LIEUX);
  const Q = restaurerPartie(LIEUX.lampe, R.sauvegarde, { queue: R.queue });
  const T = creerPartie(LIEUX.lampe, { graine: 5 });
  soumettreJoueur(T, { type: 'appeler', x: 57, y: 60, typeAppel: 'etendue' });
  avancerPartie(T, 100);
  assert.equal(empreintePartie(Q), empreintePartie(T), 'reprise au tic de la sauvegarde');
});

test('J2-46 : pendant une pause de fantôme ou de pioche, la sauvegarde garde l\'état d\'avant l\'acte ; un fantôme n\'est jamais sauvé', async () => {
  const support = supportMemoire(), memoire = memoireLocale();
  const E = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'acte1', campagne: () => creerCampagne({ graine: 4 }) });
  const P = creerPartie(LIEUX.detour, { graine: 1 });
  jouer(P, 100, E);
  await E.attendre();
  assert.equal(E.derniere().tic, 100);
  // la pause du fantôme : la page suspend l'enregistrement ; une sauvegarde forcée ne fait rien. Cinq tics joués avant la
  // pause : la sauvegarde forcée tomberait sur un autre tic que la dernière (sinon l'assertion ne mord pas, contre-c2.md,
  // mutation 3)
  avancerPartie(P, 5);
  E.suspendre(true);
  assert.equal(E.suspendu(), true);
  await E.sauver(P);
  assert.equal(E.derniere().tic, 100, 'rien d\'écrit pendant la pause du fantôme');
  E.suspendre(false);
  avancerPartie(P, 15);
  await E.sauver(P);
  assert.equal(E.derniere().tic, 120, 'la pause finie, la sauvegarde reprend (au tic à reprendre : 120 tics joués)');
  // la pioche ouverte (La lampe gagnée, journal de la graine 1 sans son choix) : aucune sauvegarde pendant la pause
  const journal = journalDe('lampe').filter(e => !(e.commande && e.commande.type === 'pioche'));
  const L = creerPartie(LIEUX.lampe, { graine: 1, journal });
  for (let t = 0; t < 7200 && !etatPartie(L).pioche; t++) avancerPartie(L, 1);
  assert.equal(etatPartie(L).pioche, true, 'la pioche de La lampe s\'ouvre');
  const F = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'lampe-pioche', campagne: () => creerCampagne({ graine: 4 }) });
  await F.sauver(L);
  assert.equal(F.derniere(), null, 'aucune sauvegarde pioche ouverte');
});

// Trouvé par le harnais des moteurs du J2 (J2-45, décision 90 h) : la campagne de graine 1 joue Le détour à la graine
// graineDuLieu(1, 1) = 3 332 643 033, au-delà de 2^31 ; l'en-tête de l'état creux doit la relire telle quelle.
test('J2-46 : une partie de campagne dont la graine dépasse 2^31 (Le détour, graineDuLieu(1, 1)) se sauve, se relit et se restaure à l\'identique', () => {
  const graine = graineDuLieu(1, 1);
  assert.ok(graine >= 2 ** 31, `graine ${graine}`);
  const journal = lire('./donnees/j2-campagne-g1.json').lieux[1].journal;
  const P = creerPartie(LIEUX.detour, { graine, journal });
  avancerPartie(P, 300);
  const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon);
  const r = decoderPartie(encoderPartie(creerCampagne({ graine: 1 }), new Uint8Array(tampon, 0, n)), { lieux: LIEUX });
  assert.equal(r.tic, 300);
  const R = restaurerPartie(LIEUX.detour, r.etat, { queue: journal.filter(e => e.tic >= 300) });
  avancerPartie(P, 300); avancerPartie(R, 300);
  assert.equal(empreintePartie(R), empreintePartie(P));
});

// Décision 91 a (contrôle final du J2, défaut 1) : `monde.travail.sK`, la satisfaction de chaque nutriment au dernier
// transport (transport.js), est lue au tic suivant par le contact (tenue R) et la demande de contact ; l'état creux de
// version 2 ne la gardait pas. Contre-exemple du contrôle : Premier contact, journal j2-contact-g1, une sauvegarde prise
// au tic 2 700 ou 3 000, encodée, décodée, restaurée puis rejouée 600 tics, rendait une autre empreinte (3165269432 contre
// 2035429510 ; 356134084 contre 1378603135). L'état passe à la version 3 (sK sauvé) ; l'empreinte ne change pas.
const premierContact = () => lire('./donnees/j2-contact-g1.json');

test('J2-46 : Premier contact, journal j2-contact-g1, sauvegardes aux tics 2 700 et 3 000 (contre-exemple du contrôle final), 600 tics rejoués, même empreinte', () => {
  const d = premierContact(), lieu = LIEUX_GELES.contact, tics = [2700, 3000];
  const P = creerPartie(lieu, { graine: d.graine, journal: d.journal }), copies = new Map(), attendues = new Map();
  const tampon = new ArrayBuffer(tailleEtat(P)), fin = tics[tics.length - 1] + 600;
  for (let t = 0; t <= fin; t++) {
    if (tics.includes(t)) copies.set(t, tampon.slice(0, copierEtat(P, tampon)));
    if (tics.includes(t - 600)) attendues.set(t - 600, empreintePartie(P));
    if (t < fin) avancerPartie(P, 1, { auDela: true });
  }
  for (const t of tics) {
    const r = decoderPartie(encoderPartie(creerCampagne({ graine: 1 }), new Uint8Array(copies.get(t))), { lieux: LIEUX_GELES });
    assert.equal(r.tic, t);
    const R = restaurerPartie(lieu, r.etat, { queue: d.journal.filter(e => e.tic >= t) });
    avancerPartie(R, 600, { auDela: true });
    assert.equal(empreintePartie(R), attendues.get(t), `Premier contact : sauvegarde au tic ${t}, 600 tics rejoués`);
  }
});

// Refondu au lot C1 du jalon 3 (J3-02 : les champs de l'acte II entrent dans l'état creux, version 4 ; les versions 1 à 3 se
// relisent) ; la forme d'avant : « l'état creux est de version 3 … assert.equal(VERSION_CREUX, 3) … getUint32(4, true), 3,
// 'versionEtat 3 à l'en-tête' ». La propriété éprouvée (sK gardé tel quel, l'empreinte ne le lit pas) est inchangée.
// Refondu au lot R5 du jalon 3 (décision 101 e : etatJ2.prise par paire, l'état creux passe à la version 5) ; la forme
// d'avant : « l'état creux est de version 4 (3 avant l'acte II) … assert.equal(VERSION_CREUX, 4) … getUint32(4, true), 4,
// 'versionEtat 4 à l'en-tête' ».
// Refondu au lot S1-1a du sprint S1 (docs/v2/s1/SPEC.md § 2 : epingleDabord, tenuesEpingles, sansProgres… entrent dans
// l'état creux, version 6 ; les versions 1 à 5 se relisent) ; la forme d'avant : « l'état creux est de version 5 (4 avant
// la prise par paire, 3 avant l'acte II) … assert.equal(VERSION_CREUX, 5) … getUint32(4, true), 5, 'versionEtat 5 à
// l'en-tête' ». La propriété éprouvée (sK gardé tel quel, l'empreinte ne le lit pas) est inchangée.
test('J2-46 : l\'état creux est de version 6 (5 avant le sprint S1, 4 avant la prise par paire, 3 avant l\'acte II) et garde monde.travail.sK tel quel ; l\'empreinte ne le lit pas', () => {
  assert.equal(VERSION_CREUX, 6);
  const d = premierContact(), P = creerPartie(LIEUX.contact, { graine: d.graine, journal: d.journal });
  avancerPartie(P, 2700, { auDela: true });
  const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon);
  assert.equal(new DataView(tampon).getUint32(4, true), 6, 'versionEtat 6 à l\'en-tête');
  const R = restaurerPartie(LIEUX.contact, tampon.slice(0, n), { queue: d.journal.filter(e => e.tic >= 2700) });
  const a = mondeDe(P).travail.sK, b = mondeDe(R).travail.sK;
  assert.equal(b.length, a.length);
  for (let k = 0; k < a.length; k++) {
    assert.ok(a[k].some(v => v !== 0), `sK[${k}] porte des valeurs au tic 2 700`);
    assert.deepEqual(b[k], a[k], `sK[${k}] restauré`);
  }
  // l'empreinte (journaux enregistrés) ne change pas : elle ne lit pas sK
  const e = empreintePartie(P), garde = a.map(t => t.slice());
  for (const t of a) t.fill(0.25);
  assert.equal(empreintePartie(P), e, 'empreinte indépendante de sK');
  a.forEach((t, k) => t.set(garde[k]));
});

test('J2-46 : un état de version 2 (Premier contact, tic 1 000, tests/donnees/sauvegarde-j2-contact-v2.plsm) se relit et rend la partie 600 tics plus loin', () => {
  const brut = readFileSync(new URL('./donnees/sauvegarde-j2-contact-v2.plsm', import.meta.url));
  const r = decoderPartie(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength), { lieux: LIEUX });
  assert.equal(new DataView(r.etat).getUint32(4, true), 2, 'versionEtat 2');
  assert.deepEqual({ nom: r.nom, tic: r.tic }, { nom: 'contact', tic: 1000 });
  // Refondu par la décision 72 du J3 : l'état de version 2 porte l'état du lieu de son temps, fin datée à 7 200 comprise
  // (monde.etat.lieu.fin, que l'empreinte hache) ; contact.json finit désormais à 6 000 et le journal j2-contact-g1,
  // réenregistré sous cette fin avec les mêmes commandes, porte d'autres empreintes. L'état relu se compare donc à la partie
  // du journal rejouée sous la fin de 7 200, écrite ici (contact7200), aux tics 1 000 et 1 600. Ancienne forme :
  // R restauré sous LIEUX.contact, comparé à d.empreintes[99] puis d.empreintes[159].
  // (Commentaire corrigé par la décision 76 (h) du J3, mineur m1 de contre-t5.md : contact7200 ne fait rien à R, l'état
  // restauré garde la fin de sa sauvegarde, quel que soit le lieu passé à restaurerPartie (la sauvegarde fait foi) ; il
  // ne sert qu'à Q, la partie neuve rejouée du journal, qui doit se jouer sous la fin de 7 200 de la sauvegarde. Essai de
  // la règle : « décision 76 (h) du J3 », plus bas.)
  const contact7200 = { ...LIEUX_GELES.contact, fin: 7200 };
  const d = premierContact(), R = restaurerPartie(contact7200, r.etat, { queue: d.journal.filter(e => e.tic >= 1000) });
  const Q = creerPartie(contact7200, { graine: d.graine, journal: d.journal });
  avancerPartie(Q, 1000, { auDela: true });
  assert.equal(empreintePartie(R), empreintePartie(Q), 'empreinte de la partie du journal au tic 1 000 (fin de 7 200)');
  avancerPartie(R, 600, { auDela: true }); avancerPartie(Q, 600, { auDela: true });
  assert.equal(empreintePartie(R), empreintePartie(Q), 'empreinte de la partie du journal au tic 1 600 (fin de 7 200)');
});

// Décision 76 (h) du J3 : une partie reprend la fin de son état sauvegardé (la sauvegarde fait foi, comme pour toute
// donnée de lieu figée au départ). La sauvegarde du J2 (version 2, Premier contact au tic 1 000, faite sous la fin de
// 7 200) restaurée sous contact.json d'aujourd'hui (fin 6 000) garde la fin de 7 200 : jouée sans commande, elle passe le
// tic 6 000 en cours et finit gagnée au tic 6 290 (sous la fin de 6 000, elle aurait été perdue au tic 5 999). Une partie
// neuve prend la fin de contact.json : 6 000 ; le novice privé de Trancher (graine 2) y perd par la fin datée au tic 5 999.
// Et l'état d'une partie neuve, restauré avec un lieu à 7 200, garde 6 000. Mutation : restaurerPartie qui relit la fin
// dans le lieu passé (monde.etat.lieu.fin = source.fin après restaurer) fait échouer cet essai.
test('décision 76 (h) du J3 : une sauvegarde d\'avant la décision 72 garde sa fin de 7 200 (la sauvegarde fait foi) ; une partie neuve finit à 6 000', { timeout: 120000 }, async () => {
  const { creerExpertPrive } = await import('../tools/arene-j2.mjs');
  assert.equal(LIEUX.contact.fin, 6000);
  const brut = readFileSync(new URL('./donnees/sauvegarde-j2-contact-v2.plsm', import.meta.url));
  const r = decoderPartie(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength), { lieux: LIEUX });
  const R = restaurerPartie(LIEUX.contact, r.etat, { queue: [] });
  assert.equal(mondeDe(R).etat.lieu.fin, 7200, 'la fin relue est celle de la sauvegarde');
  avancerPartie(R, 6001 - mondeDe(R).tic);
  assert.equal(etatPartie(R).etat, 'enCours', 'au tic 6 001, la partie restaurée est encore en cours');
  while (etatPartie(R).etat === 'enCours' && mondeDe(R).tic < 7300) avancerPartie(R, 10);
  const fR = etatPartie(R);
  assert.deepEqual([fR.etat, fR.tic, fR.cause], ['gagne', 6290, 'objectif'], 'gagnée après 6 000, sous sa fin de 7 200');
  // une partie neuve : la fin de contact.json, 6 000 ; le novice privé de Trancher perd par la fin datée
  // (refondu au lot S1-1b, décision 151 b : sous le siège sans brèche, ce novice, qui ne coupe pas, gagne au tic 2 520 ; il
  // joue ici la règle d'avant (`siege` « breche »), la fin restant celle de contact.json. Forme d'avant : « creerPartie(
  // LIEUX.contact, { graine: 1 }) »)
  // (refondu, lot T2b-1a, décisions 182 a et 191 a : à la graine 1 ce novice gagne maintenant au tic 4 860 ; à la graine 2 il perd par la fin datée. Forme d'avant : « { graine: 1 } »)
  // (décision 253 a : avec 24 S par cellule au centre, il meurt de faim à la graine 2, au tic 5 675 ; à la graine 1 il perd par la fin datée. Forme d'avant : « { graine: 2 } »)
  const Q = creerPartie({ ...LIEUX.contact, objectif: { ...LIEUX.contact.objectif, siege: 'breche' } }, { graine: 1 });
  assert.equal(mondeDe(Q).etat.lieu.fin, 6000);
  const X = creerExpertPrive(1, ['coupe']);
  while (etatPartie(Q).etat === 'enCours' && mondeDe(Q).tic < 7300) { X.avant(Q); if (avancerPartie(Q, 1) === 0) break; X.apres(Q); }
  const fQ = etatPartie(Q);
  assert.deepEqual([fQ.etat, fQ.tic, fQ.cause], ['perdu', 5999, 'finDatee'], 'partie neuve : fin datée au tic 5 999');
  // l'état d'une partie neuve restauré avec un lieu à 7 200 garde 6 000 : le lieu passé n'y fait rien
  const N = creerPartie(LIEUX.contact, { graine: 2 });
  avancerPartie(N, 60);
  const tampon = new ArrayBuffer(tailleEtat(N)), n = copierEtat(N, tampon);
  const N2 = restaurerPartie({ ...LIEUX.contact, fin: 7200 }, tampon.slice(0, n), { queue: [] });
  assert.equal(mondeDe(N2).etat.lieu.fin, 6000);
});

// Décision 101 (e) du J3, lot R5 : `etatJ2.prise` devient par paire (5 nombres, indice = l'organisme qui a pris ; partie 2
// § 2.7) et l'état creux passe à la version 5. Un état de version 4 ou moins porte un seul cumul, la matière que le joueur
// a prise (décision 45 du J2 : seul le joueur y comptait) : il se relit à l'indice du joueur, et rien n'est perdu (même
// empreinte que la partie d'où il vient). L'état de version 4 est fabriqué : la prise remise en un nombre, l'en-tête à 4.
test('décision 101 (e) : un état de version 4, où la prise est un seul nombre, se relit à l\'indice du joueur, sans perte', () => {
  const d = premierContact(), P = creerPartie(LIEUX_GELES.contact, { graine: d.graine, journal: d.journal });
  avancerPartie(P, 1500, { auDela: true });
  const az = mondeDe(P).organismes[2], p = az.etatJ2.prise[1];
  assert.ok(p > 0, `Azur a perdu du S au joueur (prise[1] = ${p})`);
  assert.deepEqual([...az.etatJ2.prise].map((v, a) => (a === 1 ? 0 : v)), [0, 0, 0, 0, 0], 'seul le joueur a pris à Azur');
  const e = empreintePartie(P), garde = az.etatJ2.prise;
  az.etatJ2.prise = p;
  // (refonte du lot S1-1a : un état de version 4 n'a pas les champs de S1, écrits depuis la version 6 ; ils sont ôtés de la
  // liste des champs le temps de l'écrire. Forme d'avant : la prise et l'en-tête seuls)
  const champs = mondeDe(P).champsOrganisme, tous = champs.slice();
  champs.splice(0, champs.length, ...tous.filter(c => !c.s1));
  assert.ok(champs.length < tous.length);
  const tampon = new ArrayBuffer(tailleEtat(P)), nb = copierEtat(P, tampon);
  champs.splice(0, champs.length, ...tous);
  az.etatJ2.prise = garde;
  new DataView(tampon).setUint32(4, 4, true);
  const R = restaurerPartie(LIEUX_GELES.contact, tampon.slice(0, nb), { queue: d.journal.filter(x => x.tic >= 1500) });
  assert.deepEqual([...mondeDe(R).organismes[2].etatJ2.prise], [0, p, 0, 0, 0], 'relue à l\'indice du joueur');
  assert.equal(empreintePartie(R), e, 'même empreinte que la partie d\'où vient l\'état');
  avancerPartie(P, 300, { auDela: true }); avancerPartie(R, 300, { auDela: true });
  assert.equal(empreintePartie(R), empreintePartie(P), '300 tics plus loin');
});

// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 2.1 à § 2.4) : les champs d'organisme du service des épingles entrent dans
// l'état creux, dont les tableaux sont rangés sans leur nom : la version passe à 6 et un état de version 5 se relit sans
// eux, à leur valeur de chargement. Et la sauvegarde fait foi (décision 76 h) : l'Éveil d'avant S1, relu sous eveil.json
// d'aujourd'hui, garde la règle « max », sans usure ni jeton de plus, et finit comme il aurait fini. L'état est figé par
// tools/figer-sauvegarde-j3-v5.mjs avec le code de 54d09c8.
test('S1-13 : un état de version 5 (Éveil, tic 500, tests/donnees/sauvegarde-j3-eveil-v5.plsm) se relit, garde la règle « max » et rend la partie 600 tics plus loin', () => {
  const brut = readFileSync(new URL('./donnees/sauvegarde-j3-eveil-v5.plsm', import.meta.url));
  const r = decoderPartie(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength), { lieux: LIEUX });
  assert.equal(new DataView(r.etat).getUint32(4, true), 5, 'versionEtat 5');
  assert.deepEqual({ nom: r.nom, tic: r.tic }, { nom: 'eveil', tic: 500 });
  const d = lire('./donnees/j1-01-g1.json'), avant = sansS1(LIEUX.eveil);
  const R = restaurerPartie(LIEUX.eveil, r.etat, { queue: d.journal.filter(e => e.tic >= 500) }), org = mondeDe(R).organismes[1];
  assert.equal(empreintePartie(R), 763049773, 'l\'empreinte écrite par l\'outil au tic 500');
  assert.deepEqual([org.epingleDabord.length, org.epingleDabord[0]], [1, 0], 'd\'abord : aucune');
  assert.deepEqual([...org.tenuesEpingles, ...org.sansProgres], Array(12).fill(0), 'tenues et compteurs à leur valeur de chargement');
  assert.equal(mondeDe(R).etatJ2.lieu.service, undefined, 'la règle « max » de la sauvegarde');
  assert.equal(org.etat.jetons.length, 2);
  const Q = creerPartie(avant, { graine: d.graine, journal: d.journal });
  avancerPartie(Q, 500, { auDela: true });
  assert.equal(empreintePartie(Q), 763049773, 'la partie du journal au tic 500, sur l\'Éveil sans les données de S1');
  avancerPartie(R, 600, { auDela: true }); avancerPartie(Q, 600, { auDela: true });
  assert.equal(empreintePartie(R), empreintePartie(Q), '600 tics plus loin');
});
