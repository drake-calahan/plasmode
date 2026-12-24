// PLASMODE v2 — l'outil qui fige tests/donnees/sauvegarde-j2-contact-v2.plsm (un conteneur PLSM 2 dont l'état creux est
// de versionEtat 2, que relit tests/sauvegarde-j2.test.mjs depuis que l'état passe à la version 3, décision 91 a) :
// Premier contact, journal enregistré j2-contact-g1 (en entier : la partie le porte), 1 000 tics, l'état écrit par
// copierEtat du code qu'on lui donne, puis rangé par encoderPartie avec le bloc d'une campagne de graine 1.
// Le code donné est celui de j2 à a4197af (`git archive a4197af | tar -x -C <dossier>`), qui écrit versionEtat 2.
//
//   node tools/figer-sauvegarde-j2-v2.mjs <dossier du code> <journal j2-contact-g1.json> <sortie.plsm>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

import { sansS1 } from './moteurs/lieux-s1.js';
const [racine, fichierJournal, sortie] = process.argv.slice(2);
if (!racine || !fichierJournal || !sortie) {
  console.error('usage : node tools/figer-sauvegarde-j2-v2.mjs <dossier du code> <journal.json> <sortie.plsm>');
  process.exit(2);
}
const R = resolve(racine), TIC = 1000;
const { creerPartie, avancerPartie, copierEtat, tailleEtat, empreintePartie } = await import(pathToFileURL(join(R, 'src/jeu/partie.js')).href);
const { encoderPartie } = await import(pathToFileURL(join(R, 'src/jeu/sauvegarde.js')).href);
const { creerCampagne } = await import(pathToFileURL(join(R, 'src/jeu/campagne.js')).href);
const lieu = sansS1(JSON.parse(readFileSync(join(R, 'src/logique/lieux/contact.json'), 'utf8')));   // (figée avant le sprint S1)
const d = JSON.parse(readFileSync(fichierJournal, 'utf8'));
const P = creerPartie(lieu, { graine: d.graine, journal: d.journal });
avancerPartie(P, TIC, { auDela: true });
const tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon);
const octets = encoderPartie(creerCampagne({ graine: 1 }), new Uint8Array(tampon, 0, n));
writeFileSync(sortie, octets);
console.log(`${sortie} : ${octets.byteLength} octets, versionEtat ${new DataView(tampon).getUint32(4, true)}, empreinte au tic ${TIC} ${empreintePartie(P)}`);
