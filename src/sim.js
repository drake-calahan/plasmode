// Simulation GPU de PLASMODE : agents (physarum multi-espèces), pistes, champ nourricier, odeurs.
import { program, tex, fbo, target, double, FULL_VS, bindTex } from './gl.js';

// Taille du monde en unités. Une boîte fait 1720 x 720 ; le laboratoire, deux fois plus dans chaque sens.
// Les textures gardent leur taille : seul change ce qu'elles couvrent.
export const BASE_W = 1720, BASE_H = 720;
export let SIM_W = BASE_W, SIM_H = BASE_H;
export function setWorld(k = 1) { SIM_W = BASE_W * k; SIM_H = BASE_H * k; }
// v2 : le monde est la maille du corps logique (cellules × unités par cellule), pas une boîte de 1720 × 720
export function setWorldSize(w, h) { SIM_W = w; SIM_H = h; }
export const NUT_W = 430, NUT_H = 180;     // champ nourricier (÷4)
export const LOW_W = 215, LOW_H = 90;      // densité lue par le CPU (÷8)
export const MAX_SRC = 64, MAX_WILL = 12, MAX_LIGHT = 4, SPAWN_N = 256, MAX_TOX = 12;
export const FLOW_W = 860, FLOW_H = 360;     // courants tracés (÷2) : un quadrant de l'atlas par espèce

const AGENT_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uTrail, uNutr, uWall, uSpawn, uScent, uFlow, uZone;   // uZone : R = froid, G = chaud
uniform vec2 uSim;
uniform float uDt, uSpawnP, uTime, uCombat;
uniform vec4 uSat;     // densité de saturation par espèce
uniform vec3 uFlowP[4];   // obéissance, force, accélération des courants, par espèce
uniform float uFrameF;   // numéro d'image, modulo 16384 (en flottant : pas d'entier non signé, voir rnd)
uniform vec4 uTraitA[4]; // vitesse, distance capteur, angle capteur, virage
uniform vec4 uTraitB[4]; // attaque, robustesse, faim, répulsion des autres
uniform vec4 uTraitC[4]; // gain odeur, agitation, résistance sel/lumière, régénération
uniform vec4 uWill[${MAX_WILL}];  // x, y, force (signe = attire/repousse), rayon
uniform vec4 uWillB[${MAX_WILL}]; // espèce, accélération, rayon intérieur libre, fraction obéissante
uniform int uWillN;
uniform vec4 uLight[${MAX_LIGHT}];  // x, y, angle, demi-ouverture
uniform vec4 uLightB[${MAX_LIGHT}]; // portée, puissance, -, -
uniform int uLightN;
uniform vec4 uDoom;   // faim supplémentaire par espèce (colonie décapitée)
uniform vec4 uToxin[${MAX_TOX}]; // x, y, rayon, puissance (nuage toxique qui épargne l'espèce x de uToxinB)
uniform vec4 uToxinB[${MAX_TOX}];
uniform int uToxinN;
uniform vec2 uFront;   // front de vapeur : abscisse, puissance (tout ce qui est à gauche est stérilisé)
uniform vec4 uKind;    // nature de chaque espèce : 0 colonie, 1 phage (vit sur la piste des autres, convertit ce qu'il tue)
uniform vec2 uPhage;   // probabilité de conversion, durée de vie d'un agent phage
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;

// Tirage au sort, en flottants seulement. Sur Adreno (téléphones Snapdragon), les entiers non signés du shader rendent 0 ;
// en 1.3.1 un sel flottant s'y ajoutait, mais tiré d'un sinus d'un grand nombre, presque le même pour tous les agents.
// Tous tiraient alors les mêmes nombres : les naissances n'avaient lieu que de loin en loin et la matière s'éteignait.
// Ici, le générateur de Wichmann et Hill (trois petites suites congruentielles, produits exacts sous 2^24 en précision haute),
// amorcé par une permutation modulo 289 de la position de l'agent et par le numéro d'image (sans quoi la suite de chaque
// agent se répétait toutes les 289 images et certaines places mortes ne renaissaient jamais), sans entier ni sinus.
float md(float a, float b){ float v = a - b*floor(a/b); v += v < 0.0 ? b : 0.0; v -= v >= b ? b : 0.0; return v; }
float perm(float x){ return md((x*34.0 + 1.0)*x, 289.0); }
vec3 gS;
float rnd(){ gS = vec3(md(gS.x*171.0, 30269.0), md(gS.y*172.0, 30307.0), md(gS.z*170.0, 30323.0)); return fract(gS.x/30269.0 + gS.y/30307.0 + gS.z/30323.0); }
void seedRnd(){
  float k = floor(gl_FragCoord.x) + floor(gl_FragCoord.y)*1024.0;
  float a = perm(md(k, 289.0)), b = perm(md(floor(k/289.0) + a, 289.0)), c = perm(md(floor(k/83521.0) + b + uFrameF, 289.0)), d = perm(md(uFrameF*7.0 + c, 289.0));
  gS = vec3(1.0 + md(a*289.0 + b + uFrameF*997.0, 30268.0), 1.0 + md(b*289.0 + c + uFrameF*911.0, 30306.0), 1.0 + md(c*289.0 + d + uFrameF*577.0, 30322.0));
  rnd(); rnd();
}

float sense(vec2 p, int s, float repel, float scentGain){
  vec2 uv = p/uSim;
  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) return -60.0;
  vec4 w = textureLod(uWall, uv, 0.0);
  if(w.r>0.5) return -60.0;
  vec4 t = textureLod(uTrail, uv, 0.0);
  float own = t[s];
  float oth = t.r+t.g+t.b+t.a-own;
  float sat = uSat[s];
  float v = log(1.0+min(own,sat)) - 0.9*max(0.0, own-sat) - repel*log(1.0+oth);
  v += scentGain * textureLod(uScent, uv, 0.0)[s];
  v -= w.g*3.0;
  return v;
}

