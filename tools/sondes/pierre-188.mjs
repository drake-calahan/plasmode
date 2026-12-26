// Critère 188-4 du J3 (cahier, § 0.70, décision 188 b ; contre-s1-2c3, m1) : un glisser relâché près d'une pierre de Premier contact, là où ton corps et Azur sont à
// trois cellules d'elle (les deux montants de la porte, x ≈ 80, et le reste de l'anneau), ouvre-t-il une Morsure sans [Appel ici] ? De vraies trames, tirées de parties
// jouées ici (l'automate à l'écran, les plans « assaut » et « trancher »), aux trois tailles, à la boîte du lieu ou de près ; le doigt au hasard à deux cellules de la pierre au plus.
//
//   nice -n 19 node tools/sondes/pierre-188.mjs [<copie du dépôt>] [--glissers=10000] [--tirage=7] [--graines=4] [--fin=6000] [--fautes=<fichier.jsonl>]
//
// Rend une ligne JSON : trames, glissers, ceux relâchés sur une pierre (`pierre`), dans le doute (`doute` : les deux peaux à PORTEE_PEAU du doigt), les Morsures ouvertes (`morsures`,
// aperçu ou question), les feuilles d'Azur ; puis les fautes : `morsureSansAppel`, `feuilleSansAppel`, `murTait` (dans le doute, un refus « mur » qui tait la Morsure) et
// `partiDansLeDoute`. Code 1 à la première faute. <copie> : jouer et juger une autre copie, celle d'avant.
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const args = process.argv.slice(2), lire = (nom, d) => args.find(a => a.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? d;
const racine = resolve(args.find(a => !a.startsWith('--')) ?? fileURLToPath(new URL('../..', import.meta.url))), imp = p => import(pathToFileURL(resolve(racine, p)).href);
const nombre = Number(lire('glissers', 10000)), graines = Number(lire('graines', 4)), fin = Number(lire('fin', 6000)), fichier = lire('fautes', null);
if (![nombre, graines, fin].every(n => Number.isInteger(n) && n > 0) || args.some(a => a.startsWith('--') && !/^--(glissers|tirage|graines|fin|fautes)=/.test(a))) { console.error('usage : pierre-188.mjs [<copie>] [--glissers=10000] [--tirage=7] [--graines=4] [--fin=6000] [--fautes=<fichier>]'); process.exit(2); }
const { partieEcranJ2 } = await imp('tools/arene-ecran.mjs'), { creerLecteur, JOUEUR, PROPRIO_MUR } = await imp('src/interface/lecteur-trame.js'), { doigt } = await imp('tests/aides/viser-163.mjs');
const { modeleHud, disposition } = await imp('src/interface/hud.js'), { PORTEE_PEAU } = await imp('src/interface/visee.js'), { creerAlea } = await imp('src/logique/alea.js'), { joueurDePlan } = await imp('tools/sondes/plans-contact.mjs');
const lieu = JSON.parse(readFileSync(resolve(racine, 'src/logique/lieux/contact.json'), 'utf8')), notions = [...lieu.notions, ...lieu.aides], AZUR = 2, PRES = 3;
const alea = creerAlea(Number(lire('tirage', 7))), hasard = () => alea.suivant(), parmi = l => l[Math.floor(hasard() * l.length)];

// les pierres d'une trame dont ton corps et Azur sont à PRES cellules au plus
function pierresDe(v) {
  const l = [], a = (x, y, org) => { for (let j = Math.max(0, y - PRES); j <= Math.min(v.H - 1, y + PRES); j++) for (let i = Math.max(0, x - PRES); i <= Math.min(v.W - 1, x + PRES); i++) if (v.proprio[j * v.W + i] === org) return true; return false; };
  for (let y = 0; y < v.H; y++) for (let x = 0; x < v.W; x++) if (v.proprio[y * v.W + x] === PROPRIO_MUR && a(x, y, JOUEUR) && a(x, y, AZUR)) l.push([x, y]);
  return l;
}
const trames = [];
for (let graine = 1; graine <= graines; graine++) for (const plan of [null, 'assaut', 'trancher']) partieEcranJ2('contact', graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: w => {
  if (w.tic < 1200 || w.tic % 100 !== 0) return;
  const vue = creerLecteur().lire(w.proprio.buffer.slice(0)), pierres = pierresDe(vue);
  if (pierres.length > 0) trames.push({ vue, graine, plan, tic: w.tic, pierres });
} });
const TAILLES = [[1400, 966, 'souris'], [823, 707, 'doigt'], [390, 844, 'doigt']], net = t => t.replaceAll('\u00a0', ' '), APPELS = ['Appel ici', 'Appel au flocon'];
const r = { trames: trames.length, glissers: 0, pierre: 0, doute: 0, doutePierre: 0, morsures: 0, feuilles: 0, morsureSansAppel: 0, feuilleSansAppel: 0, murTait: 0, partiDansLeDoute: 0 };
for (let n = 0; n < nombre && trames.length > 0; n++) {
  const { vue, graine, plan, tic, pierres } = parmi(trames), [L, H, genre] = parmi(TAILLES), [px, py] = parmi(pierres), camera = hasard() < 0.5 ? { cx: 60, cy: 52, rayon: 50 } : { cx: px, cy: py, rayon: 30 };
  const D = doigt(vue, { graine, camera, genre, notions, taille: [L, H] }), a = D.ecran(px + 4 * hasard() - 2, py + 4 * hasard() - 2), o = D.glisser(D.ecran(vue.coeurs[0], vue.coeurs[1]), a), e = o.etat;
  const w = D.vise(a), pierre = vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)] === PROPRIO_MUR, doute = D.proche(a, JOUEUR).d <= PORTEE_PEAU && D.proche(a, AZUR).d <= PORTEE_PEAU;
  let faute = null;
  r.glissers++; r.pierre += pierre; r.doute += doute; r.doutePierre += pierre && doute;
  if (doute && o.soumis.length > 0) faute = 'partiDansLeDoute';
  else if (e.fantome?.type === 'mordre') { r.morsures++; if (e.appelIci === null) faute = 'morsureSansAppel'; }
  else if (e.question?.type === 'mordre') { r.morsures++; if (!e.question.ici) faute = 'morsureSansAppel'; }
  else if (e.feuille?.genre === 'rivale') {
    r.feuilles++;
    const m = modeleHud({ vue, etat: e, camera: D.camera, disposition: disposition(L, H, { j2: true, u1: true }), notions, actes: lieu.actes });
    if (!(m.feuille?.decisions ?? []).some(d => d.inactif !== true && APPELS.includes(net(d.texte)))) faute = 'feuilleSansAppel';
  } else if (doute && e.message?.cle === 'mur') faute = 'murTait';
  if (faute === null) continue;
  r[faute]++;
  if (fichier !== null) appendFileSync(fichier, `${JSON.stringify({ faute, graine, plan, tic, taille: [L, H], camera, a: a.map(v => +v.toFixed(1)), pierre, doute, ruban: o.ruban })}\n`);
}
console.log(JSON.stringify(r));
process.exit(r.morsureSansAppel + r.feuilleSansAppel + r.murTait + r.partiDansLeDoute > 0 ? 1 : 0);
