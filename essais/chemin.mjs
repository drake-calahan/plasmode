// à chaque pouls où le corps tient tout le chemin : φ de chaque cellule du chemin, le Trésor, la Garde ; et les tics des pas
const R=process.cwd()+'/'; const { mondeDe } = await import(R+'src/jeu/partie.js'); const { REGLAGES } = await import(R+'src/logique/parametres.js');
const { creerSortie } = await import(R+'src/interface/reperes.js'); const F = await import(R+'src/interface/lecteur-trame.js'); const { creerLaRoute } = await import(R+'tools/automates/la-route.mjs'); const { lieuDedale } = await import(R+'tools/verif-dedale.mjs'); const { partieEcranActe2 } = await import(R+'tools/verifier-ecran.mjs'); const { JOUEURS } = await import(R+'tools/sondes/tenir-t35.mjs');
import { writeFileSync } from 'node:fs';
export function jouer(graine, joueur) {
  const J=JOUEURS[joueur], lieu=lieuDedale(), S=creerSortie(lieu.objectif.zone), route=creerLaRoute({regard:60,garde:J.garde??null,auBout:J.auBout===true}), o={joueur,graine,pas:[],lus:[]}; let P=null;
  const decider=(e,sortie)=>{route(e,sortie);const tenus=e.epingles.filter(p=>p.type==='tenir'); if(J.au!==undefined&&e.tic>=J.au&&e.apercus.verrou<=e.tic&&Math.abs(e.apercus.reglages.phiCoeur-REGLAGES.garde[0])>1e-3)sortie.push({type:'regler',parametre:'garde',valeur:REGLAGES.garde[0]});
    if((J.tenir??0)>tenus.length&&e.jetons.libres>0&&!sortie.some(c=>c.type==='appeler')){const C=e.carte,f=e.flocons.filter(q=>q.numero!==0&&q.reste>40&&!e.epingles.some(p=>p.x===q.x&&p.y===q.y)&&autour(C,q)).sort((a,b)=>b.reste-a.reste)[0];if(f)sortie.push({type:'appeler',ordre:'tenir',typeAppel:'gisement',x:f.x,y:f.y});} return sortie.length;};
  const p=partieEcranActe2({source:lieu,graine,decider,suivre(Q,ev){P=Q;for(const e of ev)if(e.type==='coeurDeplace'&&e.org===1&&(e.coeur??0)===0)o.pas.push(mondeDe(Q).tic);},
   suivreTrame(vue){const q=S.lire(vue),m=mondeDe(P),g=m.organismes[1],h=g?.etat.coeurs[0];if(!q||!h||vue.tic%60!==0||!q.tenu||q.pas<=0)return;const T=vue.trajets,W=vue.W;let x=vue.coeurs[F.CO_X],y=vue.coeurs[F.CO_Y];const L=[];
    for(let k=0;k<q.pas;k++){const d=(T[F.TJ_PREMIER+((k/F.PAS_PAR_ENTIER)|0)]>>(3*(k%F.PAS_PAR_ENTIER)))&7;L.push(Math.round(1000*m.phi[0][y*W+x])/1000);x+=F.PAS_X[d];y+=F.PAS_Y[d];}
    o.lus.push({t:vue.tic,d:q.pas,T:Math.round(10*h.tresor[0])/10,c:g.P.phiCoeur[0],n:g.n,phi:L});}});
  o.etat=p.gagne?'gagne':p.issue.etat;o.tic=p.ticGagne??p.issue.tic;return o;}
function autour(C,q){for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)if(C.proprio[(q.y+v)*C.W+q.x+u]===1)return true;return false;}
if(process.argv[2]){const [a,b]=process.argv[2].split('-').map(Number);for(let g=a;g<=b;g++)for(const j of process.argv[3].split(','))console.log(JSON.stringify(jouer(g,j)));}
