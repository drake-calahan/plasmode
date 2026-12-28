// PLASMODE v2 — l'outil qui fige tests/donnees/sauvegarde-j1-eveil.plsm (l'état de versionEtat 1 que relit
// tests/jumelle.test.mjs) : Éveil, graine 1, le journal enregistré j1-01-g1 (en entier : la partie le porte), 600 tics,
// l'état creux écrit par copierEtat du code qu'on lui donne, puis rangé par encoder ({ format, nom, tic, octets }).
// Le code donné est celui du J1 (60dcf09, `git archive 60dcf09 | tar -x -C <dossier>`), qui écrit versionEtat 1 ; sur
// 60dcf09 tel quel, l'outil rend le fichier figé à la tâche 1 du lot 0a octet pour octet. Décision 53 du cahier du J2 :
// le fichier est réenregistré par le même code du J1 sous le pavage centré de blocDe (c8c7827), seul changement.
//
//   node tools/figer-sauvegarde-j1.mjs <dossier du code du J1> <journal j1-01-g1.json> <sortie.plsm>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { sansS1 } from './moteurs/lieux-s1.js';

const [racine, fichierJournal, sortie] = process.argv.slice(2);
if (!racine || !fichierJournal || !sortie) {
  console.error('usage : node tools/figer-sauvegarde-j1.mjs <dossier du code du J1> <journal.json> <sortie.plsm>');
  process.exit(2);
}
const R = resolve(racine), TIC = 600;
const { creerPartie, avancerPartie, copierEtat, tailleEtat, empreintePartie } = await import(pathToFileURL(join(R, 'src/jeu/partie.js')).href);
const { encoder } = await import(pathToFileURL(join(R, 'src/jeu/sauvegarde.js')).href);
const lieu = sansS1(JSON.parse(readFileSync(join(R, 'src/logique/lieux/eveil.json'), 'utf8')));   // (figée avant le sprint S1)
const journal = JSON.parse(readFileSync(fichierJournal, 'utf8')).journal;
const P = creerPartie(lieu, { graine: 1, journal });
avancerPartie(P, TIC, { auDela: true });
const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon);
const octets = encoder({ format: 'creux', nom: lieu.nom, tic: TIC, octets: new Uint8Array(tampon, 0, n) });
writeFileSync(sortie, octets);
console.log(`${sortie} : ${octets.byteLength} octets, versionEtat ${new DataView(tampon).getUint32(4, true)}, empreinte au tic ${TIC} ${empreintePartie(P)}`);
