// Banc du lot I4 (J3-93, première passe sur trames fabriquées) : l'écran de l'acte II, le HUD, l'écran du J2 et le
// contrôle réels, lus sur les trames fabriquées des essais (tests/aides/rivale-acte2.mjs : la carte 12 × 8, le joueur à
// gauche, le Lichen à droite, contact (4, 1)-(5, 1)). Le corps n'est pas la peau du jeu (WebGL) : une case par cellule,
// à la couleur de sa souche, pour situer les étiquettes. window.__i4.scene(nom) pose une scène (gestes passés au contrôle
// comme un doigt les ferait), et rend les textes vus. tools/banc/i4-captures.mjs la joue par tools/conteneur.mjs.
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerControle, LENTILLE_BESOINS } from '../../src/interface/controle.js';
import { creerHud, modeleHud } from '../../src/interface/hud.js';
import { creerEcranJ2 } from '../../src/interface/ecran-j2.js';
import { placeEpingleRivale } from '../../src/interface/vue-ecran.js';
import { GENRES_INTENTION, COMMANDES, RL_FC_PART } from '../../src/logique/trame-format.js';
import { vueRivale, RELATION, TOUTES } from '../../tests/aides/rivale-acte2.mjs';

const racine = document.getElementById('racine'), carte = document.getElementById('carte');
const L = innerWidth, H = innerHeight;
const camera = creerCamera({ largeur: 12, hauteur: 8 });
const NOTIONS = [...TOUTES, 'cran', 'coupe', 'besoins'];
let ctl = null, t = 1000, vue = null, besoins = false;
const controle = { bouton: (nom, k) => { const r = k === undefined ? ctl.bouton(nom) : ctl.bouton(nom, k); dessiner(); return r; } };
const hud = creerHud({ document, racine, controle });
const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
hud.disposer(L, H);
const d = ecran.disposer(L, H);
redimensionner(camera, L, H, d.marges);
poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
carte.width = L; carte.height = H;

const COULEURS = { 1: 'rgb(150, 120, 70)', 2: 'rgb(110, 150, 80)' };
function dessinerCarte() {
  const g = carte.getContext('2d');
  g.fillStyle = '#14110c'; g.fillRect(0, 0, L, H);
  const e = camera.echelle;
  for (let i = 0; i < vue.N; i++) {
    const x = i % vue.W, y = (i - x) / vue.W, p = vue.proprio[i];
    const q = versEcran(camera, x, y);
    g.fillStyle = p === 1 || p === 2 ? COULEURS[p] : p < 0 || p > 200 ? '#2a241c' : '#1c1812';
    g.fillRect(q.x + 1, q.y + 1, e - 2, e - 2);
  }
}
function dessiner() {
  dessinerCarte();
  const etat = ctl.etat();
  const m = modeleHud({ vue, etat, camera, disposition: d, notions: NOTIONS });
  hud.image(m);
  ecran.image(m, vue, camera, etat, { besoins });
}
function trame(o = {}) { vue = vueRivale(o); ctl.trame(vue); }
const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
function toucher(x, y) { const q = versEcran(camera, x + 0.5, y + 0.5); p('bas', q); t += 50; ctl.image(t, 0.05); p('haut', q); t += 50; ctl.image(t, 0.05); }
const bouton = (nom, k) => (k === undefined ? ctl.bouton(nom) : ctl.bouton(nom, k));
const relationAvec = part => { const r = [...RELATION]; r[RL_FC_PART] = part; return r; };
const CP = () => [0.5, 0.5, 1];

const SCENES = {
  // la feuille de la rivale de l'acte II : Humeur, Pacte, proposition, Front commun, besoins, et ses décisions
  rivale() { trame(); toucher(5, 3); },
  // le Troc à l'étape 3 (ce que tu demandes), puis à l'étape 4 (le fantôme, l'aperçu du champ 45 : 7 P)
  troc3() { trame(); toucher(5, 1); bouton('troc'); bouton('donne', 0); bouton('montant', 0); },
  troc4() { trame(); toucher(5, 1); bouton('troc'); bouton('donne', 0); bouton('montant', 0); bouton('demande', 1); trame({ j3: { apercuActe: [COMMANDES.traiter, 2, 0, 20, 1, 7, 0, 0] } }); },
  // l'épingle avec proposition (pastille « Troc ») et l'épingle du raid ; la menace du raid ; la feuille de l'épingle
  epingles() {
    trame({ intentions: [[2, GENRES_INTENTION.trocPropose, 6, 2, 1, 780], [2, GENRES_INTENTION.raid, 7, 5, 1, 780]] });
    // (lot I4c, 141 c) l'épingle avec proposition est dessinée hors de sa case (placeEpingleRivale) : le toucher va à sa
    // place dessinée ; forme d'avant : toucher(6, 2), le centre de sa case
    const xy = placeEpingleRivale(vue, { x: 6, y: 2, org: 2, genre: GENRES_INTENTION.trocPropose }, camera.echelle, new Float64Array(2));
    toucher(xy[0] - 0.5, xy[1] - 0.5);
  },
  // la lentille Besoins : le Front commun en alerte (0,46 / 0,50) au-dessus du contact
  besoins() {
    besoins = true;
    trame({ relations: [relationAvec(460)], j3: { cellulesP: CP } });
    for (let k = 0; k < 6 && ctl.etat().lentille !== LENTILLE_BESOINS; k++) bouton('lentille');
  },
  // le Tribut : la feuille des huit montants (deux nutriments du trésor, trois montants chacun)
  tribut() { trame(); toucher(5, 3); bouton('tribut'); },
  // (lot I4c, décision 141 d) les autres feuilles d'I4 à la grammaire d'U1 : la rivale à merci (six boutons), les étapes
  // 1, 2 et 5 du Troc (envoyé, fait, refusé), et Pacte, Fusionner (la feuille de la rivale sous le fantôme)
  merci() { trame({ merci: true }); toucher(5, 3); },
  troc1() { trame(); toucher(5, 1); bouton('troc'); },
  troc2() { trame(); toucher(5, 1); bouton('troc'); bouton('donne', 0); },
  troc5() { SCENES.troc4(); bouton('confirmer'); },
  troc5ok() { SCENES.troc5(); trame({ tic: 601, en_plus: { evenements: [{ type: 'troc', a1: 2, a2: 0 + 4 * 1 + 16 * 20, a3: 4 * 7 + 1 }] } }); },
  troc5r() { SCENES.troc5(); trame({ tic: 601, en_plus: { evenements: [{ type: 'refus', a1: COMMANDES.traiter, a2: 21, a3: 0 }] } }); },
  pacte() { trame(); toucher(5, 3); bouton('pacte'); },
  fusionner() { trame(); toucher(5, 3); bouton('fusionner'); },
};

function textes() {
  const l = [];
  for (const e of racine.querySelectorAll('*')) if (e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).display !== 'none' && e.offsetParent !== null) {
    l.push({ texte: e.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize) });
  }
  return l;
}
window.__i4 = {
  scene(nom) {
    ctl = creerControle({ camera, notions: NOTIONS, besoins: true, soumettre: () => {}, lancerFantome: () => {}, annulerFantome: () => {} });
    besoins = false;
    SCENES[nom]();
    dessiner();
    return { feuille: ctl.etat().feuille?.genre ?? null, textes: textes() };
  },
  scenes: Object.keys(SCENES),
};
