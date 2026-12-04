import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerGestes, TOUCHES } from '../src/interface/gestes.js';
import { creerAlea } from '../src/logique/alea.js';

// Un banc d'essai : une machine, les gestes qu'elle émet, et de quoi lui parler brièvement.
// Pour ces tests, le corps du joueur occupe la moitié gauche de l'écran (x < 400).
function banc(options = {}) {
  const emis = [], vus = [];
  const g = creerGestes({ surCorps: (x, y, rayon) => { vus.push([x, y, rayon]); return x < 400; }, emettre: geste => emis.push(geste), ...options });
  const contact = genre => (phase, id, x, y, t = 0, bouton = 0) => g.pointeur({ phase, id, x, y, t, genre, bouton });
  let tenu = -1;   // le bouton que la souris tient (−1 : aucun)
  return {
    g, emis, vus, doigt: contact('doigt'), stylet: contact('stylet'),
    // la souris est un seul pointeur (id 1) ; en mouvement, `bouton` est le bouton tenu
    souris(phase, x, y, t = 0, bouton = phase === 'bas' ? 0 : tenu) {
      if (phase === 'bas') tenu = bouton; else if (phase !== 'bouge') tenu = -1;
      g.pointeur({ phase, id: 1, x, y, t, genre: 'souris', bouton });
    },
    touche: (phase, code, repete = false) => g.touche({ phase, code, t: 0, repete }),
    releve: () => emis.splice(0),   // les gestes émis depuis le dernier relevé
  };
}
const types = gestes => gestes.map(g => g.type);

// Une caméra jouet (écran = monde × echelle + décalage) que les gestes de vue déplacent et zooment.
function cameraJouet() {
  const c = { echelle: 1, ox: 0, oy: 0 };
  c.suivre = geste => {
    if (geste.type === 'vue:bouge') { c.ox += geste.dx; c.oy += geste.dy; }
    if (geste.type === 'vue:zoom') { c.ox = geste.x - (geste.x - c.ox) * geste.facteur; c.oy = geste.y - (geste.y - c.oy) * geste.facteur; c.echelle *= geste.facteur; }
  };
  c.monde = (x, y) => [(x - c.ox) / c.echelle, (y - c.oy) / c.echelle];
  return c;
}

// Le témoin suit les gestes émis et vérifie les règles au fil de l'eau : un seul geste de pointeur ouvert à la fois,
// chaque debut fermé par exactement une fin ou un annule, un survol qui ne vit qu'entre deux gestes, des valeurs saines.
const OUVERT = { repos: null, appui: null, attente: null, intention: 'intention', vue: 'vue', pincement: 'vue', lecture: 'lecture' };
function creerTemoin() {
  const fini = Number.isFinite, t = { ouvert: null, survol: false, actions: new Map(), compte: {} };
  const point = (g, ...cles) => { for (const c of cles) assert.ok(fini(g[c]), `${g.type} : ${c} = ${g[c]}`); };
  const ouvrir = (famille, type) => {
    assert.equal(t.ouvert, null, `${type} alors que le geste ${t.ouvert} est ouvert`); assert.equal(t.survol, false, `${type} pendant un survol`);
    t.ouvert = famille;
  };
  const fermer = (famille, type) => { assert.equal(t.ouvert, famille, `${type} sans ${famille}:debut`); t.ouvert = null; };
  t.voir = g => {
    t.compte[g.type] = (t.compte[g.type] || 0) + 1;
    switch (g.type) {
      case 'toucher': point(g, 'x', 'y'); assert.equal(typeof g.surCorps, 'boolean'); assert.equal(t.ouvert, null); assert.equal(t.survol, false); break;
      case 'intention:debut': point(g, 'x', 'y'); ouvrir('intention', g.type); break;
      case 'intention:bouge': point(g, 'x0', 'y0', 'x', 'y'); assert.equal(t.ouvert, 'intention'); break;
      case 'intention:fin': point(g, 'x0', 'y0', 'x', 'y'); fermer('intention', g.type); break;
      case 'intention:annule': fermer('intention', g.type); break;
      case 'vue:debut': ouvrir('vue', g.type); break;
      case 'vue:bouge': point(g, 'dx', 'dy'); assert.ok(g.dx !== 0 || g.dy !== 0, 'vue:bouge nul'); break;   // permis hors d'un geste (boutons, clavier)
      case 'vue:zoom':
        assert.ok(g.facteur >= 0.25 && g.facteur <= 4 && g.facteur !== 1, `vue:zoom : facteur = ${g.facteur}`);
        point(g, 'x', 'y');   // toujours un point de l'écran, jamais null
        break;
      case 'vue:fin': fermer('vue', g.type); break;
      case 'lecture:debut': point(g, 'x', 'y'); ouvrir('lecture', g.type); break;
      case 'lecture:bouge': point(g, 'x', 'y'); assert.equal(t.ouvert, 'lecture'); break;
      case 'lecture:fin': fermer('lecture', g.type); break;
      case 'survol': point(g, 'x', 'y'); assert.equal(t.ouvert, null, 'survol pendant un geste'); t.survol = true; break;
      case 'survol:repos': point(g, 'x', 'y'); assert.ok(t.survol, 'survol:repos sans survol'); break;
      case 'survol:fin': assert.ok(t.survol, 'survol:fin sans survol'); t.survol = false; break;
      case 'action': {
        assert.equal(typeof g.nom, 'string'); assert.ok(g.phase === 'bas' || g.phase === 'haut', `action : phase = ${g.phase}`);
        const n = (t.actions.get(g.nom) || 0) + (g.phase === 'bas' ? 1 : -1);
        assert.ok(n >= 0, `action ${g.nom} relâchée sans avoir été pressée`); t.actions.set(g.nom, n);
        break;
      }
      default: assert.fail(`geste inconnu : ${g.type}`);
    }
  };
  // l'état annoncé et le geste ouvert disent la même chose
  t.accorder = etat => {
    assert.ok(etat in OUVERT, `état inconnu : ${etat}`);
    assert.equal(t.ouvert, OUVERT[etat], `état ${etat}, geste ouvert : ${t.ouvert}`);
    if (t.survol) assert.equal(etat, 'repos', 'survol hors du repos');
  };
  // plus rien n'est ouvert, ni geste, ni survol, ni action
  t.clos = () => { assert.equal(t.ouvert, null); assert.equal(t.survol, false); for (const [nom, n] of t.actions) assert.equal(n, 0, `action ${nom} jamais relâchée`); };
  return t;
}

// ---------------------------------------------------------------- la machine elle-même

test('gestes : la machine est pure (aucun import, ni navigateur, ni horloge)', () => {
  const code = readFileSync(new URL('../src/interface/gestes.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\b(import|require)\b/);
  assert.doesNotMatch(code, /\b(window|document|navigator|globalThis|performance|Date|setTimeout|setInterval|requestAnimationFrame)\b/);
});

test('gestes : sans option, la machine tourne — aucun point ne touche le corps, les gestes ne vont nulle part', () => {
  const g = creerGestes();
  assert.equal(g.etat(), 'repos');
  g.pointeur({ phase: 'bas', id: 1, x: 10, y: 10, t: 0, genre: 'doigt', bouton: 0 }); assert.equal(g.etat(), 'appui');
  g.pointeur({ phase: 'bouge', id: 1, x: 90, y: 10, t: 10, genre: 'doigt', bouton: 0 });
  assert.equal(g.etat(), 'vue', 'par défaut rien ne touche le corps : glisser déplace la vue');
  g.pointeur({ phase: 'haut', id: 1, x: 90, y: 10, t: 20, genre: 'doigt', bouton: 0 }); assert.equal(g.etat(), 'repos');
  g.molette({ x: 0, y: 0, dy: 100, mode: 'pixel', t: 30, ctrl: false }); g.touche({ phase: 'bas', code: 'Space', t: 40, repete: false });
  g.tic(50); g.zoomer(2); g.deplacer(1, 1); g.annuler(60);
  assert.deepEqual(g.deplacement(), { x: 0, y: 0 });
});

test('gestes : une entrée nulle, ou qui n\'est pas un objet, est ignorée comme une entrée absente', () => {
  const b = banc();
  for (const entree of [undefined, null, 0, 7, NaN, '', 'bas', true, false]) {
    assert.doesNotThrow(() => b.g.pointeur(entree), `pointeur(${String(entree)})`);
    assert.doesNotThrow(() => b.g.molette(entree), `molette(${String(entree)})`);
    assert.equal(b.g.touche(entree), false, `touche(${String(entree)}) : aucune touche connue`);
  }
  for (const rien of [undefined, null]) { b.g.tic(rien); b.g.annuler(rien); b.g.zoomer(rien, rien, rien); b.g.deplacer(rien, rien); }
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
  // au milieu d'un geste, elles ne le dérangent pas
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.releve();
  b.g.pointeur(null); b.g.molette(null); b.g.touche(null); b.g.tic(null);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'intention');
  b.doigt('haut', 1, 200, 100); assert.deepEqual(types(b.releve()), ['intention:fin']);
  // creerGestes(null) vaut creerGestes() : toutes les options par défaut
  const g = creerGestes(null);
  g.pointeur(null); g.pointeur({ phase: 'bas', id: 1, x: 10, y: 10, t: 0, genre: 'doigt', bouton: 0 }); assert.equal(g.etat(), 'appui');
  g.pointeur({ phase: 'haut', id: 1, x: 10, y: 10, t: 20, genre: 'doigt', bouton: 0 }); assert.equal(g.etat(), 'repos');
});

// ---------------------------------------------------------------- un contact : toucher, intention, vue, lecture

test('gestes : un appui bref est un toucher, au point d\'appui, qui dit s\'il touche le corps', () => {
  const b = banc();
  b.doigt('bas', 7, 100, 200, 0); assert.equal(b.g.etat(), 'appui'); assert.deepEqual(b.emis, []);
  b.doigt('haut', 7, 100, 200, 120);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 200, surCorps: true }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 8, 500, 200, 300); b.doigt('bouge', 8, 506, 207, 340); b.doigt('haut', 8, 506, 207, 380);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 500, y: 200, surCorps: false }], 'un déplacement sous le jeu reste un toucher');
  assert.deepEqual(b.vus, [[100, 200, 14], [500, 200, 14]], 'surCorps reçoit le point d\'appui et le rayon du doigt, une fois par appui');
  // les rayons se règlent ; ce que rend surCorps devient un booléen
  const c = banc({ rayonDoigt: 20, rayonSouris: 5, surCorps: (x, y, rayon) => rayon === 20 ? 'oui' : 0 });
  c.doigt('bas', 1, 10, 10); c.doigt('haut', 1, 10, 10); c.souris('bas', 10, 10); c.souris('haut', 10, 10);
  assert.deepEqual(c.releve(), [{ type: 'toucher', x: 10, y: 10, surCorps: true }, { type: 'toucher', x: 10, y: 10, surCorps: false }]);
});

test('gestes : glisser en partant du corps pose une intention (debut, bouge, fin)', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 0);
  b.doigt('bouge', 1, 106, 100, 10); assert.deepEqual(b.releve(), [], 'sous le jeu de 10 px, rien');
  b.doigt('bouge', 1, 112, 100, 20);
  assert.deepEqual(b.releve(), [{ type: 'intention:debut', x: 100, y: 100 }, { type: 'intention:bouge', x0: 100, y0: 100, x: 112, y: 100 }]);
  assert.equal(b.g.etat(), 'intention');
  b.doigt('bouge', 1, 600, 150, 30); b.doigt('bouge', 1, 600, 150, 35);
  assert.deepEqual(b.releve(), [{ type: 'intention:bouge', x0: 100, y0: 100, x: 600, y: 150 }], 'un bouge sans déplacement n\'émet rien');
  b.doigt('haut', 1, 600, 150, 40);
  assert.deepEqual(b.releve(), [{ type: 'intention:fin', x0: 100, y0: 100, x: 600, y: 150 }]); assert.equal(b.g.etat(), 'repos');
  assert.deepEqual(b.vus, [[100, 100, 14]], 'le corps est consulté une fois, à l\'appui');
  // un haut qui porte une nouvelle position vaut un bouge puis la levée
  b.doigt('bas', 2, 100, 100, 50); b.doigt('haut', 2, 180, 100, 60);
  assert.deepEqual(b.releve(), [{ type: 'intention:debut', x: 100, y: 100 }, { type: 'intention:bouge', x0: 100, y0: 100, x: 180, y: 100 },
    { type: 'intention:fin', x0: 100, y0: 100, x: 180, y: 100 }]);
});

test('gestes : relâcher une intention à moins du jeu de son point de départ l\'annule', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 250, 100); b.doigt('bouge', 1, 106, 105); b.releve();
  b.doigt('haut', 1, 106, 105);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]); assert.equal(b.g.etat(), 'repos');
  // à 10 px juste, elle tient
  b.doigt('bas', 2, 100, 100); b.doigt('bouge', 2, 250, 100); b.doigt('bouge', 2, 110, 100); b.releve();
  b.doigt('haut', 2, 110, 100);
  assert.deepEqual(b.releve(), [{ type: 'intention:fin', x0: 100, y0: 100, x: 110, y: 100 }]);
  // c'est la position de la levée qui compte
  b.doigt('bas', 3, 100, 100); b.doigt('bouge', 3, 250, 100); b.releve(); b.doigt('haut', 3, 101, 100);
  assert.deepEqual(types(b.releve()), ['intention:bouge', 'intention:annule']);
  // la souris a son propre jeu : 4 px
  b.souris('bas', 100, 100); b.souris('bouge', 150, 100); b.souris('bouge', 103, 100); b.releve(); b.souris('haut', 103, 100);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]);
  b.souris('bas', 100, 100); b.souris('bouge', 150, 100); b.souris('bouge', 104, 100); b.releve(); b.souris('haut', 104, 100);
  assert.deepEqual(b.releve(), [{ type: 'intention:fin', x0: 100, y0: 100, x: 104, y: 100 }]);
});

