// Sonde du lot V1 du sprint S1 (cahier du jalon 3, § 0.33, décision 148 a ; décisions 78 f et 86 j : sa fumée vit dans
// tests/victoires-v1.test.mjs) : pourquoi une partie de 10:00 à Premier contact peut finir sans victoire. Elle joue le
// lieu à l'écran (partieEcranJ2 de tools/arene-ecran.mjs : observer(), gestes bruités de ± 12 px passés par controle.js,
// 1400 × 966 en paysage) avec l'un de ces joueurs :
//   ecran       : la politique à l'écran du lieu (creerPolitiqueEcran('contact'), celle de J2-36, sort Dévorer) ;
//   naif        : le joueur naïf qui mord Azur là où l'écran l'y invite (tools/automates/naif-contact-ecran.mjs, variante
//                 « etiquette » : la cellule que l'étiquette d'Azur désigne), qui épargne à la merci ;
//   naifContact : le même, variante « contact » (la cellule d'Azur au contact de son corps la plus proche de l'étiquette) ;
//   inerte      : aucune commande (S1-11, docs/v2/s1/SPEC.md § 4.9 : zéro merci sans jouer).
// Elle relève, après chaque tic, dans l'état de la logique (lecture seule, la politique n'en voit rien) :
//   merci, ticMerci : un cœur d'Azur passé à la merci du joueur, et le tic où il y passe (fin de la ligne − 180) ;
//   siege           : la donnée `siege` de l'objectif (« breche » sans donnée ; S1, § 2.9) ; riposte10 : celle du lieu ou null ;
//   voie            : « siege » si à ce tic le siège compte les pas (siegeOuvert de traiter.js : la brèche coupée,
//                     etatJ2.brecheC, ou le siège sans brèche) et Azur est assiégée (assiegee de
//                     traiter.js : le siège de la décision 86 a peut compter le pas), « pression » sinon ;
//   compteMax       : le plus long compte de pas de suite d'une ligne de merci du joueur sur Azur (6 : la merci) ;
//   ticBreche       : le premier tic où la brèche est coupée (null sinon) ; ticAssiegee : le premier tic où Azur est
//                     assiégée ; contactAzur : le premier tic où une cellule du joueur touche une cellule d'Azur ;
//   picAzur, cellulesAzur : le pic des cellules d'Azur et leur nombre à la fin ; l'issue ; les commandes soumises.
// Une ligne JSON par partie, puis un résumé par joueur (parties, mercis, gagnées, tics de la merci).
//   node tools/sondes/merci-contact-v1.mjs [--graines 1-10] [--joueurs ecran,naif,naifContact] [--profil paysage] [--json]
// Sous charge : les durées ne sont pas des mesures de coût.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { assiegee, siegeOuvert, MERCI } from '../../src/logique/traiter.js';
import { creerNaifContact } from '../automates/naif-contact-ecran.mjs';

export const JOUEURS = Object.freeze(['ecran', 'naif', 'naifContact', 'inerte']);

// le premier organisme de la souche Azur (2), ou null
const azurDe = m => m.organismes.find((o, q) => q >= 2 && o && o.etatJ2 && o.etatJ2.souche === 2) ?? null;

