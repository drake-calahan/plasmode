// Sonde de la décision 163, points f à k (cahier du J3, § 0.45 ; docs/v2/s1/lot-163b.md ; sa fumée : tests/sondes-163b.test.mjs) : la vraie cause.
// Elle rejoue hors écran les deux parties de Premier contact du quatrième joueur neuf (tests/donnees/neuf-d-contact-<graine>.json : ses ordres
// aux mêmes tics) avec le code de `<dépôt>`, et relève, tic par tic, ce que la trame et l'écran disent :
//   - baisses : les baisses des vivres du cœur d'Azur d'une bouchée ou plus (champ 51), [tic, avant, après] ;
//   - faim : les tics où elle commence à avoir faim, et le délai (s) du premier depuis la dernière baisse (critère 163-5) ;
//   - seuils : ce que le critère 163-5 demande à un seuil de faim, sur la première baisse : au moins ses vivres 3 s après elle
//     (`apres`), et moins que le plus bas d'avant (`avant`) ;
//   - flocons : les flocons gagnés par son cœur, [tic, vivres avant, vivres après] ;
//   - ruptures : les étiquettes « Rompu ici : … » au joueur, [tic, texte] ;
//   - morsures : les tics où une Morsure d'Azur est posée sur le joueur (pour lire « Rompu ici : Morsure ») ;
//   - lambeau : les cellules montrées d'Azur qu'aucun de ses cœurs ne tient plus, [tics, plus petit, plus grand], et combien sont éteintes ;
//   - coeur : les étiquettes au cœur du joueur, [tic, texte, Trésor, gain] à chaque changement ;
//   - carte : la ligne « Ce qui a compté » à la fin du rejeu (décision 163 j ; null sur un code qui ne la dit pas).
// --cout : la durée (ms, médiane et 95e centile ; à marquer « sous charge ») d'une écriture de trame, puis de son passage à la peau (l'adaptateur
// et la peau, sans la carte graphique), sur les tics 1 400 à --fin de chaque partie
// (les 100 derniers si --fin vient avant 1 500). --contre=<copie d'avant> : les deux codes écrivent et peignent le même monde, au même tic, l'un
// puis l'autre (l'ordre alterne) ; `ecart` est la médiane des différences, que la charge de la machine ne fausse pas. Le dépôt peut être une copie d'avant : ce qu'il ne sait pas dire vaut null.
//   nice -n 19 node tools/sondes/cause-163.mjs <dépôt> [--graines=13,14] [--fin=tic] [--cout [--contre=<dépôt>]] [--json]
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';

const BOUCHEE = 100, MOI = fileURLToPath(new URL('../..', import.meta.url));

/** Les modules du dépôt `base` que la sonde lit. */
async function modules(base) {
  const u = p => import(pathToFileURL(join(base, p)).href);
  const [partie, trame, format, lecteur, ressenti, lentilles, camera, suivi, fin, campagne, monde, rivale, poussee] = await Promise.all(['src/jeu/partie.js', 'src/logique/trame.js', 'src/logique/trame-format.js', 'src/interface/lecteur-trame.js',
    'src/interface/ressenti.js', 'src/interface/lentilles.js', 'src/interface/camera.js', 'src/interface/vue-ecran.js', 'src/interface/ecran-j2.js', 'src/interface/textes/campagne.js', 'src/logique/monde.js', 'src/logique/rivales/rivale.js', 'src/logique/poussee.js'].map(u));
  return { base, partie, trame, format, lecteur, ressenti, lentilles, camera, suivi, fin, campagne, regle: { publier: monde.publier, suivreCoupes: rivale.suivreCoupes, pousser: poussee.pousser } };
}
const mediane = l => { const t = [...l].sort((a, b) => a - b); return t.length ? t[t.length >> 1] : null; };
const centile = (l, q) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[Math.min(t.length - 1, Math.floor(q * t.length))] : null; };

