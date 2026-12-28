// PLASMODE v2 — décision 254 (b) du cahier du J3 (§ 0.136), lot T2b-20 : la table de toutes les fiches et de tous leurs boutons, sur la vraie page, aux trois tailles de téléphone.
// À des instants d'une partie du Scripté, le temps arrêté, un vrai doigt touche tout ce qui s'ouvre (chaque épingle, chaque cœur, des formes et des cellules du corps, la rivale, ses épingles, ses formes, les
// flocons, l'Objectif, le revenu, [Pouls]) ; à l'ouverture, sans défiler, chaque bouton de la fiche est-il entier, haut de 44 px au moins, et sous le doigt à ses cinq points ? La pause l'est-elle ? Puis chaque bouton
// de la fiche qui ouvre un devis ou une question est pressé, et ce qui s'ouvre est lu de même. Rien n'est confirmé : la partie reste celle du Scripté.
//   node tools/conteneur.mjs tools/banc/fiches-254.mjs --largeur 390 --hauteur 844 --images finies --requete "mute&touch&banc&campagne=1&lieu=contact&graine=4461&automate=scripte&vitesse=0&dpr=0.5"
//   environnement : LIEU (contact), TICS (600,1500,3000), TAILLES (390x844,360x740,412x915), SORTIE (un fichier .jsonl), CELLULES (6 : cellules du corps essayées), IMAGES (un dossier : une image par fiche et par taille)
//   node tools/banc/fiches-254.mjs --resumer a.jsonl [b.jsonl …]     par taille : les fiches ouvertes, leurs boutons, ceux qui se voient, et ceux qui manquent, par fiche
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const TELEPHONES = Object.freeze([[390, 844], [360, 740], [412, 915]]), HAUT_DOIGT = 44;
// Dans la page : ce qui est ouvert, et ses boutons
const LIRE = `(() => {
  const vu = e => e && !e.hidden && e.getClientRects().length > 0, q = r => document.querySelector('.hud [data-role="' + r + '"]'), L = innerWidth, H = innerHeight;
  const sous = (e, r, x, y) => { const p = document.elementFromPoint(x, y); return p !== null && (p === e || e.contains(p)); };
  // ce qui est peint par-dessus, qu'il prenne le doigt ou non (une bulle, un refus) : le premier élément qui a un fond ou un texte, avant le bouton
  const nu = document.createElement('style'); nu.textContent = '.hud, .hud * { pointer-events: auto !important; }';
  const peint = p => { const s = getComputedStyle(p); if (s.visibility === 'hidden' || s.clipPath !== 'none') return false; if (/^rgba\\(.*, 0\\)$/.test(s.backgroundColor) === false && s.backgroundColor !== 'transparent') return true; return [...p.childNodes].some(n => n.nodeType === 3 && n.data.trim() !== ''); };
  const couvre = (e, x, y) => { for (const p of document.elementsFromPoint(x, y)) { if (p === e || e.contains(p) || p.contains(e)) return null; if (p.tagName !== 'CANVAS' && peint(p)) { const q = p.closest('[data-role]'); return q ? q.getAttribute('data-role') : p.className || p.tagName; } } return null; };
  const lire = (e, dans) => { const r = e.getBoundingClientRect(), c = dans.getBoundingClientRect(), j = 8; let n = 0, dessus = null, prend = null;
    document.head.appendChild(nu); for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + j, r.top + j], [r.right - j, r.top + j], [r.left + j, r.bottom - j], [r.right - j, r.bottom - j]]) dessus ??= couvre(e, x, y); nu.remove();
    for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + j, r.top + j], [r.right - j, r.top + j], [r.left + j, r.bottom - j], [r.right - j, r.bottom - j]]) { if (sous(e, r, x, y)) n++; else { const p = document.elementFromPoint(x, y); prend ??= p ? (p.closest('[data-role]') ?? p).getAttribute('data-role') || p.className || p.tagName : 'rien'; } }
    const entier = r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= 0 && r.bottom <= H && r.left >= 0 && r.right <= L;
    return { nom: e.getAttribute('data-nom') || e.getAttribute('data-role') || '', texte: e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 40), inactif: e.getAttribute('data-inactif') === '1' || e.getAttribute('aria-disabled') === 'true', x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height), points: n, entier, dessus, prend }; };
  const e = window.__v2.controle(), o = { genre: e.feuille ? e.feuille.genre : null, etape: e.feuille ? e.feuille.etape ?? null : null, attente: e.feuille ? e.feuille.cible === 'attente' : false, question: !!e.question, devis: e.fantome ? e.fantome.type : null, pouls: false, loupe: !!e.loupe, refus: e.refus ? e.refus.raison : null, boites: [], boutons: [] };
  for (const role of ['feuille', 'fantome', 'question']) { const b = q(role); if (!vu(b)) continue; const r = b.getBoundingClientRect(); o.boites.push({ role, x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height), contenu: b.scrollHeight, defile: Math.round(b.scrollTop) });
    for (const x of b.querySelectorAll('button')) if (vu(x)) o.boutons.push({ dans: role, ...lire(x, b) }); }
  const P = q('panneau-pouls'); if (vu(P)) { o.pouls = true; const r = P.getBoundingClientRect(); o.boites.push({ role: 'pouls', x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height), contenu: P.scrollHeight, defile: 0 }); for (const x of q('crans').querySelectorAll('button')) if (vu(x)) o.boutons.push({ dans: 'pouls', ...lire(x, P), nom: x.getAttribute('data-parametre') + ' ' + x.getAttribute('data-valeur') }); }
  const U = q('puces'); if (vu(U)) { const r = U.getBoundingClientRect(); for (const x of U.querySelectorAll('button')) if (vu(x)) o.boutons.push({ dans: 'puces', ...lire(x, document.body) }); }
  const t = q('temps').querySelector('button'), r = t.getBoundingClientRect(); o.pause = [[.5, .5], [.1, .1], [.9, .1], [.1, .9], [.9, .9]].filter(([a, b]) => sous(t, r, r.left + a * r.width, r.top + b * r.height)).length;
  o.texte = vu(q('feuille')) ? [...q('feuille').querySelectorAll('.ligne')].map(x => x.textContent).join(' / ').slice(0, 160) : vu(q('question')) ? q('question').textContent.slice(0, 80) : '';
  return o; })()`;
