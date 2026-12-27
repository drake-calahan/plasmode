// Passe d'interface U1 (décisions 125 et 126 du J3) : les captures de l'écran de l'acte I (eveil, detour, contact,
// lampe), vues dans Chromium sans tête (tools/conteneur.mjs), hors de toute mesure de coût. Versé au dépôt par U1a depuis
// la copie de l'audit (travail/ui-u1/ui-u1-captures.mjs), avec le relevé du DOM des seuils de 125 (e) et 127 (a).
// Inspiré de tools/banc/dedale-l25.mjs : le bloc de la séance du lieu (seanceBanc de tools/banc/seance-banc.mjs, à la
// graine de la requête, &graine=N, 1 par défaut — lot I5-carmin-b, 145 h) est posé dans sessionStorage avec l'entrée
// « titre » et le rang joué seul, puis la page se recharge sur la carte de titre ; le Scripté joue (&automate=scripte) et le temps avance par window.__v2.avancer.
//   LIEU=detour SORTIE=docs/v2/j3/ui-u1/captures/avant node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs \
//     --largeur 823 --hauteur 707 --attente 3000 \
//     --requete "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"
// Variables : LIEU (eveil, detour, contact, lampe) ; SORTIE (dossier des PNG) ; PC=1 : trois captures du milieu de partie
// seulement (pour la taille d'un écran de PC), numérotées à partir de NUMERO (31 par défaut) ; ARRET (un tic) : la partie
// s'arrête au premier pas qui le passe (une capture « arret », puis le rapport, sans carte de fin) ; MILIEU (tics séparés
// par des virgules) : le milieu de partie.
// Chaque capture : <lieu>-<nn>-<quoi>.png ; le rapport JSON (sortie standard) porte pour chacune le tic, ce qui est montré,
// les textes visibles du DOM (rôle, nom du bouton, texte) et le relevé des seuils (U1a) : la plus petite taille de texte
// montrée, les textes coupés (scrollWidth > clientWidth) et les places du bandeau qui se chevauchent ; plus les lignes du
// carnet vues et les commandes du journal.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seanceBanc } from './seance-banc.mjs';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Les lieux que le banc sait jouer (l'acte I). */
export const LIEUX_BANC = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);
/**
 * Les options du banc, lues dans `env` (process.env) : `{ lieu, sortie, pc, numero, arret, milieu, minute }`. Un lieu inconnu, un
 * NUMERO, un ARRET ou un MILIEU qui n'est pas un entier positif lèvent une erreur (le banc ne part pas sur une faute de
 * frappe).
 */