void main(){
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  seedRnd();

  if(B.x < -0.5){
    oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w);
    float r1 = rnd(), r2 = rnd();
    if(r2 < uSpawnP){
      vec4 e = texelFetch(uSpawn, ivec2(int(r1*${SPAWN_N}.0), 0), 0);
      if(e.z > -0.5){
        float a = rnd()*6.2831853, rr = sqrt(rnd())*e.w;
        oA = vec4(e.xy + vec2(cos(a),sin(a))*rr, rnd()*6.2831853, 1.0);
        oB = vec4(e.z, 3.0, 0.0, rnd());
      }
    }
    return;
  }

  int s = int(B.x+0.5);
  vec4 ta = uTraitA[s], tb = uTraitB[s], tc = uTraitC[s];
  vec2 p = A.xy; float h = A.z, e = A.w;
  vec4 zone = textureLod(uZone, A.xy/uSim, 0.0);
  float speed = ta.x * (0.85 + 0.3*B.w) * (1.0 - 0.55*zone.r + 0.35*zone.g);   // le froid engourdit, la chaleur excite
  bool steered = false;

  // courants tracés (par le joueur comme par les rivales) : la matière qui s'y trouve suit la direction dessinée
  {
    vec3 fp = uFlowP[s];
    vec2 fuv = (clamp(p/uSim, 0.003, 0.997) + vec2(float(s & 1), float(s >> 1))) * 0.5;
    vec4 fl = textureLod(uFlow, fuv, 0.0);
    if(fl.z > 0.04 && fract(B.w*3.713) < fp.x){
      speed *= 1.0 + (fp.z-1.0)*min(1.0, fl.z*1.5);
      if(rnd() < min(1.0, fl.z*1.4)*fp.y){
        float want = atan(fl.y, fl.x);
        float diff = mod(want - h + 3.14159265, 6.2831853) - 3.14159265;
        h += clamp(diff, -ta.w*1.6, ta.w*1.6);
        steered = true;
      }
    }
  }

  for(int i=0;i<uWillN;i++){
    if(int(uWillB[i].x+0.5) != s) continue;
    if(fract(B.w*7.137) > uWillB[i].w) continue;
    vec2 d = uWill[i].xy - p; float dl = length(d); float R = uWill[i].w;
    bool attract = uWill[i].z > 0.0;
    // l'appel porte un peu au-delà de son cercle, en s'affaiblissant
    float reach = attract ? R*2.5 : R;
    if(dl < reach){
      float f = dl < R ? 1.0 - dl/R : 0.0;
      float k = dl < R ? 0.45+0.55*f : 0.2*(1.0-(dl-R)/(1.5*R));
      float str = abs(uWill[i].z);
      speed *= mix(1.0, uWillB[i].y, smoothstep(0.0,0.3,f));
      if(attract && dl < uWillB[i].z) continue;
      if(rnd() < str*k){
        float want = attract ? atan(d.y,d.x) : atan(-d.y,-d.x);
        float diff = mod(want - h + 3.14159265, 6.2831853) - 3.14159265;
        h += clamp(diff, -ta.w*1.6, ta.w*1.6);
        steered = true;
      }
    }
  }

  if(!steered){
    float sd = ta.y, sa = ta.z;
    float F = sense(p + vec2(cos(h),sin(h))*sd, s, tb.w, tc.x);
    float L = sense(p + vec2(cos(h+sa),sin(h+sa))*sd, s, tb.w, tc.x);
    float R = sense(p + vec2(cos(h-sa),sin(h-sa))*sd, s, tb.w, tc.x);
    if(F>L && F>R){ }
    else if(F<L && F<R){ h += (rnd()-0.5)*2.0*ta.w; }
    else if(L>R){ h += ta.w; }
    else { h -= ta.w; }
    if(max(F,max(L,R)) < 0.03 && min(F,min(L,R)) > -1.0) h += (rnd()-0.5)*0.8;
  }
  h += (rnd()-0.5)*tc.y;

  vec2 np = p + vec2(cos(h),sin(h))*speed*uDt;
  vec2 uv = np/uSim;
  vec4 w = textureLod(uWall, uv, 0.0);
  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0||w.r>0.5){
    np = p; h = rnd()*6.2831853; uv = p/uSim; w = textureLod(uWall, uv, 0.0);
  }

  vec4 t = textureLod(uTrail, uv, 0.0);
  float enemy = 0.0, enemyPh = 0.0, oth = 0.0; int phS = -1;
  for(int o=0;o<4;o++){
    if(o==s) continue;
    float a = t[o]*uTraitB[o].x;
    enemy += a; oth += t[o];
    if(uKind[o] > 0.5){ enemyPh += a; phS = o; }
  }
  bool phage = uKind[s] > 0.5;
  float dmg = enemy*uCombat/tb.y;
  float dmgPh = enemyPh*uCombat/tb.y;
  float harm = w.g*0.9/tc.z;
  for(int i=0;i<uLightN;i++){
    vec2 d = np - uLight[i].xy; float dl = length(d);
    if(dl < uLightB[i].x){
      float a = atan(d.y,d.x);
      float diff = abs(mod(a - uLight[i].z + 3.14159265, 6.2831853) - 3.14159265);
      harm += uLightB[i].y * smoothstep(uLight[i].w, uLight[i].w*0.6, diff) / tc.z;
    }
  }
  if(uFront.y > 0.0) harm += uFront.y * smoothstep(uFront.x, uFront.x - 36.0, np.x);
  for(int i=0;i<uToxinN;i++){
    if(int(uToxinB[i].x+0.5)==s) continue;
    float dl = distance(np, uToxin[i].xy);
    dmg += uToxin[i].w * smoothstep(uToxin[i].z, uToxin[i].z*0.4, dl) / (phage ? tc.z : tb.y);   // la toxine ignore la cuirasse du phage
  }
  float nutr = textureLod(uNutr, uv, 0.0)[s];
  float hunger = (tb.z + uDoom[s]) * (1.0 + 1.3*zone.g - 0.5*zone.r);   // au chaud on brûle vite, au froid on tient longtemps
  // le phage ne se nourrit que de la matière des autres ; passé son temps, il s'éteint
  float feed = phage ? smoothstep(0.08, 0.7, oth) : smoothstep(0.015, 0.08, nutr);
  if(phage && B.z > uPhage.y) hunger += 1.5;
  e -= uDt*(dmg + harm + hunger);
  e += uDt*tc.w*feed;
  e = min(e, 1.0);
  float flag = 0.0;
  float sp = float(s);
  float age = B.z + uDt;
  if(e <= 0.0){
    if(!phage && phS >= 0 && dmgPh > 0.5*(dmg+harm) && rnd() < uPhage.x){
      // dévoré par le phage : la matière change de camp
      sp = float(phS); e = 1.0; flag = 3.0; age = 0.0;
    } else { sp = -1.0; flag = (dmg+harm > hunger) ? 1.0 : 2.0; }
  }
  oA = vec4(np, h, e);
  oB = vec4(sp, flag, age, B.w);
}`;

const POINT_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB;
uniform vec2 uSim;
uniform int uAW;
uniform vec4 uDep;
uniform float uFxK;
out vec4 vCol; out vec4 vFx;
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  vec2 clip = A.xy/uSim*2.0-1.0;
  vCol = vec4(0.0); vFx = vec4(0.0);
  if(B.x > -0.5){
    int s = int(B.x+0.5);
    vCol[s] = uDep[s];
    if(B.y > 2.5) vFx.b = 0.5;
    vFx.a = (1.0 - A.w) * 0.06;   // la faim laisse une trace
  } else if(B.y > 0.5){
    if(B.y < 1.5) vFx.r = 1.0; else vFx.g = 1.0;
  } else clip = vec2(-5.0);
  vFx *= uFxK;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const POINT_FS = `#version 300 es
precision highp float;
in vec4 vCol; in vec4 vFx;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){ o0 = vCol; o1 = vFx; }`;

const DENS_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB;
uniform vec2 uSim;
uniform int uAW;
out vec4 vCol;
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  vec2 clip = A.xy/uSim*2.0-1.0;
  vCol = vec4(0.0);
  if(B.x > -0.5) vCol[int(B.x+0.5)] = 1.0; else clip = vec2(-5.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const DENS_FS = `#version 300 es
precision highp float;
in vec4 vCol; out vec4 o;
void main(){ o = vCol; }`;

const DIFFUSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail, uFx, uWall;
uniform vec4 uDecay; uniform float uDiff; uniform vec2 uInv;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uTrail,p,0), s = vec4(0.0);
  vec4 fc = texelFetch(uFx,p,0), fs = vec4(0.0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    s += texelFetch(uTrail,p+ivec2(x,y),0);
    fs += texelFetch(uFx,p+ivec2(x,y),0);
  }
  float wall = texture(uWall, gl_FragCoord.xy*uInv).r;
  o0 = mix(c, s/9.0, uDiff) * uDecay * (1.0 - step(0.5,wall));
  o1 = mix(fc, fs/9.0, 0.55) * vec4(0.90, 0.955, 0.90, 0.93);
}`;

const NUTR_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uN, uTrail;
uniform vec2 uSim, uTexel; // texel de la piste
uniform int uTaps;
uniform vec4 uLoss;
uniform vec4 uSrc[${MAX_SRC}]; // x, y, rayon, espèce
uniform int uSrcN;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 m = vec4(0.0);
  m = max(m, texelFetch(uN,p+ivec2(1,0),0)); m = max(m, texelFetch(uN,p+ivec2(-1,0),0));
  m = max(m, texelFetch(uN,p+ivec2(0,1),0)); m = max(m, texelFetch(uN,p+ivec2(0,-1),0));
  vec4 d = vec4(0.0);
  d = max(d, texelFetch(uN,p+ivec2(1,1),0)); d = max(d, texelFetch(uN,p+ivec2(-1,1),0));
  d = max(d, texelFetch(uN,p+ivec2(1,-1),0)); d = max(d, texelFetch(uN,p+ivec2(-1,-1),0));
  vec4 n = max(m*uLoss, d*pow(uLoss, vec4(1.4142)));
  vec4 tr = vec4(0.0);
  float half_ = float(uTaps-1)*0.5;
  for(int j=0;j<uTaps;j++) for(int i=0;i<uTaps;i++)
    tr += texture(uTrail, vUv + uTexel*2.0*vec2(float(i)-half_, float(j)-half_));
  tr /= float(uTaps*uTaps);
  n *= smoothstep(vec4(0.02), vec4(0.22), tr);
  vec2 pos = vUv*uSim;
  for(int i=0;i<uSrcN;i++){
    float dd = distance(pos, uSrc[i].xy);
    if(dd < uSrc[i].z){ int s = int(uSrc[i].w+0.5); n[s] = 1.0; }
  }
  o = n;
}`;

// peinture d'un courant : un segment épais, direction et force écrites dans la texture
const STROKE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uSim;
uniform vec4 uSeg;     // x0, y0, x1, y1
uniform vec3 uPaint;   // largeur, force, mode (0 trace, 1 efface)
out vec4 o;
void main(){
  vec2 p = vUv*uSim, a = uSeg.xy, b = uSeg.zw, ab = b-a;
  float t = clamp(dot(p-a, ab)/max(dot(ab,ab), 1e-4), 0.0, 1.0);
  float d = distance(p, a+ab*t);
  if(d > uPaint.x) discard;
  if(uPaint.z > 0.5){ o = vec4(0.0); return; }
  vec2 dir = normalize(ab + vec2(1e-5, 0.0));
  o = vec4(dir, uPaint.y, 1.0);
}`;
const FADE_FS = `#version 300 es
precision highp float;
uniform vec4 uK; out vec4 o;
void main(){ o = uK; }`;

