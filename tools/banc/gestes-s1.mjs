// PLASMODE v2 — le banc des gestes du sprint S1 (lot S1-1d ; docs/v2/s1/SPEC.md, critères S1-01, S1-02, S1-04 et S1-05) :
// la vraie page, dans Chromium sans tête (tools/conteneur.mjs), jouée à la souris et au clavier. Pour chaque geste de la
// liste, l'écran est relevé avant, pendant (bouton tenu) et à l'image qui suit, puis tic par tic jusqu'à son effet voulu
// (100 tics, 10 s, au plus). Le retour est le premier changement de ce qui se voit : un texte du HUD, une épingle, la vue, un
// dessin de la toile (ruban, trait, croix, onde, glyphe, étiquette) ; l'état interne du contrôle ne compte pas. À chaque
// relevé, tout bouton visible doit avoir sa boîte dans la fenêtre (S1-05).
//   nice -n 19 node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3
//     [--largeur 1400] [--hauteur 966] [--sortie releve.json] [--captures dossier] [--gestes motif]
// La partie est menée jusqu'à l'instant voulu par le Scripté du lieu (__v2.automate), coupé pendant les gestes. Rend 0 si
// S1-01 et S1-02 tiennent, 1 sinon. Aucune durée n'est une mesure : le rendu est logiciel, le temps est compté en tics.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(import.meta.url), RACINE = path.resolve(path.dirname(ICI), '..', '..');
export const LIEUX_GESTES = Object.freeze(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']);
/** S1-01 : au moins 40 gestes, tous avec un retour à l'image qui suit ; S1-02 : au plus 5 % sans effet voulu à 10 s, et aucun
 * parmi les cinq de ressenti.md (la Morsure, la Coupe, la Poussée, le cran, la colonie). */
export const SEUILS = Object.freeze({ gestes: 40, sansRetour: 0, sansEffet: 0.05, effetTics: 100 });
export const CINQ = Object.freeze(['morsure', 'coupe', 'poussee', 'cran', 'colonie']);

/** Le verdict des critères sur les gestes relevés (`[{ nom, retour, effet, famille, manque }]`, retour et effet en tics ou null). */
export function verdict(gestes) {
  const joues = gestes.filter(g => !g.manque), sansRetour = joues.filter(g => g.retour !== 0), sansEffet = joues.filter(g => g.effet === null);
  const cinq = CINQ.map(f => ({ famille: f, n: joues.filter(g => g.famille === f).length, sans: sansEffet.filter(g => g.famille === f).length }));
  return {
    joues: joues.length, manques: gestes.filter(g => g.manque).map(g => g.nom), sansRetour: sansRetour.map(g => g.nom), sansEffet: sansEffet.map(g => g.nom), cinq,
    s101: joues.length >= SEUILS.gestes && sansRetour.length === SEUILS.sansRetour,
    s102: joues.length >= SEUILS.gestes && sansEffet.length <= SEUILS.sansEffet * joues.length && cinq.every(c => c.n > 0 && c.sans === 0),
  };
}

// ---------------------------------------------------------------- dans la page

// ce que l'écran montre : les textes visibles, les épingles et les jetons, la vue, les dessins de la toile, les boutons
const RELEVE = `(() => {
  const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const hud = document.querySelector('.hud'), V = window.__v2, d = V.dessins(), c = V.camera(), e = V.controle();
  const boutons = [...document.querySelectorAll('.hud button')].filter(vis).map(b => { const r = b.getBoundingClientRect(); return { nom: b.dataset.nom || b.dataset.role || b.innerText.trim().slice(0, 30), texte: b.innerText.trim().replace(/\\s+/g, ' '), x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), h: Math.round(r.height), hors: r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 }; });
  const texteDe = r => { const x = hud.querySelector('[data-role="' + r + '"]'); return x && vis(x) ? x.innerText.trim() : ''; };
  return {
    tic: V.info().tic, texte: hud.innerText.replace(/[ \\t]+/g, ' ').trim(), epingles: V.epingles().map(p => [p.numero, p.x, p.y]),
    vue: [c.cx, c.cy, c.echelle].map(x => Math.round(100 * x)),
    dessins: d ? { ruban: d.ruban ? d.ruban.texte + ' ' + d.ruban.valide : null, traits: d.traits.map(t => t.etat + (t.dabord ? ' dabord' : '')), croix: d.croix.length, ondes: d.ondes.length, glyphes: d.glyphes.length, attendus: d.attendus.map(q => q.genre), etiquettes: d.etiquettes.map(q => q.texte), toile: d.rectangles.map(q => q.priorite + ' ' + q.texte) } : null,
    etat: { feuille: e.feuille, fantome: e.fantome, question: !!e.question, lame: !!e.lame, message: e.message, refus: e.refus, lentille: e.lentille, vitesse: e.vitesse, lent: e.lent, reglages: e.reglages, epingle: e.epingle, loupe: !!e.loupe },
    boutons, presses: [...document.querySelectorAll('.hud button[aria-pressed="true"]')].filter(vis).map(b => b.innerText.trim().replace(/\\s+/g, ' ')), bulle: texteDe('bulle'), carnet: texteDe('carnet'),
  };
})()`;
// le contact avec une rivale vue ; une cellule d'elle qui touche la tienne : la plus proche du milieu du front
const CONTACT = `(() => { const v = window.__v2.vue(), P = v.proprio, l = [];
  for (let i = 0; i < v.N; i++) if (P[i] >= 2 && P[i] < 250) { const x = i % v.W; if ((x > 0 && P[i - 1] === 1) || (x < v.W - 1 && P[i + 1] === 1) || P[i - v.W] === 1 || P[i + v.W] === 1) l.push([x, (i - x) / v.W]); }
  if (!l.length) return null;
  const mx = l.reduce((a, c) => a + c[0], 0) / l.length, my = l.reduce((a, c) => a + c[1], 0) / l.length;
  l.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
  return { x: l[0][0], y: l[0][1], n: l.length }; })()`;

// une cellule d'Azur vue, à 3 cellules au moins de toute épingle (une épingle passe avant elle sous le doigt)
const CELLULE_AZUR = `(() => { const v = window.__v2.vue(), P = v.proprio, E = window.__v2.epingles(); for (let i = 0; i < v.N; i++) if (P[i] === 2) { const x = i % v.W, y = (i - x) / v.W; if (E.every(e => Math.hypot(e.x - x, e.y - y) > 3)) return { x, y }; } return null; })()`;

/** Le banc d'un lieu (tools/conteneur.mjs) : `env.LIEU`, `env.GRAINE`, `env.SORTIE` (le relevé), `env.CAPTURES` (un dossier). */
export default async function banc(a) {
  const env = process.env, LIEU = env.LIEU, CAPTURES = env.CAPTURES || null, MOTIF = env.GESTES ? new RegExp(env.GESTES) : null;
  const { seanceBanc } = await import('./seance-banc.mjs'), { LIEUX_ACTE_I } = await import('../../src/jeu/campagne.js');
  const lireLieu = nom => JSON.parse(readFileSync(path.join(RACINE, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)])), L = lieux[LIEU], D = L.depart, G = L.gisements;
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  // deux images : la première peut avoir commencé avant le geste
  const image = () => a.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  const relever = async () => { await image(); return lire(RELEVE); };
  const avancer = s => a.eval(`window.__v2.avancer(${s})`);
  const automate = on => a.eval(`window.__v2.automate(${on})`);
  const ecran = (x, y) => lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`);
  const boite = sel => lire(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const touche = async (key, code, vk) => { await a.key('keyDown', key, code, vk); await a.key('keyUp', key, code, vk); };
  const cliquerEn = async (p, bouton = 'left') => { await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, bouton); await a.mouse('mouseReleased', p.x, p.y, bouton); };
  const cliquer = sel => async () => { const p = await boite(sel); if (p === null) throw new Error(`absent : ${sel}`); await cliquerEn(p); };
  const toucher = (x, y) => async () => cliquerEn(await ecran(x, y));
  // toucher, puis, si la loupe s'ouvre (deux candidats serrés), toucher la même cellule dans la loupe
  const toucherChoisir = (x, y) => async () => {
    const p = await ecran(x, y); await cliquerEn(p); await image();
    const l = await lire('window.__v2.controle().loupe'); if (l) await cliquerEn({ x: l.cx + (p.x - l.x) * l.facteur, y: l.cy + (p.y - l.y) * l.facteur });
  };
  // un sol libre du lieu, sous la toile et non sous un élément du HUD, à 12 à 20 cellules de (x, y)
  const solLibre = (x, y) => lire(`(() => { const v = window.__v2.vue(); let m = null;
    for (let j = 0; j < v.H; j++) for (let i = 0; i < v.W; i++) { const d = Math.hypot(i - ${x}, j - ${y}); if (d < 12 || d > 20 || v.proprio[j * v.W + i] !== 0) continue;
      const p = window.__v2.versEcran(i + 0.5, j + 0.5); if (document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS') continue;
      if (m === null || d < m.d) m = { d, x: p.x, y: p.y }; } return m; })()`);
  const nom = n => `.hud button[data-nom="${n}"]`;
  // glisse d'un point de l'écran à un autre ; rend le relevé pris bouton tenu
  async function glisserPx(p, q, bouton = 'left') {
    const buttons = bouton === 'left' ? 1 : bouton === 'right' ? 2 : 4;
    await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, bouton, buttons);
    for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 8, y: p.y + (q.y - p.y) * i / 8, button: bouton, buttons });
    const pendant = await relever();
    await a.mouse('mouseReleased', q.x, q.y, bouton);
    return pendant;
  }
  const glisser = (x0, y0, x1, y1, bouton) => async () => glisserPx(await ecran(x0, y0), await ecran(x1, y1), bouton);
  // depuis la cellule du corps la plus proche de la cible
  const appeler = (x, y) => async () => { const c = await lire(`window.__v2.corpsProche(${x}, ${y}, 6)`); return glisserPx({ x: c.ex, y: c.ey }, await ecran(x, y)); };

  const gestes = [], hors = [], T0 = Date.now(), journal = m => console.error(`[${LIEU} ${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`);
  let capture = 1;
  async function capturer(quoi) {
    if (CAPTURES === null) return;
    mkdirSync(CAPTURES, { recursive: true });
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(CAPTURES, `${LIEU}-${String(capture++).padStart(2, '0')}-${quoi}.png`), Buffer.from(r.result.data, 'base64'));
  }
  const PARTS = ['texte', 'epingles', 'vue', 'dessins', 'presses'];
  const change = (p, q) => PARTS.filter(k => JSON.stringify(p[k]) !== JSON.stringify(q[k]));
  const bornes = (r, quoi) => { for (const b of r.boutons) if (b.hors) hors.push({ quoi, tic: r.tic, ...b }); };
  /**
   * Un geste : `faire()` le joue (et rend le relevé pris pendant, s'il y en a un) ; `voulu(r, avant, pendant)` dit si son
   * effet se voit au relevé `r`. `famille` : l'un des cinq de ressenti.md. `tics` : l'attente au plus.
   */
  async function geste(titre, faire, voulu, { famille = null, tics = SEUILS.effetTics, critere = null } = {}) {
    if (MOTIF && !MOTIF.test(titre)) return null;
    const g = { lieu: LIEU, nom: titre, famille, critere, tic: null, retour: null, par: [], effet: null };
    gestes.push(g);
    try {
      const avant = await relever(), dits = [];
      g.tic = avant.tic;
      const pendant = await faire() ?? null;
      let r = await relever();
      bornes(r, titre);
      const vus = new Set([...(pendant ? change(avant, pendant) : []), ...change(avant, r)]);
      if (vus.size > 0) { g.retour = 0; g.par = [...vus]; }
      for (let t = 0; ; t++) {
        if (voulu(r, avant, pendant ?? r)) { g.effet = t; break; }
        if (t >= tics) break;
        await avancer(0.1);
        r = await relever();
        for (const m of [r.etat.message, r.etat.refus]) if (m && !dits.includes(JSON.stringify(m))) dits.push(JSON.stringify(m));
        if (g.retour === null && change(avant, r).length > 0) { g.retour = t + 1; g.par = change(avant, r); }
      }
      bornes(r, titre);
      if (g.effet === null) { g.fin = { texte: r.texte.slice(0, 900), etat: r.etat, dessins: r.dessins, dits, commandes: await lire('window.__v2.journal().slice(-3)') }; }
      if (CAPTURES !== null) await capturer(titre.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 48));
      journal(`${g.retour === 0 && g.effet !== null ? 'oui' : 'NON'} ${titre} : retour ${g.retour} (${g.par.join(', ')}), effet ${g.effet}`);
      return r;
    } catch (e) { g.manque = String(e.message ?? e); journal(`MANQUE ${titre} : ${g.manque}`); return null; }
  }
  const dit = (...mots) => r => mots.every(m => r.texte.includes(m));
  const feuille = g => r => r.etat.feuille !== null && r.etat.feuille.genre === g;
  const fermer = async () => { await cliquer('.cartePleine:not([hidden]) button[data-nom="fermer"]')().catch(() => {}); for (let k = 0; k < 4; k++) { const r = await lire('(() => { const e = window.__v2.controle(); return !!(e.feuille || e.fantome || e.question || e.lame || e.loupe); })()'); if (!r) return; await touche('Escape', 'Escape', 27); await image(); } };
  /** Mène la partie par le Scripté jusqu'à `ok()` (une expression de la page), par pas de `pas` s, `max` s au plus. */
  async function mener(ok, max = 400, pas = 3) {
    await fermer(); await automate(true);
    for (let t = 0; t < max; t += pas) {
      await avancer(pas);
      if (await lire('window.__v2.controle().pause && window.__v2.controle().feuille !== null')) await fermer();
      if (await lire(ok)) break;
    }
    await automate(false); await image();
    const v = await lire(ok); journal(`mené au tic ${await lire('window.__v2.info().tic')} : ${JSON.stringify(v)}`);
    return v;
  }
  const libre = '(window.__v2.observer().jetons.libres > 0)';
  const attendreJeton = async () => { for (let k = 0; k < 40 && !await lire(libre); k++) await avancer(1); };

  await a.eval(seanceBanc({ requete: await lire('location.search'), lieux, lieu: LIEU }).script);
  await attendre(5000);
  await automate(false);
  await cliquer('[data-role=titre-j2] button[data-nom=commencer]')(); await attendre(600);

  const numeroVers = (r, x, y) => { const e = r.epingles.find(p => Math.hypot(p[1] - x, p[2] - y) < 3.5); return e ? e[0] : null; };
  const listes = {
    async eveil() {
      await geste('glisser au tic 0, du corps au flocon', glisser(D.x, D.y, G[1].x, G[1].y), (r, av) => r.epingles.length > av.epingles.length && r.dessins.traits.length > 0, { critere: 'S1-04' });
      await avancer(6);
      await geste('glisser parti à côté du corps', async () => { const p = await ecran(D.x, D.y - 26); return glisserPx(p, { x: p.x + 120, y: p.y + 10 }); }, (r, av) => dit('Pars de ton corps')(r) && String(r.vue) === String(av.vue) && r.epingles.length <= av.epingles.length, { critere: 'S1-04' });
      await geste('glisser du corps hors du lieu', async () => { const c = await lire(`window.__v2.corpsProche(${D.x}, 0, 0)`); return glisserPx({ x: c.ex, y: c.ey }, await ecran(-3, 3)); }, r => dit('Hors du lieu')(r) || dit('Un mur')(r), { critere: 'S1-04' });
      await geste('toucher le sol, un Appel', async () => cliquerEn(await solLibre(D.x, D.y)), (r, av) => r.epingles.length > av.epingles.length && r.dessins.traits.length > 0);
      await geste('Tab, l\'épingle suivante', () => touche('Tab', 'Tab', 9), (r, av) => r.etat.epingle > 0 && r.etat.epingle !== av.etat.epingle);
      await geste('Entrée, sa feuille', () => touche('Enter', 'Enter', 13), feuille('epingle'));
      await geste('Échap ferme la feuille', () => touche('Escape', 'Escape', 27), r => r.etat.feuille === null);
      await geste('F, d\'abord', () => touche('f', 'KeyF', 70), r => r.dessins.traits.some(t => t.includes('dabord')));
      await geste('Suppr lève l\'épingle', () => touche('Delete', 'Delete', 46), (r, av) => r.epingles.length < av.epingles.length);
      await geste('V, la lentille', () => touche('v', 'KeyV', 86), (r, av) => r.etat.lentille !== av.etat.lentille && r.texte !== av.texte);
      await touche('v', 'KeyV', 86); await touche('v', 'KeyV', 86);
      await geste('le bouton du milieu bouge la vue', async () => { const p = await ecran(D.x, D.y - 20); await glisserPx(p, { x: p.x + 70, y: p.y + 30 }, 'middle'); }, (r, av) => String(r.vue) !== String(av.vue));
      await geste('la flèche droite bouge la vue', async () => { await a.key('keyDown', 'ArrowRight', 'ArrowRight', 39); await attendre(250); await image(); await a.key('keyUp', 'ArrowRight', 'ArrowRight', 39); }, (r, av) => String(r.vue) !== String(av.vue));
      await geste('W bouge la vue', async () => { await a.key('keyDown', 'w', 'KeyW', 87); await attendre(250); await image(); await a.key('keyUp', 'w', 'KeyW', 87); }, (r, av) => String(r.vue) !== String(av.vue));
      await geste('la molette zoome', async () => { const p = await ecran(D.x, D.y); await a.move(p.x, p.y); await a.wheel(p.x, p.y, -120); }, (r, av) => r.vue[2] > av.vue[2]);
      await geste('[−] dézoome', cliquer('.hud button[data-nom="moins"], .hud button[data-role="moins"]'), (r, av) => r.vue[2] < av.vue[2]);
      await geste('toucher le cœur, sa feuille', async () => { const c = await lire('window.__v2.observer().coeur'); return toucher(c.x, c.y)(); }, feuille('coeur'));
      await fermer();
      await geste('Espace, la pause', () => touche(' ', 'Space', 32), (r, av) => r.etat.vitesse !== av.etat.vitesse && r.texte !== av.texte);
      await touche(' ', 'Space', 32);
    },
    async detour() {
      await geste('un clic sur le texte de la bulle ne traverse pas', cliquer('.hud [data-role="bulle"]'), (r, av) => r.epingles.length === av.epingles.length && r.bulle !== av.bulle, { critere: 'S1-04', tics: 5 });
      await geste('glisser vers la pierre', async () => { const v = await lire(`(() => { const v = window.__v2.vue(), W = v.W; for (let y = ${D.y} + 6; y < v.H; y++) if (v.proprio[y * W + ${D.x}] === 255) return y; return null; })()`); return glisser(D.x, D.y, D.x, v + 1)(); }, r => dit('Un mur')(r), { critere: 'S1-04' });
      await geste('P, le panneau Pouls', () => touche('p', 'KeyP', 80), r => dit('Pouls')(r) && r.etat.feuille?.genre === 'pouls');
      await geste('le cran Franc', cliquer('.hud button[data-nom="cran"][data-t="2"], .hud button[data-parametre="cran"][data-valeur="2"]'), dit('au prochain pouls'), { famille: 'cran', tics: 0 });
      await avancer(7);
      await geste('le cran Fort sous le verrou', cliquer('.hud button[data-nom="cran"][data-t="4"], .hud button[data-parametre="cran"][data-valeur="4"]'), dit('Réglage verrouillé'), { famille: 'cran', critere: 'S1-04' });
      await fermer();
      await geste('Appel vers le flocon de l\'est', appeler(G[2].x, G[2].y), (r, av) => r.epingles.length > av.epingles.length && r.dessins.traits.length > 0);
      await avancer(2);
      await geste('toucher l\'épingle, sa feuille', toucher(G[2].x, G[2].y), feuille('epingle'));
      // un Appel libre (sinon le refus dit l'Appel, avant le trésor) : l'épingle la plus ancienne levée au clavier, puis la feuille rouverte
      if (!await lire(libre)) { await fermer(); await touche('Tab', 'Tab', 9); await touche('Delete', 'Delete', 46); await attendreJeton(); const e = (await lire('window.__v2.epingles()'))[0]; await toucher(e.x, e.y)(); await image(); }
      const vide = () => lire('window.__v2.observer().coeur.tresor');
      journal(`trésor ${await vide()}`);
      // (refondu, décision 155 d) sous le seuil du lieu, [Poussée] est grisée : pressée, elle redit la cause, sans aperçu. Forme d'avant : son
      // aperçu s'ouvrait dans tous les cas, et « confirmer la Poussée, trésor vide » recevait le refus
      if (await vide() >= 5) {
        await geste('la Poussée, son aperçu', cliquer(nom('poussee')), r => r.etat.fantome !== null && dit('Poussée')(r));
        await geste('confirmer la Poussée', async () => { await attendre(400); await cliquer(nom('confirmer'))(); }, r => r.dessins.ondes > 0, { famille: 'poussee' });
      } else await geste('la Poussée grisée, trésor vide', cliquer(nom('poussee')), r => r.etat.fantome === null && dit('Trésor trop bas')(r), { famille: 'poussee' });
      await fermer();
      await mener('window.__v2.observer().coeur && window.__v2.observer().coeur.tresor >= 8 && window.__v2.epingles().length > 0', 240);
      const e = (await lire('window.__v2.epingles()'))[0];
      if (e) {
        await geste('toucher une épingle du corps', toucher(e.x, e.y), feuille('epingle'));
        await cliquer(nom('poussee'))().catch(() => {}); await attendre(400);
        await geste('confirmer la Poussée, trésor plein', cliquer(nom('confirmer')), r => r.dessins.ondes > 0, { famille: 'poussee' });
        await fermer();
        await geste('double clic sur une épingle, d\'abord', async () => { const p = await ecran(e.x, e.y); await cliquerEn(p); await cliquerEn(p); }, r => r.dessins.traits.some(t => t.includes('dabord')));
      }
    },
    async contact() {
      await geste('toucher l\'étiquette d\'Azur avant de la voir', async () => { const z = await lire('(() => { const d = window.__v2.dessins().azur; return d ? { x: d.etiquette.x, y: d.etiquette.y } : null; })()'); if (!z) throw new Error('pas d\'étiquette d\'Azur'); await cliquerEn(z); }, dit('Azur est par là'));
      const c = await mener(CONTACT, 420);
      if (!c) throw new Error('aucun contact');
      await fermer(); await attendreJeton();
      let q = await lire(CONTACT);
      await geste('toucher une cellule d\'Azur, sa feuille', async () => { const z = await lire(CELLULE_AZUR); if (!z) throw new Error('aucune cellule d\'Azur loin des épingles'); return toucherChoisir(z.x, z.y)(); }, r => feuille('rivale')(r) && dit('Azur')(r));
      await capturer('feuille-azur');
      await fermer();
      if ((await lire(CONTACT))?.n >= 3 !== true) await mener(`(${CONTACT})?.n >= 3`, 200); await fermer(); await attendreJeton();
      q = await lire(CONTACT) ?? q;
      await geste('glisser vers Azur, l\'aperçu de la Morsure', async () => { const p = await lire(`window.__v2.corpsProche(${q.x}, ${q.y}, 6)`); return glisserPx({ x: p.ex, y: p.ey }, await ecran(q.x, q.y)); }, r => r.etat.fantome !== null && dit('Morsure')(r));
      await attendre(800); await capturer('apercu-morsure');
      await geste('confirmer la Morsure', cliquer(nom('confirmer')), (r, av) => (r.epingles.length > av.epingles.length || /Appels libres : (\d)/.exec(r.texte)?.[1] < /Appels libres : (\d)/.exec(av.texte)?.[1]) && (r.dessins.etiquettes.some(t => t.includes('tombe dans')) || r.dessins.toile.some(t => t.includes('tombe dans')) || /merci \d/.test(r.texte)), { famille: 'morsure' });
      await fermer(); await avancer(3);
      q = await lire(CONTACT) ?? q;
      const pris = async () => { for (let k = 0; k < 4 && await lire(libre); k++) { const o = await lire(`window.__v2.corpsProche(${G[1 + k].x}, ${G[1 + k].y}, 6)`); await glisserPx({ x: o.ex, y: o.ey }, await ecran(G[1 + k].x, G[1 + k].y)); await avancer(0.5); await fermer(); } };
      await pris();
      if (!await lire(libre)) {
        await geste('une Morsure sans Appel libre', async () => { const p = await lire(`window.__v2.corpsProche(${q.x}, ${q.y}, 6)`); return glisserPx({ x: p.ex, y: p.ey }, await ecran(q.x, q.y)); }, r => r.etat.question === true || dit('Aucun Appel libre')(r), { critere: 'S1-04' });
        await fermer();
        await geste('un Appel sans Appel libre, la question', appeler(D.x, D.y + 25), r => r.etat.question === true && dit('Remplacer')(r));
        await fermer();
      }
      await attendreJeton();
      q = await lire(CONTACT) ?? q;
      await geste('la Lame, touche L', () => touche('l', 'KeyL', 76), (r, av) => r.etat.lame === true && r.texte.includes('Armée') && !av.texte.includes('Armée'));
      await touche('l', 'KeyL', 76);
      await geste('glisser droit à travers Azur, l\'aperçu de la Coupe', async () => { const p = await ecran(q.x, q.y); return glisserPx({ x: p.x + 34, y: p.y - 34 }, { x: p.x + 4, y: p.y + 34 }, 'right'); }, (r, av, pendant) => r.etat.fantome !== null && (dit('Coupe')(r) || dit('Trancher')(r)) && (pendant.dessins.ruban ?? '').includes('Coupe'), { famille: 'coupe' });
      await attendre(800); await capturer('apercu-coupe');
      await geste('confirmer la Coupe', cliquer(nom('confirmer')), (r, av) => av.etat.fantome !== null && r.etat.fantome === null && !r.etat.refus, { famille: 'coupe', tics: 200 });
      await fermer();
      await geste('P, le panneau Pouls', () => touche('p', 'KeyP', 80), r => r.etat.feuille?.genre === 'pouls');
      await fermer();
    },
    async lampe() {
      await avancer(2);
      await geste('P, le panneau Pouls', () => touche('p', 'KeyP', 80), r => r.etat.feuille?.genre === 'pouls' && dit('Curiosité')(r));
      await geste('la Curiosité 2', cliquer('.hud button[data-nom="curiosite"][data-t="2"], .hud button[data-parametre="curiosite"][data-valeur="2"]'), dit('au prochain pouls'), { famille: 'cran', tics: 0 });
      await fermer();
      await geste('Appel vers le grain riche', appeler(G[2].x, G[2].y), (r, av) => r.epingles.length > av.epingles.length && r.dessins.traits.length > 0 || r.etat.refus !== null, {});
      await avancer(1);
      await geste('glisser au-delà de la portée', async () => { const c = await lire(`window.__v2.corpsProche(${D.x}, ${D.y}, 0)`); return glisserPx({ x: c.ex, y: c.ey }, await ecran(57, 100)); }, (r, av) => dit('Trop loin')(r) || r.epingles.length > av.epingles.length || r.etat.question, { critere: 'S1-04' });
      await fermer();
      await touche('Tab', 'Tab', 9); await touche('Delete', 'Delete', 46); await avancer(2); await attendreJeton();
      await geste('T pendant un glisser sur le corps, Tenir', async () => { const p = await ecran(D.x, D.y), q = await ecran(D.x, D.y + 3); await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y); for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 8, y: p.y + (q.y - p.y) * i / 8, button: 'left', buttons: 1 }); await touche('t', 'KeyT', 84); const r = await relever(); await a.mouse('mouseReleased', q.x, q.y); return r; }, (r, av, pendant) => (pendant.dessins.ruban ?? '').includes('Tenir') && (r.epingles.length > av.epingles.length || r.etat.message !== null || r.etat.refus !== null));
      await fermer();
    },
    async carmin() {
      const COL = '(() => { const f = window.__v2.observer().flocons.filter(f => f.numero >= 7 && f.touche)[0], v = window.__v2.vue(); if (!f) return null; let m = null; for (let y = 0; y < v.H; y++) for (let x = 0; x < v.W; x++) { const d = Math.hypot(x - f.x, y - f.y); if (d <= 2.5 && v.proprio[y * v.W + x] === 1 && (m === null || d < m.d)) m = { x, y, d, numero: f.numero }; } return m; })()';
      const col = await mener(COL, 300);
      if (!col) throw new Error('aucune colonie touchée');
      await fermer();
      await geste('toucher une colonie couverte, sa feuille', toucherChoisir(col.x, col.y), (r, av) => feuille('gisement')(r) && r.epingles.length === av.epingles.length, { famille: 'colonie' });
      await capturer('feuille-colonie');
      await geste('un autre cran de la Retenue, sur la feuille de la colonie', async () => { const s = await lire(`(() => { const b = [...document.querySelectorAll('.hud .feuille button')].filter(x => x.getClientRects().length > 0 && /Piller|Récolter|Cueillir/.test(x.innerText) && x.getAttribute('aria-pressed') !== 'true').map(x => { const r = x.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); return b[0] ?? null; })()`); if (!s) throw new Error('aucun cran'); await cliquerEn(s); }, (r, av) => JSON.stringify(r.presses) !== JSON.stringify(av.presses) && r.texte !== av.texte, { famille: 'colonie', tics: 2 });
      await fermer();
      await geste('la puce du P, son addition', async () => { const s = await lire(`(() => { const b = [...document.querySelectorAll('.hud button')].find(x => x.getClientRects().length > 0 && /^P [+−±]/.test(x.innerText.trim())); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); if (!s) throw new Error('aucune puce P'); await cliquerEn(s); }, (r, av) => r.texte !== av.texte, { tics: 0 });
      const site = await mener('(() => { const g = window.__v2.dessins(); return g && g.glyphes.length ? { x: g.glyphes[0].x, y: g.glyphes[0].y, mur: g.glyphes[0].mur } : null; })()', 400);
      if (site) {
        await fermer();
        await geste('toucher le glyphe d\'un site, sa feuille', async () => { const s = await lire('window.__v2.dessins().glyphes[0]'); await cliquerEn(s); }, r => feuille('site')(r), { critere: 'S1-02' });
        await capturer('feuille-site'); await fermer();
      } else gestes.push({ lieu: LIEU, nom: 'toucher le glyphe d\'un site, sa feuille', famille: null, manque: 'aucun site en 400 s' });
      await geste('la lentille Besoins, V trois fois', async () => { for (let k = 0; k < 3; k++) await touche('v', 'KeyV', 86); }, (r, av) => r.texte !== av.texte, { tics: 0 });
      for (let k = 0; k < 3; k++) await touche('v', 'KeyV', 86);
    },
    async dedale() {
      await avancer(2);
      await geste('Appel vers le flocon de l\'ouest', appeler(G[2].x, G[2].y), (r, av) => r.epingles.length > av.epingles.length || dit('Trop loin')(r) || dit('mur')(r));
      await geste('toucher le cœur, sa feuille', async () => { const c = await lire('window.__v2.observer().coeur'); return toucher(c.x, c.y)(); }, feuille('coeur'));
      await capturer('feuille-coeur');
      await geste('[Déplacer le cœur] attend sa cible', cliquer(nom('deplacerCoeur')), dit('Touche'));
      await geste('Déplacer le cœur sur une cellule hors d\'atteinte', toucher(D.x + 9, D.y - 9), r => dit('Trop loin : ton cœur')(r) && !dit('Hors du corps')(r), { critere: 'S1-04' });
      await fermer();
      await geste('le carnet de l\'acte II', cliquer('.hud button[data-role="carnet-page"], .hud button[data-nom="carnet"]'), (r, av) => r.texte.length > av.texte.length, { tics: 0 });
      await cliquer('.hud button[data-role="fermer-grande"]')().catch(() => {}); await fermer();
      const glyphe = await mener('window.__v2.dessins() && window.__v2.dessins().glyphes.length > 0', 420);
      if (glyphe) { await fermer(); await geste('toucher le glyphe d\'un site, sa feuille', async () => cliquerEn(await lire('window.__v2.dessins().glyphes[0]')), feuille('site'), { critere: 'S1-02' }); await fermer(); }
    },
  };
  let erreur = null;
  try { await listes[LIEU](); } catch (e) { erreur = String(e.message ?? e); journal(`ARRÊT ${erreur}`); }
  const rapport = { lieu: LIEU, graine: Number(env.GRAINE), gestes, hors, erreur, erreursPage: await lire('window.__errs || []') };
  writeFileSync(env.SORTIE, JSON.stringify(rapport, null, 1));
  return { gestes: gestes.length, hors: hors.length, erreur };
}

// ---------------------------------------------------------------- la commande

function options(argv) {
  const o = { lieux: LIEUX_GESTES.join(','), graine: '3', largeur: '1400', hauteur: '966', sortie: '', captures: '', gestes: '' };
  for (let i = 0; i < argv.length; i++) {
    const cle = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || !(cle in o) || i + 1 >= argv.length) throw new RangeError(`option inconnue ou sans valeur : ${argv[i]}`);
    o[cle] = argv[++i];
  }
  o.lieux = o.lieux.split(',');
  for (const n of o.lieux) if (!LIEUX_GESTES.includes(n)) throw new RangeError(`lieu inconnu : ${n}`);
  return o;
}

