// PLASMODE v2 — sonde de la Retenue bout à bout, par le contrôle (J3-91 ; lot-i1.md § 1.6 et § 5). Versée au dépôt par
// la décision 78 (f) du cahier du J3 (toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée :
// tests/outils-diagnostic.test.mjs), à la correction du lot I1 (mineur m6 de docs/v2/j3/contre-i1.md). Réécrite d'après
// la sonde jetable de la tâche I1 et celle de la contre-épreuve (bout.mjs, hors dépôt) : même scène, même geste.
//
// Usage : node tools/sondes/retenue-bout.mjs [<dépôt>] [--departs=0,1,2] [--graine=1] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). Pour chaque cran de départ (0, 1, 2)
//   et chaque bouton ([Cueillir], [Récolter], [Piller]) : la scène colonie de partie.js (graine --graine) au cran de
//   départ, 60 tics ; un contrôle réel (notions appel et retenue) reçoit la trame ; un toucher (bas puis haut) sur la
//   source du premier gisement à colonie ; le bouton ; la commande passe à soumettreJoueur ; 2 tics ; la trame relue.
//   Rend, par cas : la feuille ouverte (genre/numéro), le nombre de commandes, le cran et le plafond avant et après (lus
//   au champ 38 par retenueDe), l'aperçu après (prévu, N*), le tic, et `tenu` (feuille du gisement, une commande, cran et
//   plafond du bouton relus). Code de sortie : 0 si tout est tenu, 1 sinon, 2 sur une option fausse.
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = { departs: '0,1,2', graine: '1' };
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') { opts.json = true; continue; }
  const m = /^--(departs|graine)=([\d,]+)$/.exec(a);
  if (m) opts[m[1]] = m[2]; else ok = false;
}
const departs = opts.departs.split(',').map(Number), graine = Number(opts.graine);
if (!ok || !departs.length || !departs.every(d => d === 0 || d === 1 || d === 2) || !(Number.isInteger(graine) && graine >= 1)) {
  console.error('usage : node tools/sondes/retenue-bout.mjs [<dépôt>] [--departs=0,1,2] [--graine=1] [--json]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const PARTIE = await import(src('jeu/partie.js'));
const { creerLecteur } = await import(src('interface/lecteur-trame.js'));
const { creerControle } = await import(src('interface/controle.js'));
const { creerCamera, redimensionner, poserBoite, versEcran } = await import(src('interface/camera.js'));
const { retenueDe } = await import(src('interface/vue-ecran.js'));
const F = await import(src('logique/trame-format.js'));

const BOUTONS = ['cueillir', 'recolter', 'piller'], PLAFONDS = [2, 4, -1];
let tout = true;
for (const depart of departs) for (const [cible, bouton] of BOUTONS.entries()) {
  const P = PARTIE.creerPartie({ scene: 'colonie', cran: depart }, { graine }), monde = PARTIE.mondeDe(P), lecteur = creerLecteur();
  PARTIE.avancerPartie(P, 60);
  const cam = creerCamera({ largeur: monde.L, hauteur: monde.H });
  redimensionner(cam, 823, 707);
  poserBoite(cam, { cx: monde.L / 2, cy: monde.H / 2, rayon: Math.max(monde.L, monde.H) / 2 });
  const soumis = [];
  const ctl = creerControle({ camera: cam, notions: ['appel', 'retenue'], soumettre: c => { soumis.push(c); PARTIE.soumettreJoueur(P, c); } });
  const lire = () => { PARTIE.republierTrame(P); const t = PARTIE.prendreTrame(P); return { v: lecteur.lire(t.buffer), t }; };
  let { v, t } = lire();
  ctl.trame(v);
  let rang = -1;
  for (let r = 0; r < F.GI_LIGNES; r++) if (retenueDe(v, r)) { rang = r; break; }
  if (rang < 0) { console.error('aucun gisement à colonie dans la scène'); process.exit(1); }
  const avant = { ...retenueDe(v, rang) };
  const gx = v.gisements[rang * F.GI_LARGEUR + F.GI_X], gy = v.gisements[rang * F.GI_LARGEUR + F.GI_Y];
  PARTIE.rendreTrame(P, t.buffer);
  const q = versEcran(cam, gx + 0.5, gy + 0.5);
  let ms = 1000;
  ctl.gestes.pointeur({ phase: 'bas', id: 1, x: q.x, y: q.y, t: ms, genre: 'doigt', bouton: 0 }); ms += 50; ctl.image(ms, 0.05);
  ctl.gestes.pointeur({ phase: 'haut', id: 1, x: q.x, y: q.y, t: ms, genre: 'doigt', bouton: 0 }); ms += 50; ctl.image(ms, 0.05);
  const feuille = ctl.etat().feuille;
  const accepte = ctl.bouton(bouton);
  PARTIE.avancerPartie(P, 2);
  ({ v, t } = lire());
  const apres = retenueDe(v, rang);
  const tenu = feuille?.genre === 'gisement' && accepte && soumis.length === 1 && apres !== null && apres.cran === cible && apres.plafond === PLAFONDS[cible];
  tout &&= tenu;
  const l = {
    depart, bouton, feuille: feuille ? `${feuille.genre}/${feuille.numero ?? ''}` : 'aucune', accepte, commandes: soumis.length,
    commande: soumis[0] ?? null, cranAvant: avant.cran, cranApres: apres ? apres.cran : -1, plafondAvant: avant.plafond,
    plafondApres: apres ? apres.plafond : -1, prevu: apres ? apres.prevu : -1, equilibre: apres ? apres.equilibre : -1, tic: v.tic, tenu,
  };
  PARTIE.rendreTrame(P, t.buffer);
  if (opts.json) console.log(JSON.stringify(l));
  else console.log(`départ ${depart} → [${bouton}] : feuille ${l.feuille}, bouton ${accepte}, ${l.commandes} commande ${JSON.stringify(l.commande)}, cran ${l.cranAvant} → ${l.cranApres}, plafond ${l.plafondAvant} → ${l.plafondApres}, prévu ${l.prevu.toFixed(3)}, N* ${l.equilibre.toFixed(2)}, tic ${l.tic}${tenu ? '' : '  ÉCHEC'}`);
}
if (!opts.json) console.log(`bout à bout : ${tout ? 'tenu' : 'ÉCHEC'}`);
process.exit(tout ? 0 : 1);