// vision : ce que la matière du joueur éclaire (R, s'étend puis retombe) et ce qu'elle a déjà exploré (G, reste)
const VISION_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uV, uTrail;
uniform vec2 uSim, uTexel;
uniform vec4 uSrc[${MAX_SRC}];
uniform int uSrcN;
uniform vec3 uEye[6];
uniform int uEyeN;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uV, p, 0);
  float m = max(max(texelFetch(uV,p+ivec2(1,0),0).r, texelFetch(uV,p+ivec2(-1,0),0).r), max(texelFetch(uV,p+ivec2(0,1),0).r, texelFetch(uV,p+ivec2(0,-1),0).r));
  float d = max(max(texelFetch(uV,p+ivec2(1,1),0).r, texelFetch(uV,p+ivec2(-1,1),0).r), max(texelFetch(uV,p+ivec2(1,-1),0).r, texelFetch(uV,p+ivec2(-1,-1),0).r));
  float tr = 0.25*(texture(uTrail, vUv+uTexel*vec2(-2.0,-2.0)).r + texture(uTrail, vUv+uTexel*vec2(2.0,-2.0)).r + texture(uTrail, vUv+uTexel*vec2(-2.0,2.0)).r + texture(uTrail, vUv+uTexel*vec2(2.0,2.0)).r);
  float src = smoothstep(0.02, 0.2, tr);
  vec2 pos = vUv*uSim;
  for(int i=0;i<uSrcN;i++){ if(int(uSrc[i].w+0.5)==0 && distance(pos, uSrc[i].xy) < uSrc[i].z*2.2) src = 1.0; }
  for(int i=0;i<uEyeN;i++){ if(distance(pos, uEye[i].xy) < uEye[i].z*0.55) src = 1.0; }
  float v = max(src, max(m*0.945, d*0.925));
  v = max(v, c.r*0.985);
  o = vec4(v, max(c.g, v), 0.0, 1.0);
}`;

const SCENT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uSim;
uniform vec4 uNode[${MAX_SRC}]; // x, y, valeur, propriétaire (-1 neutre)
uniform int uNodeN;
uniform float uRange;
out vec4 o;
void main(){
  vec2 pos = vUv*uSim;
  vec4 v = vec4(0.0);
  for(int i=0;i<uNodeN;i++){
    float d = distance(pos, uNode[i].xy);
    float f = uNode[i].z * exp(-d/uRange);
    int ow = int(floor(uNode[i].w+0.5));
    for(int s=0;s<4;s++){ if(s!=ow) v[s] += f; }
  }
  o = v;
}`;

