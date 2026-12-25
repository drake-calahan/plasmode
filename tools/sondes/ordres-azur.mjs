// PLASMODE v2 — les ordres d'Azur dans les parties des joueurs neufs (décision 186 i du cahier du J3 ; tâche S1-2f). Une partie jouée se rejoue par la
// graine et les ordres du joueur tant que la conduite d'Azur est celle du jour où il a joué ; le jour où elle change (171, 175 à 179), la partie n'est plus
// la sienne. Cette sonde rejoue son journal sur une copie du dépôt à la version qu'il a jouée, note ce qu'Azur y ordonne à l'étape « rivales » du tic, et
// une empreinte de toutes les cellules tous les dix tics, dans tests/donnees/neuf-<joueur>-contact-<graine>.json (`azur`, `empreintes`). Le rejeu
// (tests/aides/rejeu-neuf.mjs) les rend tels quels, sa conduite muette ; tests/rejeu-neuf.test.mjs compare les empreintes.
//
//   git worktree add --detach /tmp/regle-0686d939 0686d939 ; node tools/sondes/ordres-azur.mjs /tmp/regle-0686d939 e 21 [--ecrire]
//
// Une ligne d'`azur` : [tic, acte]. L'acte est une commande de l'organisme 2, jouée par l'exécuteur de la règle ({ type: 'appeler', x, y, … }), ou
// { annonce: rang, … } (une ligne de ses télégraphes écrite, et dite), { echue: rang } (la même, vidée), { dit: événement } (un refus, une annonce tombée).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { empreinteCellules, PAS_EMPREINTE } from '../../tests/aides/rejeu-neuf.mjs';

const AZUR = 2;
/** Rejoue la partie `d` ({ lieu, graine, fin, ordres }) sur les sources de `copie` et rend `{ azur, empreintes }`. */
export async function releverAzur(copie, d) {
  const module = p => import(pathToFileURL(resolve(copie, p)).href);
  const { creerPartie, avancerPartie, soumettreJoueur, mondeDe } = await module('src/jeu/partie.js');
  const lieu = JSON.parse(readFileSync(resolve(copie, `src/logique/lieux/${d.lieu}.json`), 'utf8')), P = creerPartie(lieu, { graine: d.graine }), m = mondeDe(P);
  const azur = [], empreintes = [], etape = m.etapes.find(e => e.nom === 'rivales'), decide = etape.fonction, dits = [];
  let dedans = false;
  for (const type of Object.keys(m.executeurs)) {
    const joue = m.executeurs[type];
    m.executeurs[type] = (monde, c) => {
      if (dedans) { const { org, ...acte } = c; if (org !== AZUR) throw new Error(`un ordre de l'organisme ${org} à l'étape des rivales`); azur.push([monde.tic, acte]); }
      const n = monde.evenements.length; joue(monde, c); if (dedans) dits.push([n, monde.evenements.length]);
    };
  }
  etape.fonction = monde => {
    const E = monde.evenements, T = monde.organismes[AZUR].etatJ2.telegraphes, avant = T.map(l => ({ ...l })), n = E.length, debut = azur.length;
    dits.length = 0; dedans = true; decide(monde); dedans = false;
    T.forEach((l, rang) => { if (l.genre === 0 && avant[rang].genre !== 0) azur.splice(debut, 0, [monde.tic, { echue: rang }]); });
    T.forEach((l, rang) => { if (l.genre !== 0 && l.tEffet !== avant[rang].tEffet) azur.push([monde.tic, { annonce: rang, ...l }]); });
    for (let k = n; k < E.length; k++) if (E[k].type !== 'telegraphe' && !dits.some(([a, b]) => k >= a && k < b)) { const { tic, ...dit } = E[k]; azur.push([tic, { dit }]); }
  };
  let k = 0;
  while (m.tic < d.fin) {
    while (k < d.ordres.length && d.ordres[k][0] <= m.tic) soumettreJoueur(P, d.ordres[k++][1]);
    if (avancerPartie(P, 1) === 0) break;
    if (m.tic % PAS_EMPREINTE === 0) empreintes.push(empreinteCellules(m));
  }
  return { azur, empreintes, monde: m };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [copie, joueur, graine] = process.argv.slice(2), ou = new URL(`../../tests/donnees/neuf-${joueur}-contact-${graine}.json`, import.meta.url);
  const brut = readFileSync(ou, 'utf8'), d = JSON.parse(brut), { azur, empreintes } = await releverAzur(copie, d);
  console.log(`partie ${graine} : ${azur.length} actes d'Azur, ${empreintes.length} empreintes`);
  if (process.argv.includes('--ecrire')) {
    const reste = { ...d }; delete reste.azur; delete reste.empreintes;
    const lignes = (nom, L) => ` "${nom}": [\n${L.map(l => `  ${JSON.stringify(l)}`).join(',\n')}\n ]`;
    const tete = Object.entries(reste).filter(([, v]) => !Array.isArray(v)).map(([n, v]) => ` ${JSON.stringify(n)}: ${JSON.stringify(v)}`);
    const listes = Object.entries(reste).filter(([, v]) => Array.isArray(v)).map(([n, v]) => lignes(n, v));
    writeFileSync(ou, `{\n${[...tete, ...listes, lignes('azur', azur), ` "empreintes": ${JSON.stringify(empreintes.join(' '))}`].join(',\n')}\n}\n`);
  }
}