test('gestes : le jeu se mesure depuis le point d\'appui, pas depuis le dernier point', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100);
  for (const x of [103, 106, 109]) b.doigt('bouge', 1, x, 100);
  assert.deepEqual(b.releve(), [], 'à 9 px de l\'appui, toujours rien');
  b.doigt('bouge', 1, 112, 100);
  assert.deepEqual(types(b.releve()), ['intention:debut', 'intention:bouge'], 'des pas de 3 px finissent par sortir du jeu');
  b.doigt('haut', 1, 112, 100); b.releve();
  // tourner longtemps autour de l'appui sans s'en éloigner de 10 px n'est pas un glisser
  b.doigt('bas', 2, 500, 300);
  for (let k = 0; k < 40; k++) b.doigt('bouge', 2, 500 + 9 * Math.cos(k), 300 + 9 * Math.sin(k));
  assert.equal(b.g.etat(), 'appui');
  b.doigt('haut', 2, 500, 300);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 500, y: 300, surCorps: false }]);
  // le seuil exact : en deçà de 10 px non, à 10 px oui ; 4 px pour la souris
  b.doigt('bas', 3, 500, 300); b.doigt('bouge', 3, 509.99, 300); assert.equal(b.g.etat(), 'appui');
  b.doigt('bouge', 3, 510, 300); assert.equal(b.g.etat(), 'vue'); b.doigt('haut', 3, 510, 300);
  b.souris('bas', 500, 300); b.souris('bouge', 503.99, 300); assert.equal(b.g.etat(), 'appui');
  b.souris('bouge', 504, 300); assert.equal(b.g.etat(), 'vue'); b.souris('haut', 504, 300);
  // les deux jeux se règlent
  const c = banc({ jeuDoigt: 30, jeuSouris: 1 });
  c.doigt('bas', 1, 500, 300); c.doigt('bouge', 1, 529, 300); assert.equal(c.g.etat(), 'appui');
  c.doigt('bouge', 1, 530, 300); assert.equal(c.g.etat(), 'vue'); c.doigt('haut', 1, 530, 300);
  c.souris('bas', 500, 300); c.souris('bouge', 501, 300); assert.equal(c.g.etat(), 'vue');
});

test('gestes : glisser en partant du vide déplace la vue', () => {
  const b = banc();
  b.doigt('bas', 1, 500, 100, 0); b.doigt('bouge', 1, 520, 110, 10);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 20, dy: 10 }], 'le premier pas rattrape le doigt depuis l\'appui');
  assert.equal(b.g.etat(), 'vue');
  b.doigt('bouge', 1, 530, 90, 20); b.doigt('bouge', 1, 530, 90, 30);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 10, dy: -20 }], 'un bouge sans déplacement n\'émet rien');
  b.doigt('bouge', 1, 200, 90, 40);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: -330, dy: 0 }], 'passer au-dessus du corps ne change pas le geste');
  b.doigt('haut', 1, 211, 95, 50);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 11, dy: 5 }, { type: 'vue:fin' }], 'la levée porte le dernier pas');
  assert.equal(b.g.etat(), 'repos');
  // la somme des pas est le chemin du doigt : le point saisi reste sous le doigt
  const c = banc(), camera = cameraJouet(), alea = creerAlea(5);
  let x = 600, y = 300; c.doigt('bas', 1, x, y);
  for (let k = 0; k < 200; k++) { x += alea.entier(41) - 20; y += alea.entier(41) - 20; c.doigt('bouge', 1, x, y); }
  c.releve().forEach(camera.suivre);
  assert.deepEqual(camera.monde(x, y), [600, 300]);
});

test('gestes : un appui long immobile ouvre la lecture, qui suit le doigt jusqu\'au relâchement', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 1000);
  b.g.tic(1349); assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui');
  b.g.tic(1350);
  assert.deepEqual(b.releve(), [{ type: 'lecture:debut', x: 100, y: 100 }]); assert.equal(b.g.etat(), 'lecture');
  b.g.tic(1400); b.g.tic(5000); assert.deepEqual(b.releve(), [], 'une seule ouverture');
  b.doigt('bouge', 1, 180, 240, 5100); b.doigt('bouge', 1, 600, 300, 5200);   // bien au-delà du jeu, puis hors du corps
  assert.deepEqual(b.releve(), [{ type: 'lecture:bouge', x: 180, y: 240 }, { type: 'lecture:bouge', x: 600, y: 300 }]);
  b.doigt('haut', 1, 600, 300, 5300);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }], 'ni toucher ni intention : la lecture ne modifie rien');
  assert.equal(b.g.etat(), 'repos');
  // dans le vide comme sur le corps ; l'appui a pu glisser sous le jeu : la lecture s'ouvre là où est le doigt
  b.doigt('bas', 2, 500, 300, 6000); b.doigt('bouge', 2, 504, 303, 6100); b.g.tic(6350);
  assert.deepEqual(b.releve(), [{ type: 'lecture:debut', x: 504, y: 303 }]);
  b.doigt('haut', 2, 504, 303, 6400); assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }]);
  // la durée se règle
  const c = banc({ dureeLecture: 1000 });
  c.doigt('bas', 1, 100, 100, 0); c.g.tic(999); assert.deepEqual(c.releve(), []);
  c.g.tic(1000); assert.deepEqual(types(c.releve()), ['lecture:debut']);
});

test('gestes : seul tic déclenche l\'appui long — jamais un bouge tardif', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 0);
  b.doigt('bouge', 1, 103, 100, 900);            // 900 ms plus tard, sous le jeu, sans aucun tic entre-temps
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui');
  b.doigt('bouge', 1, 140, 100, 1000);           // puis un vrai glisser : une intention, pas une lecture
  assert.deepEqual(types(b.releve()), ['intention:debut', 'intention:bouge']);
  b.g.tic(2000); assert.deepEqual(b.releve(), [], 'une fois le glisser parti, plus d\'appui long');
  b.doigt('haut', 1, 140, 100, 2100); b.releve();
  // relâché tard sans qu'aucun tic n'ait ouvert la lecture : c'est un toucher
  b.doigt('bas', 1, 100, 100, 3000); b.doigt('haut', 1, 100, 100, 3900);
  assert.deepEqual(types(b.releve()), ['toucher']);
  // le tic qui suit un bouge tardif ouvre la lecture, à la position du doigt
  b.doigt('bas', 1, 100, 100, 5000); b.doigt('bouge', 1, 103, 100, 5900); assert.deepEqual(b.releve(), []);
  b.g.tic(5910); assert.deepEqual(b.releve(), [{ type: 'lecture:debut', x: 103, y: 100 }]);
  b.doigt('haut', 1, 103, 100, 6000); b.releve();
  // un tic daté d'avant l'échéance, ou sans date, n'ouvre rien
  b.doigt('bas', 1, 100, 100, 7000); b.g.tic(6000); b.g.tic(7349.9); b.g.tic(NaN); b.g.tic();
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui');
});

test('gestes : pas d\'appui long à la souris ; le stylet se comporte comme un doigt', () => {
  const b = banc();
  b.souris('bas', 100, 100, 0); b.g.tic(5000);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui');
  b.souris('haut', 100, 100, 5010);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 100, surCorps: true }], 'un clic, même long, reste un toucher');
  assert.deepEqual(b.vus, [[100, 100, 3]], 'le rayon de la souris');
  b.stylet('bas', 2, 100, 100, 6000); b.g.tic(6350);
  assert.deepEqual(b.releve(), [{ type: 'lecture:debut', x: 100, y: 100 }]);
  b.stylet('haut', 2, 100, 100, 6400); b.releve();
  b.stylet('bas', 2, 100, 100, 7000); b.stylet('bouge', 2, 109, 100, 7010); assert.equal(b.g.etat(), 'appui', 'le jeu du doigt');
  b.stylet('bouge', 2, 110, 100, 7020); assert.equal(b.g.etat(), 'intention');
  assert.deepEqual(b.vus.at(-1), [100, 100, 14], 'le rayon du doigt');
});

// ---------------------------------------------------------------- deux contacts

test('gestes : deux doigts pincent — vue:zoom porte le rapport des écarts, vue:bouge le déplacement du milieu', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 0); b.doigt('bas', 2, 200, 100, 5);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]); assert.equal(b.g.etat(), 'pincement');
  b.doigt('bouge', 2, 300, 100, 10);   // l'écart passe de 100 à 200, le milieu de 150 à 200
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 50, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 200, y: 100 }]);
  b.doigt('bouge', 1, 150, 100, 20);   // l'écart passe de 200 à 150, le milieu de 200 à 225
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 25, dy: 0 }, { type: 'vue:zoom', facteur: 0.75, x: 225, y: 100 }]);
  b.doigt('bouge', 2, 150, 250, 30);   // l'écart reste de 150 : seul le milieu bouge
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: -75, dy: 75 }]);
  b.doigt('bouge', 1, 150, 100, 40); b.g.tic(9000);
  assert.deepEqual(b.releve(), [], 'sans déplacement, rien ; et pas d\'appui long à deux doigts');
  b.doigt('haut', 2, 150, 250, 9010);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]);
  assert.deepEqual(b.vus, [[100, 100, 14]], 'le second doigt ne consulte pas le corps');
});

test('gestes : pendant un pincement, le point entre les doigts reste sous les doigts', () => {
  const alea = creerAlea(12);
  // deux doigts qui vont où ils veulent : le point du monde sous leur milieu ne le quitte pas, l'échelle suit leur écart
  const b = banc(), camera = cameraJouet(), p = [{ x: 300, y: 300 }, { x: 500, y: 340 }];
  b.doigt('bas', 1, p[0].x, p[0].y); b.doigt('bas', 2, p[1].x, p[1].y); b.releve();
  const ecart = () => Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y), ecart0 = ecart();
  for (let k = 0; k < 300; k++) {
    const d = p[alea.entier(2)], x = d.x + alea.entier(61) - 30, y = d.y + alea.entier(61) - 30, [autre] = p.filter(q => q !== d);
    if (Math.hypot(x - autre.x, y - autre.y) < 60) continue;   // les doigts ne se croisent pas
    d.x = x; d.y = y; b.doigt('bouge', p.indexOf(d) + 1, x, y);
    b.releve().forEach(camera.suivre);
    const [mx, my] = camera.monde((p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
    assert.ok(Math.abs(mx - 400) < 1e-6 && Math.abs(my - 320) < 1e-6, `pas ${k} : milieu en ${mx}, ${my}`);
    assert.ok(Math.abs(camera.echelle - ecart() / ecart0) < 1e-9);
  }
  // deux doigts qui restent sur une même droite gardent chacun son point du monde
  const c = banc(), vue = cameraJouet(); let x1 = 300, x2 = 500;
  c.doigt('bas', 1, x1, 200); c.doigt('bas', 2, x2, 200); c.releve();
  for (let k = 0; k < 300; k++) {
    const pas = alea.entier(41) - 20;
    if (alea.entier(2)) { if (x2 - x1 - pas < 40) continue; x1 += pas; c.doigt('bouge', 1, x1, 200); }
    else { if (x2 + pas - x1 < 40) continue; x2 += pas; c.doigt('bouge', 2, x2, 200); }
    c.releve().forEach(vue.suivre);
    assert.ok(Math.abs(vue.monde(x1, 200)[0] - 300) < 1e-6 && Math.abs(vue.monde(x2, 200)[0] - 500) < 1e-6, `pas ${k}`);
  }
});

test('gestes : l\'écart d\'un pincement compte pour 8 px au moins, et son facteur reste borné', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 116, 100); b.releve();   // 16 px d'écart
  b.doigt('bouge', 2, 102, 100);                                            // 2 px : comptés 8
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: -7, dy: 0 }, { type: 'vue:zoom', facteur: 0.5, x: 101, y: 100 }]);
  b.doigt('bouge', 2, 100, 100);                                            // doigts confondus : toujours 8, donc aucun zoom, jamais 0
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: -1, dy: 0 }]);
  b.doigt('bouge', 2, 116, 100);                                            // de 0 à 16 px : 16 / 8, pas l'infini
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 8, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 108, y: 100 }]);
  b.doigt('bouge', 2, 900, 100);                                            // de 16 à 800 px d'un coup
  assert.equal(b.releve().at(-1).facteur, 4, 'jamais plus de 4 par événement');
  b.doigt('bouge', 2, 108, 100);                                            // de 800 à 8 px d'un coup
  assert.equal(b.releve().at(-1).facteur, 0.25, 'jamais moins de 1/4');
});

test('gestes : un second doigt annule l\'intention et ouvre le pincement', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.releve();
  b.doigt('bas', 2, 300, 300);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }, { type: 'vue:debut' }]); assert.equal(b.g.etat(), 'pincement');
  b.doigt('bouge', 1, 200, 200);
  assert.deepEqual(types(b.releve()), ['vue:bouge', 'vue:zoom']);
  b.doigt('haut', 1, 200, 200); b.doigt('haut', 2, 300, 300);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }], 'ni intention:fin ni toucher');
  assert.equal(b.g.etat(), 'repos');
});