export function optionsBanc(env = {}) {
  const lieu = env.LIEU || 'detour';
  if (!LIEUX_BANC.includes(lieu)) throw new Error(`LIEU inconnu : ${lieu} (${LIEUX_BANC.join(', ')})`);
  const entier = (nom, v) => { const n = Number(v); if (!Number.isInteger(n) || n < 0) throw new Error(`${nom} : un entier positif, pas ${v}`); return n; };
  const pc = env.PC === '1';
  return {
    lieu, pc, sortie: env.SORTIE ? path.resolve(racine, env.SORTIE) : path.join(racine, 'shots', 'ui-u1'),
    numero: env.NUMERO !== undefined && env.NUMERO !== '' ? entier('NUMERO', env.NUMERO) : pc ? 31 : 1,
    arret: env.ARRET !== undefined && env.ARRET !== '' ? entier('ARRET', env.ARRET) : null,
    milieu: env.MILIEU ? env.MILIEU.split(',').map(v => entier('MILIEU', v)) : null,
    // (lot U1e, décision 138) MINUTE=1 : une capture toutes les 10 s (100 tics) de la première minute, tics 100 à 600
    minute: env.MINUTE === '1',
  };
}
/** Le nom d'une capture : « <lieu>-<nn>-<quoi>.png », le quoi sans accent, en minuscules, les autres signes en tirets. */
export function nomCapture(lieu, numero, nom) {
  const n = String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${lieu}-${String(numero).padStart(2, '0')}-${n}.png`;
}
/**
 * Les paires de rectangles qui se chevauchent (plus de 1 px dans chaque sens) dans `rects` ([{ role, x, y, l, h }]) :
 * `[[role1, role2, largeur, hauteur]]`, dans l'ordre de la liste. Sert au relevé des places du bandeau.
 * (lot U1e, décision 138 d) Une carte pleine (`plein: true`, ses rôles dans CARTES_PLEINES) couvre tout l'écran par
 * dessein : elle ne chevauche que les places peintes au-dessus d'elle (sa liste `dessus`, lue dans la page).
 */
export function chevauchements(rects) {
  const c = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.plein && !(a.dessus || []).includes(b.role) || b.plein && !(b.dessus || []).includes(a.role)) continue;
    const l = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (l > 1 && h > 1) c.push([a.role, b.role, Math.round(l), Math.round(h)]);
  }
  return c;
}

// les textes visibles : chaque élément montré (rectangle non vide, ni caché, ni transparent) qui porte un texte direct ;
// son rôle (le data-role le plus proche), son nom de bouton (data-nom), et son texte
export const TEXTES = `(() => {
  const vus = [];
  const visible = e => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.opacity === '0') return false; } return true; };
  for (const e of document.body.querySelectorAll('*')) {
    if (e.tagName === 'STYLE' || e.tagName === 'SCRIPT') continue;
    let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.textContent;
    t = t.replace(/\\s+/g, ' ').trim();
    const titre = e.getAttribute('title') || e.getAttribute('aria-label') || '';
    if (!t && !titre) continue;
    if (!visible(e)) continue;
    const r = e.closest('[data-role]');
    const b = e.closest('button');
    vus.push({ role: r ? r.getAttribute('data-role') : null, bouton: b ? (b.getAttribute('data-nom') || b.getAttribute('data-role') || b.className || 'bouton') : null,
      inactif: b ? b.disabled : undefined, texte: t, titre: titre || undefined });
  }
  return vus;
})()`;

// Le relevé des seuils (décisions 125 e et 127 a), dans la page : la plus petite taille de police d'un texte montré (et
// son texte), les textes coupés (un élément montré qui porte un texte direct et dont scrollWidth dépasse clientWidth de
// plus de 1 px, ou scrollHeight clientHeight quand il cache ce qui déborde) et les rectangles des places du bandeau
// montrées (data-role : objectif, menace, economie, legende, bulle (lot U1c), addition, alterne, tresor, carnet, et les boutons de coin), que chevauchements()
// compare sous Node.
// (lot U1e, décision 138 d) plus la carte de lecture et sa loupe (le relevé de u1d les ignorait : 0 sur
// detour-1400-28-feuille-gisement, où la carte couvre l'Objectif et la Menace), et les cartes pleines (CARTES_PLEINES),
// relevées avec la liste des places peintes au-dessus d'elles (dessus) : leur z-index plus haut, ou le même et plus loin
// dans la page, hors de la carte elle-même
// (corrections d'U1e, m2 de contre-u1e) Un texte déborde-t-il de son bouton ? `texte` et `bouton` : leurs rectangles
// (getBoundingClientRect : left, right) ; plus d'un px d'un côté ou de l'autre (les arrondis du navigateur). Essayée sous
// Node (banc-chevauchements-u1e) ; RELEVE embarque sa source et s'en sert dans la page.
export function debordeBouton(texte, bouton) {
  return texte.left < bouton.left - 1 || texte.right > bouton.right + 1;
}
export const ROLES_PLACES = Object.freeze(['objectif', 'menace', 'economie', 'legende', 'bulle', 'addition', 'alterne', 'tresor', 'carnet', 'lentille', 'pouls', 'lame', 'temps', 'plus', 'moins', 'feuille', 'panneau-pouls', 'carnet-page', 'carte', 'loupe-lecture', 'loupe', 'refus', 'stock-portrait', 'ordre-appel', 'ordre-dabord', 'ordre-tenir', 'ordre-route', 'aide-ordre', 'annuler-ordre']);   // (S1-2c1 : la barre d'ordres et sa ligne d'aide)
export const CARTES_PLEINES = Object.freeze(['titre', 'fin', 'titre-j2', 'fin-j2', 'fin-acte', 'aide-gestes', 'page-carnet']);
export const RELEVE = `(() => {
  ${debordeBouton.toString()}
  const visible = e => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.opacity === '0' || s.display === 'none') return false; } return true; };
  let min = Infinity, minTexte = '';
  const coupes = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.tagName === 'STYLE' || e.tagName === 'SCRIPT') continue;
    let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.textContent;
    t = t.replace(/\\s+/g, ' ').trim();
    if (!t || !visible(e)) continue;
    if (e.closest('.cartePleine') && !e.closest('.cartePleine:not([hidden])')) continue;
    const s = getComputedStyle(e), taille = parseFloat(s.fontSize);
    if (taille < min) { min = taille; minTexte = t; }
    const cache = s.overflow === 'hidden' || s.overflowX === 'hidden' || s.textOverflow === 'ellipsis';
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 || cache && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 0) {
      const r = e.closest('[data-role]');
      coupes.push({ role: r ? r.getAttribute('data-role') : null, texte: t.slice(0, 60), scrollWidth: e.scrollWidth, clientWidth: e.clientWidth, scrollHeight: e.scrollHeight, clientHeight: e.clientHeight });
      continue;
    }
    // (lot U1e, vu au banc final-2) un texte qui déborde de son bouton : le mot « Reprendre » sortait du bouton de 56 px
    // de part et d'autre, mais son span, à la largeur de son texte, n'avait rien à défiler
    const b = e.closest('button');
    if (b && b !== e) {
      const re = e.getBoundingClientRect(), rb = b.getBoundingClientRect();
      if (debordeBouton(re, rb)) {
        const r = e.closest('[data-role]');
        coupes.push({ role: r ? r.getAttribute('data-role') : null, texte: t.slice(0, 60), deborde: true, largeur: Math.round(re.width), bouton: Math.round(rb.width) });
      }
    }
  }
  const places = [];
  for (const role of ${JSON.stringify(ROLES_PLACES)}) {
    const e = document.querySelector('[data-role="' + role + '"]');
    if (!e || !visible(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    places.push({ role, x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), h: Math.round(r.height), taille: parseFloat(getComputedStyle(e).fontSize) });
  }
  // (lot U1e) les cartes pleines montrées, et les places peintes au-dessus de chacune
  const z = e => { let n = 0; for (let x = e; x && x !== document.body; x = x.parentElement) { const v = parseInt(getComputedStyle(x).zIndex, 10); if (Number.isFinite(v)) n = Math.max(n, v); } return n; };
  for (const role of ${JSON.stringify(CARTES_PLEINES)}) {
    const c = document.querySelector('[data-role="' + role + '"]');
    if (!c || !visible(c)) continue;
    const r = c.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const dessus = [];
    for (const p of places) {
      const e = document.querySelector('[data-role="' + p.role + '"]');
      if (!e || c.contains(e) || e.contains(c)) continue;
      const ze = z(e), zc = z(c);
      if (ze > zc || ze === zc && (c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) dessus.push(p.role);
    }
    places.push({ role, x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), h: Math.round(r.height), plein: true, dessus });
  }
  return { min: Number.isFinite(min) ? min : null, minTexte, coupes, places };
})()`;

export default async (a) => {
  const { lieu: LIEU, sortie: SORTIE, pc: PC, arret: ARRET, milieu: MILIEU_ENV, minute: MINUTE } = optionsBanc(process.env);
  let prochaineSeconde = 100;
  let { numero } = optionsBanc(process.env);
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return false; e.click(); return true; })()`);
  const echap = async () => { await a.key('keyDown', 'Escape', 'Escape', 27); await a.key('keyUp', 'Escape', 'Escape', 27); await attendre(200); };
  const etat = () => lire(`(() => {
    const c = document.querySelector('[data-role=carnet]'), m = document.querySelector('[data-role=menace]');
    const v = window.__v2.campagne(), i = window.__v2.info(), k = window.__v2.controle();
    return { tic: i.tic, carnet: c && c.getClientRects().length ? c.textContent.trim() : '', menace: m && !m.hidden ? m.textContent.trim() : '',
      carte: v ? v.carte : null, etat: v ? v.etat : null, enJeu: v ? v.enJeu : null, lentille: k ? k.lentille : null, feuille: k && k.feuille ? k.feuille.genre : null };
  })()`);
  const rapport = { lieu: LIEU, captures: [], lignes: [], commandes: [], evenements: [], pauses: [] };
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${LIEU} ${m}`);
  mkdirSync(SORTIE, { recursive: true });
  async function prendre(quoi, nom, extra = {}) {
    await attendre(700);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const fichier = nomCapture(LIEU, numero++, nom);
    writeFileSync(path.join(SORTIE, fichier), Buffer.from(r.result.data, 'base64'));
    const e = await etat();
    const releve = await lire(RELEVE);
    releve.chevauchements = chevauchements(releve.places);
    // (lot U1e) la caméra de la capture : deux points de la maille vus à l'écran, pour rejouer sa trame sous Node
    const coins = await lire('[[0, 0], [100, 100]].map(([x, y]) => { const p = window.__v2.versEcran(x, y); return { cellule: [x, y], ecran: [p.x, p.y] }; })');
    rapport.captures.push({ fichier, quoi, tic: e.tic, carte: e.carte, menace: e.menace, lentille: e.lentille, feuille: e.feuille, ...extra, coins, textes: await lire(TEXTES), releve });
    journal(`capture ${fichier} (tic ${e.tic})`);
  }
  // 0. le bloc de la séance, l'entrée « titre », le rang joué seul ; la page se recharge sur la carte de titre
  const lireLieu = nom => JSON.parse(readFileSync(path.join(racine, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lireLieu(n)]));
  const FIN = lieux[LIEU].fin;
  // (lot I5-carmin-b, 145 h, D4 d'I5-carmin) la graine de la requête (forme d'avant : graine 2, et le rang dans « seul »)
  const seance = seanceBanc({ requete: await lire('location.search'), lieux, lieu: LIEU });
  rapport.graine = seance.graine;
  await a.eval(seance.script);
  await attendre(6000);
  for (let k = 0; k < 40 && (await etat()).carte !== 'titre'; k++) await attendre(250);
  if (!PC) {
    await prendre('carte de titre du lieu', 'titre');
    await cliquer('[data-role=titre-j2] button[data-nom=gestes]');
    await prendre('aide des gestes, ouverte par [Gestes] de la carte de titre', 'aide');
    rapport.aide = await lire(`(() => { const c = document.querySelector('[data-role=aide-gestes]'); return c ? { hauteur: c.scrollHeight, fenetre: c.clientHeight } : null; })()`);
    if (rapport.aide && rapport.aide.hauteur > rapport.aide.fenetre + 4) {
      await a.eval(`(() => { const c = document.querySelector('[data-role=aide-gestes]'); c.scrollTop = c.scrollHeight; return true; })()`);
      await prendre('aide des gestes défilée jusqu\'en bas', 'aide-bas');
    }
    await cliquer('[data-role=aide-gestes] button[data-nom=fermer]');
  }
  await attendre(300);
  await cliquer('[data-role=titre-j2] button[data-nom=commencer]');
  await attendre(800);
  if (!PC) await prendre('les premières secondes, juste après [Commencer] (tic 0)', 'debut');

  // les déclencheurs : chacun une fois
  const vus = new Set();
  const une = cle => { if (vus.has(cle)) return false; vus.add(cle); return true; };
  let derniere = '', nCarnet = 0, nMenace = '', ticAvant = -1, immobile = 0, nJournal = 0, milieuFait = false;
  // MILIEU (variable d'environnement, tics séparés par des virgules) : le milieu de partie, quand la partie finit avant FIN
  const MILIEU = MILIEU_ENV ? MILIEU_ENV : PC ? [Math.round(FIN * 0.48), Math.round(FIN * 0.58)] : [Math.round(FIN * 0.5)];
  // l'appui long au doigt (APPUI_LONG = 500 ms, controle.js) : la carte de lecture, ou la feuille d'une structure ; la
  // capture est prise le doigt encore posé (un toucher bref sur un flocon ou le sol libre serait un Appel)
  let tactile = false;
  async function appuiLong(x, y, quoi, nom, extra) {
    if (!tactile) { await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }); tactile = true; }
    await a.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await attendre(1200);
    await prendre(quoi + ' (doigt encore posé)', nom, extra);
    await a.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await attendre(400);
    const e = await etat();
    if (e.feuille) { await prendre(quoi + ' (après le lever du doigt)', nom + '-leve', extra); await echap(); }
  }
  async function feuilleGisement(nom) {
    const o = await lire('window.__v2.observer()');
    const f = (o.flocons || []).filter(g => g.reste > 0).sort((p, q) => (q.touche - p.touche) || (p.distance - q.distance))[0];
    if (!f) return false;
    const p = await lire(`window.__v2.versEcran(${f.x + 0.5}, ${f.y + 0.5})`);
    await appuiLong(p.x, p.y, `appui long sur le centre d'un gisement (flocon ${f.numero}, touché par le corps : ${f.touche}, reste ${f.reste})`, nom, { cible: { flocon: f.numero, ecran: p } });
    return true;
  }
  async function feuilleTroncon(nom) {
    const o = await lire('window.__v2.observer()');
    if (!o.coeur) return false;
    const c = await lire(`window.__v2.corpsProche(${o.coeur.x}, ${o.coeur.y}, 9)`);
    if (!c) return false;
    await appuiLong(c.ex, c.ey, `appui long sur le corps à 9 cellules au moins du cœur (cellule ${c.x}, ${c.y})`, nom, { cible: c });
    return true;
  }
  async function feuilleEpingle(nom) {
    const l = await lire('window.__v2.epingles()');
    if (!l.length) return false;
    await a.click(l[0].ex, l[0].ey); await attendre(400);
    await prendre(`feuille d'une épingle (n° ${l[0].numero}), ouverte en la touchant`, nom, { cible: l[0] });
    await echap();
    return true;
  }
  async function milieu() {
    await prendre('milieu de partie', PC ? 'pc-milieu' : 'milieu');
    if (PC) { await feuilleGisement('pc-feuille-gisement'); return; }
    await feuilleGisement('feuille-gisement');
    await feuilleTroncon('feuille-troncon');
    // la rotation du bouton Lentille, jusqu'au retour à « aucune »
    // (T2b-11 : allumée, un coup l'éteint, et le suivant ouvre celle d'après ; forme d'avant : elle s'éteignait après la dernière)
    const vues = new Set();
    for (let k = 0; k < 9; k++) {
      if (!(await cliquer('[data-role=lentille]'))) break;
      await attendre(300);
      const e = await etat();
      if (!e.lentille) continue;
      if (vues.has(e.lentille)) break;
      vues.add(e.lentille);
      const nl = ['aucune', 'flux', 'solidite', 'besoins', 'traces'][e.lentille] || e.lentille;
      await prendre(`lentille ${nl} (index ${e.lentille}, bouton Lentille pressé ${k + 1} fois)`, `lentille-${nl}`);
    }
    const e = await etat();
    if (e.lentille) { for (let k = 0; k < 4 && (await etat()).lentille; k++) await cliquer('[data-role=lentille]'); }
    // le bouton Pouls (son panneau)
    if (await cliquer('[data-role=pouls]')) {
      await attendre(300);
      await prendre('panneau du bouton Pouls', 'pouls');
      if (!(await cliquer('[data-role=pouls]'))) await echap();
      await attendre(300);
    }
  }
  for (let s = 0; s < 2000; s++) {
    const e = await etat();
    if (e.carte === 'fin' || e.carte === 'finLieu' || (e.carte && e.carte !== 'jeu' && e.carte !== 'titre' && e.tic > 0 && !e.enJeu)) break;
    // la pause : le temps ne passe plus (la pioche, une décision)
    immobile = e.tic === ticAvant ? immobile + 1 : 0; ticAvant = e.tic;
    if (immobile === 3) {
      const p = await lire('window.__v2.pioche()');
      rapport.pauses.push({ tic: e.tic, pioche: p, carte: e.carte });
      journal(`pause au tic ${e.tic}`);
      await prendre(`pause au tic ${e.tic} (le temps ne passe plus) : ${p && p.ouverte ? 'pioche ouverte' : 'autre'}`, p && p.ouverte ? 'pioche' : 'pause');
      if (p && p.ouverte) {
        await cliquer('button.cartePioche'); await attendre(500);
        await prendre('une carte de la pioche touchée, avant [Exprimer]', 'pioche-carte');
        if (!(await cliquer('button[data-nom=prendre]'))) await cliquer('button[data-nom=passer]');
      }
    }
    if (immobile > 30) { rapport.bloque = e; break; }
    // ARRET : une capture au premier pas qui passe le tic donné, puis le rapport (ni milieu ni carte de fin)
    if (ARRET !== null && e.tic >= ARRET) { await prendre(`arrêt du banc au tic ${e.tic} (ARRET=${ARRET})`, 'arret'); rapport.arret = e.tic; break; }
    // (lot U1e) la première minute, toutes les 10 s
    if (MINUTE && prochaineSeconde <= 600 && e.tic >= prochaineSeconde) {
      const s10 = prochaineSeconde / 10; prochaineSeconde += 100;
      await prendre(`première minute : ${s10} s (tic ${e.tic})`, `minute-${String(s10).padStart(2, '0')}s`);
    }
    // (lot U1c, U1-9) chaque bulle de première rencontre, à sa venue (son id : data-id)
    const bulle = await lire(`(() => { const b = document.querySelector('[data-role=bulle]'); return b && b.getClientRects().length ? { id: b.getAttribute('data-id'), texte: b.textContent.trim() } : null; })()`);
    if (bulle && une('bulle-' + bulle.id)) { rapport.evenements.push({ tic: e.tic, bulle: bulle.id }); await prendre(`bulle de première rencontre « ${bulle.texte} »`, `bulle-${bulle.id}`, { bulle }); }
    // ce que l'écran montre maintenant
    const o = await lire('window.__v2.observer()');
    const ep = o.epingles || [];
    if (!PC) {
      // le journal des commandes (le Scripté)
      const j = await lire(`window.__v2.journal().slice(${nJournal})`);
      nJournal += j.length;
      for (const c of j) {
        const ty = c.commande && c.commande.type;
        rapport.commandes.push({ tic: c.tic, type: ty, typeAppel: c.commande && c.commande.typeAppel });
        if (ty === 'pousser' && une('poussee')) { await prendre(`première Poussée du Scripté (commande au tic ${c.tic})`, 'poussee'); }
      }
      if (ep.length && une('epingle')) await prendre(`première épingle (premier Appel, type ${ep[0].type})`, 'appel-epingle');
      const types = new Set(ep.map(x => x.type));
      for (const ty of types) if (vus.has('epingle') && une('type-' + ty) && ty !== ep[0].type) await prendre(`première épingle de type ${ty}`, `appel-${ty}`);
      if (e.carnet && e.carnet !== derniere) {
        rapport.lignes.push({ tic: e.tic, carnet: e.carnet }); derniere = e.carnet;
        if (nCarnet++ < 8) await prendre(`ligne neuve du carnet : « ${e.carnet} »`, `carnet-${nCarnet}`);
      }
      if (e.menace && e.menace.split(/[ ·]/)[0] !== nMenace) { nMenace = e.menace.split(/[ ·]/)[0]; await prendre(`marqueur de menace « ${e.menace} » (première fois)`, `menace-${nMenace.trim().toLowerCase()}`); }
      for (const an of (o.observateur && o.observateur.annonces) || []) {
        if (une(`annonce-${an.genre}-${an.etat}`)) { rapport.evenements.push({ tic: e.tic, annonce: an.genre, etat: an.etat }); await prendre(`annonce de l'observateur : ${an.genre}, état ${an.etat}`, `annonce-${an.genre}-${an.etat}`); }
      }
      if (o.coeur && o.coeur.repu && une('repu')) { await prendre('premier instant où le cœur est repu', 'repu'); await feuilleEpingle('feuille-epingle-repu'); }
      if ((o.flocons || []).some(f => f.reste === 0 && f.resteInitial > 0) && une('vide')) await prendre(`premier gisement vide (flocon ${(o.flocons.find(f => f.reste === 0 && f.resteInitial > 0) || {}).numero})`, 'gisement-vide');
      const riv = (o.rivales || []).filter(r => r.vivant !== false);
      if (riv.length && une('rivale')) await prendre(`première trame où la rivale ${riv[0].nom} est dans l'observateur (${riv[0].cellules} cellules)`, 'rivale');
      if (riv.some(r => r.epingles && r.epingles.length) && une('rivale-epingle')) await prendre('première épingle de la rivale', 'rivale-epingle');
      if (o.contact && o.contact.cellules.length && une('contact')) await prendre('premier contact entre le corps et la rivale', 'contact');
      // (lot U1c, U1-11) la feuille Traiter, ouverte par le contrôle quand le cœur d'une rivale est à ta merci
      if (e.feuille === 'traiter' && !e.carte && une('traiter')) await prendre('feuille Traiter : le cœur de la rivale à ta merci', 'feuille-traiter');
      if (LIEU === 'contact' && !vus.has('breche')) {
        const c = await lire('window.__v2.corpsProche(80, 56)');
        if (c && Math.hypot(c.x - 80, c.y - 56) <= 3 && une('breche')) await prendre(`le corps à la brèche de l'anneau (cellule ${c.x}, ${c.y})`, 'breche');
      }
      const em = await lire(`(() => { const x = document.querySelector('[data-role=emergences]'); return x ? x.textContent.trim() : ''; })()`);
      if (em && une('puce-' + em.slice(0, 20))) { if ([...vus].filter(v => v.startsWith('puce-')).length <= 4) await prendre(`puce d'émergence : « ${em} »`, `puce-${[...vus].filter(v => v.startsWith('puce-')).length}`); }
    }
    if (!milieuFait && e.tic >= MILIEU[0]) {
      milieuFait = true; await milieu();
      if (PC) { MILIEU.shift(); }
    }
    if (PC && MILIEU.length && milieuFait && e.tic >= MILIEU[MILIEU.length - 1] && une('pc-2')) { await prendre('milieu de partie, plus tard', 'pc-milieu-2'); break; }
    const pas = e.tic < 300 ? 1 : 2;
    await a.eval(`window.__v2.avancer(${pas})`);
    await attendre(20);
    if (s % 25 === 0) journal(`tic ${e.tic}`);
  }
  const e = await etat();
  rapport.finale = e;
  if (!PC && rapport.arret === undefined) {
    await prendre(`carte de fin (carte ${e.carte})`, 'fin');
    // un bouton [Carnet] sur la carte de fin
    if (await cliquer('[data-role=fin-j2] button[data-nom=carnet]')) {
      await prendre('la page du carnet rouverte depuis la carte de fin', 'fin-page');
      await cliquer('[data-role=page-carnet] button[data-nom=fermer]');
    }
  }
  // (lot U1e) le journal des commandes de la partie (le Scripté), pour rejouer une trame du banc sous Node
  rapport.journal = await lire('window.__v2.journal()');
  rapport.erreurs = await lire('window.__errs || []');
  return rapport;
};