export class Sim {
  constructor(gl, agentsW = 1024, agentsH = 1024, R = 1) {
    this.gl = gl;
    this.R0 = R; this.TW = Math.round(BASE_W * R); this.TH = Math.round(BASE_H * R);
    this.AW = agentsW; this.AH = agentsH; this.N = agentsW * agentsH;
    const F = gl.FLOAT, HF = gl.HALF_FLOAT, NEAR = gl.NEAREST, LIN = gl.LINEAR;
    this.agents = double(gl, agentsW, agentsH, gl.RGBA32F, gl.RGBA, F, NEAR, 2);
    this.trail = double(gl, this.TW, this.TH, gl.RGBA16F, gl.RGBA, HF, LIN, 2); // [piste, fx]
    this.nutr = double(gl, NUT_W, NUT_H, gl.RGBA16F, gl.RGBA, HF, LIN, 1);
    this.scent = target(gl, NUT_W, NUT_H, gl.RGBA16F, gl.RGBA, HF, LIN, 1);
    // la densité s'accumule par mélange additif : en 32 bits cela demande EXT_float_blend, absent de bien des téléphones ; sinon 16 bits suffisent
    const blendF = !!gl.getExtension('EXT_float_blend');
    this.dens = target(gl, LOW_W, LOW_H, blendF ? gl.RGBA32F : gl.RGBA16F, gl.RGBA, blendF ? F : HF, NEAR, 1);
    this.vision = double(gl, NUT_W, NUT_H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN, 1);
    this.flow = target(gl, FLOW_W * 2, FLOW_H * 2, gl.RGBA16F, gl.RGBA, HF, LIN, 1);   // atlas 2x2 : espèce s dans le quadrant (s&1, s>>1)
    this.wall = tex(gl, BASE_W, BASE_H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN);
    this.zone = tex(gl, 4, 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN, new Uint8Array(64));
    this.spawnTex = tex(gl, SPAWN_N, 1, gl.RGBA32F, gl.RGBA, F, NEAR);
    this.spawnData = new Float32Array(SPAWN_N * 4);

    this.pAgent = program(gl, FULL_VS, AGENT_FS, 'agent');
    this.pPoint = program(gl, POINT_VS, POINT_FS, 'point');
    this.pDens = program(gl, DENS_VS, DENS_FS, 'dens');
    this.pDiff = program(gl, FULL_VS, DIFFUSE_FS, 'diffuse');
    this.pNutr = program(gl, FULL_VS, NUTR_FS, 'nutr');
    this.pScent = program(gl, FULL_VS, SCENT_FS, 'scent');
    this.pStroke = program(gl, FULL_VS, STROKE_FS, 'stroke');
    this.pVision = program(gl, FULL_VS, VISION_FS, 'vision');
    this.pFade = program(gl, FULL_VS, FADE_FS, 'fade');
    this.vao = gl.createVertexArray();

    this.frame = 0;
    this.density = new Float32Array(LOW_W * LOW_H * 4);
    this.densityFresh = false;
    this.pbo = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, this.density.byteLength, gl.STREAM_READ);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sync = null;
    this.clear();
  }

  // finesse effective : texels de piste par unité de monde (dépend de la taille du monde en cours)
  get R() { return this.TW / SIM_W; }

  clear() {
    const gl = this.gl;
    const a = new Float32Array(this.N * 4), b = new Float32Array(this.N * 4);
    for (let i = 0; i < this.N; i++) { b[i * 4] = -1; b[i * 4 + 3] = Math.random(); }
    for (const t of [this.agents.a, this.agents.b]) {
      gl.bindTexture(gl.TEXTURE_2D, t.t[0]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, a);
      gl.bindTexture(gl.TEXTURE_2D, t.t[1]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, b);
    }
    gl.clearColor(0, 0, 0, 0);
    for (const f of [this.trail.a.f, this.trail.b.f, this.nutr.a.f, this.nutr.b.f, this.scent.f, this.dens.f, this.flow.f, this.vision.a.f, this.vision.b.f]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.density.fill(0);
    if (this.sync) { gl.deleteSync(this.sync); this.sync = null; }
  }

  // zones de température : un canvas (rouge = froid, vert = chaud) ou null pour aucune
  setZones(canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.zone);
    if (canvas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(64));
  }

  setWalls(canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.wall);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  // P : { dt, time, traitA/B/C (Float32Array 16), wills, willsB, willN, lights..., doom, toxin..., spawnP,
  //       src (Float32Array), srcN, nodes, nodeN, loss[4], decay[4], dep[4], diff, scentRange, nutrIters }
  step(P) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.frame++;

    // table des naissances
    gl.bindTexture(gl.TEXTURE_2D, this.spawnTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SPAWN_N, 1, gl.RGBA, gl.FLOAT, this.spawnData);

    // odeurs
    let pr = this.pScent;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scent.f);
    gl.viewport(0, 0, NUT_W, NUT_H);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform4fv(pr.u.uNode, P.nodes);
    gl.uniform1i(pr.u.uNodeN, P.nodeN);
    gl.uniform1f(pr.u.uRange, P.scentRange);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // champ nourricier
    pr = this.pNutr;
    gl.useProgram(pr.p);
    gl.viewport(0, 0, NUT_W, NUT_H);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform2f(pr.u.uTexel, 1 / this.TW, 1 / this.TH);
    gl.uniform1i(pr.u.uTaps, Math.max(2, Math.round(this.TW / NUT_W / 2)));
    gl.uniform4fv(pr.u.uLoss, P.loss);
    gl.uniform4fv(pr.u.uSrc, P.src);
    gl.uniform1i(pr.u.uSrcN, P.srcN);
    bindTex(gl, 1, this.trail.a.t[0], pr.u.uTrail);
    for (let i = 0; i < P.nutrIters; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.nutr.b.f);
      bindTex(gl, 0, this.nutr.a.t[0], pr.u.uN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.nutr.swap();
    }

    // vision du joueur (utile dans les boîtes obscures)
    if (P.dark) {
      pr = this.pVision;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.vision.b.f);
      gl.viewport(0, 0, NUT_W, NUT_H);
      bindTex(gl, 0, this.vision.a.t[0], pr.u.uV);
      bindTex(gl, 1, this.trail.a.t[0], pr.u.uTrail);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      gl.uniform2f(pr.u.uTexel, 1 / this.TW, 1 / this.TH);
      gl.uniform4fv(pr.u.uSrc, P.src);
      gl.uniform1i(pr.u.uSrcN, P.srcN);
      gl.uniform3fv(pr.u.uEye, P.eyes);
      gl.uniform1i(pr.u.uEyeN, P.eyeN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.vision.swap();
    }

    // courants : évaporation en place (mélange multiplicatif), effacements par espèce, puis nouveaux traits
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.flow.f);
    gl.viewport(0, 0, FLOW_W * 2, FLOW_H * 2);
    pr = this.pFade;
    gl.useProgram(pr.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.uniform4f(pr.u.uK, 1, 1, P.flowDecay, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    if (P.wipes.length) {
      gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
      for (const q of P.wipes) { gl.scissor((q & 1) * FLOW_W, (q >> 1) * FLOW_H, FLOW_W, FLOW_H); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.disable(gl.SCISSOR_TEST);
      P.wipes.length = 0;
    }
    if (P.strokes.length) {
      pr = this.pStroke;
      gl.useProgram(pr.p);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      for (const k of P.strokes) {
        const q = k[7] | 0;
        gl.viewport((q & 1) * FLOW_W, (q >> 1) * FLOW_H, FLOW_W, FLOW_H);
        gl.uniform4f(pr.u.uSeg, k[0], k[1], k[2], k[3]);
        gl.uniform3f(pr.u.uPaint, k[4], k[5], k[6]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      P.strokes.length = 0;
    }

    // agents
    pr = this.pAgent;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.agents.b.f);
    gl.viewport(0, 0, this.AW, this.AH);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    bindTex(gl, 2, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 3, this.nutr.a.t[0], pr.u.uNutr);
    bindTex(gl, 4, this.wall, pr.u.uWall);
    bindTex(gl, 5, this.spawnTex, pr.u.uSpawn);
    bindTex(gl, 6, this.scent.t[0], pr.u.uScent);
    bindTex(gl, 7, this.flow.t[0], pr.u.uFlow);
    bindTex(gl, 8, this.zone, pr.u.uZone);
    gl.uniform3fv(pr.u.uFlowP, P.flowP);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1f(pr.u.uDt, P.dt);
    gl.uniform1f(pr.u.uTime, P.time);
    gl.uniform1f(pr.u.uSpawnP, P.spawnP);
    gl.uniform4fv(pr.u.uSat, P.sat);
    gl.uniform1f(pr.u.uCombat, P.combat);
    gl.uniform1f(pr.u.uFrameF, this.frame % 16384);
    gl.uniform4fv(pr.u.uTraitA, P.traitA);
    gl.uniform4fv(pr.u.uTraitB, P.traitB);
    gl.uniform4fv(pr.u.uTraitC, P.traitC);
    gl.uniform4fv(pr.u.uWill, P.wills);
    gl.uniform4fv(pr.u.uWillB, P.willsB);
    gl.uniform1i(pr.u.uWillN, P.willN);
    gl.uniform4fv(pr.u.uLight, P.lights);
    gl.uniform4fv(pr.u.uLightB, P.lightsB);
    gl.uniform1i(pr.u.uLightN, P.lightN);
    gl.uniform4fv(pr.u.uToxin, P.toxins);
    gl.uniform4fv(pr.u.uToxinB, P.toxinsB);
    gl.uniform1i(pr.u.uToxinN, P.toxinN);
    gl.uniform4fv(pr.u.uDoom, P.doom);
    gl.uniform4fv(pr.u.uKind, P.kind);
    gl.uniform2f(pr.u.uFront, P.front[0], P.front[1]);
    gl.uniform2f(pr.u.uPhage, P.phageConv, P.phageLife);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.agents.swap();

    // dépôt
    pr = this.pPoint;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.a.f);
    gl.viewport(0, 0, this.TW, this.TH);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1i(pr.u.uAW, this.AW);
    gl.uniform4fv(pr.u.uDep, P.dep);
    gl.uniform1f(pr.u.uFxK, this.R * this.R * 1048576 / this.N);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.disable(gl.BLEND);

    // diffusion / évaporation
    pr = this.pDiff;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.b.f);
    bindTex(gl, 0, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 1, this.trail.a.t[1], pr.u.uFx);
    bindTex(gl, 2, this.wall, pr.u.uWall);
    gl.uniform4fv(pr.u.uDecay, P.decay);
    gl.uniform2f(pr.u.uInv, 1 / this.TW, 1 / this.TH);
    gl.uniform1f(pr.u.uDiff, P.diff);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.trail.swap();

    this._readback();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  _readback() {
    const gl = this.gl;
    if (this.sync) {
      const st = gl.clientWaitSync(this.sync, 0, 0);
      if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED) {
        gl.deleteSync(this.sync); this.sync = null;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.density);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        this.densityFresh = true;
      }
      return;
    }
    if (this.frame % 5 !== 0) return;
    const pr = this.pDens;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dens.f);
    gl.viewport(0, 0, LOW_W, LOW_H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1i(pr.u.uAW, this.AW);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.readPixels(0, 0, LOW_W, LOW_H, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
}

// ======================================================================================================================
// v2 — LA PEAU. Les mêmes agents, la même piste, le même dépôt ; mais ils ne décident plus de rien : ils habillent
// le corps logique (src/v2/reseau.js) que le pilote (src/v2/peau.js) leur décrit dans trois petites textures à la
// résolution de la maille. Un pas = trois passes (agents, dépôt, diffusion) : ni odeurs, ni champ nourricier, ni courants
// tracés, ni carte de densité relue par le processeur. Rien de ce que calcule la carte graphique ne retourne à la logique.
//
// Deux classes d'agents, fixées par le tempérament (B.w) :
//   transport (B.w < uClasse, espèce 0, canal R de la piste) : naît dans le tube d'une veine, la suit dans le sens du débit,
//             va et vient avec le pouls, fait demi-tour au bout d'une veine sans suite ; quelques-uns portent un grain de
//             lumière, qui ne remonte guère le courant et s'éteint une fois livré ; égaré loin de toute veine, il ne dépose plus ;
//   voile     (espèce 1, canal G) : naît sur le tissu et y tisse une dentelle à la façon de la v1 (il suit sa propre piste,
//             mais la fuit dès qu'elle sature : des mailles fines, jamais de faux cordons aussi épais que les veines),
//             se balance avec le flux, ne franchit pas le bord du corps.
// Hors du corps, tous s'éteignent en moins d'une seconde.
// État d'un agent : A = x, y, cap, énergie ; B = espèce (−1 : place libre), drapeaux, âge, tempérament.
// Drapeaux d'un agent en vie (somme) : 1 demi-tour pris pendant la systole, 2 pendant la diastole, 4 né sur une cellule jeune,
// 8 égaré, 16 porteur de grain sur une veine (+ son éclat, en partie décimale). D'une place libre : 2 = mort hors du corps.
// ======================================================================================================================
// Les ondes (Peau.P.ondes) : l'affichage courbe la maille par quatre vagues transverses tirées à la graine. Un point affiché q
// montre le point logique logique(q) = q + ecart(q) ; ecran(p) en est l'inverse (Newton, trois pas). Les agents vivent dans la
// maille logique (ils y lisent le corps et les veines telles quelles) ; seule leur trace est déplacée : ils déposent en ecran(p).
// La composition et la diffusion, qui partent d'un point affiché, lisent le corps en logique(q). Le pilote (src/v2/peau.js) fait
// exactement les mêmes calculs (versLogique, versEcran) pour l'interface. Demande uOndes.
export const ONDES_GLSL = `
uniform vec4 uOndes[4];          // nombre d'onde (x, y, par unité de monde), phase, amplitude (unités de monde) ; déplacement transverse
vec2 ecart(vec2 q){
  vec2 d = vec2(0.0);
  for(int j = 0; j < 4; j++){
    vec4 o = uOndes[j];
    if(o.w == 0.0) continue;
    d += o.w*vec2(-o.y, o.x)*inversesqrt(dot(o.xy, o.xy))*sin(dot(o.xy, q) + o.z);
  }
  return d;
}
vec2 logique(vec2 q){ return q + ecart(q); }
vec2 ecran(vec2 p){
  vec2 q = p;
  for(int it = 0; it < 3; it++){
    vec2 d = vec2(0.0); mat2 J = mat2(1.0);
    for(int j = 0; j < 4; j++){
      vec4 o = uOndes[j];
      if(o.w == 0.0) continue;
      vec2 e = o.w*vec2(-o.y, o.x)*inversesqrt(dot(o.xy, o.xy));
      float ph = dot(o.xy, q) + o.z;
      d += e*sin(ph);
      J += outerProduct(e*cos(ph), o.xy);
    }
    q -= inverse(J)*(q + d - p);
  }
  return q;
}
vec2 depl(vec2 p){ return ecran(p) - p; }
`;

const PEAU_AGENT_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uTrail, uCorps, uAretes, uFlux;
uniform vec2 uSim, uMaille;      // taille du monde (unités), de la maille (cellules)
uniform float uCell, uDt, uFrameF, uClasse;
uniform float uLignes;           // lignes de places actives : au-delà, une place est libérée (la fenêtre rétrécit)
uniform vec2 uFront;             // voile : attrait des cellules jeunes, aversion pour le bord du tissu
uniform vec4 uBoite;             // boîte englobante du corps : x, y, largeur, hauteur
uniform vec4 uNaitre;            // probabilité de naissance (transport, voile), sursaut au front, part des porteurs de grains
uniform vec4 uVeine;             // tube : demi-largeur de base, pente (× force), densité relative de la veine la plus fine, portée
uniform vec4 uPouls;             // battement symétrique, battement des grains, phase des tirets, systole
uniform vec4 uCours;             // vitesse plancher, du gros des agents, des grains ; virage maximal sur une veine
uniform vec4 uRemplir;           // aux carrefours : piste voulue sur l'axe d'un tronc franc, poids du remplissage, poids du hasard
uniform vec4 uMort;              // faim hors du corps, faim d'un agent de transport égaré, seuil de biomasse, balancement du voile
uniform vec4 uTraitA[2];         // vitesse, distance du capteur, angle du capteur, virage
uniform vec4 uTraitB[2];         // faim, régénération, durée de vie, répulsion de l'autre classe
uniform vec4 uTraitC[2];         // agitation, saturation, attrait des veines, goût pour sa propre piste (1 : comme en v1 ; 0 : on s'étale)
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
${ONDES_GLSL}
// Tirage au sort en flottants seulement (voir AGENT_FS : pas d'entier non signé sur Adreno). Le pas de 4096 évite
// que deux agents d'une même ligne partagent leur suite quand la texture fait 2048 de large.
float md(float a, float b){ float v = a - b*floor(a/b); v += v < 0.0 ? b : 0.0; v -= v >= b ? b : 0.0; return v; }
float perm(float x){ return md((x*34.0 + 1.0)*x, 289.0); }
vec3 gS;
float rnd(){ gS = vec3(md(gS.x*171.0, 30269.0), md(gS.y*172.0, 30307.0), md(gS.z*170.0, 30323.0)); return fract(gS.x/30269.0 + gS.y/30307.0 + gS.z/30323.0); }
void seedRnd(){
  float k = floor(gl_FragCoord.x) + floor(gl_FragCoord.y)*4096.0;
  float a = perm(md(k, 289.0)), b = perm(md(floor(k/289.0) + a, 289.0)), c = perm(md(floor(k/83521.0) + b + uFrameF, 289.0)), d = perm(md(uFrameF*7.0 + c, 289.0));
  gS = vec3(1.0 + md(a*289.0 + b + uFrameF*997.0, 30268.0), 1.0 + md(b*289.0 + c + uFrameF*911.0, 30306.0), 1.0 + md(c*289.0 + d + uFrameF*577.0, 30322.0));
  rnd(); rnd();
}

// ---- les veines : les six arêtes du carré dont les coins sont quatre centres de cellules voisins ----
vec2 vT; float vLat;             // de la veine retenue : tangente (dans le sens de l'arête), écart signé à l'axe (unités)
float gW, gT;                    // de l'agent : son tempérament, la moitié de battement en cours (pour son tirage aux carrefours)
vec2 gO;                         // origine du repère de veine() : le centre du sommet le plus proche (unités de monde)
// f : position dans le carré (en cellules) ; a → b : l'arête ; code : force (partie entière) et débit signé (partie décimale)
// pl : battement vu par l'agent (0 : simple question de géométrie, pour une naissance) ; cap : sa direction
// passe 0 : seulement les veines où l'agent est engagé ; passe 1 : seulement les départs possibles (un carrefour)
void arete(vec2 f, vec2 a, vec2 b, float code, vec2 cap, float pl, int passe, inout vec4 best, inout float bs){
  float A = floor(code);
  if(A < 0.5) return;
  float st = (A - 1.0)/254.0, q = (code - A - 0.5)/0.49;
  float w = uVeine.x + uVeine.y*st;
  vec2 ba = b - a, pa = f - a;
  float L2 = dot(ba, ba), hh = dot(pa, ba)/L2;
  float d = length(pa - ba*clamp(hh, 0.0, 1.0))*uCell;
  if(d > w*uVeine.w) return;
  vec2 t = ba*inversesqrt(L2);
  float score = d/w;
  if(pl != 0.0){
    float sg = q*pl >= 0.0 ? 1.0 : -1.0, av = sg > 0.0 ? hh : 1.0 - hh;
    if(av >= 0.9) return;                              // presque au bout : cette arête ne mène plus nulle part
    float droit = dot(cap, t*sg);
    bool engage = av >= 0.12 && d <= w;
    if(engage != (passe == 0)) return;
    if(engage) score += 3.0*(1.0 - droit);             // engagé dans une veine : on y reste, on ne saute pas sur celle qu'on croise
    else {
      score += 2.0 - 0.35*droit;
      if(score >= bs) return;                          // ne peut plus l'emporter : inutile de regarder la piste
      // à un carrefour : on prend de préférence la veine la moins remplie au regard de ce qu'elle doit porter (la piste des
      // cordons, lue un peu plus loin sur l'arête, rapportée à la densité voulue pour sa force). La boucle se ferme sur la
      // piste : chaque veine se remplit à sa mesure, quels que soient les vitesses, les naissances et le pouls. Le tirage
      // au sort qui départage reste le même tout le temps du passage.
      float plein = 0.0;
      if(uRemplir.y > 0.0){
        vec2 loin = gO + (a + ba*(sg > 0.0 ? 0.65 : 0.35))*uCell;
        plein = textureLod(uTrail, ecran(loin)/uSim, 0.0).r/(uRemplir.x*(uVeine.z + (1.0 - uVeine.z)*st));
      }
      float u = fract(gW*(53.1 + 17.3*(t.x*3.0 + t.y)*sg) + gT);
      score += uRemplir.y*min(plein, 3.0) - uRemplir.z*log(max(u, 1e-4));
    }
  }
  if(score < bs){ bs = score; best = vec4(d, w, q, st); vT = t; vLat = dot(pa, vec2(-t.y, t.x))*uCell; }
}
// Une place libre demande seulement : ce point est-il dans le tube d'une veine ? Les six arêtes du carré dont les coins
// sont les quatre centres de cellules voisins suffisent (3 lectures).
// rend (distance à l'axe, demi-largeur du tube, débit signé −1..1, force 0..1) ; x < 0 : aucune veine à portée
vec4 veineIci(vec2 p){
  vec2 g = p/uCell - 0.5, c = floor(g), f = g - c;
  ivec2 ic = ivec2(c), mx = ivec2(uMaille) - 1;
  vec4 e00 = texelFetch(uAretes, clamp(ic, ivec2(0), mx), 0);
  vec4 e10 = texelFetch(uAretes, clamp(ic + ivec2(1, 0), ivec2(0), mx), 0);
  vec4 e01 = texelFetch(uAretes, clamp(ic + ivec2(0, 1), ivec2(0), mx), 0);
  vec4 best = vec4(-1.0); float bs = 1e9;
  arete(f, vec2(0.0, 0.0), vec2(1.0, 0.0), e00.r, vec2(0.0), 0.0, 0, best, bs);
  arete(f, vec2(0.0, 0.0), vec2(0.0, 1.0), e00.g, vec2(0.0), 0.0, 0, best, bs);
  arete(f, vec2(0.0, 0.0), vec2(1.0, 1.0), e00.b, vec2(0.0), 0.0, 0, best, bs);
  arete(f, vec2(1.0, 0.0), vec2(1.0, 1.0), e10.g, vec2(0.0), 0.0, 0, best, bs);
  arete(f, vec2(1.0, 0.0), vec2(0.0, 1.0), e10.a, vec2(0.0), 0.0, 0, best, bs);
  arete(f, vec2(0.0, 1.0), vec2(1.0, 1.0), e01.r, vec2(0.0), 0.0, 0, best, bs);
  return best;
}
// Un agent en route doit aussi voir la suite : les huit arêtes qui partent du centre de cellule le plus proche (le sommet
// qu'il approche), en plus des trois autres arêtes du carré où il se trouve. Onze arêtes, sept lectures.
vec4 veine(vec2 p, vec2 cap, float pl){
  vec2 g = p/uCell - 0.5, v = floor(g + 0.5), f = g - v;      // f : position autour du sommet, de −0,5 à 0,5
  ivec2 iv = ivec2(v), mx = ivec2(uMaille) - 1;
  float sx = f.x < 0.0 ? -1.0 : 1.0, sy = f.y < 0.0 ? -1.0 : 1.0, ax = min(0.0, sx), ay = min(0.0, sy);
  vec4 t0 = texelFetch(uAretes, clamp(iv, ivec2(0), mx), 0);
  vec4 tW = texelFetch(uAretes, clamp(iv + ivec2(-1, 0), ivec2(0), mx), 0);
  vec4 tN = texelFetch(uAretes, clamp(iv + ivec2(0, -1), ivec2(0), mx), 0);
  vec4 tNW = texelFetch(uAretes, clamp(iv + ivec2(-1, -1), ivec2(0), mx), 0);
  vec4 tNE = texelFetch(uAretes, clamp(iv + ivec2(1, -1), ivec2(0), mx), 0);
  vec4 e1 = texelFetch(uAretes, clamp(iv + ivec2(int(sx), int(ay)), ivec2(0), mx), 0);
  vec4 e2 = texelFetch(uAretes, clamp(iv + ivec2(int(ax), int(sy)), ivec2(0), mx), 0);
  vec4 best = vec4(-1.0); float bs = 1e9;
  gO = (v + 0.5)*uCell;
  // d'abord la veine où l'on est engagé (les onze arêtes), puis, seulement si elle ne l'emporte pas d'avance (on arrive au
  // bout, ou l'on n'est engagé nulle part), les départs : les huit arêtes du sommet, qui ne lisent la piste que s'ils peuvent gagner
  for(int passe = 0; passe < 2; passe++){
    if(passe == 1 && bs < 1.6) break;                  // un départ coûte au moins 2 − 0,35 : il ne peut plus l'emporter
    arete(f, vec2(0.0, 0.0), vec2(1.0, 0.0), t0.r, cap, pl, passe, best, bs);
    arete(f, vec2(0.0, 0.0), vec2(0.0, 1.0), t0.g, cap, pl, passe, best, bs);
    arete(f, vec2(0.0, 0.0), vec2(1.0, 1.0), t0.b, cap, pl, passe, best, bs);
    arete(f, vec2(0.0, 0.0), vec2(-1.0, 1.0), t0.a, cap, pl, passe, best, bs);
    arete(f, vec2(-1.0, 0.0), vec2(0.0, 0.0), tW.r, cap, pl, passe, best, bs);
    arete(f, vec2(0.0, -1.0), vec2(0.0, 0.0), tN.g, cap, pl, passe, best, bs);
    arete(f, vec2(-1.0, -1.0), vec2(0.0, 0.0), tNW.b, cap, pl, passe, best, bs);
    arete(f, vec2(1.0, -1.0), vec2(0.0, 0.0), tNE.a, cap, pl, passe, best, bs);
    if(passe == 1) break;
    // les trois arêtes du carré qui ne touchent pas le sommet (les deux côtés d'en face, l'autre diagonale) : on peut y être engagé
    arete(f, vec2(sx, ay), vec2(sx, ay + 1.0), e1.g, cap, pl, passe, best, bs);
    arete(f, vec2(ax, sy), vec2(ax + 1.0, sy), e2.r, cap, pl, passe, best, bs);
    if(sx*sy > 0.0){ vec2 P = vec2(max(0.0, sx), ay); arete(f, P, P + vec2(-1.0, 1.0), (sx > 0.0 ? e1 : tN).a, cap, pl, passe, best, bs); }
    else { vec2 P = vec2(ax, ay); arete(f, P, P + vec2(1.0, 1.0), (sx > 0.0 ? tN : tW).b, cap, pl, passe, best, bs); }
  }
  return best;
}

// ce que flaire un capteur : sa propre piste (comme en v1, mais au-delà de la saturation l'agent la fuit : la dentelle du voile
// garde des mailles fines et gagne aussitôt les cellules neuves), jamais hors du corps ; un agent de transport égaré sent les veines
float sense(vec2 p, int s, float repel, float accroche){
  vec2 uv = p/uSim;
  vec4 c = textureLod(uCorps, uv, 0.0);
  if(c.r < uMort.z) return -60.0;
  vec4 t = textureLod(uTrail, ecran(p)/uSim, 0.0);           // la piste est tracée dans la forme affichée
  float own = t[s], oth = t[1 - s], sat = uTraitC[s].y;
  float v = uTraitC[s].w*log(1.0 + min(own, sat)) - 0.9*max(0.0, own - sat) - repel*log(1.0 + oth) + accroche*c.g;
  // le voile : attrait des cellules jeunes ; aversion pour le bord du tissu (sans elle, la dentelle longe le bord et s'y épaissit en liseré),
  // dont les cellules jeunes sont exemptées (un front qui pousse est un bord, et doit s'allumer aussitôt)
  if(s == 1){ float jeune = textureLod(uFlux, uv, 0.0).a; v += uFront.x*jeune - uFront.y*(1.0 - smoothstep(uMort.z, 0.4, c.r))*(1.0 - jeune); }
  return v;
}

void main(){
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 A = texelFetch(uA, id, 0), B = texelFetch(uB, id, 0);
  if(gl_FragCoord.y >= uLignes){ oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w); return; }
  seedRnd();
  bool transport = B.w < uClasse;
  int s = transport ? 0 : 1;
  bool porteur = transport && fract(B.w*97.13) < uNaitre.w;
  float pl = porteur ? uPouls.y : uPouls.x;
  gW = B.w; gT = pl >= 0.0 ? 0.0 : 0.37;

  if(B.x < -0.5){
    // place libre : un point tiré dans la boîte du corps ; on y naît si le corps logique y est (et selon ce qu'il y est).
    // Chance de naître : k × poids du lieu (≤ 1) × (1 + sursaut × jeunesse (≤ 1)). On tire d'abord, on lit ensuite :
    // la plupart des places libres renoncent sans rien lire, et seules celles qui ne peuvent naître que sur le front lisent sa jeunesse.
    oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w);
    float u = rnd(), kx = transport ? uNaitre.x : uNaitre.y;
    if(u >= kx*(1.0 + uNaitre.z)) return;
    vec2 p = uBoite.xy + vec2(rnd(), rnd())*uBoite.zw;
    vec2 uv = p/uSim;
    float jeune = textureLod(uFlux, uv, 0.0).a;
    if(u >= kx*(1.0 + uNaitre.z*jeune)) return;
    if(transport){
      vec4 v = veineIci(p);
      if(v.x >= 0.0 && v.x < v.y && u < uNaitre.x*(uVeine.z + (1.0 - uVeine.z)*v.w)*(1.0 + uNaitre.z*jeune)){
        float sg = v.z*pl >= 0.0 ? 1.0 : -1.0;
        oA = vec4(p, atan(vT.y*sg, vT.x*sg), 1.0);
        oB = vec4(0.0, jeune > 0.3 ? 4.0 : 0.0, 0.0, B.w);
      }
    } else {
      float bm = textureLod(uCorps, uv, 0.0).r;
      if(bm >= uMort.z && u < uNaitre.y*bm*(1.0 + uNaitre.z*jeune)){
        oA = vec4(p, rnd()*6.2831853, 1.0);
        oB = vec4(1.0, jeune > 0.3 ? 4.0 : 0.0, 0.0, B.w);
      }
    }
    return;
  }

  vec4 ta = uTraitA[s], tb = uTraitB[s], tc = uTraitC[s];
  vec2 p = A.xy; float h = A.z, e = A.w;
  float bm = textureLod(uCorps, p/uSim, 0.0).r;
  bool dehors = bm < uMort.z;
  float speed = ta.x*(0.85 + 0.3*fract(B.w*13.7));
  float hunger = tb.x, flag = 0.0, bits = floor(B.y + 0.001);
  bool guide = false, livre = false;
  vec2 derive = vec2(0.0);

  if(transport){
    // le demi-tour pris au bout d'une veine ne vaut que pour la moitié de battement où il a été pris
    bool contre = pl >= 0.0 ? mod(bits, 2.0) > 0.5 : mod(floor(bits/2.0), 2.0) > 0.5;
    float pa = contre ? -pl : pl;
    vec4 v = veine(p, vec2(cos(h), sin(h)), pa);
    if(v.x >= 0.0){
      // sur une veine : on la suit dans le sens du débit (que le pouls renverse), chacun sur sa file
      guide = true;
      float sg = v.z*pa >= 0.0 ? 1.0 : -1.0;
      vec2 n = vec2(-vT.y, vT.x);
      float file = (fract(B.w*53.17) - 0.5)*1.5*v.y;
      vec2 want = vT*sg - n*clamp((vLat - file)/max(v.y, 0.75), -1.5, 1.5)*0.9;
      float dh = mod(atan(want.y, want.x) - h + 3.14159265, 6.2831853) - 3.14159265;
      h += clamp(dh, -uCours.w, uCours.w);
      float fk = abs(v.z)*abs(pl);
      speed = (uCours.x + (porteur ? uCours.z : uCours.y)*fk)*(0.8 + 0.4*fract(B.w*29.3));
      if(porteur) flag = 16.0 + 0.9*min(1.0, 0.25 + fk*1.6);
    } else {
      // plus de veine devant : au bout d'un cul-de-sac on fait demi-tour (le porteur, lui, a livré son grain) ; loin de tout, on est égaré
      if(porteur) livre = true; else contre = !contre;
      flag = 8.0; hunger += uMort.y;
    }
    if(contre) flag += pl >= 0.0 ? 1.0 : 2.0;
  } else {
    // le voile se balance avec le flux qui traverse le tissu
    vec4 fl = textureLod(uFlux, p/uSim, 0.0);
    derive = (fl.rg*255.0 - 128.0)/63.5*fl.b*pl*uMort.w;
  }
  if(!guide){
    float sd = ta.y, sa = ta.z;
    float F = sense(p + vec2(cos(h), sin(h))*sd, s, tb.w, tc.z);
    float L = sense(p + vec2(cos(h + sa), sin(h + sa))*sd, s, tb.w, tc.z);
    float R = sense(p + vec2(cos(h - sa), sin(h - sa))*sd, s, tb.w, tc.z);
    if(F > L && F > R){ }
    else if(F < L && F < R){ h += (rnd() - 0.5)*2.0*ta.w; }
    else if(L > R){ h += ta.w; }
    else { h -= ta.w; }
    if(max(F, max(L, R)) < 0.03 && min(F, min(L, R)) > -1.0) h += (rnd() - 0.5)*0.8;
  }
  h += (rnd() - 0.5)*tc.x;

  vec2 np = p + (vec2(cos(h), sin(h))*speed + derive)*uDt;
  // le bord du corps ne se franchit pas de l'intérieur : l'agent fait demi-tour (un cap tiré au hasard le laissait
  // buter plusieurs pas contre le bord, et la trace s'y accumulait en liseré)
  if(!dehors && textureLod(uCorps, np/uSim, 0.0).r < uMort.z){ np = p; h += 3.14159265 + (rnd() - 0.5)*1.6; }

  if(dehors) hunger += uMort.x;
  e -= uDt*hunger;
  if(!dehors && (guide || !transport)) e += uDt*tb.y;
  e = min(e, 1.0);
  float age = B.z + uDt, sp = float(s);
  if(e <= 0.0 || livre || age > tb.z*(0.6 + 0.8*fract(B.w*17.31))){ sp = -1.0; flag = e <= 0.0 && dehors ? 2.0 : 0.0; }
  oA = vec4(np, h, e);
  oB = vec4(sp, flag, age, B.w);
}`;

// dépôt : un point par agent ; un porteur de grain dépose une tache ronde, plus large, dans le canal des grains de lumière
const PEAU_POINT_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB;
uniform vec2 uSim;
uniform float uCell;
uniform int uAW;
uniform vec4 uDep;       // dépôt par agent : transport, voile
uniform float uFxK;
uniform vec4 uGrain;     // part des porteurs, taille du point (texels), éclat, -
out vec4 vCol; out vec4 vFx;
${ONDES_GLSL}
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 B = texelFetch(uB, id, 0);
  vCol = vec4(0.0); vFx = vec4(0.0);
  gl_PointSize = 1.0;
  if(B.x < -0.5 && B.y < 1.5){ gl_Position = vec4(-5.0, -5.0, 0.0, 1.0); return; }     // place libre : rien à déposer
  vec4 A = texelFetch(uA, id, 0);
  vec2 clip = ecran(A.xy)/uSim*2.0 - 1.0;              // la trace est déposée dans la forme affichée
  float size = 1.0;
  if(B.x > -0.5){
    float c = floor(B.y + 0.001);
    if(mod(floor(c/8.0), 2.0) > 0.5) clip = vec2(-5.0);                 // égaré : ne dépose rien
    vCol[int(B.x + 0.5)] = uDep[int(B.x + 0.5)];
    if(c > 15.5){ size = uGrain.y; vFx.r = uGrain.z*(B.y - c)/0.9; vCol /= size*size; }   // porteur : un grain de lumière
    else if(mod(floor(c/4.0), 2.0) > 0.5) vFx.b = 0.5*uFxK;             // né sur une cellule jeune : le front s'allume
  } else if(B.y > 1.5) vFx.g = uFxK;           // mort hors du corps : une braise
  else clip = vec2(-5.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = size;
}`;
const PEAU_POINT_FS = `#version 300 es
precision highp float;
in vec4 vCol; in vec4 vFx;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){
  vec2 q = gl_PointCoord*2.0 - 1.0;
  o0 = vCol; o1 = vFx*smoothstep(1.0, 0.25, length(q));
}`;

