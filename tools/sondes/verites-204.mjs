// Décision 204 du J3 (cahier, § 0.86), critère 204-3 : les réponses vraies du test de lecture. Un plan de Premier contact joue une partie jusqu'au tic demandé ; ce code lit alors
// le monde, et jamais la trame ni l'écran, puis laisse la partie courir sans un ordre de plus pour voir ce qui arrive vraiment (qui perd la première cellule du contact, et quand).
//   nice -n 10 node tools/sondes/verites-204.mjs <plan> <graine> <tic> [suite, en tics : 200]
// La partie finie avant l'instant demandé, la sonde le dit et s'arrête.
// `reponses(v)` : les questions du test, leur repère et leur réponse vraie.
// Une ligne JSON : `coupe` (dans combien de tics Azur coupe, et où), `chutes` (les cellules du contact qui tombent, dans l'ordre ; `premiere`, la première de chaque côté ; `pouls`, ce que la trame en promet ; `promis`, les secondes à la vitesse du moment), `morceaux` (tes parts de corps, reliées ou non à un de
// tes cœurs), `restes` (celles d'Azur sans cœur), `flocons` (ce qui reste dans chacun), `coeurs` (les tiens : faim, repu), `azur` (où est son cœur), `bras` (chaque Appel : relié ou non, ce qui est
// devant sa tête, la cause, les cellules qu'il gagne en dix secondes, celles nées plus près de l'épingle qu'Azur tue, dix secondes avant ou après, `tuees` (233 b), dans les cinq d'avant, `avant`, et dans les dix-huit d'avant, `repos` ; `partie` : dans combien de tics son épingle, ou ta Morsure, type 5, s'en va si tu ne donnes plus un ordre ; « libre » sans gain : il manque de sucre, ou un autre passe d'abord).
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { joueurDePlan } from './plans-contact.mjs';
import { coeursAzur } from './coups-194.mjs';
import { GENRES_INTENTION } from '../../src/interface/lecteur-trame.js';
import { enPlaie } from '../../src/logique/coupe.js';

const JOUEUR = 1, AZUR = 2, PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const xy = (m, i) => [i % m.L, Math.floor(i / m.L)];
/** Les morceaux de `org`, du plus gros au plus petit : `{ n, coeur (un cœur vrai est dedans), second (un second cœur), centre, cases }`. Une diagonale ne passe pas entre deux corps ni le long d'un mur. */
export function morceaux(m, org) {
  const { L, N, mur, proprio } = m, vu = new Uint8Array(N), R = [], seconds = new Set(m.organismes[org].etat.coeurs.filter(c => c.cellule >= 0 && c.provisoire === 1).map(c => c.cellule)), coeurs = new Set((org === AZUR ? coeursAzur(m) : m.organismes[org].etat.coeurs.filter(c => c.cellule >= 0 && c.provisoire !== 1).map(c => c.cellule)));
  const clos = i => mur[i] !== 0 || (proprio[i] !== 0 && proprio[i] !== org);
  for (let d = 0; d < N; d++) {
    if (proprio[d] !== org || vu[d]) continue; const cases = [d]; vu[d] = 1;
    for (let k = 0; k < cases.length; k++) for (const [dx, dy] of PAS) { const i = cases[k], j = i + dx + dy * L; if (j < 0 || j >= N || mur[j] !== 0 || proprio[j] !== org || vu[j] || (dx !== 0 && dy !== 0 && (clos(i + dx) || clos(i + dy * L)))) continue; vu[j] = 1; cases.push(j); }
    // le centre : la case la plus proche du milieu, pour y poser un repère
    const P = cases.map(i => xy(m, i)), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let mieux = 0; P.forEach((p, k) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(P[mieux][0] - cx, P[mieux][1] - cy)) mieux = k; });
    R.push({ n: cases.length, coeur: cases.some(i => coeurs.has(i)), second: cases.some(i => seconds.has(i)), centre: P[mieux], cases });
  }
  return R.sort((a, b) => b.n - a.n);
}
/** Les cases de `org` qui touchent l'autre corps. */
function auContact(m, org, autre) { const S = new Set(), { L, N, proprio } = m; for (let i = 0; i < N; i++) if (proprio[i] === org) for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (j >= 0 && j < N && proprio[j] === autre) { S.add(i); break; } } return S; }