test('gestes : un second doigt termine la lecture et ouvre le pincement', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 0); b.g.tic(400); b.releve();
  b.doigt('bas', 2, 300, 100, 500);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }, { type: 'vue:debut' }]); assert.equal(b.g.etat(), 'pincement');
  b.doigt('bouge', 2, 500, 100, 510);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 100, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 300, y: 100 }]);
  b.doigt('haut', 2, 500, 100, 520); b.doigt('haut', 1, 100, 100, 530);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
});

test('gestes : un second doigt pendant un appui ouvre le pincement sans toucher ; pendant un glisser de la vue, le geste continue', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100, 0); b.doigt('bas', 2, 300, 100, 30);          // deux doigts posés presque ensemble
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]);
  b.g.tic(5000); b.doigt('haut', 1, 100, 100, 5010); b.doigt('haut', 2, 300, 100, 5020);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }], 'ni toucher ni lecture');
  // la vue glissée à un doigt se poursuit à deux : un seul debut, une seule fin
  b.doigt('bas', 1, 500, 100, 6000); b.doigt('bouge', 1, 600, 100, 6010); b.releve();
  b.doigt('bas', 2, 700, 100, 6020);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'pincement');
  b.doigt('bouge', 2, 800, 100, 6030);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 50, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 700, y: 100 }]);
  b.doigt('haut', 1, 600, 100, 6040);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'attente');
  b.doigt('haut', 2, 800, 100, 6050); assert.deepEqual(b.releve(), []);
  // la vue tenue au bouton droit de la souris continue aussi, mais seule : un doigt ne s'y joint pas (seuls deux doigts pincent)
  b.souris('bas', 100, 100, 7000, 2); b.doigt('bas', 2, 300, 100, 7010);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]); assert.equal(b.g.etat(), 'vue');
  b.doigt('haut', 2, 300, 100, 7020); b.souris('haut', 100, 100, 7030);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
});

test('gestes : quand un doigt du pincement se lève, celui qui reste ne fait plus rien jusqu\'à ce que tous soient levés', () => {
  const lieu = { 1: [100, 100], 2: [260, 100] };
  for (const [premier, reste] of [[2, 1], [1, 2]]) {   // levés dans l'ordre inverse de la pose, puis dans le désordre
    const b = banc();
    b.doigt('bas', 1, 100, 100, 0); b.doigt('bas', 2, 200, 100, 10); b.doigt('bouge', 2, 260, 100, 20); b.releve();
    b.doigt('haut', premier, ...lieu[premier], 30);
    assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'attente');
    b.doigt('bouge', reste, 400, 400, 40); b.doigt('bouge', reste, 100, 500, 50); b.g.tic(5000);
    assert.deepEqual(b.releve(), [], 'ni vue, ni intention, ni lecture');
    // un doigt qui se repose pendant l'attente attend lui aussi : il faut que tous soient levés
    b.doigt('bas', 3, 300, 300, 5010); b.doigt('bouge', 3, 500, 300, 5020); b.g.tic(9000);
    assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'attente');
    b.doigt('haut', reste, 100, 500, 9010); assert.equal(b.g.etat(), 'attente');
    b.doigt('haut', 3, 500, 300, 9020); assert.equal(b.g.etat(), 'repos');
    assert.deepEqual(b.releve(), [], 'rien entre la fin du pincement et le repos');
    // tous levés : un nouvel appui joue de nouveau
    b.doigt('bas', reste, 100, 100, 9100); b.doigt('haut', reste, 100, 100, 9150);
    assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 100, surCorps: true }]);
  }
});

test('gestes : seuls deux doigts (ou deux stylets) pincent — un contact d\'un autre genre est ignoré tant qu\'un contact est suivi', () => {
  // un clic droit de la souris pendant qu'un doigt est posé : ni pincement ni vue, le doigt garde son geste
  const b = banc();
  b.doigt('bas', 10, 100, 100, 0); b.souris('bas', 500, 100, 5, 2); b.souris('bouge', 700, 100, 10);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui');
  b.souris('haut', 700, 100, 20); b.doigt('haut', 10, 100, 100, 30);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 100, surCorps: true }]);
  // une paume posée pendant que le stylet trace une intention : l'intention continue, la paume ne fait rien
  b.stylet('bas', 5, 100, 100, 100); b.stylet('bouge', 5, 200, 100, 110); b.releve();
  b.doigt('bas', 11, 600, 400, 120); b.doigt('bouge', 11, 650, 450, 130); b.stylet('bouge', 5, 300, 100, 140);
  assert.deepEqual(b.releve(), [{ type: 'intention:bouge', x0: 100, y0: 100, x: 300, y: 100 }]);
  b.doigt('haut', 11, 650, 450, 150); b.stylet('haut', 5, 300, 100, 160);
  assert.deepEqual(b.releve(), [{ type: 'intention:fin', x0: 100, y0: 100, x: 300, y: 100 }]); assert.equal(b.g.etat(), 'repos');
  // un stylet posé pendant que le doigt glisse la vue : ignoré
  b.doigt('bas', 1, 500, 100, 200); b.doigt('bouge', 1, 600, 100, 210); b.releve();
  b.stylet('bas', 5, 700, 300, 220); b.stylet('bouge', 5, 750, 300, 230);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'vue');
  b.stylet('haut', 5, 750, 300, 240); b.doigt('haut', 1, 600, 100, 250);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]);
  // la souris tient la vue au bouton droit : un doigt ne s'y joint pas, la souris seule la mène
  b.souris('bas', 100, 100, 300, 2); b.doigt('bas', 2, 300, 100, 310); b.doigt('bouge', 2, 400, 100, 320); b.souris('bouge', 120, 100, 330);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 20, dy: 0 }]); assert.equal(b.g.etat(), 'vue');
  b.doigt('haut', 2, 400, 100, 340); b.souris('haut', 120, 100, 350);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  // deux stylets pincent comme deux doigts
  b.stylet('bas', 5, 100, 100, 400); b.stylet('bas', 6, 200, 100, 410); b.stylet('bouge', 6, 300, 100, 420);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 50, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 200, y: 100 }]);
  b.stylet('haut', 5, 100, 100, 430); b.stylet('haut', 6, 300, 100, 440); b.releve();
  // pendant l'attente qui suit un pincement, la souris ne compte pas non plus : elle ne retient pas la machine
  b.doigt('bas', 2, 100, 100, 500); b.doigt('bas', 3, 300, 100, 510); b.doigt('haut', 3, 300, 100, 520); b.releve(); assert.equal(b.g.etat(), 'attente');
  b.souris('bas', 500, 100, 530); b.doigt('haut', 2, 100, 100, 540);
  assert.equal(b.g.etat(), 'repos', 'la souris ignorée ne retient pas la machine');
  b.souris('bouge', 600, 100, 550); b.souris('haut', 600, 100, 560);
  assert.deepEqual(b.releve(), [], 'ni glisser ni toucher : son appui avait été ignoré');
  // la souris et un genre inconnu ne pincent jamais, pas même avec un contact de leur genre
  for (const genre of ['souris', 'griffe', undefined]) {
    const c = banc();
    c.g.pointeur({ phase: 'bas', id: 1, x: 100, y: 100, t: 0, genre, bouton: 0 });
    c.g.pointeur({ phase: 'bas', id: 2, x: 300, y: 100, t: 5, genre, bouton: 0 }); c.g.pointeur({ phase: 'bas', id: 3, x: 300, y: 100, t: 5, genre: 'doigt', bouton: 0 });
    assert.deepEqual(c.releve(), [], String(genre)); assert.equal(c.g.etat(), 'appui', String(genre));
  }
});

test('gestes : deux contacts au plus sont suivis, le troisième est ignoré', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 200, 100); b.releve();
  b.doigt('bas', 3, 400, 400); b.doigt('bouge', 3, 500, 500);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'pincement');
  b.doigt('bouge', 2, 300, 100);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 50, dy: 0 }, { type: 'vue:zoom', facteur: 2, x: 200, y: 100 }], 'le pincement continue avec les deux premiers');
  b.doigt('haut', 3, 500, 500); b.doigt('annule', 3, 500, 500);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'pincement');
  // le troisième, encore posé quand les deux premiers se lèvent, ne retient pas la machine et ne joue pas
  b.doigt('bas', 3, 400, 400); b.doigt('haut', 1, 100, 100); b.doigt('haut', 2, 300, 100);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bouge', 3, 600, 600); b.g.tic(9000); b.doigt('haut', 3, 600, 600);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
});

test('gestes : annule ferme chaque geste sans l\'accomplir', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.doigt('annule', 1, 100, 100);
  assert.deepEqual(b.releve(), [], 'un appui annulé n\'est pas un toucher'); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 300, 100); b.releve(); b.doigt('annule', 1, 900, 900);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }], 'même loin du départ, et sans dernier pas'); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 500, 100); b.doigt('bouge', 1, 600, 100); b.releve(); b.doigt('annule', 1, 900, 900);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100, 0); b.g.tic(400); b.releve(); b.doigt('annule', 1, 100, 100, 500);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }]); assert.equal(b.g.etat(), 'repos');
  // au milieu d'un pincement : la vue se termine, l'autre doigt attend d'être levé
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 300, 100); b.releve(); b.doigt('annule', 1, 100, 100);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'attente');
  b.doigt('bouge', 2, 600, 100); b.doigt('annule', 2, 600, 100);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
});

test('gestes : identifiant inconnu, identifiant réutilisé, bas en double', () => {
  const b = banc();
  b.doigt('bouge', 9, 100, 100); b.doigt('haut', 9, 100, 100); b.doigt('annule', 9, 100, 100);
  assert.deepEqual(b.releve(), [], 'un pointeur jamais posé ne fait rien'); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 9, 300, 300); b.doigt('haut', 9, 300, 300);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'appui', 'ni pendant un geste');
  b.doigt('haut', 1, 100, 100); b.releve();
  // le même identifiant sert deux fois de suite
  b.doigt('bas', 4, 100, 100, 0); b.doigt('haut', 4, 100, 100, 50); b.doigt('bas', 4, 500, 100, 100); b.doigt('haut', 4, 500, 100, 150);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 100, surCorps: true }, { type: 'toucher', x: 500, y: 100, surCorps: false }]);
  // un bas en double : la fin du contact précédent s'est perdue, il est annulé et le nouveau commence
  b.doigt('bas', 4, 100, 100, 200); b.doigt('bas', 4, 500, 300, 300);
  assert.deepEqual(b.releve(), [], 'l\'appui perdu n\'est pas un toucher'); assert.equal(b.g.etat(), 'appui');
  b.doigt('bouge', 4, 560, 300, 310); b.releve();
  b.doigt('bas', 4, 100, 100, 400);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'appui');
  b.doigt('bouge', 4, 200, 100, 410); b.releve();
  b.doigt('bas', 4, 500, 300, 500);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]);
  b.g.tic(900); b.releve(); b.doigt('bas', 4, 500, 300, 1000);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }]);
  b.doigt('haut', 4, 500, 300, 1050);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 500, y: 300, surCorps: false }]); assert.equal(b.g.etat(), 'repos');
  // en double pendant un pincement : la vue se termine et les deux contacts attendent d'être levés
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 200, 100); b.releve();
  b.doigt('bas', 2, 300, 100);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'attente');
  b.doigt('bouge', 2, 400, 100); b.doigt('haut', 1, 100, 100); assert.equal(b.g.etat(), 'attente');
  b.doigt('haut', 2, 400, 100); assert.equal(b.g.etat(), 'repos'); assert.deepEqual(b.releve(), []);
  // en double pendant l'attente : le doigt qui restait s'est levé sans qu'on le sache ; tous le sont, un nouvel appui commence
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 200, 100); b.doigt('haut', 2, 200, 100); b.releve(); assert.equal(b.g.etat(), 'attente');
  b.doigt('bas', 1, 500, 100); assert.equal(b.g.etat(), 'appui'); assert.deepEqual(b.releve(), []);
  b.doigt('haut', 1, 500, 100); assert.deepEqual(b.releve(), [{ type: 'toucher', x: 500, y: 100, surCorps: false }]);
  // un appui sans position n'ouvre rien ; un bouge sans position ne déplace rien ; un haut sans position lève quand même
  b.doigt('bas', 5, NaN, 100); b.doigt('bas', 5, 100); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 5, 100, 100); b.doigt('bouge', 5, NaN, NaN); b.doigt('bouge', 5, Infinity, 100); b.doigt('haut', 5);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 100, y: 100, surCorps: true }]); assert.equal(b.g.etat(), 'repos');
});

