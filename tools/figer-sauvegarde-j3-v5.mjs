// PLASMODE v2 — l'outil qui fige tests/donnees/sauvegarde-j3-eveil-v5.plsm (un conteneur PLSM 2 dont l'état creux est de
// versionEtat 5, que relit tests/sauvegarde-j2.test.mjs depuis que l'état passe à la version 6 : les champs d'organisme du
// sprint S1, lot S1-1a) : l'Éveil d'avant S1, journal enregistré j1-01-g1 (en entier : la partie le porte), 500 tics (deux
// épingles posées), l'état écrit par copierEtat du code qu'on lui donne, puis rangé par encoderPartie avec le bloc d'une
// campagne de graine 1. Le code donné est celui de j3 à 54d09c8 (`git archive 54d09c8 | tar -x -C <dossier>`), qui écrit
// versionEtat 5.
//
//   node tools/figer-sauvegarde-j3-v5.mjs <dossier du code> <journal j1-01-g1.json> <sortie.plsm>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { sansS1 } from './moteurs/lieux-s1.js';

const [racine, fichierJournal, sortie] = process.argv.slice(2);
if (!racine || !fichierJournal || !sortie) {
  console.error('usage : node tools/figer-sauvegarde-j3-v5.mjs <dossier du code> <journal.json> <sortie.plsm>');
  process.exit(2);
}
const R = resolve(racine), TIC = 500;
const { creerPartie, avancerPartie, copierEtat, tailleEtat, empreintePartie } = await import(pathToFileURL(join(R, 'src/jeu/partie.js')).href);
const { encoderPartie } = await import(pathToFileURL(join(R, 'src/jeu/sauvegarde.js')).href);
const { creerCampagne } = await import(pathToFileURL(join(R, 'src/jeu/campagne.js')).href);
const lieu = sansS1(JSON.parse(readFileSync(join(R, 'src/logique/lieux/eveil.json'), 'utf8')));   // (figée avant le sprint S1)
const d = JSON.parse(readFileSync(fichierJournal, 'utf8'));
const P = creerPartie(lieu, { graine: d.graine, journal: d.journal });
avancerPartie(P, TIC, { auDela: true });
const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon);
const octets = encoderPartie(creerCampagne({ graine: 1 }), new Uint8Array(tampon, 0, n));
writeFileSync(sortie, octets);
console.log(`${sortie} : ${octets.byteLength} octets, versionEtat ${new DataView(tampon).getUint32(4, true)}, empreinte au tic ${TIC} ${empreintePartie(P)}`);
