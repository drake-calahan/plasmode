// PLASMODE v2 : tâche T2b-20, décision 260 (e) du cahier du J3 (§ 0.142), défaut 14 d'un joueur neuf : toucher le vide d'une fiche a valu [Remplacer], à 10 px au-dessus du bouton. Sur la vraie page, de vrais touchers
// (Input.dispatchTouchEvent), à 2, 4 … 16 px des quatre bords de chaque bouton de la fiche d'une épingle : où se pose le doigt, et quel bouton reçoit le clic. Rien n'est joué : le clic est noté, puis arrêté.
//   node tools/conteneur.mjs tools/banc/marge-260.mjs --largeur 390 --hauteur 844 --images finies --requete "mute&touch&banc&campagne=1&lieu=contact&graine=4461&automate=scripte&vitesse=0&dpr=0.5"
//   environnement : LIEU (contact), TICS (600), RAYONS (1,6,12,20 : le rayon du doigt, en px), SORTIE (un fichier .jsonl)
//   node tools/banc/marge-260.mjs --resumer a.jsonl     par rayon et par distance : sur combien de touchers hors de tout bouton un bouton a pris le doigt
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const NOTER = `(() => { window.__pris = []; const nom = e => { const b = e instanceof Element ? e.closest('button') : null; return b ? b.getAttribute('data-nom') || b.getAttribute('data-role') || b.textContent.trim().slice(0, 20) : null; };
  addEventListener('pointerdown', e => window.__pris.push(['pose', nom(e.target)]), true);
  addEventListener('click', e => { window.__pris.push(['clic', nom(e.target)]); }, true);
  // ce qui passe la garde de la page (sur .hud, en capture) arrive ici, et s'arrête avant le bouton
  document.querySelector('.hud [data-role="feuille"]').addEventListener('click', e => { window.__pris.push(['agit', nom(e.target)]); e.stopImmediatePropagation(); }, true); return 1; })()`;
const BOUTONS = `(() => [...document.querySelectorAll('.hud [data-role="feuille"] button')].filter(b => b.getClientRects().length > 0).map(b => { const r = b.getBoundingClientRect(); return { nom: b.getAttribute('data-nom') || b.textContent.trim(), x: r.left, y: r.top, l: r.width, h: r.height }; }))()`;
export default async function (a) {
  const env = process.env, LIEU = env.LIEU || 'contact', TIC = +(env.TICS || '600'), RAYONS = (env.RAYONS || '1,6,12,20').split(',').map(Number), F = env.SORTIE; if (F) writeFileSync(F, '');
  const { seanceBanc } = await import('./seance-banc.mjs'), requete = await a.eval('location.search'), lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'].map(k => [k, JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${k}.json`, import.meta.url), 'utf8'))]));
  await a.eval(seanceBanc({ requete, lieux, lieu: LIEU }).script); await a.sleep(5000);
  for (let k = 0; k < 200 && !(await a.eval('!!(window.__v2 && window.__v2.vue && window.__v2.vue())')); k++) await a.sleep(250);
  await a.eval(`(() => { for (const b of document.querySelectorAll('button')) if (/Jouer|Commencer/.test(b.textContent) && b.offsetParent) { b.click(); return 1; } return 0; })()`); await a.sleep(1500);
  await a.eval('window.__v2.automate(true)'); for (let k = 0; k < 2000 && (await a.eval('window.__v2.avancer(2)')) < TIC; k++); await a.eval('window.__v2.automate(false)');
  await a.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await a.sleep(800);
  const doigt = async (x, y, r) => { await a.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: r, radiusY: r, force: 1, id: 1 }] }); await a.sleep(40); await a.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await a.sleep(120); };
  const e = await a.eval(`(async () => { const V = window.__v2, S = await import('/src/interface/selection.js'), e = V.epingles()[0]; if (!e) return null; const p = V.versEcran(e.x + 0.5, e.y + 0.5); return [p.x, p.y - S.TETE_EPINGLE]; })()`);
  if (e === null) { console.log('aucune épingle'); return; }
  await doigt(e[0], e[1], 6); await a.sleep(500); const B = await a.eval(BOUTONS); console.log('fiche :', B.map(b => b.nom).join(', '));
  await a.eval(NOTER);
  const dansUn = (x, y) => B.some(b => x >= b.x && x <= b.x + b.l && y >= b.y && y <= b.y + b.h), fiche = await a.eval(`(() => { const r = document.querySelector('.hud [data-role="feuille"]').getBoundingClientRect(); return { x: r.left, y: r.top, l: r.width, h: r.height }; })()`);
  for (const r of RAYONS) for (const b of B.slice(0, 4)) for (const [cote, fx, fy] of [['haut', 0, -1], ['bas', 0, 1], ['gauche', -1, 0], ['droite', 1, 0]]) for (let d = 2; d <= 16; d += 2) {
    const x = b.x + b.l / 2 + fx * (b.l / 2 + d), y = b.y + b.h / 2 + fy * (b.h / 2 + d); if (dansUn(x, y) || x < fiche.x + 2 || y < fiche.y + 2 || x > fiche.x + fiche.l - 2 || y > fiche.y + fiche.h - 2) continue;
    await a.eval('window.__pris.length = 0'); await doigt(x, y, r); const p = await a.eval('window.__pris.slice()'), l = { lieu: LIEU, r, bouton: b.nom, cote, d, x: Math.round(x), y: Math.round(y), pose: p.find(q => q[0] === 'pose')?.[1] ?? null, clic: p.find(q => q[0] === 'clic')?.[1] ?? null, agit: p.find(q => q[0] === 'agit')?.[1] ?? null };
    if (F) appendFileSync(F, `${JSON.stringify(l)}\n`);
    if ((await a.eval(BOUTONS)).length === 0) { await doigt(e[0], e[1], 6); await a.sleep(400); }
  }
}
export function resumer(L) { const r = {}; for (const l of L) { const q = r[`rayon ${l.r}`] ??= {}, c = q[l.d] ??= [0, 0, 0]; c[0]++; if (l.clic !== null) c[1]++; if (l.agit !== null) c[2]++; } return r; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === '--resumer') {
  const L = process.argv.slice(3).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)));
  for (const [k, q] of Object.entries(resumer(L))) console.log(`${k} : ${Object.entries(q).map(([d, [n, c, g]]) => `à ${d} px ${c} clics, ${g} agissent, sur ${n}`).join(' ; ')}`);
}
