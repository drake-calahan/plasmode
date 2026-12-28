// PLASMODE v2 — la table de parade du raid de Carmin (J3-34 (b), lot R9 du J3 ; cahier du J3, partie 2 § 2.8 et § 2.9 ;
// décision 14). Sur sceneRaid (src/logique/scenes.js), pour chaque parade de PARADES_RAID et chaque graine, une partie de
// T tics au plus (arrêtée au tic qui suit raidFini) : le tic de l'annonce t_A, le tic de perte de la première cellule de
// front, et l'issue publiée par raidFini (pont sauvé ou tombé, pertes).
//
// Choix du lot R9 (lot-r9.md § 4) :
// - « cellule de front » : une cellule au joueur, au tic t_A, dans la fenêtre 7 × 7 centrée sur l'épingle du raid (la
//   fenêtre où le § 2.8 compte les pertes : « à ≤ 3 cellules de la cible ») ; le tic de perte est le premier tic t > t_A
//   après lequel l'une d'elles n'est plus au joueur (−1 si aucune ne se perd avant la fin de la partie) ;
// - les parts « à l'annonce » et « au raid » des parades sont jouées par tests/aides/raid.mjs (jouerParadeRaid) : la
//   contre-Poussée est un Appel puis la Poussée (décision 14, sans soin ; deux lectures, ci-dessous) ;
//   la part « avant » (Cuirasse au front, second chemin) est posée par la scène (sceneRaid, parade) ;
// - une partie sans raid (aucun raidAnnonce avant T) a l'issue « sans raid » : le pont n'est pas visé.
// Lot R9b (décision 133 (a), m8 de contre-r9.md) :
// - `--tenue` joue sceneRaid({ tenu: true }) (le joueur ne perd pas son tissu avant t_A, son second chemin tenu) ;
// - la parade `complete` (parade écrite complète : second chemin, contre-Poussée, contre-Morsure) ;
// - **Choix** du lot R9b (au directeur) : une partie sans raid est jugée par la règle « Pont sauvé » du § 2.8 au tic du
//   raidFini de la partie sans parade de la même graine (`juge`) : les gisements que le raid de cette partie visait à
//   t_A (les gisements du côté isolé) restent reliés à un cœur non provisoire du joueur, et le joueur a au moins autant
//   de cœurs qu'à t_A (`relie`) ; elle est alors comptée sauvée (« sans raid, relié ») ; chaque graine joue donc d'abord
//   la partie sans parade ;
// - colonnes « sans parade » de la table : pour chaque parade, le nombre de graines où le pont est perdu sans parade, et
//   celui où les deux tiennent ensemble (sauvé avec la parade et perdu sans).
//
// Lot R9c (décision 139 (b), la parade de réponse) :
// - `--reponse` joue sceneRaid({ tenu: true, nordOuvert: true }) sans parade posée : le joueur ne commence à parer qu'à
//   l'annonce (jouerReponseRaid, tests/aides/raid.mjs ; les lignes de PARADES_REPONSE) ; la partie de référence est la
//   ligne 'aucune' de la même scène ; `refus` : les refus des commandes du joueur pendant la partie.
//
// Usage : node tools/parade-raid.mjs [--graines a-b] [--parades p1,p2] [--tics T] [--litterale] [--tenue | --reponse] [--json | --table]
//   --litterale : la contre-Poussée à la lettre de la décision 14 (Appel de gisement sur la colonie servie dès t_A + 1) ;
//   sans, la lecture « front » (Appel sur la cellule libre la plus proche de l'épingle du raid à t_A + 180 ; raid.mjs) ;
//   --json : une ligne JSON par partie, puis une ligne de bilan par parade ; --table : la table Markdown de
//   parade-raid.md ; sinon une ligne lisible par partie. Code 2 sur un usage faux.
import { avancer } from '../src/logique/monde.js';
import { sceneRaid, PARADES_RAID } from '../src/logique/scenes.js';
import { pontSauve } from '../src/logique/rivales/carmin.js';
import { jouerParadeRaid, jouerReponseRaid, PARADES_REPONSE, JOUEUR } from '../tests/aides/raid.mjs';

