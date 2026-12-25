// PLASMODE v2 — la sonde de la barre d'ordres sur la vraie page (tâche S1-2c1 ; décision 161, critères 2 et 3, et S1-18 de
// docs/v2/s1/SPEC.md ; relevés : docs/v2/s1/lot-s1-2c1.md), dans Chromium sans tête (tools/conteneur.mjs).
//
// MODE=barre : une partie d'un lieu menée par le Scripté, du début à la fin ; tous les PAS secondes de jeu (30), la fenêtre passe par les
//   trois tailles (1400 × 966, 823 × 707, 369 × 905) et l'on relève la boîte de chaque case, les places du HUD qui se chevauchent, les
//   textes coupés et les boutons hors de la fenêtre (RELEVE de ui-u1-captures.mjs, fautesFenetre de fenetre-s1.mjs) ; au début et au
//   milieu, aussi la Route armée, un jalon posé (la ligne d'aide et [Annuler]) ; au début, la place à l'écran de chaque cellule du
//   disque, vue entière, puis la croix menée à la cellule la plus basse au plus fort zoom (la vue la suit au-dessus de la barre) ; à la fin,
//   une page neuve où trois Appels sont posés et un quatrième demandé : la question ouverte. Un panneau qui défile (une part cachée) se relève.
//   LIEU=detour MODE=barre SORTIE=/tmp/barre.json node tools/conteneur.mjs tools/sondes/ordres-s2c1.mjs --images finies --largeur 1400 \
//     --hauteur 966 --requete "mute&touch&banc&campagne=1&lieu=detour&graine=1&vitesse=0&temps=tics&dpr=0.4&automate=scripte"
// MODE=gestes : S1-18. Chaque ordre du lieu est donné par des entrées du navigateur (souris, doigt, clavier), à la taille TAILLE (rang de
//   TAILLES, 0 par défaut, ou écrite : 390x844), une page neuve par ordre ; on compte les gestes et on lit au journal la commande partie. Compte : un appui de
//   pointeur (toucher, glisser) ou de touche vaut 1 ; une flèche tenue vaut 1 ; Maj ne compte pas (elle se tient). Même requête.
// SEULES=motif : les scénarios dont le nom le contient. Aucune durée n'est mesurée : le rendu est logiciel.
// Hors du navigateur : LIEU, MODE ou SORTIE manquants, code 2 (usage).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TAILLES = Object.freeze([[1400, 966], [823, 707], [369, 905]]);
/** La taille que dit TAILLE : « 390x844 », ou un rang de TAILLES (0 sans elle). */
export function tailleDe(t) {
  const m = /^(\d+)x(\d+)$/.exec(t ?? ''), T = m ? [Number(m[1]), Number(m[2])] : TAILLES[Number(t || 0)];
  if (!T) throw new RangeError(`TAILLE illisible : ${t} (un rang de 0 à ${TAILLES.length - 1}, ou 390x844)`);
  return T;
}
export const MOYENS = Object.freeze(['souris', 'doigt', 'clavier']);
/**
 * S1-18 : au plus 3 gestes à la souris (et au clavier avec elle), 4 touchers. Le cahier ne donne à la Route qu'un seuil, 6 gestes pour quatre
 * jalons : celle de trois s'y mesure aussi (par la barre, elle prend ses jalons, plus [Route] et [Envoyer]). Au clavier seul : possible.
 */
export const SEUILS = Object.freeze({ souris: 3, doigt: 4, route: 6, case: 54 });
/** Les cibles des scénarios : quatre jalons de sol, un flocon ou une place où appeler, à l'écran et hors des panneaux au début du lieu. */
export const CIBLES = Object.freeze({
  detour: Object.freeze({ depart: [57, 20], appel: [80, 38], jalons: [[80, 38], [82, 60], [57, 72], [32, 60]] }),
  contact: Object.freeze({ depart: [22, 57], appel: [34, 40], jalons: [[34, 40], [40, 56], [36, 72], [24, 74]] }),
});

const dernier = (l, type) => l.filter(c => c.type === type).pop() ?? null;
const pres = (c, [x, y]) => c !== null && Math.hypot(c.x - x, c.y - y) <= 3;
/**
 * Les scénarios d'un lieu : `{ nom, moyen, route (sous le seuil d'une Route), avant(m) (les épingles posées d'avance, hors du compte), fait(m)
 * (les gestes), voulu(commandes, numeros) }` ; `numeros` : les épingles choisies par `parcourir`, dans l'ordre. m : la main
 * (mainNeuve) — `case(nom)` touche une case de la barre, `cible(c)` une cellule, `glisser(a, b)`, `touche(code)`, `maj(tenue)`, `croix(c)` mène
 * la croix à une cellule, flèches tenues.
 */
