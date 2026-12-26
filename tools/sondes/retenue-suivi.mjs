// PLASMODE v2 — sonde du suivi de l'aperçu de la Retenue après un changement de cran (J3-88 ; mineur m3 de
// docs/v2/j3/contre-i1.md). Versée au dépôt par la décision 78 (f) du cahier du J3, à la correction du lot I1 ; réécrite
// d'après la sonde de la contre-épreuve (apercu.mjs, hors dépôt) : même scène, même commande.
//
// Usage : node tools/sondes/retenue-suivi.mjs [<dépôt>] [--graine=1] [--depart=2] [--cran=0] [--chauffe=60] [--tics=122] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). La scène colonie de partie.js (graine
//   --graine, cran --depart) avance --chauffe tics ; la commande { type: 'retenue', gisement, cran: --cran } (le gisement
//   de la première ligne à colonie) passe à soumettreJoueur ; puis, à chaque tic pendant --tics tics, la trame relue rend
//   la ligne du champ 38 (retenueDe) : cran, plafond, prévu (RE_PREVU), N* (RE_EQUILIBRE), épuisement (RE_EPUISEMENT).
//   Une ligne par changement de ce qui est lu (et la première, avant la commande). --json : une ligne JSON par relevé.
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = { graine: '1', depart: '2', cran: '0', chauffe: '60', tics: '122' };
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') { opts.json = true; continue; }
  const m = /^--(graine|depart|cran|chauffe|tics)=(\d+)$/.exec(a);
  if (m) opts[m[1]] = m[2]; else ok = false;
}
const graine = Number(opts.graine), depart = Number(opts.depart), cran = Number(opts.cran), chauffe = Number(opts.chauffe), tics = Number(opts.tics);
if (!ok || !(graine >= 1) || !(depart <= 2) || !(cran <= 2) || !(tics >= 1)) {
  console.error('usage : node tools/sondes/retenue-suivi.mjs [<dépôt>] [--graine=1] [--depart=2] [--cran=0] [--chauffe=60] [--tics=122] [--json]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const PARTIE = await import(src('jeu/partie.js'));
const { creerLecteur } = await import(src('interface/lecteur-trame.js'));
const { retenueDe } = await import(src('interface/vue-ecran.js'));
const F = await import(src('logique/trame-format.js'));

const P = PARTIE.creerPartie({ scene: 'colonie', cran: depart }, { graine }), lecteur = creerLecteur();
PARTIE.avancerPartie(P, chauffe);
let numero = -1;
const lire = () => {
  PARTIE.republierTrame(P);
  const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
  let l = null;
  for (let r = 0; r < F.GI_LIGNES && !l; r++) { const x = retenueDe(v, r); if (x && (numero < 0 || x.numero === numero)) l = x; }
  const s = l ? { tic: v.tic, numero: l.numero, cran: l.cran, plafond: l.plafond, prevu: l.prevu, equilibre: l.equilibre, epuisement: l.epuisement } : null;
  PARTIE.rendreTrame(P, t.buffer);
  return s;
};
const ecrire = (s, quand) => {
  if (opts.json) console.log(JSON.stringify({ quand, ...s }));
  else console.log(`${quand} tic ${s.tic} : cran ${s.cran} plafond ${s.plafond} prévu ${s.prevu.toFixed(3)} N* ${s.equilibre.toFixed(2)} épuisement ${s.epuisement}`);
};
const avant = lire();
if (!avant) { console.error('aucun gisement à colonie dans la scène'); process.exit(1); }
numero = avant.numero;
ecrire(avant, 'avant');
PARTIE.soumettreJoueur(P, { type: 'retenue', gisement: numero, cran });
let dernier = '';
for (let k = 0; k < tics; k++) {
  PARTIE.avancerPartie(P, 1);
  const s = lire();
  if (!s) { console.error(`tic ${k + 1} : la colonie a disparu`); break; }
  const cle = [s.cran, s.plafond, s.prevu, s.equilibre, s.epuisement].join(' ');
  if (cle !== dernier) { ecrire(s, 'apres'); dernier = cle; }
}
