// Mutations : améliorations choisies entre deux boîtes.
import { baseTraits } from './game.js';

export const MUTATIONS = [
  { id: 'cils', name: 'Cils vibratiles', glyph: '≋', text: 'Ta matière se déplace 11 % plus vite.', max: 3, apply: (t, n) => { t.speed *= Math.pow(1.11, n); } },
  { id: 'membrane', name: 'Membrane épaisse', glyph: '◍', text: 'Ta matière encaisse 18 % de morsures en plus.', max: 3, apply: (t, n) => { t.tough *= Math.pow(1.18, n); } },
  { id: 'enzymes', name: 'Enzymes voraces', glyph: '✶', text: 'Ta matière dévore 16 % plus fort.', max: 3, apply: (t, n) => { t.attack *= Math.pow(1.16, n); } },
  { id: 'veines', name: 'Veines profondes', glyph: '⟿', text: 'Le flux nourricier porte bien plus loin dans le réseau.', max: 2, apply: (t, n) => { t.loss = 1 - (1 - t.loss) * Math.pow(0.6, n); } },
  { id: 'jeune', name: 'Jeûne', glyph: '◔', text: 'La matière isolée survit 45 % plus longtemps sans nourriture.', max: 2, apply: (t, n) => { t.hunger /= Math.pow(1.45, n); } },
  { id: 'fertile', name: 'Sporulation', glyph: '⁂', text: 'L\'organisme se régénère 25 % plus vite.', max: 3, apply: (t, n) => { t.fertility *= Math.pow(1.25, n); } },
  { id: 'coeur', name: 'Cœur vaste', glyph: '◉', text: 'Le cœur seul entretient 9 000 unités de matière en plus.', max: 3, apply: (t, n) => { t.capBase += 9000 * n; } },
  { id: 'symbiose', name: 'Mutualisme', glyph: '⚭', text: 'Chaque nœud relié rapporte 13 % de matière en plus.', max: 3, apply: (t, n) => { t.nodeBonus *= Math.pow(1.13, n); } },
  { id: 'sillon', name: 'Sillons profonds', glyph: '〰', text: 'Tes courants durent bien plus longtemps et entraînent plus de matière.', max: 2, apply: (t, n) => { t.flowLife = 9 * (1 + 0.8 * n); t.flowObey = Math.min(0.95, 0.7 + 0.12 * n); } },
  { id: 'instinct', name: 'Instinct impérieux', glyph: '➶', text: 'Une plus grande part de la matière répond à ton appel, et plus fort.', max: 2, apply: (t, n) => { t.obedience = Math.min(0.95, t.obedience + 0.17 * n); t.willPower = Math.min(0.95, t.willPower + 0.1 * n); } },
  { id: 'pigment', name: 'Pigment', glyph: '☼', text: 'La lumière et le sel te brûlent deux fois moins.', max: 2, apply: (t, n) => { t.resist *= Math.pow(2, n); } },
  { id: 'flair', name: 'Flair', glyph: '❋', text: 'L\'organisme sent la nourriture de plus loin et y va seul.', max: 2, apply: (t, n) => { t.scent *= Math.pow(1.7, n); } },
  { id: 'cicatrice', name: 'Cicatrisation', glyph: '✚', text: 'La matière nourrie récupère 60 % plus vite de ses blessures.', max: 2, apply: (t, n) => { t.regen *= Math.pow(1.6, n); } },
  { id: 'sursaut', name: 'Sursaut prolongé', glyph: '⚡', text: 'Le Sursaut dure plus longtemps et revient plus vite.', max: 2, needs: 'surge', apply: (t, n) => { t.surgeDur = 3.5 + 1.5 * n; t.surgeCd = 20 - 4 * n; } },
  { id: 'toxine', name: 'Toxine concentrée', glyph: '☣', text: 'Le nuage toxique est plus large, plus violent, plus fréquent.', max: 2, needs: 'toxin', apply: (t, n) => { t.toxinR = 95 + 28 * n; t.toxinPow = 2.4 + 0.9 * n; t.toxinCd = 26 - 5 * n; } },
  { id: 'venin', name: 'Épines venimeuses', glyph: '✴', text: 'Le nuage de tes Épines ronge moitié plus fort.', max: 2, needs: 'epine', apply: (t, n) => { t.epinePow = 1 + 0.5 * n; } },
  { id: 'spores', name: 'Spores lourdes', glyph: '❂', text: 'Tes Sporanges tirent plus souvent, plus loin, et chaque volée porte plus de matière.', max: 2, needs: 'sporange', apply: (t, n) => { t.sporeMass = 1 + 0.4 * n; t.sporeCd = 1 - 0.18 * n; t.sporeRange = 1 + 0.15 * n; } },
  { id: 'cordyceps', name: 'Cordyceps', glyph: '♆', text: 'La contamination gagne tes proies 30 % plus vite, des ouvrières jusqu’au plus grand des hôtes.', max: 2, needs: 'host', apply: (t, n) => { t.hostInfect = Math.pow(1.3, n); } },
  { id: 'chitine', name: 'Chitine épaissie', glyph: '⬢', text: 'Tes hôtes ont moitié plus de vie et guérissent plus vite dans ta matière.', max: 2, needs: 'host', apply: (t, n) => { t.hostHp = Math.pow(1.5, n); } },
  { id: 'pheromone', name: 'Phéromones entêtantes', glyph: '❦', text: 'Ta phéromone porte plus loin, dure plus longtemps et revient plus vite.', max: 2, needs: 'host', apply: (t, n) => { t.lureRange = 700 + 220 * n; t.lureCd = 16 - 4 * n; } },
  { id: 'bourgeon', name: 'Bourgeons vivaces', glyph: '❀', text: 'Les bourgeons vivent plus longtemps et repoussent plus vite.', max: 2, needs: 'bud', apply: (t, n) => { t.budLife = 22 + 9 * n; t.budCd = 34 - 7 * n; } },
];