test('gestes : un debut est toujours suivi d\'exactement une fin ou d\'un annule, quoi qu\'il arrive', () => {
  const ouvertures = {
    intention: b => { b.doigt('bas', 1, 100, 100, 0); b.doigt('bouge', 1, 200, 100, 10); },
    vue: b => { b.doigt('bas', 1, 500, 100, 0); b.doigt('bouge', 1, 600, 100, 10); },
    'vue au bouton droit': b => b.souris('bas', 100, 100, 0, 2),
    pincement: b => { b.doigt('bas', 1, 100, 100, 0); b.doigt('bas', 3, 300, 100, 5); },
    lecture: b => { b.doigt('bas', 1, 100, 100, 0); b.g.tic(400); },
  };
  const ruptures = {
    'un second doigt': b => b.doigt('bas', 2, 400, 400, 500),
    'la levée': b => b.doigt('haut', 1, 420, 100, 500),
    annule: b => b.doigt('annule', 1, 0, 0, 500),
    'un bas en double': b => b.doigt('bas', 1, 420, 100, 500),
    'annuler()': b => b.g.annuler(500),
    Escape: b => b.touche('bas', 'Escape'),
  };
  for (const [geste, ouvrir] of Object.entries(ouvertures)) for (const [rupture, rompre] of Object.entries(ruptures)) {
    const temoin = creerTemoin(), b = banc({ emettre: g => temoin.voir(g) }), cas = `${geste}, puis ${rupture}`;
    ouvrir(b); temoin.accorder(b.g.etat());
    assert.notEqual(temoin.ouvert, null, cas);
    rompre(b); temoin.accorder(b.g.etat());
    for (const id of [1, 2, 3]) { b.doigt('bouge', id, 50 * id, 600, 600); b.doigt('haut', id, 50 * id, 600, 700); temoin.accorder(b.g.etat()); }
    b.touche('haut', 'Escape');
    assert.equal(b.g.etat(), 'repos', cas); temoin.clos();
    const n = type => temoin.compte[type] || 0;
    for (const famille of ['intention', 'vue', 'lecture']) assert.equal(n(`${famille}:debut`), n(`${famille}:fin`) + n(`${famille}:annule`), cas);
    assert.equal(n('toucher'), 0, cas);   // un geste rompu ne finit jamais en toucher
  }
});

test('gestes : emettre peut rappeler la machine — le rappel prend effet après les gestes de l\'entrée en cours', () => {
  // chaque cas : ce que l'appelant fait en recevant un geste, les entrées, les gestes livrés, l'état final
  const cas = [
    ['annuler() sur intention:debut', (g, geste) => { if (geste.type === 'intention:debut') g.annuler(); },
      b => { b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.doigt('bouge', 1, 300, 100); b.doigt('haut', 1, 300, 100); },
      ['intention:debut', 'intention:bouge', 'intention:annule'], 'repos'],
    ['annuler() sur le dernier pas d\'une levée', (g, geste) => { if (geste.type === 'intention:bouge' && geste.x === 300) g.annuler(); },
      b => { b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.doigt('haut', 1, 300, 100); },
      ['intention:debut', 'intention:bouge', 'intention:bouge', 'intention:fin'], 'repos'],
    ['annuler() sur l\'intention qu\'un second doigt annule', (g, geste) => { if (geste.type === 'intention:annule') g.annuler(); },
      b => { b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.doigt('bas', 2, 300, 300); b.doigt('bouge', 2, 400, 300); },
      ['intention:debut', 'intention:bouge', 'intention:annule', 'vue:debut', 'vue:fin'], 'repos'],
    ['Escape sur lecture:debut, zoomer() sur vue:debut', (g, geste) => {
      if (geste.type === 'lecture:debut') g.touche({ phase: 'bas', code: 'Escape', t: 0, repete: false });
      if (geste.type === 'vue:debut') g.zoomer(2, 5, 5);
    }, b => { b.doigt('bas', 1, 500, 100, 0); b.g.tic(400); b.doigt('haut', 1, 500, 100, 500); b.doigt('bas', 2, 500, 100, 600); b.doigt('bouge', 2, 600, 100, 610); },
      ['lecture:debut', 'lecture:fin', 'vue:debut', 'vue:bouge', 'vue:zoom'], 'vue'],
  ];
  for (const [nom, rappel, entrees, attendus, etat] of cas) {
    const temoin = creerTemoin(), vus = [];
    const b = banc({ emettre: geste => { temoin.voir(geste); vus.push(geste.type); rappel(b.g, geste); } });
    entrees(b);
    assert.deepEqual(vus, attendus, nom); assert.equal(b.g.etat(), etat, nom); temoin.accorder(b.g.etat());
  }
  // une exception de emettre remonte à l'appelant ; la machine reste cohérente et livre la suite à l'entrée suivante
  let refus = true;
  const vus = [], b = banc({ emettre: geste => { if (refus) { refus = false; throw new Error('refusé'); } vus.push(geste.type); } });
  b.doigt('bas', 1, 100, 100);
  assert.throws(() => b.doigt('bouge', 1, 200, 100), /refusé/);
  assert.equal(b.g.etat(), 'intention'); assert.deepEqual(vus, []);
  b.doigt('haut', 1, 200, 100);
  assert.deepEqual(vus, ['intention:bouge', 'intention:fin'], 'le debut refusé ne revient pas, la suite n\'est pas perdue');
});

// ---------------------------------------------------------------- la souris

test('gestes : souris — le bouton gauche se comporte comme un doigt', () => {
  const b = banc();
  b.souris('bas', 100, 100, 0); assert.equal(b.g.etat(), 'appui');
  b.souris('bouge', 150, 120, 10); b.souris('haut', 150, 120, 20);
  assert.deepEqual(b.releve(), [{ type: 'intention:debut', x: 100, y: 100 }, { type: 'intention:bouge', x0: 100, y0: 100, x: 150, y: 120 },
    { type: 'intention:fin', x0: 100, y0: 100, x: 150, y: 120 }]);
  b.souris('bas', 500, 100, 30); b.souris('bouge', 520, 100, 40); b.souris('haut', 520, 100, 50);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 20, dy: 0 }, { type: 'vue:fin' }]);
  b.souris('bas', 500, 100, 60); b.souris('haut', 500, 100, 70);
  assert.deepEqual(b.releve(), [{ type: 'toucher', x: 500, y: 100, surCorps: false }]);
  assert.deepEqual(b.vus, [[100, 100, 3], [500, 100, 3], [500, 100, 3]]);
  // un appui dont le bouton n'est pas dit est un appui gauche
  b.g.pointeur({ phase: 'bas', id: 1, x: 500, y: 100, t: 80, genre: 'souris' }); assert.equal(b.g.etat(), 'appui');
});

test('gestes : souris — bouton droit ou du milieu tenu = déplacer la vue, d\'où que l\'on parte', () => {
  for (const bouton of [2, 1]) {
    const b = banc();
    b.souris('bas', 100, 100, 0, bouton);   // sur le corps : peu importe
    assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]); assert.equal(b.g.etat(), 'vue');
    b.souris('bouge', 101, 100, 5); b.souris('bouge', 130, 90, 10);
    assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 1, dy: 0 }, { type: 'vue:bouge', dx: 29, dy: -10 }], 'pas de jeu : la vue suit tout de suite');
    b.g.tic(5000); assert.deepEqual(b.releve(), [], 'aucun appui long');
    b.souris('haut', 130, 90, 5010);
    assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
    // un clic droit sans mouvement ne touche rien
    b.souris('bas', 100, 100, 6000, bouton); b.souris('haut', 100, 100, 6010);
    assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:fin' }]);
    assert.deepEqual(b.vus, [], 'le corps n\'est pas consulté');
  }
});

test('gestes : souris — relâcher un autre bouton que celui qui a ouvert le geste le ferme quand même', () => {
  // le navigateur n'annonce la levée qu'une fois tous les boutons relâchés, avec le dernier relâché
  const b = banc();
  b.souris('bas', 500, 100, 0, 0);       // le gauche ouvre
  b.souris('bouge', 500, 100, 10, 0);    // le droit s'ajoute : un bouge sans déplacement
  b.souris('bouge', 560, 100, 20, 0);
  b.souris('bouge', 560, 100, 30, 2);    // le gauche se relâche, le droit reste tenu
  b.souris('bouge', 580, 100, 40, 2);
  b.souris('haut', 580, 100, 50, 2);     // le droit se relâche
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 60, dy: 0 }, { type: 'vue:bouge', dx: 20, dy: 0 }, { type: 'vue:fin' }]);
  assert.equal(b.g.etat(), 'repos');
  b.souris('bas', 100, 100, 100, 2); b.souris('haut', 100, 100, 110, 0);   // ouvert au droit, fermé au gauche
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  b.souris('bas', 100, 100, 200, 0); b.souris('haut', 100, 100, 210, 1);   // ouvert au gauche, fermé au milieu
  assert.deepEqual(types(b.releve()), ['toucher']);
  // une source qui annonce chaque bouton à part : le second appui annule le premier, la première levée ferme le geste
  b.souris('bas', 100, 100, 300, 0); b.souris('bas', 100, 100, 310, 2);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]);
  b.souris('haut', 100, 100, 320, 0); b.souris('haut', 100, 100, 330, 2);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  // les autres boutons (précédent, suivant) n'ouvrent rien
  b.souris('bas', 100, 100, 400, 3); b.souris('bouge', 200, 100, 410, 3); b.souris('haut', 200, 100, 420, 3);
  b.souris('bas', 100, 100, 430, 4); b.souris('haut', 100, 100, 440, 4); b.souris('bas', 100, 100, 450, -1); b.souris('haut', 100, 100, 460, -1);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
});

test('gestes : un contact de souris ou de stylet qui bouge sans aucun bouton tenu a perdu sa levée — il est annulé, puis le pointeur survole', () => {
  // la levée s'est perdue (boîte de dialogue, capture perdue) : la vue ne suit pas un curseur dont aucun bouton n'est tenu
  const cas = [
    ['vue au bouton gauche', b => { b.souris('bas', 500, 100, 0); b.souris('bouge', 600, 100, 10); }, 'souris', 1, [{ type: 'vue:fin' }]],
    ['vue au bouton droit', b => { b.souris('bas', 500, 100, 0, 2); b.souris('bouge', 600, 100, 10); }, 'souris', 1, [{ type: 'vue:fin' }]],
    ['vue au bouton du milieu', b => b.souris('bas', 500, 100, 0, 1), 'souris', 1, [{ type: 'vue:fin' }]],
    ['intention', b => { b.souris('bas', 100, 100, 0); b.souris('bouge', 200, 100, 10); }, 'souris', 1, [{ type: 'intention:annule' }]],
    ['appui', b => b.souris('bas', 100, 100, 0), 'souris', 1, []],   // ni toucher ni glisser : on ne sait où le bouton s'est relâché
    ['intention au stylet', b => { b.stylet('bas', 5, 100, 100, 0); b.stylet('bouge', 5, 200, 100, 10); }, 'stylet', 5, [{ type: 'intention:annule' }]],
    ['lecture au stylet', b => { b.stylet('bas', 5, 500, 100, 0); b.g.tic(400); }, 'stylet', 5, [{ type: 'lecture:fin' }]],
  ];
  for (const [nom, ouvrir, genre, id, fermeture] of cas) {
    const b = banc();
    ouvrir(b); b.releve();
    b.g.pointeur({ phase: 'bouge', id, x: 650, y: 300, t: 500, genre, bouton: -1 });
    assert.deepEqual(b.releve(), [...fermeture, { type: 'survol', x: 650, y: 300 }], nom); assert.equal(b.g.etat(), 'repos', nom);
    // la levée tardive ne fait plus rien ; le pointeur survole et se repose
    b.g.pointeur({ phase: 'haut', id, x: 650, y: 300, t: 600, genre, bouton: 0 }); b.g.tic(850);
    assert.deepEqual(b.releve(), [{ type: 'survol:repos', x: 650, y: 300 }], nom);
  }
  // pendant un pincement de deux stylets : la vue se termine, l'autre stylet attend d'être levé, personne ne survole
  const c = banc();
  c.stylet('bas', 5, 100, 100, 0); c.stylet('bas', 6, 300, 100, 5); c.releve();
  c.stylet('bouge', 5, 120, 100, 10, -1);
  assert.deepEqual(c.releve(), [{ type: 'vue:fin' }]); assert.equal(c.g.etat(), 'attente');
  c.stylet('haut', 6, 300, 100, 20); assert.equal(c.g.etat(), 'repos');
  // un doigt n'existe qu'au contact : son bouton n'est pas lu ; et un bouton qui n'est pas dit n'est pas « aucun bouton »
  const d = banc();
  d.doigt('bas', 2, 500, 100, 0); d.doigt('bouge', 2, 600, 100, 10, -1);
  d.g.pointeur({ phase: 'bas', id: 1, x: 500, y: 100, t: 20, genre: 'souris', bouton: 0 });
  assert.deepEqual(types(d.releve()), ['vue:debut', 'vue:bouge']); assert.equal(d.g.etat(), 'vue');
  d.doigt('haut', 2, 600, 100, 30); d.releve();
  d.g.pointeur({ phase: 'bas', id: 1, x: 500, y: 100, t: 40, genre: 'souris', bouton: 0 });
  d.g.pointeur({ phase: 'bouge', id: 1, x: 600, y: 100, t: 50, genre: 'souris' });
  assert.deepEqual(types(d.releve()), ['vue:debut', 'vue:bouge']); assert.equal(d.g.etat(), 'vue');
});

