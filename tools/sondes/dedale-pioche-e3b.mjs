// PLASMODE v2 — le Scripté du Dédale et la pioche de l'acte II au milieu du lieu (J3-43, lot E3b ; décision 140 c ; lot-e3b.md
// cite ses chiffres), versée au dépôt par les décisions 78 (f) et 86 (j).
//
// Le Dédale (lieu 5, le premier de l'acte II) joué par son Scripté (tools/automates/scriptes.mjs, jouerScripte), graine
// par graine, l'état porté donnant `marquesDepuisPioche` = m (5 par défaut : la première marque du lieu fait la pioche ;
// 0 : l'état porté neutre, sans pioche au milieu du lieu tant que le lieu ne donne pas 6 marques). Relève, par graine :
// l'issue et le tic de la victoire ; les marques du joueur (tic, fait) ; chaque pioche ouverte (tic, cartes, passable,
// numéro) ; les choix de la pioche inscrits au journal (tic, carte ou passer) ; les expressions payées du joueur (tic,
// locus.allèle ou greffe) ; le compte, les pioches ouvertes et
// passées à la fin ; l'empreinte finale. Rien n'est changé : la sonde joue le lieu tel qu'il est.
//
// Usage : node tools/sondes/dedale-pioche-e3b.mjs [--graines 1-10 | 1,3] [--marques m] [--duree T] [--json]
//   → une ligne par graine, puis une ligne de bilan (victoires, pioches au milieu du lieu, parties reprises après la
//   pioche). Code 2 sur un usage faux.
import { jouerScripte } from '../automates/scriptes.mjs';
import { evenements, empreintePartie } from '../../src/jeu/partie.js';

const args = process.argv.slice(2);
const opts = { graines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], marques: 5, duree: 9010, json: false };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k], v = args[k + 1] ?? '';
  if (a === '--json') opts.json = true;
  else if (a === '--graines' && /^\d+-\d+$/.test(v)) { const [d, f] = args[++k].split('-').map(Number); opts.graines = []; for (let g = d; g <= f; g++) opts.graines.push(g); }
  else if (a === '--graines' && /^\d+(,\d+)*$/.test(v)) opts.graines = args[++k].split(',').map(Number);
  else if (a === '--marques' && /^\d+$/.test(v)) opts.marques = Number(args[++k]);
  else if (a === '--duree' && /^\d+$/.test(v)) opts.duree = Number(args[++k]);
  else ok = false;
}
if (!ok || opts.graines.length === 0 || opts.graines.some(g => g < 1) || opts.duree < 1 || opts.marques > 255) {
  console.error('usage : node tools/sondes/dedale-pioche-e3b.mjs [--graines 1-10 | 1,3] [--marques m] [--duree T] [--json]');
  process.exit(2);
}

function jouer(graine) {
  const t0 = performance.now(), marques = [], ouvertes = [], passees = [], expressions = [];
  let ticGagne = null;
  const suivre = (P, ev) => {
    for (const e of ev) {
      if (e.type === 'marque' && e.org === 1) marques.push([e.tic, e.fait]);
      else if (e.type === 'piocheOuverte') ouvertes.push({ tic: e.tic, cartes: e.cartes, passable: e.passable ?? 0, numero: e.numero ?? 0 });
      else if (e.type === 'piochePassee') passees.push([e.tic, e.numero]);
      else if (e.type === 'expression' && e.org === 1) expressions.push([e.tic, e.greffe > 0 ? `greffe ${e.greffe}` : `${e.locus}.${e.allele}`]);
      else if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    }
  };
  const r = jouerScripte('dedale', { graine, duree: opts.duree, suivre, porte: { marquesDepuisPioche: opts.marques } });
  for (const e of evenements(r.P)) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
  const choix = r.journal.filter(j => j.commande && j.commande.type === 'pioche').map(j => [j.tic, j.commande.passer === true ? 'passer' : j.commande.carte]);
  const S = r.monde.etatJ2.pioches;
  const auMilieu = ouvertes.filter(o => ticGagne === null || o.tic < ticGagne).length;
  return {
    graine, marquesPortees: opts.marques, issue: r.issue.etat, ticGagne, dernierTic: r.monde.tic - 1, marques, ouvertes, passees, choix, expressions,
    auMilieu, reprise: auMilieu > 0 && r.monde.tic - 1 > ouvertes[0].tic,
    compte: S.marquesDepuisPioche, piochesOuvertes: S.ouvertes, piochesPassees: S.passees,
    empreinte: empreintePartie(r.P), s: Math.round((performance.now() - t0) / 100) / 10,
  };
}

const lignes = [];
for (const g of opts.graines) {
  const l = jouer(g); lignes.push(l);
  if (opts.json) console.log(JSON.stringify(l));
  else console.log(`graine ${g} : ${l.issue}${l.ticGagne !== null ? ` au tic ${l.ticGagne}` : ''} ; marques ${l.marques.map(m => `${m[1]}@${m[0]}`).join(' ') || '—'} ; pioches ${l.ouvertes.map(o => `n°${o.numero}@${o.tic} (${o.cartes} cartes${o.passable ? ', passable' : ''})`).join(' ') || '—'} ; choix ${l.choix.map(c => `${c[1]}@${c[0]}`).join(' ') || '—'} ; expressions ${l.expressions.map(x => `${x[1]}@${x[0]}`).join(' ') || '—'} ; compte ${l.compte} (${l.s} s)`);
}
const bilan = {
  bilan: true, graines: lignes.length, marquesPortees: opts.marques,
  victoires: lignes.filter(l => l.ticGagne !== null).length,
  piochesAuMilieu: lignes.filter(l => l.auMilieu > 0).length,
  reprises: lignes.filter(l => l.reprise).length,
  ticsGagne: lignes.map(l => l.ticGagne),
};
if (opts.json) console.log(JSON.stringify(bilan));
else console.log(`bilan : ${bilan.victoires}/${bilan.graines} victoires ; pioche au milieu du lieu dans ${bilan.piochesAuMilieu} parties, reprises ensuite dans ${bilan.reprises} ; tics de victoire ${bilan.ticsGagne.join(', ')}`);
