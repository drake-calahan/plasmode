// La page d'essai de la peau sur une partie du jeu (v2.html?partie=…, cahier du J2, § 7.8) : au lieu du corps du prototype
// (scénario des neuf grains), la peau habille une partie de src/jeu/partie.js, vue comme la page du jeu la voit : la trame, le
// lecteur, l'adaptateur (src/peau/adaptateur.js). Elle sert au banc : peau par souche (J2-61 b, deux organismes), budget du
// pilote (J2-63 b : disque de 2 000 cellules et scène contact), corrélation (J2-61 a, partie de référence, graines 1 à 3).
//   ?partie=reference|disque|contact|duelMiroir   &graine=n   &cellules=2000 (disque)
// Le champ 23 (souches) est lu à son décalage tant que le lecteur ne le rend pas (il le rendra au lot I : vue.souches).
// Rend un objet qui tient la place du scénario de la page d'essai : monde (le corps de l'adaptateur, plus n, list, wall),
// tic(), grains (vide), et les gestes du scénario sans effet.
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../jeu/partie.js';
import { creerLecteur, disposition, PROPRIO_MUR } from '../interface/lecteur-trame.js';
import { creerAdaptateur } from '../peau/adaptateur.js';

export function sourceDePartie(nom, q) {
  const n = (k, d) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
  if (nom === 'disque') return { scene: 'disque', cellules: n('cellules', 2000), K: n('K', 1) };
  if (nom === 'reference') return { scene: 'reference', joueur: true };
  return { scene: nom };
}

export function creerScenarioPartie(source, graine) {
  const P = creerPartie(source, { graine });
  const lecteur = creerLecteur();
  avancerPartie(P, 1);
  let t = prendreTrame(P), vue = lecteur.lire(t.buffer);
  const W = vue.W, H = vue.H, N = W * H, A = creerAdaptateur(W, H), part = disposition(W, H).parties.souches;
  const corps = A.corps;
  // les vues du champ 23, une par tampon de trame (les tampons tournent) : aucune allocation par tic une fois vus
  const vuesSouches = new Map();
  const souchesDe = (b) => { let v = vuesSouches.get(b); if (!v) { v = new Int32Array(b, part.decalage, part.nombre); vuesSouches.set(b, v); } return v; };
  corps.n = 0; corps.list = new Int32Array(N); corps.wall = new Uint8Array(N);
  const remplir = () => {
    if (!vue.souches) vue.souches = souchesDe(t.buffer);
    A.remplir(vue);
    let n = 0;
    for (let i = 0; i < N; i++) { corps.wall[i] = vue.proprio[i] === PROPRIO_MUR ? 1 : 0; if (corps.alive[i]) corps.list[n++] = i; }
    corps.n = n;
  };
  remplir();
  // la boîte : le centre et le rayon (cellules) des cellules hors des murs
  let k = 0, sx = 0, sy = 0;
  for (let i = 0; i < N; i++) if (!corps.wall[i]) { k++; sx += i % W + 0.5; sy += Math.floor(i / W) + 0.5; }
  const cx = k ? sx / k : W / 2, cy = k ? sy / k : H / 2;
  let r2 = 0;
  for (let i = 0; i < N; i++) if (!corps.wall[i]) { const dx = i % W + 0.5 - cx, dy = Math.floor(i / W) + 0.5 - cy; if (dx * dx + dy * dy > r2) r2 = dx * dx + dy * dy; }
  return {
    partie: P, monde: corps, grains: [], cible: -1, visee: null, scripte: false,
    boite: { cx, cy, rayon: Math.sqrt(r2) + 0.5 },
    tic() {
      avancerPartie(P, 1);
      const u = prendreTrame(P); rendreTrame(P, t.buffer); t = u; vue = lecteur.lire(t.buffer);
      remplir();
    },
    reste: () => 0, touche: () => false, couper: () => 0, viser: () => null, relacher() {}, choisir() {},
  };
}