/** Ce qui se mesure du code `M` : son écrivain de trame, son adaptateur et sa peau, sur le monde `m`. */
async function banc(M, m) {
  const [a, p] = await Promise.all(['src/peau/adaptateur.js', 'src/v2/peau.js'].map(x => import(pathToFileURL(join(M.base, x)).href)));
  const tampon = new ArrayBuffer(M.format.tailleTrame(m.L, m.H)), ecrivain = M.trame.creerEcrivain(m, [tampon]), lecteur = M.lecteur.creerLecteur();
  const adaptateur = a.creerAdaptateur(m.L, m.H), peau = new p.Peau({ W: m.L, H: m.H, cell: 8, agents: 1024, finesse: 1 }), l = { trame: [], peau: [] };
  return { l, jouer() {
    const t0 = performance.now(); M.trame.ecrireTrame(ecrivain, 0);
    const t1 = performance.now(), v = lecteur.lire(tampon), t2 = performance.now(); peau.tic(adaptateur.remplir(v), true);
    l.trame.push(t1 - t0); l.peau.push(performance.now() - t2);
  } };
}
const deuxNombres = l => [mediane(l), centile(l, 0.95)].map(x => +x.toFixed(4)), ecartMedian = (a, b) => +mediane(a.map((x, k) => x - b[k])).toFixed(4);