test('gestes : survol — la souris sans bouton survole, se repose après 350 ms d\'immobilité, puis s\'en va', () => {
  const b = banc();
  b.souris('bouge', 100, 100, 1000);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 100, y: 100 }]); assert.equal(b.g.etat(), 'repos');
  b.g.tic(1349); assert.deepEqual(b.releve(), []);
  b.g.tic(1350); assert.deepEqual(b.releve(), [{ type: 'survol:repos', x: 100, y: 100 }]);
  b.g.tic(1400); b.g.tic(9000); assert.deepEqual(b.releve(), [], 'un seul repos par immobilité');
  b.souris('bouge', 100, 100, 9100); assert.deepEqual(b.releve(), [], 'un bouge sans déplacement n\'est pas un mouvement');
  b.souris('bouge', 120, 100, 9200);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 120, y: 100 }]);
  b.g.tic(9500); assert.deepEqual(b.releve(), [], '300 ms : pas encore');
  b.souris('bouge', 124, 100, 9500); b.releve();   // un mouvement d'au moins le jeu de la souris (4 px) repousse le repos
  b.g.tic(9849); assert.deepEqual(b.releve(), []);
  b.g.tic(9850); assert.deepEqual(b.releve(), [{ type: 'survol:repos', x: 124, y: 100 }]);
  b.souris('annule', 0, 0, 9900);                  // le curseur quitte l'élément
  assert.deepEqual(b.releve(), [{ type: 'survol:fin' }]);
  b.souris('annule', 0, 0, 9910); b.g.tic(20000);
  assert.deepEqual(b.releve(), [], 'une seule fin, et plus de repos ensuite');
  assert.deepEqual(b.vus, [], 'survoler ne consulte pas le corps');
  // la durée du repos se règle
  const c = banc({ dureeRepos: 50 });
  c.souris('bouge', 10, 10, 0); c.g.tic(49); assert.deepEqual(types(c.releve()), ['survol']);
  c.g.tic(50); assert.deepEqual(types(c.releve()), ['survol:repos']);
});

test('gestes : survol — le repos tolère le jeu (4 px à la souris, 10 px au stylet), mesuré depuis le point où l\'immobilité a commencé', () => {
  // un stylet tenu au-dessus de l'écran tremble d'un tiers de pixel à chaque image : il se repose quand même, une fois
  const a = banc();
  for (let t = 0; t <= 3000; t += 16) { a.stylet('bouge', 4, 200 + ((t / 16) % 2) * 0.3, 200, t, -1); a.g.tic(t); }
  const vus = a.releve();
  assert.deepEqual(vus.filter(g => g.type === 'survol:repos'), [{ type: 'survol:repos', x: 200, y: 200 }]);
  assert.equal(vus.at(-1).type, 'survol:repos', 'une fois le repos annoncé, le tremblement n\'émet plus rien');
  // pas à pas : sous le jeu du stylet, le survol suit le stylet, mais le délai court depuis le premier point
  const b = banc();
  b.stylet('bouge', 4, 200, 200, 0, -1);
  for (const [t, x, y] of [[100, 200.3, 200], [200, 206, 203], [300, 193, 204]]) { b.stylet('bouge', 4, x, y, t, -1); b.g.tic(t); }
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 200, y: 200 }, { type: 'survol', x: 200.3, y: 200 }, { type: 'survol', x: 206, y: 203 }, { type: 'survol', x: 193, y: 204 }]);
  b.g.tic(349); assert.deepEqual(b.releve(), []);
  b.g.tic(350); assert.deepEqual(b.releve(), [{ type: 'survol:repos', x: 193, y: 204 }], 'là où est le stylet');
  // le repos annoncé tient : un tremblement dans le jeu n'émet plus rien
  b.stylet('bouge', 4, 209, 200, 400, -1); b.stylet('bouge', 4, 200, 209.9, 500, -1); b.g.tic(2000);
  assert.deepEqual(b.releve(), []);
  // à 10 px du point de départ, c'est un mouvement : le survol reprend, et le délai repart de ce point
  b.stylet('bouge', 4, 210, 200, 2100, -1);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 210, y: 200 }]);
  b.stylet('bouge', 4, 215, 205, 2200, -1); b.g.tic(2449);   // à 7 px de (210, 200) : toujours immobile
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 215, y: 205 }]);
  b.g.tic(2450); assert.deepEqual(b.releve(), [{ type: 'survol:repos', x: 215, y: 205 }]);
  // la souris a le sien : 4 px
  const c = banc();
  c.souris('bouge', 100, 100, 0); c.souris('bouge', 103, 100, 100); c.souris('bouge', 100, 103.9, 200); c.releve();
  c.g.tic(350); assert.deepEqual(c.releve(), [{ type: 'survol:repos', x: 100, y: 103.9 }]);
  c.souris('bouge', 104, 100, 400); assert.deepEqual(c.releve(), [{ type: 'survol', x: 104, y: 100 }], 'à 4 px : un mouvement');
  c.g.tic(749); assert.deepEqual(c.releve(), []); c.g.tic(750); assert.deepEqual(types(c.releve()), ['survol:repos']);
  // une dérive lente sort du jeu toutes les 400 ms : le délai repart chaque fois, le repos ne vient pas
  const d = banc();
  for (let k = 0; k <= 30; k++) { d.souris('bouge', 100 + k, 100, 100 * k); d.g.tic(100 * k); }
  assert.ok(!d.releve().some(g => g.type === 'survol:repos'), 'un pixel toutes les 100 ms n\'est pas l\'immobilité');
  // les deux jeux se règlent
  const e = banc({ jeuSouris: 1, jeuDoigt: 30 });
  e.souris('bouge', 100, 100, 0); e.souris('bouge', 101, 100, 300); e.g.tic(350);
  assert.deepEqual(types(e.releve()), ['survol', 'survol']);
  e.g.tic(650); assert.deepEqual(types(e.releve()), ['survol:repos']);
  e.souris('annule', 0, 0, 700); e.releve();
  e.stylet('bouge', 4, 100, 100, 1000, -1); e.stylet('bouge', 4, 129, 100, 1300, -1); e.g.tic(1350);
  assert.deepEqual(types(e.releve()), ['survol', 'survol', 'survol:repos']);
});

test('gestes : survol — il cesse à l\'appui et ne reprend qu\'au premier mouvement sans bouton', () => {
  const b = banc();
  b.souris('bouge', 500, 100, 0); b.souris('bas', 500, 100, 10);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 500, y: 100 }, { type: 'survol:fin' }]);
  b.souris('bouge', 560, 100, 20); b.g.tic(5000);
  assert.deepEqual(types(b.releve()), ['vue:debut', 'vue:bouge'], 'pendant un geste : ni survol ni repos');
  b.souris('haut', 560, 100, 5010); b.g.tic(9000);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }], 'la levée ne rouvre pas le survol');
  b.souris('bouge', 561, 100, 9010);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 561, y: 100 }]);
  // le bouton droit et un bouton ignoré le ferment aussi
  b.souris('bas', 561, 100, 9020, 2); b.souris('haut', 561, 100, 9030);
  assert.deepEqual(b.releve(), [{ type: 'survol:fin' }, { type: 'vue:debut' }, { type: 'vue:fin' }]);
  b.souris('bouge', 562, 100, 9040); b.souris('bas', 562, 100, 9050, 3);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 562, y: 100 }, { type: 'survol:fin' }]);
  b.souris('bouge', 570, 100, 9060); b.souris('haut', 570, 100, 9070); assert.deepEqual(b.releve(), [], 'un bouton ignoré reste un bouton tenu');
});

test('gestes : survol — jamais quand un bouton est tenu, jamais pour un doigt, jamais pendant un geste', () => {
  const b = banc();
  // un bouton tenu sans contact suivi : appui commencé ailleurs, bouton ignoré, geste annulé avant la levée
  b.souris('bouge', 100, 100, 0, 0); b.souris('bouge', 150, 100, 10, 2); b.g.tic(5000);
  assert.deepEqual(b.releve(), []);
  b.souris('bouge', 160, 100, 5010); b.souris('bouge', 170, 100, 5020, 0);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 160, y: 100 }, { type: 'survol:fin' }], 'le survol cesse dès qu\'un bouton est tenu');
  b.souris('bas', 100, 100, 6000); b.souris('bouge', 200, 100, 6010); b.releve();
  b.g.annuler(6020); b.releve();                       // la fenêtre perd le focus, le bouton reste enfoncé
  b.souris('bouge', 300, 100, 6030); b.g.tic(9000); b.souris('haut', 300, 100, 9010);
  assert.deepEqual(b.releve(), [], 'un geste annulé ne devient pas un survol');
  b.souris('bouge', 301, 100, 9020); assert.deepEqual(types(b.releve()), ['survol']);
  b.souris('annule', 301, 100, 9030); b.releve();
  // un doigt jamais posé ne survole pas ; un genre inconnu non plus
  b.doigt('bouge', 5, 100, 100, 0, -1); b.g.pointeur({ phase: 'bouge', id: 6, x: 100, y: 100, t: 0 });
  assert.deepEqual(b.releve(), []);
  // pendant le geste d'un autre pointeur, la souris ne survole pas
  b.doigt('bas', 2, 500, 100, 10000); b.souris('bouge', 300, 300, 10010); b.g.tic(15000);
  assert.deepEqual(types(b.releve()), ['lecture:debut']);
  b.doigt('haut', 2, 500, 100, 15010); b.souris('bouge', 310, 300, 15020);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }, { type: 'survol', x: 310, y: 300 }]);
  // un doigt qui se pose ferme le survol de la souris
  b.doigt('bas', 2, 500, 100, 15030);
  assert.deepEqual(b.releve(), [{ type: 'survol:fin' }]);
});

test('gestes : le stylet survole sans toucher l\'écran, puis touche comme un doigt', () => {
  const b = banc();
  b.stylet('bouge', 6, 100, 100, 0, -1); b.g.tic(350);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 100, y: 100 }, { type: 'survol:repos', x: 100, y: 100 }]);
  b.stylet('bas', 6, 100, 100, 400); b.g.tic(750);
  assert.deepEqual(b.releve(), [{ type: 'survol:fin' }, { type: 'lecture:debut', x: 100, y: 100 }]);
  b.stylet('haut', 6, 100, 100, 800); b.stylet('bouge', 6, 105, 100, 810, -1); b.stylet('annule', 6, 105, 100, 820);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }, { type: 'survol', x: 105, y: 100 }, { type: 'survol:fin' }]);
});

// ---------------------------------------------------------------- la molette

test('gestes : molette — vue:zoom autour du curseur, d\'un facteur qui ne dépend que de dy normalisé', () => {
  const b = banc();
  const cran = (dy, mode = 'pixel', ctrl = false, x = 10, y = 20, t = 0) => { b.g.molette({ x, y, dy, mode, t, ctrl }); return b.releve(); };
  const haut = cran(-100);
  assert.deepEqual(haut, [{ type: 'vue:zoom', facteur: haut[0].facteur, x: 10, y: 20 }]);
  assert.ok(haut[0].facteur > 1.05 && haut[0].facteur < 1.5, `un cran vers le haut rapproche, raisonnablement : ${haut[0].facteur}`);
  assert.equal(cran(-100)[0].facteur, haut[0].facteur, 'le même facteur pour le même cran');
  assert.equal(cran(100)[0].facteur, 1 / haut[0].facteur, 'un cran vers le bas : l\'inverse exact');
  assert.equal(cran(-100, 'pixel', false, 700, 5, 99999)[0].facteur, haut[0].facteur, 'ni la position ni l\'instant ne comptent');
  assert.deepEqual(cran(-100, 'pixel', false, 700, 5)[0], { type: 'vue:zoom', facteur: haut[0].facteur, x: 700, y: 5 });
  // la normalisation : une ligne vaut 16 px, une page 400 px, et un cran ne dépasse pas ± 400 px
  assert.equal(cran(-3, 'ligne')[0].facteur, cran(-48)[0].facteur);
  assert.equal(cran(3, 'ligne')[0].facteur, 1 / cran(-48)[0].facteur);
  assert.equal(cran(-1, 'page')[0].facteur, cran(-400)[0].facteur);
  assert.equal(cran(-1000)[0].facteur, cran(-400)[0].facteur, 'borné à 400 px');
  assert.equal(cran(5, 'page')[0].facteur, cran(400)[0].facteur);
  assert.equal(cran(-Infinity)[0].facteur, cran(-400)[0].facteur);
  assert.ok(cran(-400)[0].facteur > cran(-399)[0].facteur && cran(-399)[0].facteur > cran(-1)[0].facteur && cran(-1)[0].facteur > 1, 'plus on roule, plus on zoome');
  assert.equal(cran(-48, 'on ne sait pas')[0].facteur, cran(-48)[0].facteur, 'un mode inconnu compte en pixels');
  // rien à faire : rien d'émis
  assert.deepEqual(cran(0), []); assert.deepEqual(cran(NaN), []); assert.deepEqual(cran(undefined), []);
  // la molette ne dérange pas le geste en cours
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.releve();
  assert.equal(cran(-100).length, 1); assert.equal(b.g.etat(), 'intention');
  b.doigt('haut', 1, 200, 100); assert.deepEqual(types(b.releve()), ['intention:fin']);
});

test('gestes : molette — avec ctrl (pincement d\'un pavé tactile), le même facteur : seul compte dy normalisé', () => {
  const b = banc(), cran = (dy, mode, ctrl) => { b.g.molette({ x: 30, y: 40, dy, mode, t: 0, ctrl }); return b.releve(); };
  for (const [dy, mode] of [[-4, 'pixel'], [4, 'pixel'], [-100, 'pixel'], [-1000, 'pixel'], [-3, 'ligne'], [3, 'ligne'], [-1, 'page'], [2, 'page']]) {
    assert.deepEqual(cran(dy, mode, true), cran(dy, mode, false), `${dy} en mode ${mode}`);
  }
  // le pincement d'un pavé tactile arrive en petits pas : il zoome autour du curseur, et l'aller-retour revient au départ
  const [aller] = cran(-4, 'pixel', true), [retour] = cran(4, 'pixel', true);
  assert.deepEqual([aller.x, aller.y], [30, 40]); assert.ok(aller.facteur > 1); assert.equal(retour.facteur, 1 / aller.facteur);
});

// ---------------------------------------------------------------- le clavier

