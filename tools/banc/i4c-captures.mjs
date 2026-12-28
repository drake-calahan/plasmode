// Captures du lot I4c (décision 141 d) : chaque scène de tools/banc/i4-ecran.mjs (le banc d'I4, trames fabriquées),
// capturée dans Chromium sans tête, avec le relevé du banc d'U1 (tools/banc/ui-u1-captures.mjs : RELEVE, chevauchements,
// débord des boutons). Le banc d'U1 ne joue que les lieux de l'acte I (LIEUX_BANC) : les feuilles d'I4 ne s'y ouvrent pas,
// d'où ce banc qui en reprend le relevé (écart déclaré au rapport lot-i4c.md).
//   SORTIE=docs/v2/j3/captures/i4c node tools/conteneur.mjs tools/banc/i4c-captures.mjs --page tools/banc/i4-ecran.html \
//     --largeur 1400 --hauteur 966 --attente 3000
// Chaque capture : i4c-<scène>-<L>x<H>.jpg dans SORTIE (shots/i4c par défaut) ; la sortie JSON porte par scène la feuille
// ouverte, les tailles (texte --t, bouton --bouton, première ligne de Vu), les boutons de la feuille (rectangle, signe,
// mot), si la feuille tient (scrollHeight ≤ clientHeight) et le relevé d'U1 (plus petit texte, coupes, chevauchements).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEVE, chevauchements } from './ui-u1-captures.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// la feuille : tailles, boutons, tenue (lu dans la page)
export const FEUILLE = `(() => {
  const f = document.querySelector('[data-role="feuille"]');
  if (!f || !f.getClientRects().length || getComputedStyle(f).display === 'none') return null;
  const hud = f.closest('.hud') || document.body, s = getComputedStyle(hud);
  const premiere = f.querySelector('section.vu .ligne');
  const boutons = [...f.querySelectorAll('button[data-nom]')].filter(b => b.getClientRects().length).map(b => {
    const r = b.getBoundingClientRect(), sg = b.querySelector('.signe'), mt = b.querySelector('.mot');
    return { nom: b.getAttribute('data-nom'), x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), h: Math.round(r.height),
      signe: sg ? sg.textContent : null, mot: mt ? mt.textContent : null, texte: sg ? null : b.textContent,
      px: parseFloat(getComputedStyle(mt || b).fontSize), dedans: r.bottom <= f.getBoundingClientRect().bottom + 0.5 };
  });
  const r = f.getBoundingClientRect();
  return { u1: f.getAttribute('data-u1'), t: s.getPropertyValue('--t').trim(), bouton: s.getPropertyValue('--bouton').trim(),
    rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
    tient: f.scrollHeight <= f.clientHeight + 1, scrollHeight: f.scrollHeight, clientHeight: f.clientHeight,
    premiere: premiere ? { texte: premiere.textContent, px: parseFloat(getComputedStyle(premiere).fontSize), gras: getComputedStyle(premiere).fontWeight } : null,
    vu: [...f.querySelectorAll('section.vu .ligne')].map(e => e.textContent),
    pourquoi: [...f.querySelectorAll('section.pourquoi .ligne')].map(e => e.textContent), boutons };
})()`;

export default async function (api) {
  const taille = await api.eval('[innerWidth, innerHeight]');
  for (let k = 0; k < 100 && !(await api.eval('!!window.__i4')); k++) await api.sleep(200);
  const sortieDossier = process.env.SORTIE ? path.resolve(racine, process.env.SORTIE) : path.join(racine, 'shots', 'i4c');
  mkdirSync(sortieDossier, { recursive: true });
  const lire = async expr => JSON.parse(await api.eval(`JSON.stringify((${expr}) ?? null)`));
  const scenes = await api.eval('window.__i4.scenes'), sortie = [];
  for (const s of scenes) {
    const r = await api.eval(`window.__i4.scene(${JSON.stringify(s)}).feuille`);
    await api.sleep(200);
    const fichier = `i4c-${s}-${taille[0]}x${taille[1]}.jpg`;
    const c = await api.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    writeFileSync(path.join(sortieDossier, fichier), Buffer.from(c.result.data, 'base64'));
    const releve = await lire(RELEVE);
    releve.chevauchements = chevauchements(releve.places);
    sortie.push({ scene: s, fichier, feuille: r, detail: await lire(FEUILLE), pxMin: releve.min, pxMinTexte: releve.minTexte, coupes: releve.coupes, chevauchements: releve.chevauchements });
  }
  return sortie;
}