/** Rejoue la partie `graine` avec les modules `M` ; `fin`, le dernier tic ; `cout`, mesurer la durée, contre celle des modules `contre`. Rend le relevé. */
export async function rejouer(M, graine, { fin = null, cout = false, contre = null } = {}) {
  const { format: F, base } = M, d = JSON.parse(readFileSync(join(MOI, 'tests', 'donnees', `neuf-d-contact-${graine}.json`), 'utf8'));
  const lieu = JSON.parse(readFileSync(join(base, 'src', 'logique', 'lieux', 'contact.json'), 'utf8')), P = M.partie.creerPartie(lieu, { graine: d.graine }), m = M.partie.mondeDe(P);
  const odeurs = m.etapes.find(e => e.nom === 'odeurs'); if (odeurs) odeurs.periode = 1 << 30;   // (S1-2c3) il a joué avant la décision 161 k ; un code d'avant n'a pas l'étape
  // (186 i) et contre l'Azur de son jour : ses ordres relevés ; un code d'avant qui ne suit pas ses coupes (164 c) garde la conduite de ce jour-là
  if (M.regle.suivreCoupes) rendreAzur(m, d.azur, Infinity, M.regle);
  const lecteur = M.lecteur.creerLecteur(), bancs = cout ? [await banc(M, m), ...(contre ? [await banc(contre, m)] : [])] : [];
  const camera = M.camera.creerCamera({ largeur: m.L, hauteur: m.H, j2: true });
  M.camera.redimensionner(camera, 1400, 966); M.camera.poserBoite(camera, { cx: m.L / 2, cy: m.H / 2, rayon: m.L / 2 - 2 });
  const suivi = M.suivi.creerSuiviAzur(), ressenti = M.ressenti.creerRessenti(), vues = new Set();
  const r = { graine, tics: 0, baisses: [], faim: [], delaiFaim: null, seuils: { apres: null, avant: null }, flocons: [], ruptures: [], morsures: [], lambeau: { tics: 0, moins: null, plus: null, eteintes: 0, montrees: 0 }, coeur: [], carte: null };
  const debutCout = Math.min(1400, (fin ?? d.fin) - 100);
  let reste = -1, flocons = 0, avaitFaim = false, etiquette = null, k = 0;
  while (m.tic < (fin ?? d.fin)) {
    while (k < d.ordres.length && d.ordres[k][0] <= m.tic) M.partie.soumettreJoueur(P, d.ordres[k++][1]);
    if (M.partie.avancerPartie(P, 1) === 0) break;
    // la trame de la partie, celle que lit la page
    const T = M.partie.prendreTrame(P);
    if (T === null) continue;
    const v = lecteur.lire(T.buffer), tic = v.tic, I = v.vivres;
    if (cout && tic >= debutCout) { if (tic % 2 === 1) bancs.reverse(); for (const x of bancs) x.jouer(); if (tic % 2 === 1) bancs.reverse(); }
    r.tics = tic; M.suivi.suivreAzur(v, suivi); ressenti.trame(v);
    // ses vivres et sa faim
    const n = I[F.VI_RESTE], f = I[F.VI_FLOCONS], faim = I[F.VI_FAIM] === 1;
    if (I[F.VI_COEUR] >= 0) {
      if (reste - n >= BOUCHEE) r.baisses.push([tic, reste, n]);
      if ((f & ~flocons) !== 0 && reste >= 0) r.flocons.push([tic, reste, n]);
      if (faim && !avaitFaim) { r.faim.push(tic); if (r.delaiFaim === null && r.baisses.length > 0) r.delaiFaim = (tic - r.baisses.at(-1)[0]) / 10; }
      if (r.baisses.length === 0) r.seuils.avant = Math.min(r.seuils.avant ?? Infinity, n); else if (tic <= r.baisses[0][0] + 30) r.seuils.apres = n;
      reste = n; flocons = f; avaitFaim = faim;
    }
    // « Rompu ici »
    for (const x of ressenti.modele.ruptures) { const cle = `${x.x},${x.y},${x.t0}`; if (!vues.has(cle)) { vues.add(cle); r.ruptures.push([tic, x.texte]); } }
    const A = m.organismes[2];
    if (A && A.etat.intentions && A.etat.intentions.some(e => e.type === F.TYPE_MORSURE && e.cible === 1)) r.morsures.push(tic);
    // son lambeau
    if (A) {
      let montrees = 0, eteintes = 0;
      for (let a = 0; a < A.n; a++) { const i = A.liste[a]; if (m.tDelie[i] >= 0 && v.revele[i] === 1) { montrees++; if (v.cellules[F.CE_LARGEUR * i + F.CE_SAT] < 0) eteintes++; } }
      const l = r.lambeau;
      if (montrees > 0) { l.tics++; l.moins = l.moins === null ? montrees : Math.min(l.moins, montrees); l.plus = Math.max(l.plus ?? 0, montrees); l.montrees += montrees; l.eteintes += eteintes; }
    }
    // l'étiquette au cœur du joueur
    const e = M.lentilles.scene(v, { lentille: 0 }, camera).fleche, texte = e === null ? null : e.texte;
    if (texte !== etiquette) { etiquette = texte; if (texte) r.coeur.push([tic, texte, Math.round(v.coeurs[F.CO_TRESOR]), Math.round(v.bilan[F.BI_SURPLUS])]); }
    M.partie.rendreTrame(P, T.buffer);
  }
  r.carte = M.fin.carteFinLieuModele({ rang: M.campagne.rangLieu('contact'), cause: 'objectif', tic: r.tics, pic: 0, choix: suivi.choix ?? 'epargnee', azur: suivi }).lignes.find(l => /compté/.test(l)) ?? null;
  // la Morsure posée : ses plages, [premier tic, dernier tic]
  r.morsures = r.morsures.reduce((l, t) => { if (l.length && t === l.at(-1)[1] + 1) l.at(-1)[1] = t; else l.push([t, t]); return l; }, []);
  if (cout) {
    const [{ l }, autre] = bancs;
    r.cout = { images: l.trame.length, trame: deuxNombres(l.trame), peau: deuxNombres(l.peau) };
    if (autre) r.cout.contre = { trame: deuxNombres(autre.l.trame), peau: deuxNombres(autre.l.peau), ecartTrame: ecartMedian(l.trame, autre.l.trame), ecartPeau: ecartMedian(l.peau, autre.l.peau) };
  }
  return r;
}