/** Une partie de Premier contact à la graine `graine`, jouée par `joueur` ; voir l'en-tête. */
export function mesurerMerci(graine, { joueur = 'ecran', profil = 'paysage', duree = null } = {}) {
  if (!JOUEURS.includes(joueur)) throw new RangeError(`merci-contact-v1 : joueur « ${joueur} » (${JOUEURS.join(', ')})`);
  const lieu = JSON.parse(readFileSync(new URL('../../src/logique/lieux/contact.json', import.meta.url), 'utf8'));
  const r = { siege: lieu.objectif.siege ?? 'breche', riposte10: lieu.riposte10 ?? null, merci: false, ticMerci: null, voie: null, compteMax: 0, ticBreche: null, ticAssiegee: null, contactAzur: null, picAzur: 0, cellulesAzur: 0, idAzur: null };
  const suivre = P => {
    const m = mondeDe(P), az = azurDe(m);
    if (az === null) return;
    r.idAzur = az.id;
    if (az.n > r.picAzur) r.picAzur = az.n;
    r.cellulesAzur = az.n;
    const J = m.etatJ2;
    if (r.ticBreche === null && J.brecheC === 1) r.ticBreche = m.tic;
    if (r.ticAssiegee === null && az.n > 0 && assiegee(m, az)) r.ticAssiegee = m.tic;
    if (r.contactAzur === null) {
      const Q = m.proprio, V = m.voisin;
      for (let a = 0; a < az.n && r.contactAzur === null; a++) { const i = az.liste[a]; for (let d = 0; d < 8; d++) if (Q[i + V[d]] === 1) { r.contactAzur = m.tic; break; } }
    }
    for (const l of J.mercis) {
      if (l.org !== az.id || l.attaquant !== 1) continue;
      const c = l.fin >= 0 ? MERCI.pas : l.compte;
      if (c > r.compteMax) r.compteMax = c;
      if (l.fin >= 0 && !r.merci) {
        r.merci = true; r.ticMerci = l.fin - MERCI.duree;
        r.voie = siegeOuvert(m) && assiegee(m, az) ? 'siege' : 'pression';
      }
    }
  };
  const decider = joueur === 'ecran' ? null : joueur === 'inerte' ? (o, sortie) => { sortie.length = 0; return 0; } : creerNaifContact({ variante: joueur === 'naif' ? 'etiquette' : 'contact' }).decider;
  const p = partieEcranJ2('contact', graine, { profil, duree, decider, suivre });
  return { graine, joueur, profil, ...r, issue: p.issue, ticGagne: p.ticGagne, soumises: p.soumises, manques: p.manques, cellules: p.cellules, temps: p.temps };
}

/** Le résumé d'un joueur sur ses parties. */
export function resumer(joueur, lignes) {
  const L = lignes.filter(l => l.joueur === joueur), tics = L.filter(l => l.merci).map(l => l.ticMerci).sort((a, b) => a - b);
  const compte = f => L.filter(f).length;
  return {
    resume: true, joueur, parties: L.length, mercis: tics.length, gagnees: compte(l => l.issue.etat === 'gagne'),
    parSiege: compte(l => l.voie === 'siege'), parPression: compte(l => l.voie === 'pression'),
    ticMerciMin: tics[0] ?? null, ticMerciMedian: tics.length ? tics[(tics.length - 1) >> 1] : null, ticMerciMax: tics.at(-1) ?? null,
    breches: compte(l => l.ticBreche !== null), contacts: compte(l => l.contactAzur !== null),
    compteMax: L.map(l => l.compteMax), perdues: L.filter(l => l.issue.etat !== 'gagne').map(l => [l.graine, l.issue.cause]),
  };
}

function graines(s) { const [a, b] = s.split('-').map(Number); const r = []; for (let g = a; g <= (b ?? a); g++) r.push(g); return r; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), json = args.includes('--json');
  const opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; };
  const G = graines(opt('--graines', '1-10')), J = opt('--joueurs', JOUEURS.join(',')).split(','), profil = opt('--profil', 'paysage');
  const lignes = [];
  for (const joueur of J) for (const g of G) {
    const l = mesurerMerci(g, { joueur, profil });
    lignes.push(l);
    console.log(json ? JSON.stringify(l) : `${joueur} graine ${g} : ${l.issue.etat} (${l.issue.cause}, tic ${l.issue.tic}) ; merci ${l.merci ? `au tic ${l.ticMerci} (${l.voie})` : 'jamais'} ; compte max ${l.compteMax}/6 ; brèche ${l.ticBreche ?? '—'} ; assiégée ${l.ticAssiegee ?? '—'} ; contact ${l.contactAzur ?? '—'} ; Azur ${l.cellulesAzur}/${l.picAzur} ; ${JSON.stringify(l.soumises)}`);
  }
  for (const joueur of J) { const r = resumer(joueur, lignes); console.log(json ? JSON.stringify(r) : `résumé ${joueur} : ${JSON.stringify(r)}`); }
}