// Dans la page, la demi-seconde où la place d'une fiche garde le second toucher (vue-feuille.js) : combien des cinq points de la pause répondent ; null, hors d'elle. Une machine chargée la fait durer : la fiche se lit après
const GARDE = `(() => { if (document.querySelector('.hud')?.getAttribute('data-garde') !== '1') return null; const t = document.querySelector('.hud [data-role="temps"] button'), r = t.getBoundingClientRect();
  return [[.5, .5], [.1, .1], [.9, .1], [.1, .9], [.9, .9]].filter(([a, b]) => { const p = document.elementFromPoint(r.left + a * r.width, r.top + b * r.height); return p !== null && (p === t || t.contains(p)); }).length; })()`;
// Dans la page : ce qu'un doigt peut toucher, en px, hors des panneaux ; [quoi, x, y]
const CIBLES = n => `(async () => {
  const V = window.__v2, vue = V.vue(), T = await import('/src/interface/lecteur-trame.js'), E = await import('/src/interface/vue-ecran.js'), S = await import('/src/interface/selection.js'), l = [];
  const toile = (x, y) => { const e = document.elementFromPoint(x, y); return e !== null && e.tagName === 'CANVAS' && !e.closest('.loupe'); };
  const mettre = (quoi, x, y, haut = 0) => { const p = V.versEcran(x + 0.5, y + 0.5), k = p.x, m = p.y - haut; if (k > 4 && k < innerWidth - 4 && toile(k, m)) l.push([quoi, Math.round(k), Math.round(m)]); };
  for (const e of V.epingles()) mettre('épingle type ' + e.type, e.x, e.y, S.TETE_EPINGLE);
  for (let k = 0; k < T.CO_LIGNES; k++) { const b = k * T.CO_LARGEUR; if (vue.coeurs[b + T.CO_X] >= 0) mettre('cœur', vue.coeurs[b + T.CO_X], vue.coeurs[b + T.CO_Y]); }
  const R = { n: 0, lignes: [] }; try { const r = E.epinglesRivales(vue); for (let k = 0; k < r.n; k++) mettre('épingle d\\'Azur', r.lignes[k].x, r.lignes[k].y, S.TETE_EPINGLE); } catch { /* aucune */ }
  const vus = new Set(); for (let r = 0; r < T.ST_LIGNES; r++) { const b = r * T.ST_LARGEUR, t = vue.structures[b + T.ST_TYPE]; if (t === 0 || vus.has(t) || vue.structures[b + T.ST_X] < 0) continue; const m = l.length; mettre('forme ' + t, vue.structures[b + T.ST_X], vue.structures[b + T.ST_Y]); if (l.length > m) vus.add(t); }
  for (const [org, nom] of [[1, 'corps'], [2, 'Azur']]) { const C = []; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === org && vue.revele[i] !== 0) C.push(i); for (let k = 0; k < ${n} && C.length > 0; k++) { const i = C[Math.floor((k + 0.5) * C.length / ${n})]; mettre(nom, i % vue.W, Math.floor(i / vue.W)); } }
  for (let r = 0; r < vue.gisements.length / T.GI_LARGEUR; r++) { const b = r * T.GI_LARGEUR; if (vue.gisements[b + T.GI_RESTE] > 0) mettre('flocon', vue.gisements[b + T.GI_X], vue.gisements[b + T.GI_Y]); }
  for (const role of ['objectif', 'economie', 'addition', 'menace', 'pouls']) { const e = document.querySelector('.hud [data-role="' + role + '"]'); if (e && !e.hidden && e.getClientRects().length) { const r = e.getBoundingClientRect(); l.push([role, Math.round(r.left + r.width / 2), Math.round(r.top + Math.min(20, r.height / 2))]); } }
  return l; })()`;