test('gestes : clavier — deplacement() rend le glissement de l\'image que demandent les touches tenues, normalisé en diagonale', () => {
  // la convention de deplacer() et de vue:bouge : pour voir plus haut, l'image descend (y > 0) ; pour voir à droite, elle va à gauche
  const b = banc(), d = () => b.g.deplacement();
  assert.deepEqual(d(), { x: 0, y: 0 });
  for (const [code, x, y] of [['ArrowRight', -1, 0], ['KeyD', -1, 0], ['ArrowLeft', 1, 0], ['KeyA', 1, 0], ['ArrowUp', 0, 1], ['KeyW', 0, 1], ['ArrowDown', 0, -1], ['KeyS', 0, -1]]) {
    assert.equal(b.touche('bas', code), true); assert.deepEqual(d(), { x, y }, code);
    b.touche('haut', code); assert.deepEqual(d(), { x: 0, y: 0 }, code);
  }
  b.touche('bas', 'KeyD'); b.touche('bas', 'KeyS');
  assert.deepEqual(d(), { x: -Math.SQRT1_2, y: -Math.SQRT1_2 }, 'en diagonale, la longueur reste 1');
  b.touche('haut', 'KeyD'); assert.deepEqual(d(), { x: 0, y: -1 });
  b.touche('bas', 'ArrowUp'); assert.deepEqual(d(), { x: 0, y: 0 }, 'deux sens opposés s\'annulent');
  b.touche('bas', 'KeyA'); assert.deepEqual(d(), { x: 1, y: 0 });
  b.touche('haut', 'KeyS'); assert.deepEqual(d(), { x: Math.SQRT1_2, y: Math.SQRT1_2 });
  // deux touches du même sens ne font pas aller deux fois plus vite, et il faut les relâcher toutes les deux
  b.touche('haut', 'ArrowUp'); b.touche('bas', 'ArrowLeft'); assert.deepEqual(d(), { x: 1, y: 0 });
  b.touche('haut', 'KeyA'); assert.deepEqual(d(), { x: 1, y: 0 });
  b.touche('haut', 'ArrowLeft'); assert.deepEqual(d(), { x: 0, y: 0 });
  assert.deepEqual(b.releve(), [], 'les touches de déplacement n\'émettent rien : la boucle lit deplacement()');
});

test('gestes : une seule convention pour déplacer la vue — deplacement(), deplacer() et vue:bouge disent tous le glissement de l\'image', () => {
  // un doigt tire l'image vers le bas pour voir plus haut : vue:bouge dy > 0
  const b = banc();
  b.doigt('bas', 1, 500, 100); b.doigt('bouge', 1, 500, 150); b.doigt('haut', 1, 500, 150);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 0, dy: 50 }, { type: 'vue:fin' }]);
  // la flèche du haut fait voir plus haut, elle aussi : deplacement().y > 0, que la boucle (ou un bouton « haut ») passe tel quel à deplacer()
  b.touche('bas', 'ArrowUp');
  const d = b.g.deplacement(); assert.deepEqual(d, { x: 0, y: 1 });
  b.g.deplacer(d.x * 50, d.y * 50);
  assert.deepEqual(b.releve(), [{ type: 'vue:bouge', dx: 0, dy: 50 }], 'le même geste que le doigt');
  // chaque touche, appliquée par la boucle (deplacer(deplacement() × vitesse × durée), dix images de 16 ms à 600 px/s) à une
  // caméra qui suit vue:bouge, fait voir du côté qu'elle montre : le point du monde au centre de l'écran s'y déplace de 96 px
  for (const [code, sx, sy] of [['ArrowUp', 0, -1], ['KeyW', 0, -1], ['ArrowDown', 0, 1], ['KeyS', 0, 1], ['ArrowLeft', -1, 0], ['KeyA', -1, 0], ['ArrowRight', 1, 0], ['KeyD', 1, 0]]) {
    const c = banc(), camera = cameraJouet(), avant = camera.monde(411.5, 353.5);
    c.touche('bas', code);
    for (let image = 0; image < 10; image++) { const v = c.g.deplacement(); c.g.deplacer(v.x * 600 * 0.016, v.y * 600 * 0.016); }
    c.releve().forEach(camera.suivre);
    const apres = camera.monde(411.5, 353.5);
    assert.ok(Math.abs(apres[0] - avant[0] - 96 * sx) < 1e-9 && Math.abs(apres[1] - avant[1] - 96 * sy) < 1e-9, `${code} : ${avant} → ${apres}`);
  }
});

test('gestes : clavier — les touches répétées ne comptent qu\'une fois', () => {
  const b = banc();
  b.touche('bas', 'KeyD'); b.touche('bas', 'KeyD', true); b.touche('bas', 'KeyD', true); b.touche('bas', 'KeyD');   // la dernière : répétée sans le dire
  assert.deepEqual(b.g.deplacement(), { x: -1, y: 0 });
  b.touche('haut', 'KeyD'); assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 }, 'un seul relâchement suffit');
  b.touche('haut', 'KeyD'); b.touche('haut', 'KeyW'); assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 }, 'relâcher une touche non tenue ne fait rien');
  // une répétition dont l'appui a été manqué n'est pas un appui
  assert.equal(b.touche('bas', 'KeyD', true), true); assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 });
  assert.equal(b.touche('bas', 'Space', true), true); assert.deepEqual(b.releve(), []);
  // une action tenue n'est émise qu'une fois, puis relâchée une fois
  b.touche('bas', 'Space'); b.touche('bas', 'Space', true); b.touche('bas', 'Space'); b.touche('haut', 'Space'); b.touche('haut', 'Space');
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'pause', phase: 'bas' }, { type: 'action', nom: 'pause', phase: 'haut' }]);
});

test('gestes : clavier — actions de la table (pause, lentille, raccourcis) et touches inconnues', () => {
  const b = banc();
  assert.equal(b.touche('bas', 'Space'), true); assert.equal(b.touche('haut', 'Space'), true);
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'pause', phase: 'bas' }, { type: 'action', nom: 'pause', phase: 'haut' }]);
  b.touche('bas', 'Tab'); b.touche('haut', 'Tab');
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'lentille:suivante', phase: 'bas' }, { type: 'action', nom: 'lentille:suivante', phase: 'haut' }]);
  for (let n = 1; n <= 9; n++) { b.touche('bas', `Digit${n}`); b.touche('haut', `Digit${n}`); }
  assert.deepEqual(b.releve().filter(g => g.phase === 'bas').map(g => g.nom), [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `raccourci:${n}`));
  // deux actions tenues ensemble se relâchent chacune
  b.touche('bas', 'Digit3'); b.touche('bas', 'Tab'); b.touche('haut', 'Digit3'); b.touche('haut', 'Tab');
  assert.deepEqual(b.releve().map(g => `${g.nom} ${g.phase}`), ['raccourci:3 bas', 'lentille:suivante bas', 'raccourci:3 haut', 'lentille:suivante haut']);
  // ce qui n'est pas dans la table est laissé au navigateur : touche() rend false et n'émet rien
  for (const code of ['KeyZ', 'F5', 'Digit0', '', undefined, 'toString', 'constructor', '__proto__']) {
    assert.equal(b.touche('bas', code), false, String(code)); assert.equal(b.touche('haut', code), false, String(code));
  }
  assert.deepEqual(b.releve(), []); assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 });
  // les phases inconnues ne font rien
  b.touche('zzz', 'Space'); assert.deepEqual(b.releve(), []);
});

test('gestes : clavier — les touches de zoom valent un cran de molette, autour du point que donne centre()', () => {
  const b = banc({ centre: () => ({ x: 411.5, y: 353.5 }) });
  b.g.molette({ x: 0, y: 0, dy: -100, mode: 'pixel', t: 0, ctrl: false });
  const cran = b.releve()[0].facteur;
  for (const [code, facteur] of [['Equal', cran], ['NumpadAdd', cran], ['Minus', 1 / cran], ['NumpadSubtract', 1 / cran]]) {
    assert.equal(b.touche('bas', code), true);
    assert.deepEqual(b.releve(), [{ type: 'vue:zoom', facteur, x: 411.5, y: 353.5 }], code);
    b.touche('bas', code, true); b.touche('bas', code); b.touche('haut', code);
    assert.deepEqual(b.releve(), [], `${code} : un cran par appui, rien à la répétition ni au relâchement`);
  }
});

test('gestes : clavier — la table des touches se remplace', () => {
  const b = banc({ touches: { KeyP: 'pause', KeyJ: 'deplacer:gauche', KeyI: 'zoom:plus', Backspace: 'annuler', KeyM: 'carte' } });
  assert.equal(b.touche('bas', 'Space'), false); assert.equal(b.touche('bas', 'ArrowLeft'), false);
  assert.deepEqual(b.releve(), []); assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 });
  b.touche('bas', 'KeyP'); b.touche('bas', 'KeyM'); b.touche('bas', 'KeyJ'); b.touche('bas', 'KeyI');
  assert.deepEqual(b.releve().map(g => g.nom ?? g.type), ['pause', 'carte', 'vue:zoom']);
  assert.deepEqual(b.g.deplacement(), { x: 1, y: 0 });
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.releve(); b.touche('bas', 'Backspace');
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]);
  // la table par défaut est celle du cahier des charges, et ne se modifie pas
  assert.equal(TOUCHES.Escape, 'annuler'); assert.equal(TOUCHES.Space, 'pause'); assert.equal(TOUCHES.Tab, 'lentille:suivante');
  assert.ok(Object.isFrozen(TOUCHES));
  assert.deepEqual(Object.keys(TOUCHES).sort(), ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7',
    'Digit8', 'Digit9', 'Equal', 'Escape', 'KeyA', 'KeyD', 'KeyS', 'KeyW', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'Space', 'Tab']);
});

test('gestes : Escape annule le geste en cours ; sans geste, elle émet l\'action annuler', () => {
  const b = banc();
  assert.equal(b.touche('bas', 'Escape'), true); b.touche('haut', 'Escape');
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'annuler', phase: 'bas' }, { type: 'action', nom: 'annuler', phase: 'haut' }]);
  // pendant une intention : elle est annulée, l'action n'est pas émise, et le doigt ne fait plus rien jusqu'à sa levée
  b.doigt('bas', 1, 100, 100, 0); b.doigt('bouge', 1, 200, 100, 10); b.releve();
  b.touche('bas', 'Escape');
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]); assert.equal(b.g.etat(), 'attente');
  b.touche('bas', 'Escape', true); b.touche('bas', 'Escape');   // la touche reste enfoncée : elle n'annule qu'une fois
  b.doigt('bouge', 1, 300, 100, 20); b.g.tic(9000); b.touche('haut', 'Escape'); b.doigt('haut', 1, 300, 100, 9010);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
  // un appui pas encore décidé : pas de toucher au relâchement ; aucun geste n'était ouvert pour l'appelant, l'action est émise
  b.souris('bas', 100, 100); b.touche('bas', 'Escape'); b.touche('haut', 'Escape'); assert.equal(b.g.etat(), 'attente');
  b.souris('bouge', 300, 100); b.souris('haut', 300, 100);
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'annuler', phase: 'bas' }, { type: 'action', nom: 'annuler', phase: 'haut' }]);
  assert.equal(b.g.etat(), 'repos');
  // la vue, le pincement et la lecture se terminent
  b.doigt('bas', 1, 500, 100); b.doigt('bouge', 1, 600, 100); b.releve(); b.touche('bas', 'Escape'); b.touche('haut', 'Escape');
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); b.doigt('haut', 1, 600, 100);
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 300, 100); b.releve(); b.touche('bas', 'Escape'); b.touche('haut', 'Escape');
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'attente');
  b.doigt('bouge', 2, 500, 100); b.doigt('haut', 1, 100, 100); b.doigt('haut', 2, 500, 100);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100, 0); b.g.tic(400); b.releve(); b.touche('bas', 'Escape'); b.touche('haut', 'Escape');
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }]);
  // en attente, plus rien à annuler : l'action est émise
  b.touche('bas', 'Escape'); b.touche('haut', 'Escape');
  assert.deepEqual(types(b.releve()), ['action', 'action']); assert.equal(b.g.etat(), 'attente');
  b.doigt('haut', 1, 100, 100, 500); assert.equal(b.g.etat(), 'repos');
  // Escape ne ferme pas le survol
  b.souris('bouge', 100, 100, 600); b.releve(); b.touche('bas', 'Escape'); b.touche('haut', 'Escape');
  assert.deepEqual(types(b.releve()), ['action', 'action']);
  b.g.tic(1000); assert.deepEqual(types(b.releve()), ['survol:repos']);
});