/** L'Appel `e` : sa tête est la case à toi la plus proche de sa cible par le chemin (les murs se contournent, les corps non) ; `devant`, à qui sont les cases où elle irait. */
export function brasVers(m, miens, e) {
  const { L, N, mur, proprio, cicatrice, tic } = m, D = new Int32Array(N).fill(-1), F = [e.y * L + e.x]; D[F[0]] = 0;
  for (let k = 0; k < F.length; k++) for (const [dx, dy] of PAS) { const i = F[k], j = i + dx + dy * L; if (j < 0 || j >= N || mur[j] !== 0 || D[j] >= 0 || (dx !== 0 && dy !== 0 && (mur[i + dx] !== 0 || mur[i + dy * L] !== 0))) continue; D[j] = D[i] + 1; F.push(j); }
  let tete = -1, mor = null; for (const p of miens) for (const i of p.cases) if (D[i] >= 0 && (tete < 0 || D[i] < D[tete])) { tete = i; mor = p; }
  if (tete < 0) return { n: e.n, type: e.type, x: e.x, y: e.y, tete: null };
  // toutes ses pointes les plus proches, et non la première ; un pas en diagonale dont Azur tient un coin est fermé (croissance.js) : il compte pour elle. Forme d'avant : une pointe, et la diagonale libre
  const devant = { libre: 0, azur: 0, plaie: 0 }, sien = (i, dx, dy) => proprio[i + dx] === AZUR || proprio[i + dy * L] === AZUR;
  if (D[tete] > 0) for (const i of mor.cases) if (D[i] === D[tete]) for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (D[j] === D[i] - 1 && proprio[j] !== JOUEUR) devant[proprio[j] === AZUR || sien(i, dx, dy) ? 'azur' : enPlaie(cicatrice[j], tic) === 1 ? 'plaie' : 'libre']++; }
  // une seule cause, dans l'ordre où le joueur peut y répondre ; `suivre` y ajoute s'il avance dans les dix secondes qui suivent
  const cause = D[tete] === 0 ? 'arrivé' : !mor.coeur ? 'coupé' : devant.libre > 0 ? 'libre' : devant.azur > 0 ? 'barré' : 'plaie';
  const touche = PAS.some(([dx, dy]) => proprio[tete + dx + dy * L] === AZUR);
  return { n: e.n, type: e.type, x: e.x, y: e.y, tete: xy(m, tete), loin: D[tete], touche, relie: mor.coeur, second: mor.second, devant, cause, gagne: 0, tuees: 0, D };
}

/** Les combats : les cases du contact, des deux corps, liées de proche en proche à trois cases ; `ou`, la case la plus proche du milieu. */
function combats(m, toi, azur) {
  const S = [...toi, ...azur], vu = new Set(), R = [];
  for (const d of S) {
    if (vu.has(d)) continue; const G = [d]; vu.add(d);
    for (let k = 0; k < G.length; k++) { const [x, y] = xy(m, G[k]); for (const j of S) { if (vu.has(j)) continue; const [u, v] = xy(m, j); if (Math.max(Math.abs(u - x), Math.abs(v - y)) <= 3) { vu.add(j); G.push(j); } } }
    const P = G.map(i => xy(m, i)), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let mieux = 0; P.forEach((p, k) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(P[mieux][0] - cx, P[mieux][1] - cy)) mieux = k; });
    R.push({ ou: P[mieux], n: G.length, toi: null, azur: null, cases: new Set(G) });
  }
  return R;
}

