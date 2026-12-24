// Sonde de la décision 163, lot A, critère 163-3 (docs/v2/s1/lot-163a.md) : là où aucune rivale n'est en jeu, viser juste ne change
// aucun ordre. L'automate à l'écran (observer + gestes bruités au contrôle, tools/arene-ecran.mjs) joue la partie entière ; la ligne
// porte l'empreinte de son journal, celle du corps et l'issue. À jouer aux deux versions, et à comparer à l'octet :
//   node tools/sondes/journaux-163.mjs --lieux eveil,detour --graines 1-5 [--profils paysage,portrait,souris] [--etiquettes]
//   --etiquettes : le contrôle reçoit aussi, à chaque tic, les mots que la surcouche de la page tracerait sur la carte (163 c) :
//   un geste de l'automate qui tomberait sur un mot changerait alors le journal, et la ligne le dirait
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, empreintePartie, journal, choisirCarte } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../../src/interface/camera.js';
import { creerAutomateEcran } from '../../src/interface/automates/ecran.js';
import { disposition } from '../../src/interface/hud.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerDocument } from '../../tests/aides/dom.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { PROFILS_J2 } from '../arene-ecran.mjs';

/** Une partie de l'automate à l'écran : { lieu, graine, profil, etiquettes, ordres, journal, empreinte, issue, mots } (`mots` : les mots tracés, trame après trame). */
export function jouer(nom, graine, { profil = 'paysage', etiquettes = false, duree = null } = {}) {
  const lieu = lireLieu(nom), P = creerPartie(lieu, { graine }), lecteur = creerLecteur(), [L, H] = PROFILS_J2[profil], j2 = nom !== 'eveil';
  const notions = j2 ? [...lieu.notions, ...(lieu.aides || [])] : ['appel'], camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur }), b = lieu.murs.boiteRonde;
  redimensionner(camera, L, H, disposition(L, H, { j2 }).marges); poserBoite(camera, { cx: b.cx, cy: b.cy, rayon: b.rayon });
  let pioche = null, mots = 0;
  const soumettre = c => { if (c.type === 'pioche') { pioche = c.carte; choisirCarte(P, { carte: c.carte }); } else soumettreJoueur(P, c); };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  const automate = creerAutomateEcran({ controle, camera, graine, bruit: 12, forme: 'carre', notions, lieu: nom, genre: profil === 'souris' ? 'souris' : 'doigt' });
  const ressenti = creerRessenti(), toile = creerDocument().createElement('canvas'), ctx = toile.getContext('2d'), lentilles = creerLentilles({ toile, densite: () => 1 });
  ctx.measureText = t => ({ width: 8 * t.length });
  const fin = duree ?? (lieu.fin ?? 4800) + 60;
  for (let tic = 0; tic < fin && (etatPartie(P).etat === 'enCours' || etatPartie(P).pioche) && !(etatPartie(P).pioche && pioche !== null); tic++) {
    avancerPartie(P, 1);
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer);
      controle.trame(vue);
      if (etiquettes) {
        ressenti.trame(vue);
        const s = lentilles.dessiner(vue, controle.etat(), camera, { largeur: L, hauteur: H, u1: true, emergences: [], ressenti: ressenti.modele });
        controle.etiquettes(s.azur ?? null, s, null); mots += ctx.appels.reduce((n, a) => n + (a[0] === 'fillText' ? 1 : 0), 0); ctx.appels.length = 0;
      }
      automate.trame(vue); rendreTrame(P, pris.buffer);
    }
  }
  const j = journal(P), e = etatPartie(P);
  return { lieu: nom, graine, profil, etiquettes, ordres: j.length, journal: createHash('sha256').update(JSON.stringify(j)).digest('hex'), empreinte: empreintePartie(P), issue: { etat: e.etat, tic: e.tic }, mots };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = { lieux: 'eveil,detour', graines: '1-5', profils: 'paysage', etiquettes: false }, a = process.argv.slice(2);
  const usage = () => { console.error('usage : node tools/sondes/journaux-163.mjs --lieux eveil,detour --graines a-b [--profils paysage,portrait,souris] [--etiquettes]'); process.exit(2); };
  for (let k = 0; k < a.length; k++) { const n = a[k].slice(2); if (a[k] === '--etiquettes') o.etiquettes = true; else if (a[k].startsWith('--') && n in o && a[k + 1] !== undefined) o[n] = a[++k]; else usage(); }
  const g = /^(\d+)-(\d+)$/.exec(o.graines), lieux = o.lieux.split(','), profils = o.profils.split(',');
  if (g === null || +g[1] < 1 || lieux.some(l => l !== 'eveil' && l !== 'detour') || profils.some(p => !(p in PROFILS_J2))) usage();   // les deux lieux sans rivale
  for (const lieu of lieux) for (const profil of profils) for (let graine = +g[1]; graine <= +g[2]; graine++) console.log(JSON.stringify(jouer(lieu, graine, { profil, etiquettes: o.etiquettes })));
}