export function scenarios(lieu) {
  const C = CIBLES[lieu], l = [], J = C.jalons;
  const ajouter = (nom, voulu, gestes, o = {}) => { for (const moyen of MOYENS) if (gestes[moyen]) l.push({ nom, moyen, route: false, meneAvant: 0, ...o, fait: gestes[moyen], voulu }); };
  const route = n => cs => { const c = dernier(cs, 'appeler'); return c !== null && c.ordre === 'route' && (c.jalons?.length ?? 0) + (pres(c, J[n - 1]) && c.jalons?.length === n - 1 ? 1 : 0) === n; };
  const appele = cs => { const c = dernier(cs, 'appeler'); return pres(c, C.appel) && c.ordre === undefined; };
  ajouter('Appel, toucher la cible', appele, {
    souris: async m => { await m.cible(C.appel); }, doigt: async m => { await m.cible(C.appel); },
    clavier: async m => { await m.touche('KeyC'); await m.croix(C.appel); await m.touche('Enter'); },
  });
  ajouter('Appel, glisser depuis le corps', appele, { souris: async m => { await m.glisser(C.depart, C.appel); }, doigt: async m => { await m.glisser(C.depart, C.appel); } });
  ajouter('D\'abord, une cible neuve', cs => appele(cs) && dernier(cs, 'prioriser') !== null, {
    souris: async m => { await m.case('dabord'); await m.cible(C.appel); }, doigt: async m => { await m.case('dabord'); await m.cible(C.appel); },
    clavier: async m => { await m.touche('KeyF'); await m.touche('KeyC'); await m.croix(C.appel); await m.touche('Enter'); },
  });
  for (const n of [3, 4]) ajouter(`Route de ${n} jalons`, route(n), {
    souris: async m => { await m.case('route'); for (const j of J.slice(0, n)) await m.cible(j); await m.case('route'); },
    doigt: async m => { await m.case('route'); for (const j of J.slice(0, n)) await m.cible(j); await m.case('route'); },
    clavier: async m => { await m.touche('KeyJ'); await m.touche('KeyC'); for (const j of J.slice(0, n)) { await m.croix(j); if (j !== J[n - 1]) await m.touche('Enter', { maj: true }); } await m.touche('Enter', { maj: true }); await m.touche('Enter'); },
  }, { route: true });
  for (const n of [3, 4]) ajouter(`Route de ${n} jalons, Maj tenue`, route(n), { souris: async m => { await m.maj(true); for (const j of J.slice(0, n)) await m.cible(j); await m.maj(false); } }, { route: true });
  // trois épingles posées d'avance (le Scripté en a posé à l'ouverture du lieu, les jalons complètent) : D'abord sur la 2, Lever la 1, Tab de 1 à 3
  const posees = { avant: async m => { for (const j of J) { if ((await m.epingles()).length >= 3) break; await m.cible(j); await m.avancer(0.4); } } };
  ajouter('D\'abord, une épingle posée', cs => dernier(cs, 'prioriser')?.epingle === 2, {
    souris: async m => { await m.case('dabord'); await m.epingle(2); }, doigt: async m => { await m.case('dabord'); await m.epingle(2); },
    clavier: async m => { await m.touche('Tab'); await m.touche('Tab'); await m.touche('KeyF'); },
  }, posees);
  const lever = async m => { await m.epingle(1); await m.bouton('.hud button[data-nom="lever"], .hud button[data-role="lever"]', '[Lever]'); };
  ajouter('Lever, une épingle posée', cs => dernier(cs, 'rappeler')?.epingle === 1, {
    souris: lever, doigt: lever, clavier: async m => { await m.touche('Tab'); await m.touche('Delete'); },
  }, posees);
  ajouter('Tab, les épingles par numéro', (cs, n) => n.length === 3 && n.every((x, k) => x === k + 1), { clavier: async m => { for (let k = 0; k < 3; k++) await m.parcourir(); } }, posees);
  if (lieu === 'contact') {
    ajouter('Tenir, une place du corps', cs => { const c = dernier(cs, 'appeler'); return c !== null && c.ordre === 'tenir'; }, {
      souris: async m => { await m.case('tenir'); await m.cible(C.depart); }, doigt: async m => { await m.case('tenir'); await m.cible(C.depart); },
      clavier: async m => { await m.touche('KeyT'); await m.touche('KeyC'); await m.touche('Enter'); },
    });
    const coupe = cs => dernier(cs, 'couper') !== null;
    ajouter('Lame, un trait dans son corps', coupe, {
      souris: async m => { await m.case('lame'); await m.trait(); }, doigt: async m => { await m.case('lame'); await m.trait(); },
      clavier: async m => { await m.touche('KeyL'); await m.touche('KeyC'); await m.traitCroix(); },
    }, { meneAvant: 60 });
  }
  // (S1-2c3, décisions 158 d, e et 161 d) Relier : deux bras que le corps mené par le Scripté offre alors (bras()) ; par la barre, ou d'un seul glisser
  const relie = cs => dernier(cs, 'appeler')?.ordre === 'relier', mene = { meneAvant: lieu === 'detour' ? 230 : 150, prendJeton: true };
  ajouter('Relier, deux bras', relie, {
    souris: async m => { const [a, b] = await m.bras(); await m.case('relier'); await m.cible(a); await m.cible(b); }, doigt: async m => { const [a, b] = await m.bras(); await m.case('relier'); await m.cible(a); await m.cible(b); },
    clavier: async m => { const [a, b] = await m.bras(); await m.touche('KeyR'); await m.touche('KeyC'); await m.croix(a); await m.touche('Enter'); await m.croix(b); await m.touche('Enter'); },
  }, mene);
  ajouter('Relier, glisser d\'un bras à l\'autre', relie, { souris: async m => { await m.glisser(...await m.bras()); }, doigt: async m => { await m.glisser(...await m.bras()); } }, mene);
  if (lieu === 'contact') ajouter('Cœur, une cellule du corps', cs => dernier(cs, 'deplacerCoeur') !== null, {
    souris: async m => { const c = await m.corps(); await m.case('coeur'); await m.cible(c); }, doigt: async m => { const c = await m.corps(); await m.case('coeur'); await m.cible(c); },
    clavier: async m => { const c = await m.corps(); await m.touche('KeyC'); await m.touche('Enter'); await m.touche('Enter'); await m.croix(c); await m.touche('Enter'); },
  }, { meneAvant: mene.meneAvant });
  return l;
}