/** Une question sur un bras ne se pose que s'il est coupé, ou relié, depuis un pouls : `depuis`, borné à PASSE tics. */
const PASSE = 60;
/** (233 b) D'une trame à l'autre, `a` puis `b` : les cellules du joueur à moins de `loin` pas de l'épingle (`D`, ses distances ; `large`, la largeur du monde), mortes, et qu'Azur touchait. */
export function tueesEntre(a, b, D, loin, large) { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] === JOUEUR && b[i] !== JOUEUR && D[i] >= 0 && D[i] < loin && PAS.some(([dx, dy]) => a[i + dx + dy * large] === AZUR)) n++; return n; }
/** L'écran juge un bras à ce qu'il a fait dans les cinq secondes d'avant, puis attend que l'arrêt dure, dix secondes, ou dix-huit tant qu'une pointe est servie (190 a) ; le monde, ici, aux dix qui suivent. */
const REGARD = 50, REPOS = 180;
export function verites(plan, graine, tic, suite = 200) {
  // (233 b) d'un tic à l'autre, de `a` à `b` : les cellules plus près de l'épingle que sa tête de l'instant, tuées au contact d'Azur
  const tuer = (m, a, b) => { for (const k of bras) if (k.D) k.tuees += tueesEntre(a, b, k.D, k.loin, m.L); };
  const jouer = joueurDePlan(plan), R = { plan, graine, tic }; let M = null, C = null, bras = null, veille = null, fini = false; const veilles = []; const passe = new Map(), plusTot = new Map(), avantRepos = new Map();
  partieEcranJ2('contact', graine, {
    duree: tic + suite, decider: (o, sortie) => { if (o.tic >= tic) { sortie.length = 0; return 0; } return jouer(o, sortie); },
    suivre: P => {
      const m = mondeDe(P); M = m; const t = m.tic - 1; if (fini) return;
      // depuis combien de tics chaque bras est coupé, ou relié : l'écran attend, exprès, qu'une cause dure avant d'en changer (décision 187 a)
      if (t >= tic - PASSE && t <= tic) for (const e of m.organismes[JOUEUR].etat.intentions) { const relie = brasVers(m, morceaux(m, JOUEUR), e).relie, q = passe.get(e.n); if (q === undefined || q.relie !== relie) passe.set(e.n, { relie, depuis: t }); }
      if (t === tic - REGARD || t === tic - REPOS) { const miens = morceaux(m, JOUEUR); for (const e of m.organismes[JOUEUR].etat.intentions) { const b = brasVers(m, miens, e); if (b.tete !== null) (t === tic - REGARD ? plusTot : avantRepos).set(e.n, b); } }
      if (t >= tic - 100 && t <= tic) veilles.push(Uint8Array.from(m.proprio));
      if (t < tic) return;   // (la trame du tic T se lit quand le monde passe à T + 1)
      if (C === null) {
        const E = m.organismes[JOUEUR].etat, miens = morceaux(m, JOUEUR), siens = morceaux(m, AZUR), tele = m.organismes[AZUR].etatJ2.telegraphes.filter(k => k.genre === GENRES_INTENTION.coupeEtrangere && k.tEffet >= t);
        C = { toi: auContact(m, JOUEUR, AZUR), azur: auContact(m, AZUR, JOUEUR) }; R.contact = [C.toi.size, C.azur.size]; R.chutes = []; R.combats = combats(m, C.toi, C.azur);
        // ce que la règle promet à ce tic, si rien ne change : les pas de contact (un par seconde) avant que la cellule la plus pressée tombe, de chaque côté
        const D = m.travail.cDm, promet = S => { let k = Infinity; for (const i of S) if (D[i] > 0) k = Math.min(k, Math.ceil(m.m[i] / D[i])); return k === Infinity ? null : k; }; R.promis = { toi: promet(C.toi), azur: promet(C.azur) }; R.pouls = { toi: Math.min(...[...C.toi].map(i => m.contactN[i] || 255)), azur: Math.min(...[...C.azur].map(i => m.contactN[i] || 255)) };
        R.coupe = tele.length ? { dans: Math.min(...tele.map(k => k.tEffet)) - t, x: tele[0].x, y: tele[0].y } : null;
        R.morceaux = miens.filter(p => p.n >= 3).map(({ n, coeur, second, centre }) => ({ n, relie: coeur, second: second && !coeur, centre })); R.restes = siens.filter(p => !p.coeur && p.n >= 2).map(({ n, centre }) => ({ n, centre }));
        R.flocons = m.etat.gisements.filter(Boolean).map(g => ({ x: g.x, y: g.y, reste: Math.round(g.reste), vide: !(g.reste > 0) })); R.coeurs = E.coeurs.filter(c => c.cellule >= 0).map(c => ({ ou: xy(m, c.cellule), faim: c.faim, repu: c.repu[0], tresor: Math.round(c.tresor[0] * 10) / 10, provisoire: c.provisoire }));
        R.azur = coeursAzur(m).map(i => xy(m, i));
        // `reste` : ta Morsure s'éteint dans tant de tics si elle ne touche rien d'ici là (intention.js, sa règle : depuis son dernier contact)
        const usure = m.etatJ2.lieu.usureMorsure; const gagneAvant = (b, T) => { const a = T.get(b.n); return b.tete === null || a === undefined || a.x !== b.x || a.y !== b.y ? null : a.loin - b.loin; };
        bras = E.intentions.map(e => { const b = brasVers(m, miens, e); b.avant = gagneAvant(b, plusTot); b.repos = gagneAvant(b, avantRepos); return [e, b]; }).map(([e, b]) => ({ ...b, depuis: t - passe.get(e.n).depuis, reste: e.type === 5 && usure !== undefined && e.vu !== undefined ? usure - (t - e.vu) : null })); R.bras = bras;
        for (let k = 1; k < veilles.length; k++) tuer(m, veilles[k - 1], veilles[k]); veille = veilles.at(-1);
        return;
      }
      // la première case de chaque camp qui tombe, combat par combat
      for (const [a, S, org] of [['toi', C.toi, JOUEUR], ['azur', C.azur, AZUR]]) for (const i of S) if (m.proprio[i] !== org) for (const c of R.combats) if (c[a] === null && c.cases.has(i)) c[a] = t - tic;
      for (const i of [...C.toi]) if (m.proprio[i] !== JOUEUR) { C.toi.delete(i); R.chutes.push({ a: 'toi', dans: t - tic, ou: xy(m, i) }); } for (const i of [...C.azur]) if (m.proprio[i] !== AZUR) { C.azur.delete(i); R.chutes.push({ a: 'azur', dans: t - tic, ou: xy(m, i) }); }
      if (t <= tic + 100) { tuer(m, veille, m.proprio); veille = Uint8Array.from(m.proprio); }
      for (const b of bras) if (b.partie === undefined && !m.organismes[JOUEUR].etat.intentions.some(e => e.n === b.n)) b.partie = t - tic;
      if (t === tic + 100) for (const b of bras) if (b.D) { let l = Infinity; for (let i = 0; i < m.N; i++) if (m.proprio[i] === JOUEUR && b.D[i] >= 0 && b.D[i] < l) l = b.D[i]; b.gagne = b.loin - l; }
    },
  });
  if (C === null) throw new Error(`${plan}, graine ${graine} : la partie finit au tic ${M.tic - 1}, avant le tic ${tic}`);
  for (const b of R.bras) delete b.D; for (const c of R.combats) delete c.cases;
  const premiere = a => R.chutes.find(c => c.a === a)?.dans ?? null; R.premiere = { toi: premiere('toi'), azur: premiere('azur') }; R.chutes = R.chutes.slice(0, 6); return R;
}