const PLUS_LOIN = Object.freeze(['remplacerEpingle', 'poussee', 'retracter', 'trancher', 'deplacerCoeur', 'morsure', 'troc', 'tribut', 'recoudre']);

export default async function (a) {
  const env = process.env, LIEU = env.LIEU || 'contact', TICS = (env.TICS || '600,1500,3000').split(',').map(Number), TAILLES = env.TAILLES ? env.TAILLES.split(',').map(t => t.split('x').map(Number)) : TELEPHONES, F = env.SORTIE;
  const { seanceBanc } = await import('./seance-banc.mjs'), lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'].map(k => [k, JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${k}.json`, import.meta.url), 'utf8'))]));
  const requete = await a.eval('location.search'), graine = Number(new URLSearchParams(requete).get('graine') || 1); if (F) writeFileSync(F, ''); let n = 0;
  await a.eval(seanceBanc({ requete, lieux, lieu: LIEU }).script); await a.sleep(5000);
  for (let k = 0; k < 200 && !(await a.eval('!!(window.__v2 && window.__v2.vue && window.__v2.vue())')); k++) await a.sleep(250);
  await a.eval(`(() => { for (const b of document.querySelectorAll('button')) if (/Jouer|Commencer/.test(b.textContent) && b.offsetParent) { b.click(); return 1; } return 0; })()`); await a.sleep(1500);
  const images = (k = 2) => a.eval(`new Promise(r => { let n = ${k}; const f = () => (--n < 0 ? r(1) : requestAnimationFrame(f)); f(); })`);
  const lire = async () => { await images(3); return a.eval(LIRE); };
  const fermer = async () => { for (let k = 0; k < 4; k++) { const e = await a.eval('(() => { const e = window.__v2.controle(); return !!(e.feuille || e.question || e.fantome || e.loupe || e.lame || e.pouls); })()'); const p = await a.eval(`(() => { const p = document.querySelector('.hud [data-role="panneau-pouls"]'); return !!p && !p.hidden && p.getClientRects().length > 0; })()`); if (!e && !p) return; await a.key('keyDown', 'Escape', 'Escape', 27); await a.key('keyUp', 'Escape', 'Escape', 27); await images(2); } };
  // IMAGES : un dossier ; la première fiche de chaque nom, à chaque taille, y est prise en image
  const prises = new Set(), noter = async (tic, T, quoi, voie, o) => { n++; const cle = `${T.join('x')}-${LIEU}-${nomFiche(o).replace(/[^\w]+/g, '-')}`;
    if (env.IMAGES && !prises.has(cle)) { prises.add(cle); mkdirSync(env.IMAGES, { recursive: true }); writeFileSync(`${env.IMAGES}/${cle}.png`, Buffer.from((await a.send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); }
    const ligne = JSON.stringify({ lieu: LIEU, graine, tic, taille: T.join('x'), quoi, voie, ...o }); if (F) appendFileSync(F, `${ligne}\n`); else console.log(ligne); };
  for (const tic of TICS) {
    await a.eval('window.__v2.automate(true)'); for (let k = 0; k < 2000; k++) { const t = await a.eval('window.__v2.avancer(2)'); if (t >= tic || !(await a.eval('window.__v2.campagne().enJeu'))) break; } await a.eval('window.__v2.automate(false)');
    if (!(await a.eval('window.__v2.campagne().enJeu'))) break;
    for (const T of TAILLES) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: T[0], height: T[1], deviceScaleFactor: 1, mobile: true }); await a.sleep(400); await images(4); await fermer();
      const vus = new Set();
      for (const [quoi, x, y] of await a.eval(CIBLES(Number(env.CELLULES || 6)))) {
        await a.click(x, y); await a.sleep(60); let o = await lire();
        if (o.loupe) { await a.click(x, y); await a.sleep(60); o = await lire(); }
        if (o.genre !== null || o.question || o.devis || o.pouls) {
          await noter(tic, T, quoi, [], o);
          for (const b of o.boutons) if (b.dans === 'feuille' && !b.inactif && PLUS_LOIN.includes(b.nom) && !vus.has(`${o.genre} ${b.nom}`)) {
            vus.add(`${o.genre} ${b.nom}`); await fermer(); await a.click(x, y); await a.sleep(60); await images(2);
            const press = await a.eval(`(() => { const b = [...document.querySelectorAll('.hud [data-role="feuille"] button')].find(b => b.getClientRects().length && b.getAttribute('data-nom') === '${b.nom}'); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
            if (press) { await a.click(press[0], press[1]); await images(2); const garde = await a.eval(GARDE); await a.sleep(500); for (let k = 0; k < 40 && (await a.eval(GARDE)) !== null; k++) await a.sleep(100); await images(6); const p = await a.eval(LIRE); if (garde !== null) p.garde = garde; if (p.genre !== null || p.question || p.devis) await noter(tic, T, quoi, [b.nom], p); }
          }
        }
        await fermer();
      }
    }
  }
  return { fiches: n, erreurs: await a.eval('window.__errs') };
}

/** Un bouton se voit : entier dans sa fiche et dans la fenêtre, sous le doigt à ses cinq points, haut de 44 px au moins, et rien de peint par-dessus. */
export const seVoit = b => b.entier && b.points === 5 && b.h >= HAUT_DOIGT && !b.dessus;
/** Le nom d'une fiche dans la table : son genre, son étape, ce qu'elle attend, ou son devis. */
export const nomFiche = o => (o.question ? 'question' : o.devis ? `devis ${o.devis}${o.genre && o.boutons.some(b => b.dans === 'feuille') ? ` sur ${o.genre}` : ''}` : o.pouls ? 'pouls' : `${o.genre}${o.etape ? ` ${o.etape}` : ''}${o.attente ? ', cible attendue' : ''}`);
/** La table, par taille : { fiches, boutons, vus, pause (fiches où elle se touche partout, la garde comprise), ouvertes en haut, par nom : { fiches, boutons, vus, manquent: { nom: combien } } }. */
export function table(lignes) {
  const R = {};
  for (const o of lignes) {
    const t = R[o.taille] ??= { fiches: 0, entieres: 0, boutons: 0, vus: 0, pause: 0, enHaut: 0, par: {} }, p = t.par[nomFiche(o)] ??= { fiches: 0, entieres: 0, boutons: 0, vus: 0, pause: 0, manquent: {} }, m = o.boutons.filter(b => !seVoit(b));
    for (const q of [t, p]) { q.fiches++; q.boutons += o.boutons.length; q.vus += o.boutons.length - m.length; if (m.length === 0) q.entieres++; if (o.pause === 5 && (o.garde ?? 5) === 5) q.pause++; } if (o.boites.every(b => b.defile === 0)) t.enHaut++;
    for (const b of m) { const c = `${b.nom || b.texte.replace(/ ·.*/, '')}${b.dessus ? ` (sous ${b.dessus})` : ''}`; p.manquent[c] = (p.manquent[c] ?? 0) + 1; }
  }
  return R;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const l = process.argv.slice(3).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)));
  for (const [t, r] of Object.entries(table(l))) { const { par, ...o } = r; console.log(t, JSON.stringify(o)); for (const [n, p] of Object.entries(par).sort()) console.log(`   ${n} : ${p.entieres}/${p.fiches} fiches, ${p.vus}/${p.boutons} boutons, pause ${p.pause}`, Object.keys(p.manquent).length ? JSON.stringify(p.manquent) : ''); }
}