async function principal() {
  const o = options(process.argv.slice(2)), tout = [], hors = [], erreurs = [];
  for (const lieu of o.lieux) {
    const sortie = path.join(tmpdir(), `gestes-s1-${process.pid}-${lieu}.json`);
    const code = await new Promise(ok => spawn(process.execPath, [path.join(RACINE, 'tools', 'conteneur.mjs'), ICI, '--largeur', o.largeur, '--hauteur', o.hauteur, '--attente', '3000',
      '--requete', `mute&touch&banc&campagne=1&lieu=${lieu}&graine=${o.graine}&vitesse=0&dpr=0.4&automate=scripte`], { stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, LIEU: lieu, GRAINE: o.graine, SORTIE: sortie, CAPTURES: o.captures ? path.resolve(o.captures) : '', GESTES: o.gestes } }).on('exit', ok));
    let r = null;
    try { r = JSON.parse(readFileSync(sortie, 'utf8')); } catch { /* le lieu n'a rien rendu */ }
    if (r === null) { erreurs.push(`${lieu} : aucun relevé (code ${code})`); continue; }
    tout.push(...r.gestes); hors.push(...r.hors.map(h => ({ lieu, ...h })));
    if (r.erreur) erreurs.push(`${lieu} : ${r.erreur}`);
    for (const e of r.erreursPage) erreurs.push(`${lieu}, page : ${e}`);
  }
  for (const g of tout) console.log(`${g.lieu.padEnd(8)} ${g.manque ? 'MANQUE' : `retour ${String(g.retour).padStart(4)}  effet ${String(g.effet).padStart(4)}`}  ${g.nom}${g.manque ? ` (${g.manque})` : ''}`);
  const v = verdict(tout);
  console.log(`\n${v.joues} gestes joués, ${v.manques.length} non joués ; graine ${o.graine}, ${o.largeur} × ${o.hauteur}`);
  console.log(`S1-01 (≥ ${SEUILS.gestes} gestes, tous avec un retour à l'image qui suit) : ${v.s101 ? 'tenu' : 'manqué'} — sans retour : ${v.sansRetour.length}${v.sansRetour.length ? ` (${v.sansRetour.join(' ; ')})` : ''}`);
  console.log(`S1-02 (≤ 5 % sans effet voulu à 10 s, 0 parmi les cinq) : ${v.s102 ? 'tenu' : 'manqué'} — sans effet : ${v.sansEffet.length} (${(100 * v.sansEffet.length / Math.max(1, v.joues)).toFixed(1)} %)${v.sansEffet.length ? ` (${v.sansEffet.join(' ; ')})` : ''} ; ${v.cinq.map(c => `${c.famille} ${c.n - c.sans} sur ${c.n}`).join(', ')}`);
  console.log(`S1-05, au fil des gestes : ${hors.length} bouton(s) hors de la fenêtre`);
  for (const e of erreurs) console.log(`erreur : ${e}`);
  if (o.sortie) writeFileSync(o.sortie, JSON.stringify({ options: o, verdict: v, gestes: tout, hors, erreurs }, null, 1));
  process.exitCode = v.s101 && v.s102 && hors.length === 0 && erreurs.length === 0 ? 0 : 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === ICI) await principal().catch(e => { console.error(e.message); process.exitCode = e instanceof RangeError ? 2 : 1; });