const args = process.argv.slice(2);
const opts = { a: 1, b: 10, parades: PARADES_RAID.slice(), tics: 1800, sortie: 'texte', lecture: 'front', tenu: false, reponse: false };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.sortie = 'json';
  else if (a === '--table') opts.sortie = 'table';
  else if (a === '--litterale') opts.lecture = 'litterale';
  else if (a === '--tenue') opts.tenu = true;
  else if (a === '--reponse') opts.reponse = true;
  else if (a === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) { [opts.a, opts.b] = args[++k].split('-').map(Number); }
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else if (a === '--parades' && typeof args[k + 1] === 'string') opts.parades = args[++k].split(',');
  else ok = false;
}
if (opts.reponse && !args.includes('--parades')) opts.parades = PARADES_REPONSE.slice();
if (!ok || opts.a < 1 || opts.b < opts.a || opts.tics < 1 || opts.parades.length === 0 || opts.parades.some(p => !(opts.reponse ? PARADES_REPONSE : PARADES_RAID).includes(p)) || (opts.reponse && opts.tenu)) {
  console.error(`usage : node tools/parade-raid.mjs [--graines a-b] [--parades ${PARADES_RAID.join(',')}] [--tics T] [--litterale] [--tenue | --reponse (parades ${PARADES_REPONSE.join(',')})] [--json | --table]`);
  process.exit(2);
}

/**
 * Une partie : sceneRaid({ graine, parade, tenu }), jouée jusqu'au tic qui suit raidFini, ou T tics. `reference` (la partie
 * sans parade de la même graine, avec ses gisements visés et ses cœurs à t_A) : une partie sans raid est jugée au tic
 * `reference.fini` (relie, juge) et s'arrête au tic suivant.
 */
export function jouerParade(graine, parade, tics = opts.tics, lecture = opts.lecture, tenu = opts.tenu, reference = null, reponse = opts.reponse) {
  const t0 = performance.now();
  const s = reponse ? sceneRaid({ graine, parade: 'aucune', tenu: true, nordOuvert: true }) : sceneRaid({ graine, parade, tenu }), { monde, carmin } = s, L = monde.L;
  const R = { tA: -1 }, etat = { numero: 0, lecture };
  const l = { graine, parade, lecture, tenu: tenu || reponse, reponse, refus: [], tA: -1, front: 0, perteFront: -1, issue: 'sans raid', sauve: null, pertes: null, fini: -1, relie: null, juge: -1, gisements: null, coeurs: 0, ms: 0 };
  let fenetre = null;
  const juge = reference !== null && reference.fini >= 0 ? reference.fini : -1;
  while (monde.tic < tics) {
    const t = monde.tic, n0 = monde.evenements.length;
    if (reponse) jouerReponseRaid(monde, s, parade, R, etat); else jouerParadeRaid(monde, s, parade, R, etat);
    avancer(monde);
    for (let k = n0; k < monde.evenements.length; k++) {
      const e = monde.evenements[k];
      if (e.type === 'raidAnnonce' && R.tA < 0 && e.rivale === carmin.id) {
        R.tA = l.tA = t;
        const Rd = carmin.etatJ2.raid; l.gisements = Array.from(Rd.gisements).slice(0, Rd.nGisements); l.coeurs = Rd.coeurs;
      }
      if (e.type === 'refus' && e.org === JOUEUR) l.refus.push(`${e.commande} « ${e.raison} »`);
      if (e.type === 'raidFini' && l.fini < 0 && e.rivale === carmin.id) { l.fini = t; l.sauve = e.sauve === true || e.sauve === 1; l.pertes = e.pertes; l.issue = l.sauve ? 'sauvé' : 'tombé'; }
    }
    monde.evenements.length = 0;
    if (t === l.tA) {
      // la fenêtre 7 × 7 autour de l'épingle du raid, et les cellules du joueur qui y sont après le tic d'annonce
      const Rd = carmin.etatJ2.raid; fenetre = [];
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const X = Rd.cibleX + dx, Y = Rd.cibleY + dy; if (X < 0 || Y < 0 || X >= L || Y >= monde.H) continue;
        const i = Y * L + X; if (monde.proprio[i] === JOUEUR) fenetre.push(i);
      }
      l.front = fenetre.length;
    } else if (fenetre !== null && l.perteFront < 0 && fenetre.some(i => monde.proprio[i] !== JOUEUR)) l.perteFront = t;
    // une partie sans raid, jugée au tic du raidFini de la partie sans parade (Choix du lot R9b)
    if (l.tA < 0 && t === juge) {
      l.juge = t;
      l.relie = pontSauve(monde, { coeurs: reference.coeurs, nGisements: reference.gisements.length, gisements: reference.gisements });
    }
    if (l.fini >= 0 && t > l.fini) break;
    if (l.tA < 0 && juge >= 0 && t > juge) break;
  }
  l.ms = Math.round(performance.now() - t0);
  return l;
}