/**
 * L'épingle à lever avant de compter, ou null : depuis la décision 162, le Scripté de Premier contact donne ses trois Appels dès l'ouverture, et
 * un ordre neuf ouvrirait « Remplacer quelle épingle ? ». La dernière posée ; aucune si un jeton est libre, si le scénario veut ses épingles
 * (`avant`) ou si la partie se mène d'abord (`meneAvant`), sauf pour un ordre qui prend un Appel (`prendJeton` : Relier).
 */
export const aLever = (s, epingles, libres) => (s.avant || (s.meneAvant > 0 && !s.prendJeton) || libres > 0 || epingles.length === 0 ? null : Math.max(...epingles.map(e => e.numero)));

/** Le verdict de S1-18 : `{ depassent, manques, clavier }` — les ordres au-dessus de leur seuil, ceux qui ne sont pas partis, et si le clavier seul les donne tous. */
export function verdictGestes(releves) {
  const seuil = r => (r.route ? SEUILS.route : SEUILS[r.moyen] ?? Infinity);
  return {
    depassent: releves.filter(r => r.moyen !== 'clavier' && r.gestes > seuil(r)).map(r => `${r.nom} (${r.moyen}) : ${r.gestes}`),
    manques: releves.filter(r => !r.parti).map(r => `${r.nom} (${r.moyen})`),
    clavier: releves.filter(r => r.moyen === 'clavier').every(r => r.parti),
  };
}

/**
 * Le verdict de la barre : par taille, `{ taille, instants, cases, plusPetite: { nom, cote }, bougent: [nom], coupes, defilent, chevauchements, hors,
 * sousLaBarre, basse }` ; `bougent` : une case dont la boîte n'est pas partout la même ; `sousLaBarre` : les cellules du disque qui, vue entière,
 * ne sont pas au-dessus de la barre ; `basse` : la croix à la cellule la plus basse au plus fort zoom est-elle au-dessus ?
 */