export function playerTraits(picks) {
  const t = baseTraits();
  t.surgeDur = 3.5; t.surgeCd = 20; t.toxinR = 95; t.toxinPow = 2.4; t.toxinCd = 26; t.budLife = 22; t.budCd = 34;
  for (const m of MUTATIONS) { const n = picks[m.id] || 0; if (n > 0) m.apply(t, n); }
  return t;
}

// trois propositions distinctes, tirées parmi celles qui ne sont pas au maximum
export function draft(picks, unlocked, rnd = Math.random, n = 3) {
  const pool = MUTATIONS.filter(m => (picks[m.id] || 0) < m.max && (!m.needs || unlocked.includes(m.needs)));
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

// La teinte de la souche dérive avec ses mutations : chaque gène laisse sa trace dans la couleur.
export function playerPalette(picks) {
  const n = id => picks[id] || 0;
  let mid = [1.00, 0.60, 0.05], deep = [0.26, 0.09, 0.00], hot = [1.00, 0.95, 0.62];
  const add = (v, d, k) => v.map((x, i) => x + d[i] * k);
  // de petites dérives : la souche reste d'or, mais chaque gène la nuance
  mid = add(mid, [0.00, -0.045, 0.00], Math.min(3, n('enzymes')));            // la morsure tire vers l'orangé
  mid = add(mid, [-0.045, 0.03, 0.00], Math.min(3, n('fertile')));            // la sporulation verdit l'or
  mid = add(mid, [0.00, 0.012, 0.03], Math.min(3, n('membrane')));            // la membrane le pâlit à peine
  mid = add(mid, [-0.04, 0.035, 0.00], Math.min(3, n('toxine') + n('venin')));  // le venin le rend acide
  deep = add(deep, [0.025, 0.00, 0.00], Math.min(4, n('coeur') + n('symbiose')));
  hot = add(hot, [0.00, -0.01, 0.03], Math.min(3, n('membrane') + n('instinct')));
  const cl = v => v.map(x => Math.max(0, Math.min(1, x)));
  mid = cl(mid); deep = cl(deep); hot = cl(hot);
  const hex = v => '#' + v.map(x => Math.round(Math.min(1, x * 1.05 + 0.08) * 255).toString(16).padStart(2, '0')).join('');
  return { name: 'or', deep, mid, hot, css: hex(mid) };
}