test('gestes : Escape pendant un appui pas encore décidé — l\'appui est abandonné, et l\'action annuler est émise', () => {
  // l'appelant n'a rien vu commencer : c'est à lui de fermer ce qui est ouvert (la feuille du bas, une sélection)
  const cas = [
    ['souris', b => b.souris('bas', 500, 100, 0), b => b.souris('bouge', 700, 100, 20), b => b.souris('haut', 700, 100, 30)],
    ['doigt', b => b.doigt('bas', 1, 100, 100, 0), b => b.doigt('bouge', 1, 300, 100, 20), b => b.doigt('haut', 1, 300, 100, 30)],
    ['stylet', b => b.stylet('bas', 5, 500, 100, 0), b => b.stylet('bouge', 5, 700, 100, 20), b => b.stylet('haut', 5, 700, 100, 30)],
  ];
  for (const [nom, poser, bouger, lever] of cas) {
    const b = banc();
    poser(b); assert.equal(b.g.etat(), 'appui', nom);
    b.touche('bas', 'Escape');
    assert.deepEqual(b.releve(), [{ type: 'action', nom: 'annuler', phase: 'bas' }], nom); assert.equal(b.g.etat(), 'attente', nom);
    b.touche('bas', 'Escape', true); b.touche('bas', 'Escape'); b.g.tic(5000);   // ni la répétition ni l'appui long ne font rien
    b.touche('haut', 'Escape');
    assert.deepEqual(b.releve(), [{ type: 'action', nom: 'annuler', phase: 'haut' }], nom);
    // l'appui abandonné ne devient ni toucher, ni glisser, ni lecture
    bouger(b); lever(b);
    assert.deepEqual(b.releve(), [], nom); assert.equal(b.g.etat(), 'repos', nom);
  }
  // annuler() pendant que la touche est tenue : l'action reçoit son haut
  const c = banc();
  c.doigt('bas', 1, 100, 100, 0); c.touche('bas', 'Escape'); c.g.annuler(10); c.touche('haut', 'Escape');
  assert.deepEqual(c.releve(), [{ type: 'action', nom: 'annuler', phase: 'bas' }, { type: 'action', nom: 'annuler', phase: 'haut' }]);
  assert.equal(c.g.etat(), 'repos');
  // une autre touche que la table associe à annuler fait de même
  const d = banc({ touches: { Backspace: 'annuler' } });
  d.doigt('bas', 1, 100, 100, 0); d.touche('bas', 'Backspace'); d.doigt('haut', 1, 100, 100, 50);
  assert.deepEqual(d.releve(), [{ type: 'action', nom: 'annuler', phase: 'bas' }]);
});

// ---------------------------------------------------------------- annuler() et les actions directes

test('gestes : annuler() ferme le geste en cours et oublie les contacts', () => {
  const b = banc();
  b.doigt('bas', 1, 100, 100); b.g.annuler(10);
  assert.deepEqual(b.releve(), []); assert.equal(b.g.etat(), 'repos');
  b.doigt('bouge', 1, 300, 100); b.doigt('haut', 1, 300, 100);
  assert.deepEqual(b.releve(), [], 'le contact oublié ne joue plus : ni glisser ni toucher');
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 300, 100); b.releve(); b.g.annuler(20);
  assert.deepEqual(b.releve(), [{ type: 'intention:annule' }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 500, 100); b.doigt('bouge', 1, 600, 100); b.releve(); b.g.annuler(30);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100, 100); b.g.tic(500); b.releve(); b.g.annuler(600);
  assert.deepEqual(b.releve(), [{ type: 'lecture:fin' }]); assert.equal(b.g.etat(), 'repos');
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 300, 100); b.releve(); b.g.annuler(700);
  assert.deepEqual(b.releve(), [{ type: 'vue:fin' }]); assert.equal(b.g.etat(), 'repos', 'pas d\'attente : les levées peuvent ne jamais arriver');
  b.doigt('bouge', 1, 150, 100); b.doigt('haut', 2, 300, 100); b.doigt('haut', 1, 150, 100);
  assert.deepEqual(b.releve(), []);
  // deux doigts oubliés ne bloquent pas les suivants, même sous les mêmes identifiants
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 300, 100); b.releve(); b.g.annuler(800); b.releve();
  b.doigt('bas', 3, 500, 100); b.doigt('bas', 1, 700, 100);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }]); assert.equal(b.g.etat(), 'pincement');
  b.g.annuler(900); b.releve();
  // l'attente et le survol cessent aussi ; annuler deux fois ne fait rien de plus
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 300, 100); b.doigt('haut', 2, 300, 100); assert.equal(b.g.etat(), 'attente');
  b.g.annuler(1000); assert.equal(b.g.etat(), 'repos'); b.releve();
  b.souris('bouge', 100, 100, 1100); b.g.annuler(1200); b.g.annuler(1300); b.g.annuler(); b.g.tic(5000);
  assert.deepEqual(b.releve(), [{ type: 'survol', x: 100, y: 100 }, { type: 'survol:fin' }]);
});

test('gestes : annuler() relâche les touches tenues — deplacement() revient à zéro', () => {
  const b = banc();
  b.touche('bas', 'KeyW'); b.touche('bas', 'ArrowRight'); b.touche('bas', 'Space'); b.touche('bas', 'Equal'); b.releve();
  assert.deepEqual(b.g.deplacement(), { x: -Math.SQRT1_2, y: Math.SQRT1_2 });
  b.g.annuler(100);   // la fenêtre perd le focus, les touches restent enfoncées
  assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 });
  assert.deepEqual(b.releve(), [{ type: 'action', nom: 'pause', phase: 'haut' }], 'une action tenue reçoit son haut');
  // la répétition d'une touche restée enfoncée ne la reprend pas, et son relâchement n'émet rien
  b.touche('bas', 'KeyW', true); b.touche('bas', 'Space', true); b.touche('bas', 'Equal', true);
  assert.deepEqual(b.g.deplacement(), { x: 0, y: 0 });
  b.touche('haut', 'KeyW'); b.touche('haut', 'Space'); b.touche('haut', 'ArrowRight'); b.touche('haut', 'Equal');
  assert.deepEqual(b.releve(), []);
  // un appui franc la reprend
  b.touche('bas', 'KeyW'); assert.deepEqual(b.g.deplacement(), { x: 0, y: 1 });
  b.touche('bas', 'Space'); assert.deepEqual(types(b.releve()), ['action']);
  // Escape, elle, ne relâche pas les touches
  b.touche('bas', 'Escape'); b.touche('haut', 'Escape'); assert.deepEqual(b.g.deplacement(), { x: 0, y: 1 });
});

test('gestes : actions directes — zoomer et deplacer émettent les gestes de vue que les boutons demandent', () => {
  const b = banc({ centre: () => ({ x: 411.5, y: 353.5 }) });
  b.g.zoomer(1.5, 40, 50); b.g.zoomer(0.8); b.g.deplacer(5, -3);
  assert.deepEqual(b.releve(), [{ type: 'vue:zoom', facteur: 1.5, x: 40, y: 50 }, { type: 'vue:zoom', facteur: 0.8, x: 411.5, y: 353.5 }, { type: 'vue:bouge', dx: 5, dy: -3 }]);
  assert.equal(b.g.etat(), 'repos', 'sans ouvrir de geste');
  // un facteur borné, jamais nul ni infini ; rien d'émis quand il n'y a rien à faire
  b.g.zoomer(100); b.g.zoomer(0.001); b.g.zoomer(Infinity);
  assert.deepEqual(b.releve().map(g => g.facteur), [4, 0.25, 4]);
  b.g.zoomer(1); b.g.zoomer(0); b.g.zoomer(-2); b.g.zoomer(NaN); b.g.zoomer();
  b.g.deplacer(0, 0); b.g.deplacer(NaN, 1); b.g.deplacer(1); b.g.deplacer(Infinity, 0);
  assert.deepEqual(b.releve(), []);
  b.g.zoomer(2, NaN, 5); b.g.zoomer(2, 5);
  assert.deepEqual(b.releve(), [{ type: 'vue:zoom', facteur: 2, x: 411.5, y: 353.5 }, { type: 'vue:zoom', facteur: 2, x: 411.5, y: 353.5 }],
    'un point incomplet n\'est pas un point : le zoom se fait autour de centre()');
  // pendant un geste, elles ne le dérangent pas
  b.doigt('bas', 1, 100, 100); b.doigt('bouge', 1, 200, 100); b.releve();
  b.g.zoomer(2, 10, 10); b.g.deplacer(1, 1);
  assert.deepEqual(types(b.releve()), ['vue:zoom', 'vue:bouge']); assert.equal(b.g.etat(), 'intention');
});

test('gestes : tout vue:zoom porte un point de l\'écran — le sien, ou celui que donne centre() quand il n\'en a pas', () => {
  // centre() : le centre de la zone utile, que seul l'appelant connaît (ici l'écran de 823 × 707 moins une feuille de 280 px)
  let zone = { x: 411.5, y: 213.5 };
  const b = banc({ centre: () => zone });
  b.touche('bas', 'Equal'); b.touche('haut', 'Equal'); b.touche('bas', 'Minus'); b.touche('haut', 'Minus');
  b.g.zoomer(1.5); b.g.zoomer(1.5, NaN, 5); b.g.zoomer(1.5, 5);
  b.g.molette({ x: NaN, y: 5, dy: -100, mode: 'pixel', t: 0, ctrl: false }); b.g.molette({ dy: 100 });
  assert.deepEqual(b.releve().map(z => [z.type, z.x, z.y]), Array(7).fill(['vue:zoom', 411.5, 213.5]));
  // centre() est relu à chaque zoom : la zone utile change (feuille refermée, écran tourné)
  zone = { x: 411.5, y: 353.5 }; b.g.zoomer(2);
  assert.deepEqual(b.releve(), [{ type: 'vue:zoom', facteur: 2, x: 411.5, y: 353.5 }]);
  // un point valable reste le sien : celui de l'action directe, du curseur, du milieu des doigts
  b.g.zoomer(2, 40, 50); b.g.molette({ x: 10, y: 20, dy: -100, mode: 'pixel' });
  b.doigt('bas', 1, 100, 100); b.doigt('bas', 2, 200, 100); b.doigt('bouge', 2, 300, 100); b.doigt('haut', 1, 100, 100); b.doigt('haut', 2, 300, 100);
  assert.deepEqual(b.releve().filter(g => g.type === 'vue:zoom').map(z => [z.x, z.y]), [[40, 50], [10, 20], [200, 100]]);
  // une caméra écrite d'après le cahier des charges (le point du monde sous (x, y) reste sous ce point) : après les touches de
  // zoom, le point du monde sous le centre de la zone utile n'a pas bougé
  const camera = cameraJouet(); b.g.deplacer(-37, 12); b.releve().forEach(camera.suivre);
  const avant = camera.monde(411.5, 353.5);
  for (const code of ['NumpadAdd', 'Minus', 'Equal', 'Equal']) { b.touche('bas', code); b.touche('haut', code); }
  const zooms = b.releve(); zooms.forEach(camera.suivre);
  const apres = camera.monde(411.5, 353.5);
  assert.equal(zooms.length, 4); assert.ok(camera.echelle > 1.4);
  assert.ok(Math.abs(apres[0] - avant[0]) < 1e-9 && Math.abs(apres[1] - avant[1]) < 1e-9, `le centre a glissé de ${avant} à ${apres}`);
  // par défaut, sans centre() : le coin haut-gauche de l'écran, (0, 0) — des coordonnées, jamais null
  const d = banc();
  d.touche('bas', 'Equal'); d.g.zoomer(1.5); d.g.molette({ x: undefined, y: 5, dy: -3, mode: 'ligne' });
  assert.deepEqual(d.releve().map(z => [z.x, z.y]), [[0, 0], [0, 0], [0, 0]]);
  // un centre() qui ne rend pas de point (zone pas encore connue) : aucun zoom sans point, rien d'inventé ; un zoom qui a son point passe
  for (const mauvais of [() => null, () => undefined, () => ({ x: NaN, y: 0 }), () => ({ x: 1 }), () => 'milieu', () => [0, 0]]) {
    const e = banc({ centre: mauvais });
    e.touche('bas', 'Equal'); e.g.zoomer(2); e.g.molette({ x: NaN, y: 0, dy: -100, mode: 'pixel' });
    assert.deepEqual(e.releve(), [], String(mauvais));
    e.g.zoomer(2, 3, 4); assert.deepEqual(e.releve(), [{ type: 'vue:zoom', facteur: 2, x: 3, y: 4 }]);
  }
  // centre() n'est consulté que pour un zoom qui n'a pas de point à lui
  let appels = 0; const f = banc({ centre: () => { appels++; return zone; } });
  f.g.zoomer(2, 1, 1); f.g.molette({ x: 1, y: 1, dy: -100 }); f.g.zoomer(1); f.g.zoomer(NaN); f.touche('bas', 'KeyW'); f.g.molette({ x: NaN, y: 1, dy: 0 });
  assert.equal(appels, 0); assert.equal(f.releve().length, 2);
});

test('gestes : etat() nomme l\'état courant', () => {
  const b = banc(), vu = [];
  const noter = () => { if (vu.at(-1) !== b.g.etat()) vu.push(b.g.etat()); };
  noter(); b.doigt('bas', 1, 100, 100, 0); noter(); b.doigt('bouge', 1, 200, 100, 10); noter(); b.doigt('haut', 1, 200, 100, 20); noter();
  b.doigt('bas', 1, 500, 100, 30); noter(); b.doigt('bouge', 1, 600, 100, 40); noter(); b.doigt('bas', 2, 700, 100, 50); noter();
  b.doigt('haut', 1, 600, 100, 60); noter(); b.doigt('haut', 2, 700, 100, 70); noter();
  b.doigt('bas', 1, 100, 100, 100); noter(); b.g.tic(450); noter(); b.doigt('haut', 1, 100, 100, 500); noter();
  assert.deepEqual(vu, ['repos', 'appui', 'intention', 'repos', 'appui', 'vue', 'pincement', 'attente', 'repos', 'appui', 'lecture', 'repos']);
});

// ---------------------------------------------------------------- la vitesse ne compte pas