export function verdictBarre(releves) {
  const tailles = [...new Set(releves.map(r => r.taille))];
  return tailles.map(taille => {
    const l = releves.filter(r => r.taille === taille), boites = new Map(), bougent = new Set();
    let plusPetite = { nom: null, cote: Infinity };
    for (const r of l) for (const c of r.cases) {
      const b = `${c.x},${c.y},${c.l},${c.h}`, cote = Math.min(c.l, c.h);
      if (boites.has(c.nom) && boites.get(c.nom) !== b) bougent.add(c.nom);
      boites.set(c.nom, boites.get(c.nom) ?? b);
      if (cote < plusPetite.cote) plusPetite = { nom: c.nom, cote };
    }
    for (const r of l) for (const nom of boites.keys()) if (!r.cases.some(c => c.nom === nom) && !r.carte) bougent.add(nom);
    const plat = n => l.flatMap(r => (r[n] ?? []).map(x => ({ instant: r.instant, tic: r.tic, quoi: x }))), D = l.find(r => r.disque)?.disque ?? null;
    return { taille, instants: l.length, cases: Object.fromEntries(boites), plusPetite, bougent: [...bougent], coupes: plat('coupes'), defilent: plat('defilent'), chevauchements: plat('chevauchements'), hors: plat('hors'), sousLaBarre: D ? D.dessous : null, basse: D ? D.basse : null };
  });
}

const TOUCHES = { KeyC: ['c', 67], KeyF: ['f', 70], KeyT: ['t', 84], KeyJ: ['j', 74], KeyL: ['l', 76], KeyR: ['r', 82], Enter: ['Enter', 13], Tab: ['Tab', 9], Delete: ['Delete', 46], Escape: ['Escape', 27], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40] };