/** Les relevés des graines demandées avec le code de `base`. */
export async function mesurer(base, { graines = [13, 14], fin = null, cout = false, contre = null } = {}) {
  const M = await modules(resolve(base)), C = contre ? await modules(resolve(contre)) : null, l = [];
  for (const g of graines) l.push(await rejouer(M, g, { fin, cout, contre: C }));
  return l;
}

const heure = t => `${Math.floor(t / 600)}:${String(Math.floor((t % 600) / 10)).padStart(2, '0')}`;
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--')), o = {};
  let json = false, ok = pos.length === 1 && existsSync(join(pos[0], 'src'));
  for (const a of args.filter(x => x.startsWith('--'))) {
    if (a === '--json') json = true;
    else if (a === '--cout') o.cout = true;
    else if (/^--contre=./.test(a) && existsSync(join(a.slice(9), 'src'))) o.contre = a.slice(9);
    else if (/^--graines=1[34](,1[34])*$/.test(a)) o.graines = a.slice(10).split(',').map(Number);
    else if (/^--fin=\d+$/.test(a)) o.fin = Number(a.slice(6));
    else ok = false;
  }
  if (!ok || (o.contre && !o.cout)) { console.error('usage : node tools/sondes/cause-163.mjs <dépôt> [--graines=13,14] [--fin=tic] [--cout [--contre=<dépôt>]] [--json]'); process.exit(2); }
  for (const r of await mesurer(pos[0], o)) {
    if (json) { console.log(JSON.stringify(r)); continue; }
    console.log(`graine ${r.graine}, ${r.tics} tics`);
    console.log(`  baisses d'une bouchée ou plus : ${r.baisses.map(([t, a, b]) => `${heure(t)} (tic ${t}) ${a} → ${b}`).join(' ; ') || 'aucune'}`);
    console.log(`  Azur a faim : ${r.faim.map(t => `${heure(t)} (tic ${t})`).join(' ; ') || 'jamais'}${r.delaiFaim === null ? '' : ` ; ${r.delaiFaim} s après la baisse`}`);
    console.log(`  un seuil de faim qui dirait cette baisse dans les 3 s : ${r.seuils.apres} S au moins ; et rien avant elle : moins de ${r.seuils.avant} S`);
    console.log(`  flocons de plus : ${r.flocons.map(([t, a, b]) => `${heure(t)} (tic ${t}) ${a} → ${b}`).join(' ; ') || 'aucun'}`);
    console.log(`  « Rompu ici » : ${r.ruptures.map(([t, x]) => `${heure(t)} ${x}`).join(' ; ') || 'aucun'}`);
    console.log(`  Morsure d'Azur posée sur le joueur : ${r.morsures.map(([a, b]) => `${a} à ${b}`).join(' ; ') || 'jamais'}`);
    console.log(`  lambeau montré : ${r.lambeau.tics} tics, de ${r.lambeau.moins} à ${r.lambeau.plus} cellules, éteintes ${r.lambeau.eteintes} sur ${r.lambeau.montrees}`);
    console.log(`  au cœur du joueur : ${r.coeur.map(([t, x, s, g]) => `${heure(t)} ${x} (Trésor ${s} S, gain ${g} S)`).join(' ; ') || 'rien'}`);
    console.log(`  carte de fin : ${r.carte}`);
    if (r.cout) console.log(`  coût (ms, médiane et 95e centile, ${r.cout.images} images) : trame ${r.cout.trame.join(' et ')} ; peau ${r.cout.peau.join(' et ')}`);
    if (r.cout?.contre) console.log(`  contre : trame ${r.cout.contre.trame.join(' et ')} ; peau ${r.cout.contre.peau.join(' et ')} ; écart médian : trame ${r.cout.contre.ecartTrame}, peau ${r.cout.contre.ecartPeau}`);
  }
}