/** Sauvé : raidFini le dit, ou sans raid et relié au tic de jugement (Choix du lot R9b). */
export const sauvee = l => l.issue === 'sauvé' || (l.issue === 'sans raid' && l.relie === true);

/** Le bilan d'une parade sur ses parties (`aucune` : les parties sans parade, pour les colonnes « sans parade »). */
export function bilan(parade, lignes) {
  const P = lignes.filter(l => l.parade === parade);
  const pertesFront = P.filter(l => l.perteFront >= 0).map(l => l.perteFront - l.tA);
  const sansParade = g => lignes.find(l => l.parade === 'aucune' && l.graine === g);
  const perdue = g => { const a = sansParade(g); return a !== undefined && a.issue === 'tombé'; };
  return { parade, parties: P.length, raids: P.filter(l => l.tA >= 0).length, sauves: P.filter(l => l.issue === 'sauvé').length,
    tombes: P.filter(l => l.issue === 'tombé').length, sansRaid: P.filter(l => l.issue === 'sans raid').length,
    sansRaidRelies: P.filter(l => l.issue === 'sans raid' && l.relie === true).length, sauvesTout: P.filter(sauvee).length,
    perdusSansParade: P.filter(l => perdue(l.graine)).length, lesDeux: P.filter(l => sauvee(l) && perdue(l.graine)).length,
    perteFrontMin: pertesFront.length ? Math.min(...pertesFront) : null, perteFrontMax: pertesFront.length ? Math.max(...pertesFront) : null,
    pertesMoy: P.some(l => l.pertes !== null) ? P.filter(l => l.pertes !== null).reduce((x, l) => x + l.pertes, 0) / P.filter(l => l.pertes !== null).length : null };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lignes = [], refs = new Map();
  // la partie sans parade de chaque graine d'abord (référence du jugement des parties sans raid), écrite si demandée
  for (let g = opts.a; g <= opts.b; g++) refs.set(g, jouerParade(g, 'aucune'));
  const ecrire = l => {
    if (opts.sortie === 'json') console.log(JSON.stringify(l));
    else if (opts.sortie === 'texte') console.log(`${l.parade} graine ${l.graine}${l.reponse ? ' (réponse)' : l.tenu ? ' (tenue)' : ''} : t_A ${l.tA}, front ${l.front} cellules, première perdue ${l.perteFront < 0 ? '—' : `t_A + ${l.perteFront - l.tA}`}, ${l.issue}${l.pertes !== null ? `, pertes ${l.pertes}` : ''}${l.issue === 'sans raid' && l.juge >= 0 ? `, ${l.relie ? 'relié' : 'délié'} au tic ${l.juge}` : ''}${l.refus.length ? `, refus ${l.refus.join(', ')}` : ''} (${l.ms} ms, sous charge)`);
  };
  for (const parade of opts.parades) for (let g = opts.a; g <= opts.b; g++) {
    const l = parade === 'aucune' ? refs.get(g) : jouerParade(g, parade, opts.tics, opts.lecture, opts.tenu, refs.get(g));
    lignes.push(l); ecrire(l);
  }
  if (!opts.parades.includes('aucune')) for (const l of refs.values()) lignes.push(l);
  if (opts.sortie === 'json') for (const p of opts.parades) console.log(JSON.stringify({ bilan: bilan(p, lignes) }));
  else if (opts.sortie === 'table') {
    const g = []; for (let k = opts.a; k <= opts.b; k++) g.push(k);
    console.log(`| Parade | ${g.map(k => `g${k}`).join(' | ')} | Sauvé | Perdu sans parade | Les deux |`);
    console.log(`|---|${g.map(() => '---').join('|')}|---|---|---|`);
    for (const p of opts.parades) {
      const cell = l => l.tA < 0 ? (l.relie === null ? 'sans raid' : `sans raid, ${l.relie ? 'relié' : 'délié'}`) : `${l.perteFront < 0 ? '—' : `+${l.perteFront - l.tA}`} ${l.issue === 'sauvé' ? 'S' : 'T'} (${l.pertes})`;
      const b = bilan(p, lignes), n = b.parties;
      console.log(`| ${p} | ${g.map(k => cell(lignes.find(l => l.parade === p && l.graine === k))).join(' | ')} | ${b.sauvesTout} / ${n}${b.sansRaid > 0 ? ` (sans raid ${b.sansRaidRelies})` : ''} | ${b.perdusSansParade} / ${n} | ${b.lesDeux} / ${n} |`);
    }
  }
}