const SECONDES = t => Math.ceil(t / 10);
/**
 * Les questions du test de lecture, chacune avec son repère (une case) et sa réponse, toutes tirées de `v`. Une question dont le monde ne tranche pas la réponse à cet instant n'est
 * pas posée : deux camps qui perdent leur première cellule à moins d'une seconde l'un de l'autre, aucun Appel arrêté. `dit` : ce qu'on compte juste.
 */
export function reponses(v) {
  const Q = [], net = c => c.toi === null || c.azur === null || Math.abs(c.toi - c.azur) >= 10;
  // 1, « dans les dix secondes » : le combat le plus pressé dont l'issue est nette ; sans combat qui presse, un contact où personne ne perd rien
  const presse = c => Math.min(c.toi ?? Infinity, c.azur ?? Infinity), L = v.combats.filter(net).sort((a, b) => presse(a) - presse(b) || b.n - a.n), c = L[0];
  if (c) Q.push({ q: 1, repere: 'A', ou: c.ou, dit: presse(c) > 100 ? 'personne' : (c.toi ?? Infinity) < (c.azur ?? Infinity) ? 'toi' : 'Azur', dans: presse(c) === Infinity ? null : presse(c) });
  // 2 : la coupe et la Morsure ; le compte est celui du monde, « si rien ne change »
  const M = v.bras.filter(b => b.type === 5 && b.reste !== null && b.reste < 150); Q.push({ q: 2, coupe: v.coupe === null ? null : SECONDES(v.coupe.dans), morsures: M.map(b => ({ ou: [b.x, b.y], secondes: SECONDES(b.reste) })) });
  Q.push({ q: 3, dit: v.coupe === null ? 'non' : 'oui', ou: v.coupe === null ? null : [v.coupe.x, v.coupe.y] });
  // 4, un bras coupé ou relié depuis un pouls, et sans second cœur (il ne serait ni l'un ni l'autre) : a, coupé de ton cœur ; b, bloqué, par Azur, un mur, une plaie, ou usé au contact (233 b : une cellule née vers son épingle, et qu'Azur tue à dix secondes près, l'y met ; forme d'avant : « il attend », à L42 et L48 du cinquième test) ; c, il attend ; d, il avance
  const etat = b => (b.cause === 'coupé' ? 'a' : b.cause === 'barré' || b.cause === 'plaie' || ((b.touche || b.tuees > 0) && b.gagne <= 0) ? 'b' : b.gagne <= 0 ? 'c' : 'd'), A = v.bras.filter(b => b.type <= 2 && b.tete !== null && b.cause !== 'arrivé' && b.depuis >= PASSE && !b.second).sort((a, b) => etat(a).localeCompare(etat(b)));
  // (219 e) `compte` : faux quand il avançait et s'arrête, ou l'inverse ; le lecteur voit le passé, le monde répond l'avenir. Un bras arrêté se compte s'il l'est depuis dix-huit secondes (225 e), le plus long que l'écran attende
  if (A.length) Q.push({ q: 4, repere: 'B', ou: [A[0].x, A[0].y], dit: etat(A[0]), epingle: A[0].n, compte: etat(A[0]) === 'a' || (etat(A[0]) === 'd' ? A[0].avant > 0 : A[0].repos !== null && A[0].repos <= 0) });
  // 5 : une part de ton corps est-elle reliée à ton cœur ? Une part coupée s'il y en a une de cinq cellules (190 e), sinon la plus grosse ; jamais celle d'un second cœur, qui n'est ni reliée ni perdue
  const parts = v.morceaux.filter(p => !p.second), P = parts.find(p => !p.relie && p.n >= 5) ?? parts[0]; if (P) Q.push({ q: 5, repere: 'C', ou: P.centre, dit: P.relie ? 'oui' : 'non' });
  const vides = v.flocons.filter(f => f.vide), pleins = v.flocons.filter(f => f.reste > 100), f = (v.graine % 2 === 0 ? vides[0] ?? pleins[0] : pleins[0]) ?? v.flocons[0]; Q.push({ q: 6, repere: 'D', ou: [f.x, f.y], dit: f.vide ? 'oui' : 'non' });
  // 7 : ton cœur manque-t-il de sucre ? Oui, son Trésor est à sec ; non, il est plein ; entre les deux, le monde ne tranche pas
  const h = v.coeurs.filter(k => k.provisoire !== 1)[0]; if (h && (h.repu === 1 || h.tresor < 1)) Q.push({ q: 7, ou: h.ou, dit: h.repu === 1 ? 'non' : 'oui' });
  // 8 : où est le cœur d'Azur ? Le lecteur le montre, comme la coupe à la question 3 : des lettres sur l'image diraient où regarder
  if (v.azur.length) Q.push({ q: 8, dit: 'cette place', ou: v.azur[0] });
  Q.push({ q: 9, dit: null }); return Q;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [plan, g, t, s] = process.argv.slice(2); console.log(JSON.stringify(verites(plan, Number(g), Number(t), s ? Number(s) : 200))); }