/** La main : elle donne des entrées au navigateur par l'api de conteneur.mjs, et compte ses gestes (`m.n`, `m.suite`). */
export function mainNeuve(a, moyen, { lire, image }) {
  const m = { n: 0, suite: [], numeros: [] }, compter = quoi => { m.n++; m.suite.push(quoi); };
  let majTenue = false;
  const ecran = ([x, y]) => lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`);
  const surToile = async (p, quoi) => { const e = await lire(`(() => { const e = document.elementFromPoint(${p.x}, ${p.y}); return e ? { toile: e.tagName === 'CANVAS', nom: e.closest('[data-role]')?.dataset.role ?? e.tagName } : null; })()`); if (e === null || !e.toile) throw new Error(`${quoi} est sous ${e ? e.nom : 'rien'} (${Math.round(p.x)}, ${Math.round(p.y)})`); };
  const points = p => [{ x: p.x, y: p.y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  // les entrées d'un appui partent ensemble : attendues une à une sous un rendu lent, 0,35 s passerait et le toucher deviendrait une lecture
  const appui = async (p, q = null) => {
    if (moyen === 'doigt') {
      const s = (type, l) => a.send('Input.dispatchTouchEvent', { type, touchPoints: l }), suite = [s('touchStart', points(p))];
      if (q) for (let i = 1; i <= 10; i++) suite.push(s('touchMove', points({ x: p.x + (q.x - p.x) * i / 10, y: p.y + (q.y - p.y) * i / 10 })));
      suite.push(s('touchEnd', [])); await Promise.all(suite);
    } else {
      const modifiers = majTenue ? 8 : 0, s = (type, x, y, buttons) => a.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1, modifiers });
      await s('mouseMoved', p.x, p.y, 0); const suite = [s('mousePressed', p.x, p.y, 1)];
      if (q) for (let i = 1; i <= 10; i++) suite.push(s('mouseMoved', p.x + (q.x - p.x) * i / 10, p.y + (q.y - p.y) * i / 10, 1));
      suite.push(s('mouseReleased', (q ?? p).x, (q ?? p).y, 0)); await Promise.all(suite);
    }
    await image();
  };
  const cle = (type, code, repete = false) => { const [key, vk] = TOUCHES[code]; return a.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, modifiers: majTenue ? 8 : 0, autoRepeat: repete }); };
  m.cible = async c => { const p = await ecran(c); await surToile(p, `la cellule ${c}`); compter(`cible ${c}`); await appui(p); };
  m.glisser = async (c, d) => { const p = await ecran(c), q = await ecran(d); await surToile(p, `la cellule ${c}`); await surToile(q, `la cellule ${d}`); compter(`glisser ${c} > ${d}`); await appui(p, q); };
  m.bouton = async (sel, quoi) => { const p = await lire(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); if (p === null) throw new Error(`absent : ${quoi}`); compter(quoi); await appui(p); };
  m.case = nom => m.bouton(`.hud [data-ordre="${nom}"]`, `[${nom}]`);
  m.maj = async tenue => { if (tenue) { majTenue = true; await a.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, modifiers: 8 }); } else { majTenue = false; await a.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, modifiers: 0 }); } await image(); };
  m.touche = async (code, { maj = false } = {}) => { if (maj) await m.maj(true); compter(maj ? `Maj + ${code}` : code); await cle('keyDown', code); await cle('keyUp', code); if (maj) await m.maj(false); await image(); };
  m.avancer = async s => { await a.eval(`window.__v2.avancer(${s})`); await image(); };
  m.epingles = () => lire('window.__v2.epingles().map(e => ({ numero: e.numero, x: e.x, y: e.y }))');
  m.epingle = async n => { const e = (await m.epingles()).find(e => e.numero === n); if (e === undefined) throw new Error(`l'épingle ${n} n'est pas posée`); await m.cible([e.x, e.y]); };
  m.parcourir = async () => { await m.touche('Tab'); m.numeros.push(await lire('window.__v2.controle().epingle')); };
  // une flèche tenue : un appui, des répétitions
  const tenir = async (code, fois) => { if (fois <= 0) return; compter(`${code} tenue`); for (let k = 0; k < fois; k++) await cle('keyDown', code, k > 0); await cle('keyUp', code); await image(); };
  m.croix = async ([x, y]) => {
    const c = await lire('window.__v2.controle().croix'); if (c === null) throw new Error('la croix n\'est pas posée');
    await tenir(x > c.x ? 'ArrowRight' : 'ArrowLeft', Math.abs(x - c.x)); await tenir(y > c.y ? 'ArrowDown' : 'ArrowUp', Math.abs(y - c.y));
  };
  // un trait en travers de la branche la plus proche du cœur : la cellule du corps à 5 à 9 cellules de lui qui a le moins de voisines à elle
  const travers = () => lire(`(() => { const v = window.__v2.vue(), P = v.proprio, W = v.W, c = window.__v2.observer().coeur; let m = null;
    for (let i = 0; i < v.N; i++) { if (P[i] !== 1) continue; const x = i % W, y = (i - x) / W, d = Math.hypot(x - c.x, y - c.y); if (d < 5 || d > 12) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) { let n = 0; for (let k = -4; k <= 4; k++) if (P[(y + k * dy) * W + x + k * dx] === 1) n++; const bouts = [-5, 5].map(k => P[(y + k * dy) * W + x + k * dx]); if (bouts.some(b => b !== 0)) continue; if (m === null || n < m.n) m = { n, a: [x - 5 * dx, y - 5 * dy], b: [x + 5 * dx, y + 5 * dy] }; } }
    return m; })()`);
  // (S1-2c3) deux bras que la règle accepte de relier, les plus proches dont les deux bouts sont sur la carte, hors des panneaux ; et une cellule du corps que le
  // cœur atteint, à 8 cellules de lui au mieux
  const vues = `const v = window.__v2.vue(), W = v.W, c = window.__v2.observer().coeur, libre = i => { const x = i % W, y = (i - x) / W, p = window.__v2.versEcran(x + 0.5, y + 0.5), e = document.elementFromPoint(p.x, p.y); return e !== null && e.tagName === 'CANVAS'; }, L = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === 1 && libre(i)) L.push([i % W, (i - i % W) / W]);`;
  m.bras = async () => {
    const r = JSON.parse(await a.eval(`(async () => { const { apercuRelier } = await import('/src/interface/relier.js'); ${vues} const P = []; for (let j = 0; j < L.length; j += 2) for (let k = j + 2; k < L.length; k += 2) { const d = Math.hypot(L[j][0] - L[k][0], L[j][1] - L[k][1]); if (d >= 6 && d <= 18) P.push([d, j, k]); }
      P.sort((x, y) => x[0] - y[0]); const t0 = Date.now(); for (const [, j, k] of P) { const q = apercuRelier(v, L[j], L[k]); if (q.refus === null && q.cellules >= 4) return JSON.stringify([L[j], L[k]]); if (Date.now() - t0 > 60000) break; } return 'null'; })()`));
    if (r === null) throw new Error('aucun couple de bras à relier'); return r;
  };
  m.corps = async () => { const r = await lire(`(() => { ${vues} const M = L.filter(([x, y]) => Math.hypot(x - c.x, y - c.y) >= 5).sort((p, q) => Math.abs(Math.hypot(p[0] - c.x, p[1] - c.y) - 8) - Math.abs(Math.hypot(q[0] - c.x, q[1] - c.y) - 8)); return M[0] ?? null; })()`); if (r === null) throw new Error('aucune cellule du corps où aller'); return r; };
  m.trait = async () => { const t = await travers(); if (t === null) throw new Error('aucune branche à trancher'); await m.glisser(t.a, t.b); };
  m.traitCroix = async () => { const t = await travers(); if (t === null) throw new Error('aucune branche à trancher'); await m.croix(t.a); await m.touche('Enter'); await m.croix(t.b); await m.touche('Enter'); };
  return m;
}

const CASES_VUES = `[...document.querySelectorAll('.hud [data-ordre]')].filter(e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; } return e.getClientRects().length > 0; })
  .map(e => { const r = e.getBoundingClientRect(); return { nom: e.dataset.ordre, x: r.x, y: r.y, l: r.width, h: r.height }; })`;

// un panneau du HUD dont le contenu dépasse la place : il défile, une part de lui est cachée
const DEFILENT = `[...document.querySelectorAll('.hud, .hud *')].filter(e => { const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 1 && s.visibility !== 'hidden'; }).map(e => e.dataset.role ?? e.className)`;

export default async function sonde(a) {
  const env = process.env, { LIEU, MODE, SORTIE } = env;
  if (!CIBLES[LIEU] || !['barre', 'gestes'].includes(MODE) || !SORTIE) throw new Error('usage : LIEU=detour|contact MODE=barre|gestes SORTIE=fichier.json');
  const { seanceBanc } = await import('../banc/seance-banc.mjs'), { LIEUX_ACTE_I } = await import('../../src/jeu/campagne.js');
  const lireLieu = nom => JSON.parse(readFileSync(path.join(RACINE, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)])), T0 = Date.now();
  const attendre = ms => new Promise(r => setTimeout(r, ms)), lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const image = () => a.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'), dire = m => console.error(`[${LIEU} ${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`);
  const taille = async ([l, h]) => { await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false }); await attendre(200); await image(); await image(); };
  const requete = await lire('location.search'), erreurs = [];
  // une page neuve au début du lieu ; la page d'avant rend ses erreurs de console
  async function ouvrir() {
    await a.eval(seanceBanc({ requete, lieux, lieu: LIEU }).script).catch(() => {});
    for (let k = 0; k < 120; k++) { await attendre(500); if (await lire('!!(window.__v2 && window.__v2.vue && window.__v2.vue() && document.querySelector("[data-role=titre-j2] button[data-nom=commencer]")?.getClientRects().length)').catch(() => false)) break; }
    await a.eval(`(() => { window.__erreurs = []; const n = s => window.__erreurs.push(String(s)); addEventListener('error', e => n(e.message)); addEventListener('unhandledrejection', e => n('rejet ' + e.reason)); for (const g of ['error', 'warn']) { const f = console[g]; console[g] = (...x) => { n(g + ' ' + x.map(String).join(' ')); f(...x); }; } })()`);
    await a.eval(`document.querySelector('[data-role=titre-j2] button[data-nom=commencer]').click()`); await image();
    for (let k = 0; k < 40 && await lire(`document.querySelector('[data-role=titre-j2]')?.getClientRects().length > 0`); k++) await attendre(100);
    await image();
  }
  const relireErreurs = async quoi => { for (const e of await lire('[...(window.__erreurs ?? []), ...(window.__errs ?? [])]')) erreurs.push(`${quoi} : ${e}`); };

  if (MODE === 'gestes') {
    const releves = [], T = tailleDe(env.TAILLE);
    await taille(T);
    // les bulles de première rencontre du début passent d'abord (elles ne reviennent pas) : posées sur la carte, elles prennent le toucher
    await ouvrir(); await a.eval('window.__v2.automate(false)'); for (let k = 0; k < 8; k++) { await a.eval('window.__v2.avancer(5)'); await image(); }
    await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    for (const s of scenarios(LIEU)) {
      if (env.SEULES && !`${s.nom} ${s.moyen}`.includes(env.SEULES)) continue;
      const r = { lieu: LIEU, taille: `${T[0]} × ${T[1]}`, nom: s.nom, moyen: s.moyen, route: s.route, gestes: null, suite: [], parti: false };
      releves.push(r);
      try {
        await ouvrir();
        await a.eval('window.__v2.automate(true)'); for (let k = 0; k < s.meneAvant; k += 5) await a.eval('window.__v2.avancer(5)');
        await a.eval('window.__v2.automate(false)'); await a.eval('window.__v2.avancer(0.2)'); await image();
        if (s.avant) await s.avant(mainNeuve(a, 'souris', { lire, image }));
        const M = mainNeuve(a, 'souris', { lire, image }), leve = aLever(s, await M.epingles(), await lire('window.__v2.vue().jetons[0]'));
        if (leve !== null) { r.leve = leve; await M.epingle(leve); await M.bouton('.hud button[data-nom="lever"], .hud button[data-role="lever"]', '[Lever]'); await M.avancer(7); }   // hors du compte ; le jeton revient au bout de 60 tics
        const avant = await lire('window.__v2.journal().length'), m = mainNeuve(a, s.moyen, { lire, image });
        await s.fait(m);
        // un acte à aperçu attend [Confirmer] : il compte
        if (await lire('window.__v2.controle().fantome !== null')) { r.apercu = true; await attendre(600); if (s.moyen === 'clavier') await m.touche('Enter'); else await m.bouton('.hud button[data-nom="confirmer"]', '[Confirmer]'); }
        r.gestes = m.n; r.suite = m.suite; if (m.numeros.length) r.numeros = m.numeros;
        await a.eval('window.__v2.avancer(0.4)'); await image();
        r.commandes = (await lire('window.__v2.journal()')).slice(avant).map(e => e.commande); r.parti = s.voulu(r.commandes, m.numeros) === true;
        r.message = await lire('window.__v2.controle().message ?? null');
        await relireErreurs(`${s.nom} (${s.moyen})`);
      } catch (e) { r.manque = String(e.message ?? e).slice(0, 300); }
      dire(`${r.parti ? 'oui' : 'NON'} ${s.nom} (${s.moyen}) : ${r.gestes} gestes${r.manque ? ' ; ' + r.manque : ''}`);
    }
    const v = verdictGestes(releves);
    writeFileSync(SORTIE, JSON.stringify({ lieu: LIEU, verdict: v, erreurs, releves }, null, 1));
    return { verdict: v, erreurs };
  }

  // ---------------------------------------------------------------- MODE=barre
  const { RELEVE, chevauchements } = await import('../banc/ui-u1-captures.mjs'), { fautesFenetre } = await import('../banc/fenetre-s1.mjs'), releves = [], PAS = Number(env.PAS) || 30;
  const etat = () => lire('({ tic: window.__v2.info().tic, enJeu: window.__v2.campagne()?.enJeu === true, feuille: window.__v2.controle().feuille?.genre ?? null, pause: window.__v2.controle().pause === true, arme: window.__v2.controle().arme ?? null })');
  // la place de chaque cellule du disque (ni mur du dehors, ni hors du lieu), vue entière
  const DISQUE = `(() => { const v = window.__v2.vue(), P = v.proprio, W = v.W, c = [...document.querySelectorAll('.hud [data-ordre]')].filter(e => e.getClientRects().length), haut = Math.min(...c.map(e => e.getBoundingClientRect().y)); let n = 0, dessous = 0, bas = null;
    const R = Math.min(W, v.H) / 2; for (let i = 0; i < v.N; i++) { const x = i % W, y = (i - x) / W; if (P[i] === 254 || P[i] === 255 || Math.hypot(x + 0.5 - W / 2, y + 0.5 - v.H / 2) > R) continue; n++; const p = window.__v2.versEcran(x + 0.5, y + 0.5); if (p.y >= haut || p.y < 0 || p.x < 0 || p.x > innerWidth) dessous++; if (bas === null || y > bas[1]) bas = [x, y]; }
    return { cellules: n, dessous, haut, bas }; })()`;
  async function relever(instant, disque = false) {
    for (const T of TAILLES) {
      await taille(T);
      const r = await lire(RELEVE), e = await etat(), boutons = await lire(`[...document.querySelectorAll('button')].filter(b => { for (let x = b; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; } return b.getClientRects().length > 0; }).map(b => { const q = b.getBoundingClientRect(); return { nom: b.dataset.nom || b.dataset.role || b.innerText.trim().slice(0, 30), x: q.x, y: q.y, l: q.width, h: q.height }; })`);
      const f = fautesFenetre({ boutons, places: r.places, largeur: T[0], hauteur: T[1] }), o = { lieu: LIEU, instant, taille: `${T[0]} × ${T[1]}`, tic: e.tic, feuille: e.feuille, arme: e.arme, carte: r.places.some(p => p.plein), cases: await lire(CASES_VUES), coupes: r.coupes, defilent: await lire(DEFILENT), chevauchements: chevauchements(r.places), hors: f.hors.map(b => b.nom) };
      if (disque) {
        const D = await lire(DISQUE); o.disque = D;
        // au plus fort zoom, la croix à la cellule la plus basse : la vue la suit au-dessus de la barre
        const m = mainNeuve(a, 'clavier', { lire, image }), [lx, ly] = [T[0] / 2, T[1] * 0.45];
        for (let k = 0; k < 5; k++) await a.wheel(lx, ly, -100);
        await image(); await m.touche('KeyC'); await m.croix(D.bas); for (let k = 0; k < 12; k++) await image();
        const p = await lire(`window.__v2.versEcran(${D.bas[0]} + 0.5, ${D.bas[1]} + 0.5)`), z = await lire('window.__v2.camera().echelle');
        D.basse = { cellule: D.bas, x: p.x, y: p.y, haut: D.haut, echelle: z, dessus: p.y < D.haut && p.y > 0 && p.x > 0 && p.x < T[0] };
        await m.touche('Escape'); for (let k = 0; k < 5; k++) await a.wheel(lx, ly, 100); for (let k = 0; k < 12; k++) await image();
      }
      releves.push(o);
    }
  }
  const armer = async instant => {
    const c = CIBLES[LIEU].jalons[0]; await taille(TAILLES[0]);
    await a.eval(`document.querySelector('.hud [data-ordre="route"]')?.click()`); await image();
    const p = await lire(`(() => { const p = window.__v2.versEcran(${c[0]} + 0.5, ${c[1]} + 0.5); return { x: p.x, y: p.y }; })()`); await a.click(p.x, p.y); await image();
    await relever(instant); await taille(TAILLES[0]); await a.eval(`document.querySelector('[data-role=annuler-ordre]')?.click()`); await image();
  };
  await taille(TAILLES[0]); await ouvrir(); await a.eval('window.__v2.avancer(0.1)'); await image();
  await relever('début', true); await armer('début, la Route armée'); dire('début');
  const fin = lieux[LIEU].fin, milieu = 1500; let arme = false;
  for (let k = 0; k < 400; k++) {
    for (let s = 0; s < PAS; s += 5) {
      await a.eval('window.__v2.avancer(5)');
      if (await lire('window.__v2.controle().pause && window.__v2.controle().feuille !== null')) { await a.key('keyDown', 'Escape', 'Escape', 27); await a.key('keyUp', 'Escape', 'Escape', 27); await image(); }
    }
    const e = await etat(); if (!e.enJeu) break;
    await relever(`tic ${e.tic}`); dire(`tic ${e.tic}`);
    if (!arme && e.tic >= milieu) { arme = true; await armer(`tic ${e.tic}, la Route armée`); }
    if (e.tic > fin) break;
  }
  await relireErreurs('la partie');
  // la question « Remplacer quelle épingle ? » : trois Appels posés, un quatrième demandé ; une bulle posée sur une cible en prend le toucher : la suivante
  await taille(TAILLES[0]); await ouvrir(); await a.eval('window.__v2.automate(false)'); await a.eval('window.__v2.avancer(0.1)'); await image();
  for (const [x, y] of [0, 6, 12].flatMap(d => CIBLES[LIEU].jalons.map(([a, b]) => [a + d, b + d]))) { if (await lire('window.__v2.controle().question !== null')) break; const p = await lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`); await a.click(p.x, p.y); await image(); if (await lire('window.__v2.controle().question === null')) { await a.eval('window.__v2.avancer(0.2)'); await image(); } }
  if (await lire('window.__v2.controle().question !== null')) await relever('la question ouverte'); else erreurs.push('la question ne s\'est pas ouverte');
  await relireErreurs('la question');
  const v = verdictBarre(releves);
  writeFileSync(SORTIE, JSON.stringify({ lieu: LIEU, verdict: v, erreurs, releves }, null, 1));
  return { verdict: v, erreurs };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { console.error('usage : LIEU=detour|contact MODE=barre|gestes SORTIE=fichier.json node tools/conteneur.mjs tools/sondes/ordres-s2c1.mjs --images finies --largeur 1400 --hauteur 966 --requete "mute&touch&banc&campagne=1&lieu=…&graine=1&vitesse=0&temps=tics&dpr=0.4&automate=scripte"'); process.exit(2); }