// diffusion et évaporation ; hors du corps la piste s'efface plus vite (un corps qui se rétracte ne laisse pas de fantôme)
const PEAU_DIFFUSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail, uFx, uCorps;
uniform vec4 uDecay, uFxDecay; uniform float uDiff, uFxDiff; uniform vec2 uInv; uniform vec2 uHors;   // seuil de biomasse, évaporation hors du corps
uniform vec2 uSim; uniform float uCell;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
${ONDES_GLSL}
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uTrail, p, 0), s = vec4(0.0);
  vec4 fc = texelFetch(uFx, p, 0), fs = vec4(0.0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    s += texelFetch(uTrail, p + ivec2(x, y), 0);
    fs += texelFetch(uFx, p + ivec2(x, y), 0);
  }
  float dans = smoothstep(0.0, uHors.x, textureLod(uCorps, logique(gl_FragCoord.xy*uInv*uSim)/uSim, 0.0).r);
  o0 = mix(c, s/9.0, uDiff)*uDecay*mix(uHors.y, 1.0, dans);
  o1 = mix(fc, fs/9.0, uFxDiff)*uFxDecay;
}`;

export class SimPeau {
  // maille : { W, H, cell } (cellules, unités de monde par cellule). La piste a le même nombre de texels qu'en v1 pour
  // la même finesse R (round(1720 R) × round(720 R)), répartis selon les proportions de la maille.
  constructor(gl, agentsW, agentsH, R, maille) {
    this.gl = gl;
    this.W = maille.W; this.H = maille.H; this.cell = maille.cell || 8;
    this.MW = this.W * this.cell; this.MH = this.H * this.cell;
    const budget = Math.round(BASE_W * R) * Math.round(BASE_H * R), aspect = this.MW / this.MH;
    this.R0 = R; this.TW = Math.round(Math.sqrt(budget * aspect)); this.TH = Math.round(this.TW / aspect);
    this.finesse = this.TW / this.MW;         // texels de piste par unité de monde
    this.AW = agentsW; this.AH = agentsH; this.N = agentsW * agentsH;
    const F = gl.FLOAT, HF = gl.HALF_FLOAT, NEAR = gl.NEAREST, LIN = gl.LINEAR, UB = gl.UNSIGNED_BYTE;
    this.agents = double(gl, agentsW, agentsH, gl.RGBA32F, gl.RGBA, F, NEAR, 2);
    this.trail = double(gl, this.TW, this.TH, gl.RGBA16F, gl.RGBA, HF, LIN, 2);   // [piste (R cordons, G voile), fx (r grains, g braises, b naissances)]
    // les quatre textures du pilote, à la résolution de la maille
    this.corps = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);
    this.aretes = tex(gl, this.W, this.H, gl.RGBA32F, gl.RGBA, F, NEAR);
    this.flux = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);
    this.dentelle = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);    // piste C : présence, crête des veines, niveau, présence du tissu
    this.orient = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);      // piste C : directions des veines
    this.version = -1;
    this.pAgent = program(gl, FULL_VS, PEAU_AGENT_FS, 'peau-agent');
    this.pPoint = program(gl, PEAU_POINT_VS, PEAU_POINT_FS, 'peau-point');
    this.pDiff = program(gl, FULL_VS, PEAU_DIFFUSE_FS, 'peau-diffuse');
    this.vao = gl.createVertexArray();
    this.frame = 0;
    this.lignes = agentsH;      // lignes de places traitées à chaque pas (la fenêtre suit la population voulue par le pilote)
    this.retrecir = 0;          // pas restant pendant lesquels les lignes qui sortent de la fenêtre sont libérées (deux : les deux textures)
    this.clear();
  }

  clear() {
    const gl = this.gl;
    const a = new Float32Array(this.N * 4), b = new Float32Array(this.N * 4);
    // tempéraments : une suite fixe (deux lancements donnent la même peau au grain près du tirage de la carte)
    let s = 0x2545F491;
    for (let i = 0; i < this.N; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; b[i * 4] = -1; b[i * 4 + 3] = ((s >>> 0) % 16777216) / 16777216; }
    for (const t of [this.agents.a, this.agents.b]) {
      gl.bindTexture(gl.TEXTURE_2D, t.t[0]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, a);
      gl.bindTexture(gl.TEXTURE_2D, t.t[1]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, b);
    }
    gl.clearColor(0, 0, 0, 0);
    for (const f of [this.trail.a.f, this.trail.b.f]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // envoie les textures du pilote si elles ont changé (une fois par tic logique : 4 × W × H texels)
  televerser(peau) {
    if (peau.version === this.version) return false;
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, this.corps);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.corps);
    gl.bindTexture(gl.TEXTURE_2D, this.aretes);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.FLOAT, peau.aretes);
    gl.bindTexture(gl.TEXTURE_2D, this.flux);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.flux);
    if (peau.dentelle) { gl.bindTexture(gl.TEXTURE_2D, this.dentelle); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.dentelle); }
    if (peau.orient) { gl.bindTexture(gl.TEXTURE_2D, this.orient); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.orient); }
    this.version = peau.version;
    return true;
  }

  // un pas de peau ; P : les nombres du pilote (Peau.P). passes : 1 agents, 2 dépôt, 4 diffusion (7 en jeu ; le reste pour le banc)
  step(P, passes = 7) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.frame++;
    let pr;

    // la fenêtre de places actives : elle s'élargit aussitôt ; quand elle rétrécit, les lignes qui en sortent sont d'abord
    // libérées pendant deux pas (une fois dans chaque texture), puis ne sont plus traitées du tout
    const voulu = Math.max(1, Math.min(this.AH, Math.ceil((P.actifs || this.N) / this.AW)));
    if (voulu >= this.lignes) { this.lignes = voulu; this.retrecir = 0; }
    else if (this.retrecir === 0) { this.retrecir = 2; this.cible = voulu; }
    const vues = this.lignes, limite = this.retrecir > 0 ? this.cible : this.lignes;
    if (this.retrecir > 0 && (passes & 1) && --this.retrecir === 0) this.lignes = this.cible;

    // agents
    if (passes & 1) {
    pr = this.pAgent;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.agents.b.f);
    gl.viewport(0, 0, this.AW, vues);
    gl.uniform1f(pr.u.uLignes, limite);
    gl.uniform2f(pr.u.uFront, P.front, P.bord || 0);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    bindTex(gl, 2, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 3, this.corps, pr.u.uCorps);
    bindTex(gl, 4, this.aretes, pr.u.uAretes);
    bindTex(gl, 5, this.flux, pr.u.uFlux);
    gl.uniform4fv(pr.u.uOndes, P.ondes);
    gl.uniform2f(pr.u.uSim, this.MW, this.MH);
    gl.uniform2f(pr.u.uMaille, this.W, this.H);
    gl.uniform1f(pr.u.uCell, this.cell);
    gl.uniform1f(pr.u.uDt, P.dt);
    gl.uniform1f(pr.u.uFrameF, this.frame % 16384);
    gl.uniform1f(pr.u.uClasse, P.classe);
    gl.uniform4fv(pr.u.uBoite, P.boite);
    gl.uniform4fv(pr.u.uNaitre, P.naitre);
    gl.uniform4fv(pr.u.uVeine, P.veine);
    gl.uniform4fv(pr.u.uPouls, P.pouls);
    gl.uniform4fv(pr.u.uCours, P.cours);
    gl.uniform4fv(pr.u.uRemplir, P.remplir);
    gl.uniform4fv(pr.u.uMort, P.mort);
    gl.uniform4fv(pr.u.uTraitA, P.traitA);
    gl.uniform4fv(pr.u.uTraitB, P.traitB);
    gl.uniform4fv(pr.u.uTraitC, P.traitC);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.agents.swap();
    }

    // dépôt
    if (passes & 2) {
    pr = this.pPoint;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.a.f);
    gl.viewport(0, 0, this.TW, this.TH);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    gl.uniform4fv(pr.u.uOndes, P.ondes);
    gl.uniform2f(pr.u.uSim, this.MW, this.MH);
    gl.uniform1f(pr.u.uCell, this.cell);
    gl.uniform1i(pr.u.uAW, this.AW);
    gl.uniform4fv(pr.u.uDep, P.dep);
    gl.uniform1f(pr.u.uFxK, P.fxK);
    gl.uniform4fv(pr.u.uGrain, P.grain);
    gl.drawArrays(gl.POINTS, 0, vues * this.AW);
    gl.disable(gl.BLEND);
    }

    // diffusion / évaporation
    if (passes & 4) {
    pr = this.pDiff;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.b.f);
    bindTex(gl, 0, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 1, this.trail.a.t[1], pr.u.uFx);
    bindTex(gl, 2, this.corps, pr.u.uCorps);
    gl.uniform4fv(pr.u.uOndes, P.ondes);
    gl.uniform2f(pr.u.uSim, this.MW, this.MH);
    gl.uniform1f(pr.u.uCell, this.cell);
    gl.uniform4fv(pr.u.uDecay, P.decay);
    gl.uniform4fv(pr.u.uFxDecay, P.fxDecay);
    gl.uniform2f(pr.u.uInv, 1 / this.TW, 1 / this.TH);
    gl.uniform1f(pr.u.uDiff, P.diff);
    gl.uniform1f(pr.u.uFxDiff, P.fxDiff);
    gl.uniform2f(pr.u.uHors, P.mort[2], P.hors);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.trail.swap();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ---- outils de banc (diagnostic seulement : rien de ceci n'est lu par la logique ni par le pilote) ----
  // état de tous les agents : { A: x, y, cap, énergie ; B: espèce (−1 mort), drapeau, âge, tempérament }
  lireAgents() {
    const gl = this.gl, A = new Float32Array(this.N * 4), B = new Float32Array(this.N * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.agents.a.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, A);
    gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, B);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    return { A, B };
  }
  // la piste autour d'un point du monde : moyenne par texel de chaque canal sur un carré de demi-côté r (unités)
  sonder(x, y, r) {
    const gl = this.gl, f = this.finesse;
    const x0 = Math.max(0, Math.floor((x - r) * f)), y0 = Math.max(0, Math.floor((y - r) * f));
    const w = Math.max(1, Math.min(this.TW - x0, Math.ceil(2 * r * f))), h = Math.max(1, Math.min(this.TH - y0, Math.ceil(2 * r * f)));
    const px = new Float32Array(w * h * 4), s = [0, 0, 0, 0];
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.trail.a.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.FLOAT, px);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    for (let i = 0; i < px.length; i += 4) { s[0] += px[i]; s[1] += px[i + 1]; }
    return [s[0] / (w * h), s[1] / (w * h)];
  }
}