test('gestes : décision 1 — aucun geste ne dépend de la vitesse : ni balayage rapide, ni double appui, ni inertie', () => {
  // le même tracé, joué à 1, 16 ou 100 ms entre deux points, donne exactement les mêmes gestes : une fois le jeu franchi, le
  // temps ne compte plus ; un tic suit chaque point, comme dans la boucle, et deux secondes de tics suivent la levée
  const chemin = [[12, 3], [40, 10], [90, 30], [150, 60], [151, 60], [260, 140], [300, 150]];
  const tracer = (genre, x0, y0, bouton, pas) => {
    const b = banc(), id = genre === 'souris' ? 1 : 2;
    let t = 1000;
    b.g.pointeur({ phase: 'bas', id, x: x0, y: y0, t, genre, bouton }); b.g.tic(t);
    for (const [dx, dy] of chemin) { t += pas; b.g.pointeur({ phase: 'bouge', id, x: x0 + dx, y: y0 + dy, t, genre, bouton }); b.g.tic(t); }
    t += pas; b.g.pointeur({ phase: 'haut', id, x: x0 + 300, y: y0 + 150, t, genre, bouton });
    for (const fin = t + 2000; t <= fin; t += 16) b.g.tic(t);
    return b.releve();
  };
  for (const [nom, genre, x0, y0, bouton, geste] of [['intention au doigt', 'doigt', 100, 100, 0, 'intention'], ['vue au doigt', 'doigt', 500, 100, 0, 'vue'],
    ['intention à la souris', 'souris', 100, 100, 0, 'intention'], ['vue au bouton droit', 'souris', 100, 100, 2, 'vue'], ['vue au stylet', 'stylet', 500, 100, 0, 'vue']]) {
    const lent = tracer(genre, x0, y0, bouton, 100);
    assert.deepEqual(tracer(genre, x0, y0, bouton, 16), lent, `${nom}, 16 ms`); assert.deepEqual(tracer(genre, x0, y0, bouton, 1), lent, `${nom}, 1 ms`);
    assert.equal(lent[0].type, `${geste}:debut`, nom);
    assert.equal(lent.at(-1).type, geste === 'intention' ? 'intention:fin' : 'vue:fin', `${nom} : rien après la levée`);
    if (geste === 'vue') {   // pas d'inertie : la vue a glissé du chemin du doigt, exactement
      assert.deepEqual(lent.filter(g => g.type === 'vue:bouge').reduce(([sx, sy], g) => [sx + g.dx, sy + g.dy], [0, 0]), [300, 150], nom);
    }
  }
  // deux appuis brefs rapprochés au même point : deux toucher, rien d'autre, comme deux appuis espacés de deux secondes
  const taper = (genre, ecart) => {
    const b = banc(), id = genre === 'souris' ? 1 : 2;
    let t = 0;
    for (let n = 0; n < 2; n++) {
      b.g.pointeur({ phase: 'bas', id, x: 500, y: 300, t, genre, bouton: 0 }); b.g.tic(t + 20);
      b.g.pointeur({ phase: 'haut', id, x: 500, y: 300, t: t + 40, genre, bouton: 0 }); t += 40 + ecart; b.g.tic(t);
    }
    for (const fin = t + 1000; t <= fin; t += 16) b.g.tic(t);
    return b.releve();
  };
  for (const genre of ['doigt', 'souris', 'stylet']) {
    assert.deepEqual(taper(genre, 30), Array(2).fill({ type: 'toucher', x: 500, y: 300, surCorps: false }), genre);
    assert.deepEqual(taper(genre, 2000), taper(genre, 30), genre);
  }
  // un pincement, vif ou lent, donne les mêmes gestes
  const pincer = pas => {
    const b = banc();
    let t = 0;
    b.doigt('bas', 1, 300, 300, t); b.g.tic(t); b.doigt('bas', 2, 400, 300, t += pas); b.g.tic(t);
    for (const x of [450, 520, 600]) { b.doigt('bouge', 2, x, 300 + x / 10, t += pas); b.g.tic(t); }
    b.doigt('haut', 2, 600, 360, t += pas); b.doigt('haut', 1, 300, 300, t += pas);
    for (const fin = t + 1000; t <= fin; t += 16) b.g.tic(t);
    return b.releve();
  };
  assert.deepEqual(pincer(1), pincer(100));
  // la molette n'accélère pas : cinq crans serrés valent cinq crans espacés
  const rouler = ecart => { const b = banc(); for (let k = 0; k < 5; k++) b.g.molette({ x: 300, y: 200, dy: -100, mode: 'pixel', t: k * ecart, ctrl: false }); return b.releve(); };
  assert.deepEqual(rouler(1), rouler(1000)); assert.equal(new Set(rouler(1).map(g => g.facteur)).size, 1);
  // une touche de déplacement tenue cinq secondes ne va pas plus vite qu'au premier instant
  const c = banc();
  c.g.touche({ phase: 'bas', code: 'ArrowRight', t: 0, repete: false }); const d0 = c.g.deplacement();
  for (let t = 30; t < 5000; t += 30) { c.g.touche({ phase: 'bas', code: 'ArrowRight', t, repete: true }); c.g.tic(t); }
  assert.deepEqual(c.g.deplacement(), d0);
});

// ---------------------------------------------------------------- essai aléatoire

// Une suite d'entrées tirée au hasard : quatre doigts, une souris (id 1) et un stylet (id 5) qui se posent, bougent, se lèvent
// et s'annulent dans n'importe quel ordre, la molette, les touches, les tics, des annulations, les actions directes, et de quoi
// dérouter la machine (phases, genres et boutons inconnus, coordonnées absentes, identifiants jamais posés, entrées vides).
function suite(alea) {
  const entrees = [], lieux = new Map(), un = liste => liste[alea.entier(liste.length)], chance = p => alea.suivant() < p;
  let t = alea.entier(5000);
  for (let n = 3 + alea.entier(70); n > 0; n--) {
    t += un([0, 4, 16, 16, 50, 120, 400]);
    const de = alea.suivant();
    if (de < 0.6) {
      const id = un([1, 1, 2, 2, 3, 3, 4, 5, 6]), p = alea.suivant();
      const phase = p < 0.24 ? 'bas' : p < 0.68 ? 'bouge' : p < 0.9 ? 'haut' : p < 0.98 ? 'annule' : 'zzz';
      const genre = chance(0.02) ? un([undefined, 'griffe']) : id === 1 ? 'souris' : id === 5 ? 'stylet' : 'doigt';
      const avant = lieux.get(id), pres = avant && chance(0.6);
      let x = pres ? avant.x + alea.entier(13) - 6 : alea.entier(800), y = pres ? avant.y + alea.entier(13) - 6 : alea.entier(700);
      lieux.set(id, { x, y });
      if (chance(0.02)) x = un([NaN, undefined, Infinity]);
      if (chance(0.02)) y = un([NaN, undefined, -Infinity]);
      const bouton = genre === 'doigt' ? 0 : un([0, 0, 0, 0, 1, 2, 3, -1, -1, -1, undefined]);
      entrees.push(['pointeur', { phase, id, x, y, t, genre, bouton }]);
    } else if (de < 0.72) entrees.push(['tic', un([t, t, t, t, t + 400, NaN, undefined])]);
    else if (de < 0.84) {
      const code = un(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowUp', 'Space', 'Space', 'Escape', 'Escape', 'Tab', 'Digit3', 'Equal', 'Minus', 'KeyZ', 'toString', undefined]);
      entrees.push(['touche', { phase: un(['bas', 'bas', 'bas', 'haut', 'haut', 'zzz']), code, t, repete: chance(0.2) }]);
    } else if (de < 0.9) {
      entrees.push(['molette', { x: un([alea.entier(800), NaN]), y: alea.entier(700), dy: un([-100, 100, -3, 3, 1, 0, 2000, -2000, 53.4, NaN, undefined]),
        mode: un(['pixel', 'pixel', 'ligne', 'page', 'zzz', undefined]), t, ctrl: chance(0.2) }]);
    } else if (de < 0.93) entrees.push(['annuler', t]);
    else if (de < 0.96) entrees.push(chance(0.5) ? ['zoomer', un([1.25, 0.8, 0, -2, NaN, Infinity, 1, 1e9, 1e-9]), un([100, undefined, NaN]), un([100, undefined])]
      : ['deplacer', un([5, 0, -7, NaN, Infinity]), un([3, 0, undefined])]);
    else entrees.push(un([['pointeur', {}], ['molette', {}], ['touche', {}], ['pointeur'], ['molette'], ['touche'], ['tic'], ['annuler'],
      ['pointeur', { phase: 'bas' }], ['pointeur', { phase: 'bouge', id: 2 }], ['pointeur', null], ['molette', null], ['touche', null], ['tic', null]]));
  }
  return entrees;
}

// Joue une suite d'entrées sur une machine neuve en vérifiant les règles à chaque pas ; rend les gestes émis.
const ROOT2 = Math.SQRT1_2, PAS = [-1, -ROOT2, 0, ROOT2, 1];
function jouer(entrees, bilan = { gestes: {}, etats: {} }) {
  const emis = [], temoin = creerTemoin(), poses = new Set();
  const g = creerGestes({ surCorps: (x, y) => x < 400 && y < 500, emettre: geste => { emis.push(geste); temoin.voir(geste); } });
  const verifier = () => {
    const etat = g.etat(), d = g.deplacement();
    temoin.accorder(etat); bilan.etats[etat] = (bilan.etats[etat] || 0) + 1;
    if (!poses.size) assert.equal(etat, 'repos', 'tous les pointeurs sont levés');
    assert.ok(PAS.includes(d.x) && PAS.includes(d.y) && [0, 1].includes(Math.round(Math.hypot(d.x, d.y) * 1e9) / 1e9), `deplacement : ${d.x}, ${d.y}`);
  };
  for (const [nom, ...args] of entrees) {
    g[nom](...args);
    if (nom === 'pointeur') { const { phase, id } = args[0] ?? {}; if (phase === 'bas') poses.add(id); else if (phase === 'haut' || phase === 'annule') poses.delete(id); }
    if (nom === 'annuler') { assert.equal(g.etat(), 'repos'); assert.deepEqual(g.deplacement(), { x: 0, y: 0 }); temoin.clos(); }
    verifier();
  }
  for (const id of [...poses]) { g.pointeur({ phase: 'haut', id, x: 1, y: 1, t: 1e9, genre: 'doigt', bouton: 0 }); poses.delete(id); verifier(); }
  assert.equal(temoin.ouvert, null, 'tout levé, plus aucun geste ouvert');
  g.annuler(1e9); verifier(); temoin.clos(); assert.deepEqual(g.deplacement(), { x: 0, y: 0 });
  for (const [type, n] of Object.entries(temoin.compte)) bilan.gestes[type] = (bilan.gestes[type] || 0) + n;
  return emis;
}

test('gestes : 10 000 suites d\'entrées au hasard — rien ne casse, tout debut a sa fin, un seul geste à la fois, repos une fois tout levé', () => {
  const alea = creerAlea(2026), bilan = { gestes: {}, etats: {} };
  let entrees = 0;
  for (let n = 0; n < 10000; n++) {
    const s = suite(alea); entrees += s.length;
    try { jouer(s, bilan); } catch (e) { e.message = `suite ${n} : ${e.message}\n${JSON.stringify(s)}`; throw e; }
  }
  assert.ok(entrees > 300000, `${entrees} entrées`);
  // l'essai a bien parcouru toute la machine : chaque geste émis, chaque état visité, et pas qu'une fois
  for (const type of ['toucher', 'intention:debut', 'intention:bouge', 'intention:fin', 'intention:annule', 'vue:debut', 'vue:bouge', 'vue:zoom', 'vue:fin',
    'lecture:debut', 'lecture:bouge', 'lecture:fin', 'survol', 'survol:repos', 'survol:fin', 'action']) assert.ok(bilan.gestes[type] > 200, `${type} : ${bilan.gestes[type]}`);
  for (const etat of Object.keys(OUVERT)) assert.ok(bilan.etats[etat] > 1000, `${etat} : ${bilan.etats[etat]}`);
});

test('gestes : les mêmes entrées donnent les mêmes gestes', () => {
  const tirer = graine => { const alea = creerAlea(graine), suites = []; for (let n = 0; n < 2000; n++) suites.push(suite(alea)); return suites; };
  const a = tirer(77), b = tirer(77), c = tirer(78);
  const gestes = suites => JSON.stringify(suites.map(s => jouer(s)));
  const ga = gestes(a);
  assert.equal(ga, gestes(b), 'deux machines, mêmes entrées');
  assert.equal(ga, gestes(a), 'les entrées rejouées');
  assert.notEqual(ga, gestes(c), 'd\'autres entrées, d\'autres gestes');
  assert.ok(ga.length > 100000);
});

test('gestes : après de petits pas sous le jeu, le premier pas de la vue part du point d\'appui', () => {
  const b = banc();
  b.doigt('bas', 1, 500, 100, 0); b.doigt('bouge', 1, 504, 103, 10); b.doigt('bouge', 1, 507, 105, 20);
  assert.deepEqual(b.releve(), [], 'sous le jeu de 10 px, rien');
  b.doigt('bouge', 1, 515, 110, 30);
  assert.deepEqual(b.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 15, dy: 10 }], 'la vue rattrape le doigt depuis l\'appui, pas depuis le dernier point');
  // même chose à la souris (jeu de 4 px)
  const s = banc();
  s.souris('bas', 500, 100, 0); s.souris('bouge', 502, 101, 10); s.souris('bouge', 503, 102, 20);
  assert.deepEqual(s.releve(), [], 'sous le jeu de 4 px, rien');
  s.souris('bouge', 510, 104, 30);
  assert.deepEqual(s.releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 10, dy: 4 }]);
});
