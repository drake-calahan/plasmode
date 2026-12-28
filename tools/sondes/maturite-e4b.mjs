// PLASMODE v2 — sonde du lot E4b du J3 (décision 98 a du cahier, § 0.17 ; lot-e4b.md) : sur la scène de référence de
// l'acte II avec son joueur scripté (creerJoueurPrototype, scenes.js), notions toutes ouvertes, combien de graines ont un
// site mûr avant `--avant` tics (3 000 : le seuil de la décision 98 a, au moins 8 graines sur 10).
// Le jeu n'est pas changé : la sonde lit, à chaque fin de pouls, les sites de l'organisme 1 (naissance, maturité, premier
// siteMur) et le meilleur score éligible ouvert de chacun (ρ_src pour la Citerne, ρ_pont pour le Sphincter). Elle rejoue
// aussi, sur ces mêmes relevés, la maturité qu'aurait chaque site sous d'autres seuils (`--seuils`, 0,5 étant celui du
// jeu) : +1 par pouls si le meilleur score atteint le seuil, −1 sinon, plancher 0, mûr à 10 (sans Nourrir d'abord, que le
// joueur scripté n'appelle pas). Avec le seuil 0,5, ce rejeu doit retrouver le premier siteMur du jeu (champ `accord`).
//
// Usage : node tools/sondes/maturite-e4b.mjs [--graines=1,2,…] [--tics=3000] [--avant=3000] [--seuils=0.5,0.4] [--json]
// Rend une ligne par graine (cellules à la fin, sites nés par type, premier siteMur et son type, premier mûr rejoué par seuil,
// moyenne et maximum de ρ_src sur les relevés), puis un résumé : graines avec un site mûr avant --avant, par seuil.
// Code 2 sur un usage faux.
import { avancer } from '../../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../../src/logique/scenes.js';
import { lireSite, SITES_MAX, ELIGIBLES, SCORE_DE_VOCATION, MATURITE_MUR, SEUIL_MATURITE } from '../../src/logique/organes/sites-organe.js';
import { notionOuverte } from '../../src/logique/commandes.js';
import { NOMS_VOCATIONS } from '../../src/logique/organes/sites-organe.js';
import { TYPES } from '../../src/logique/structures/types.js';

const opts = { graines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], tics: 3000, avant: 3000, seuils: [0.5], json: false };
const nombres = v => v.split(',').map(Number);
for (const a of process.argv.slice(2)) {
  if (a === '--json') opts.json = true;
  else if (/^--graines=\d+(,\d+)*$/.test(a)) opts.graines = nombres(a.slice(10));
  else if (/^--tics=\d+$/.test(a)) opts.tics = Number(a.slice(7));
  else if (/^--avant=\d+$/.test(a)) opts.avant = Number(a.slice(8));
  else if (/^--seuils=\d*\.?\d+(,\d*\.?\d+)*$/.test(a)) opts.seuils = nombres(a.slice(9));
  else { console.error('usage : node tools/sondes/maturite-e4b.mjs [--graines=1,2,…] [--tics=3000] [--avant=3000] [--seuils=0.5,0.4] [--json]'); process.exit(2); }
}
if (!opts.seuils.includes(SEUIL_MATURITE)) opts.seuils.unshift(SEUIL_MATURITE);

const lignes = [];
for (const graine of opts.graines) {
  const { monde, org } = sceneReference({ graine });
  monde.etat.acte = 2;
  const joueur = creerJoueurPrototype(monde, org);
  const nes = {}, src = [];
  let premierMur = -1, typeMur = null;
  // par site (clé : rang et tic de naissance), la maturité rejouée sous chaque seuil et le premier tic où elle atteint 10
  const rejeu = new Map(), premierRejoue = Object.fromEntries(opts.seuils.map(s => [s, -1]));
  for (let t = 0; t < opts.tics; t++) {
    joueur.tic();
    avancer(monde);
    for (const e of monde.evenements) {
      if (e.type === 'siteNe') { const n = TYPES[e.typeStructure].nom; nes[n] = (nes[n] ?? 0) + 1; }
      if (e.type === 'siteMur' && premierMur < 0) { premierMur = e.tic; typeMur = TYPES[lireSite(org, e.site).type].nom; }
    }
    monde.evenements.length = 0;
    if (monde.tic % 60 !== 0) continue;   // (la fin de pouls est jouée au tic ≡ 59 : les sites sont relus juste après)
    for (let s = 0; s < SITES_MAX; s++) {
      const L = lireSite(org, s);
      if (!L.occupe || L.vocation !== null) continue;
      if (L.scores.src > 0 || L.type === 0) src.push(L.scores.src);
      let meilleur = -Infinity;
      for (const v of ELIGIBLES[L.type]) if (notionOuverte(monde, NOMS_VOCATIONS[v])) meilleur = Math.max(meilleur, L.scores[Object.keys(L.scores)[SCORE_DE_VOCATION[v]]]);
      const cle = `${s}:${L.ne}`;
      if (!rejeu.has(cle)) rejeu.set(cle, Object.fromEntries(opts.seuils.map(x => [x, 0])));
      const R = rejeu.get(cle);
      for (const x of opts.seuils) {
        R[x] = meilleur >= x ? Math.min(MATURITE_MUR, R[x] + 1) : Math.max(0, R[x] - 1);
        if (R[x] >= MATURITE_MUR && premierRejoue[x] < 0) premierRejoue[x] = monde.tic - 1;
      }
    }
  }
  const moy = src.length ? src.reduce((a, b) => a + b, 0) / src.length : null;
  const l = {
    graine, tics: opts.tics, cellules: org.n, nes, premierMur, typeMur, premierRejoue, accord: premierRejoue[SEUIL_MATURITE] === premierMur,
    src: src.length ? { moyenne: Number(moy.toFixed(4)), max: Number(Math.max(...src).toFixed(4)), releves: src.length } : null,
  };
  lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `graine ${graine} : ${org.n} cellules ; nés ${JSON.stringify(nes)} ; premier siteMur ${premierMur} (${typeMur}) ; rejoué ${JSON.stringify(premierRejoue)} (accord ${l.accord}) ; ρ_src ${JSON.stringify(l.src)}`);
}
const resume = { avant: opts.avant, graines: lignes.length, mur: lignes.filter(l => l.premierMur >= 0 && l.premierMur < opts.avant).length, parSeuil: {} };
for (const x of opts.seuils) resume.parSeuil[x] = lignes.filter(l => l.premierRejoue[x] >= 0 && l.premierRejoue[x] < opts.avant).length;
console.log(opts.json ? JSON.stringify({ resume }) : `résumé : site mûr avant ${opts.avant} tics dans ${resume.mur} graines sur ${resume.graines} ; rejoué par seuil ${JSON.stringify(resume.parSeuil)}`);
