// Rendu : composition HDR de l'organisme, sprites (nœuds, curseur), bloom, étalonnage final.
import { program, tex, fbo, FULL_VS, bindTex } from './gl.js';
import { SIM_W, SIM_H, MAX_LIGHT, ONDES_GLSL } from './sim.js';

const COMMON = `
float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
#ifdef LITE
#define FBM_OCT 3
#else
#define FBM_OCT 5
#endif
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<FBM_OCT;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.2); a*=0.5; } return s; }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0)); }
`;

const COMPOSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uTrail, uFx, uNutr, uWall, uScent, uFlow, uZone;
uniform float uFloor;     // 0 : gélose d'une boîte ; 1 : sol carrelé du laboratoire ; 2 : terre des galeries ; 3 : bitume mouillé de la rue
uniform vec2 uSim, uRes, uTexel;
uniform vec4 uView;      // centre x,y (px sim), échelle (px écran par px sim), -
uniform float uTime;
uniform float uFlowVis;   // éclat des filets de courant (plus discret au doigt)
uniform vec3 uDeep[4], uMid[4], uHot[4];
uniform vec4 uLoss;
uniform vec4 uLight[${MAX_LIGHT}], uLightB[${MAX_LIGHT}];
uniform int uLightN;
uniform vec4 uPulse;     // intensité des pulsations par espèce
uniform float uFlash;
uniform vec4 uCall;      // appel du joueur : x, y, rayon, force signée
uniform vec3 uTint;      // teinte de la gélose, propre à chaque boîte
uniform vec4 uMan[2];     // les hommes : x, y, angle, présence (0/1)
uniform vec3 uHosts[16];  // hôtes : x, y, rayon de l'ombre
uniform int uHostN;
uniform vec2 uManWalk;    // phase de marche de chacun
uniform vec2 uManInf;     // contamination de chacun (0..1)
uniform vec2 uFront;      // front de vapeur : abscisse, intensité
uniform vec3 uEye[6];     // yeux du joueur : x, y, portée
uniform int uEyeN;
uniform vec4 uFedFloor;  // 1 pour une espèce qui ne dépend pas du champ nourricier (le phage) : jamais rendue affamée
out vec4 o;
${COMMON}
float height(vec2 uv){
  vec4 t = texture(uTrail, uv);
  vec4 d = 1.0 - exp(-t*0.9);
  return d.r+d.g+d.b+d.a;
}
void main(){
  vec2 scr = (vUv-0.5)*uRes;
  vec2 w = uView.xy + vec2(scr.x, -scr.y)/uView.z;
  vec2 uv = w/uSim;
  vec2 px = 1.0/uSim;
  vec2 tx = uTexel;
  float inside = step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0);

  // --- gélose ---
  float n1 = fbm(w*0.006 + vec2(uTime*0.01, 0.0));
  float n2 = fbm(w*0.021 - vec2(0.0, uTime*0.016));
  float caust = pow(abs(sin(n1*9.0 + uTime*0.12)*sin(n2*7.0 - uTime*0.09)), 3.0);
  vec3 col = vec3(0.012,0.021,0.030) + vec3(0.016,0.034,0.042)*n1 + vec3(0.010,0.026,0.030)*caust;
  col += vec3(0.02,0.012,0.03)*smoothstep(0.55,0.9,n2);
  if(uFloor > 3.5){
    // la chair, vue de l'intérieur : un rouge sombre, des capillaires qui battent, des cellules en semis
    float beat = 0.5 + 0.5*pow(0.5 + 0.5*sin(uTime*2.2), 4.0);
    float f1 = fbm(w*0.012 + vec2(0.0, uTime*0.01)), f2 = fbm(w*0.045 + 7.0);
    vec3 flesh = vec3(0.060,0.014,0.020)*(0.55 + 0.9*f1) + vec3(0.030,0.006,0.012)*f2;
    float cap = smoothstep(0.035, 0.0, abs(fbm(w*0.009 + 3.0) - 0.5)) + 0.6*smoothstep(0.02, 0.0, abs(fbm(w*0.022 + 11.0) - 0.5));
    flesh += vec3(0.16,0.022,0.030)*cap*(0.45 + 0.55*beat);
    vec2 cg = w/30.0; vec2 ci = floor(cg); vec2 cj = vec2(hash21(ci+3.1), hash21(ci+7.7))*0.7+0.15;
    float cell = step(0.72, hash21(ci))*smoothstep(0.035, 0.0, abs(length(fract(cg)-cj) - 0.16));
    flesh += vec3(0.085,0.030,0.040)*cell;
    col = flesh;
  } else if(uFloor > 2.5){
    // bitume mouillé : grain fin, flaques qui reflètent le ciel, pluie fine
    float g1 = fbm(w*0.05), g2 = vnoise(w*0.9);
    vec3 road = vec3(0.017,0.020,0.027)*(0.65+0.7*g1) + vec3(0.009,0.010,0.013)*g2;
    float pud = smoothstep(0.54, 0.68, fbm(w*0.006+40.0));
    vec3 sky = vec3(0.022,0.034,0.054) + vec3(0.035,0.05,0.08)*pow(vnoise(w*0.018 + vec2(uTime*0.04, 0.0)), 3.0);
    road = mix(road, sky, pud*0.85);
    vec2 rg = w*0.06 + vec2(0.0, uTime*0.9); vec2 ri = floor(rg);
    float ring = step(0.965, hash21(ri + floor(uTime*1.3)))*smoothstep(0.08, 0.0, abs(length(fract(rg)-0.5) - 0.3*fract(uTime*1.3 + hash21(ri))));
    road += vec3(0.07,0.09,0.12)*ring*(0.4+0.6*pud);
    col = road;
  } else if(uFloor > 1.5){
    // terre battue des galeries : grain, cailloux semés au hasard, radicelles, quelques paillettes
    float g1 = fbm(w*0.035), g2 = fbm(w*0.19 + 31.0);
    vec3 soil = vec3(0.046,0.030,0.018)*(0.45+1.0*g1) + vec3(0.022,0.014,0.007)*g2;
    for(int li=0; li<2; li++){
      float sc = li==0 ? 47.0 : 23.0;
      vec2 pg = (li==0 ? w : vec2(w.x*0.8+w.y*0.6, -w.x*0.6+w.y*0.8))/sc + float(li)*17.3;
      vec2 pi2 = floor(pg); float hh2 = hash21(pi2);
      vec2 pj = vec2(hash21(pi2+3.1), hash21(pi2+7.7))*0.76+0.12;
      float rad = 0.05 + 0.14*hash21(pi2+11.0);
      float peb = step(0.86, hh2)*smoothstep(rad, rad*0.4, length(fract(pg)-pj));
      soil += vec3(0.046,0.038,0.028)*peb*(li==0 ? 1.0 : 0.6);
      soil += vec3(0.34,0.27,0.14)*step(0.975, hh2)*smoothstep(0.045, 0.0, length(fract(pg)-pj));
    }
    float root = smoothstep(0.03, 0.0, abs(fbm(w*0.011+9.0)-0.5));
    soil += vec3(0.055,0.043,0.024)*root*0.6;
    col = soil;
  } else if(uFloor > 0.5){
    // carrelage : grandes dalles, joints sombres, usure, reflets des néons
    vec2 tg = w/86.0; vec2 tf = fract(tg), ti = floor(tg);
    float joint = smoothstep(0.0, 0.035, min(min(tf.x, 1.0-tf.x), min(tf.y, 1.0-tf.y)));
    float tone = 0.82 + 0.18*hash21(ti);
    vec3 tile = vec3(0.020,0.027,0.035)*tone + vec3(0.010,0.013,0.017)*fbm(w*0.02);
    tile *= 0.55 + 0.45*joint;
    tile += vec3(0.020,0.028,0.034)*pow(max(0.0, sin(w.x*0.0045 + 0.6)*sin(w.y*0.006 + 1.1)), 4.0);
    col = tile;
  }
  // marquage au sol (bleu seul dans la carte des murs) : peinture usée
  { vec4 mk = texture(uWall, clamp(uv, 0.0, 1.0)); if(mk.b > 0.2 && mk.r < 0.3) col += (uFloor > 1.5 && uFloor < 2.5 ? vec3(0.085,0.058,0.027) : vec3(0.085,0.085,0.07))*(0.45+0.55*vnoise(w*0.35))*smoothstep(0.2, 0.3, mk.b); }
  col *= uTint;
  // zones de température : givre bleu au froid, voile orangé au chaud
  vec4 zn = texture(uZone, clamp(uv, 0.0, 1.0));
  if(zn.r > 0.02){ float fr = fbm(w*0.03); col = mix(col, vec3(0.045,0.085,0.13)*(0.6+0.8*fr), zn.r*0.75); col += vec3(0.5,0.75,1.0)*pow(vnoise(w*0.6 + uTime*0.2), 12.0)*zn.r*0.5; }
  if(zn.g > 0.02){ float hz = fbm(vec2(w.x*0.02, w.y*0.02 - uTime*0.25)); col += vec3(0.10,0.035,0.005)*zn.g*(0.4+0.9*hz); }
#ifndef LITE
  vec2 dg = w*0.07 + vec2(uTime*0.06, uTime*0.025);
  vec2 dj = vec2(hash21(floor(dg)+2.0), hash21(floor(dg)+5.0))*0.6+0.2;
  float mote = step(0.93, hash21(floor(dg))) * smoothstep(0.16, 0.0, length(fract(dg)-dj));
  col += vec3(0.10,0.17,0.18)*mote*(0.5+0.5*sin(uTime*1.3+hash21(floor(dg)+1.0)*30.0));
#endif
  vec2 cuv = uv-0.5;
  col *= 1.0 - (uFloor > 0.5 ? 0.25 : 0.75)*smoothstep(0.25, 0.72, length(cuv*vec2(1.0,0.82)));

  vec4 t = texture(uTrail, uv);
  vec4 nut = texture(uNutr, uv);
  vec4 fx = texture(uFx, uv);
  vec4 wl = texture(uWall, uv);
  vec4 sc = texture(uScent, uv);

  // l'odeur de la nourriture libre affleure dans la gélose
  col += vec3(0.05,0.085,0.045) * min(sc.r, 1.4) * (0.55+0.45*n2) * 0.35;

  // --- courants tracés : des filets lumineux glissent dans le sens du trait ---
  vec4 fl = texture(uFlow, clamp(uv, 0.003, 0.997)*0.5);   // quadrant du joueur dans l'atlas des courants
  if(fl.z > 0.02){
    vec2 fd = normalize(fl.xy + vec2(1e-5, 0.0));
    float along = dot(w, fd), across = dot(w, vec2(-fd.y, fd.x));
    float lane = floor(across/5.0), lf = fract(across/5.0);
    float lh = hash21(vec2(lane, 3.7));
    float dash = smoothstep(0.55, 1.0, sin(along*0.085 + lh*6.2832 - uTime*(5.0+3.0*lh)));
    float thin = smoothstep(0.5, 0.1, abs(lf-0.5));
    float k = min(1.0, fl.z*1.3);
    col += vec3(1.0,0.80,0.34) * k * (0.022 + 0.20*dash*thin) * uFlowVis;
  }

  // --- un Œil dévoile les courants que tracent les rivales alentour ---
  if(uEyeN > 0){
    float em = 0.0;
    for(int i=0;i<uEyeN;i++) em = max(em, smoothstep(uEye[i].z, uEye[i].z*0.6, distance(w, uEye[i].xy)));
    if(em > 0.01){
      vec2 quv = clamp(uv, 0.003, 0.997)*0.5;
      for(int q=1;q<4;q++){
        vec4 rf = texture(uFlow, quv + vec2(float(q & 1), float(q >> 1))*0.5);
        if(rf.z < 0.03) continue;
        vec2 rd = normalize(rf.xy + vec2(1e-5, 0.0));
        float al = dot(w, rd), ac = dot(w, vec2(-rd.y, rd.x));
        float ln = floor(ac/5.0), lh2 = hash21(vec2(ln, 9.1+float(q)));
        float ds = smoothstep(0.55, 1.0, sin(al*0.085 + lh2*6.2832 - uTime*(5.0+3.0*lh2)));
        col += uMid[q] * em * min(1.0, rf.z*1.3) * (0.03 + 0.22*ds*smoothstep(0.5, 0.1, abs(fract(ac/5.0)-0.5)));
      }
    }
  }

  // --- relief humide ---
  float e = 1.5;
  float hx = height(uv+vec2(tx.x*e,0.0)) - height(uv-vec2(tx.x*e,0.0));
  float hy = height(uv+vec2(0.0,tx.y*e)) - height(uv-vec2(0.0,tx.y*e));
  vec3 nrm = normalize(vec3(-hx*2.2, -hy*2.2, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.6, 0.66));
  float diff = clamp(dot(nrm, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, nrm), vec3(0.0,0.0,1.0)), 0.0, 1.0), 26.0);

  vec3 body = vec3(0.0);
  float cover = 0.0;
  for(int s=0;s<4;s++){
    float ts = t[s];
    if(ts < 0.0005) continue;
    float d = 1.0 - exp(-ts*0.9);
    float fed = max(smoothstep(0.012, 0.07, nut[s]), uFedFloor[s]);
    float dist = log(max(nut[s], 1e-4))/log(uLoss[s]);
    float pulse = pow(0.5+0.5*sin(dist*0.22 - uTime*3.3), 8.0) * fed * uPulse[s];
    vec3 c = mix(uDeep[s], uMid[s], smoothstep(0.05,0.7,d));
    c = mix(c, uHot[s], smoothstep(0.82,1.0,d)*0.55);
    float lum = dot(c, vec3(0.3,0.5,0.2));
    vec3 starving = mix(vec3(lum), c, 0.3)*vec3(0.20,0.17,0.23);
    c = mix(starving, c, fed);
    c *= 0.35 + 0.5*d + 1.5*pulse*d + uFedFloor[s]*(0.5 + 0.5*sin(uTime*9.0 + w.x*0.05 + w.y*0.07));   // le phage grésille
    if(s==0 && uCall.w != 0.0){
      // la matière appelée frémit : des ondes courent vers le curseur (ou s'en éloignent)
      float cd = distance(w, uCall.xy);
      float inR = smoothstep(uCall.z, uCall.z*0.7, cd);
      float wave = pow(0.5+0.5*sin(cd*0.16 + sign(uCall.w)*uTime*9.0), 4.0);
      c *= 1.0 + inR*abs(uCall.w)*(0.10 + 0.55*wave);
    }
    body += c * d;
    cover += d;
  }
  cover = clamp(cover, 0.0, 1.0);
  // l'organisme et les parois sont posés sur le sol : ils y portent une ombre douce, vers le bas à droite
#ifndef LITE
  {
    vec4 s1 = texture(uTrail, uv - vec2(4.0, 6.0)*px), s2 = texture(uTrail, uv - vec2(9.0, 13.0)*px);
    float sh1 = 1.0 - exp(-(s1.r+s1.g+s1.b+s1.a)*0.9), sh2 = 1.0 - exp(-(s2.r+s2.g+s2.b+s2.a)*0.9);
    float wsh = smoothstep(0.42, 0.58, texture(uWall, uv - vec2(7.0, 10.0)*px).r);
    col *= 1.0 - 0.34*sh1 - 0.22*sh2 - 0.30*wsh*(uFloor > 0.5 ? 1.0 : 0.6);
  }
#endif
  col = col*(1.0-cover*0.92) + body*(0.5 + 0.7*diff);
  col += vec3(1.0,0.97,0.9) * spec * cover * 0.35;

  // --- effets : combats, famine, naissances ---
  col += vec3(1.0,0.70,0.38) * min(fx.r, 1.6) * 0.5;
  col += vec3(0.42,0.34,0.52) * fx.g * 0.22;
  col += vec3(0.9,1.0,0.8) * fx.b * 0.05;

  // --- sel : givre de cristaux pâles ---
  float salt = wl.g;
  if(salt > 0.01){
    vec2 g = w*0.11; vec2 gi = floor(g), gf = fract(g);
    float cry = 0.0, edge = 1.0;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      vec2 o = vec2(float(x),float(y));
      vec2 pnt = o + vec2(hash21(gi+o), hash21(gi+o+7.7)) - gf;
      float dd = dot(pnt,pnt);
      if(dd < edge){ edge = dd; cry = hash21(gi+o+3.1); }
    }
    float facet = 0.35 + 0.65*cry;
    float glint = pow(vnoise(w*0.9 + uTime*0.5), 10.0) + smoothstep(0.96,1.0,cry)*(0.5+0.5*sin(uTime*2.0+cry*40.0));
    vec3 frost = vec3(0.055,0.07,0.09)*facet + vec3(0.03,0.04,0.05)*smoothstep(0.0,0.5,sqrt(edge));
    col = mix(col, col*0.6 + frost, salt*0.9);
    col += vec3(0.6,0.75,1.0)*glint*salt*0.35;
    col += vec3(0.10,0.13,0.17)*smoothstep(0.0,0.5,salt)*smoothstep(1.0,0.5,salt);
  }

  // --- roche et verre de la boîte ---
  float wallM = smoothstep(0.42, 0.58, wl.r);
  if(wallM > 0.0){
    float gx = texture(uWall, uv+vec2(px.x*3.0,0.0)).r - texture(uWall, uv-vec2(px.x*3.0,0.0)).r;
    float gy = texture(uWall, uv+vec2(0.0,px.y*3.0)).r - texture(uWall, uv-vec2(0.0,px.y*3.0)).r;
    vec3 wn = normalize(vec3(-gx*3.0, -gy*3.0, 0.6));
    float edgeK = smoothstep(1.0, 0.45, wl.r);
    vec3 rock;
    if(wl.b > 0.25 && wl.b < 0.75){
      // cloisons et mobilier du laboratoire : aplat sombre, arête claire, comme sur un plan
      rock = vec3(0.012,0.016,0.022) + vec3(0.010,0.013,0.018)*vnoise(w*0.08);
      float edgeL = smoothstep(0.42,0.52,wl.r)*smoothstep(0.80,0.56,wl.r);
      rock += vec3(0.30,0.42,0.52)*edgeL;
      vec4 near2 = texture(uTrail, uv - wn.xy*px*7.0);
      for(int s=0;s<4;s++) rock += uMid[s]*(1.0-exp(-near2[s]*0.8))*0.22*edgeK;
      if(uFloor > 2.5){
        // les toits, la nuit : un acrotère en retrait du bord, des bandes de zinc, quelques verrières encore allumées
        float inn = texture(uWall, uv+vec2(px.x*16.0,0.0)).r * texture(uWall, uv-vec2(px.x*16.0,0.0)).r * texture(uWall, uv+vec2(0.0,px.y*16.0)).r * texture(uWall, uv-vec2(0.0,px.y*16.0)).r;
        float inn2 = texture(uWall, uv+vec2(px.x*22.0,0.0)).r * texture(uWall, uv-vec2(px.x*22.0,0.0)).r * texture(uWall, uv+vec2(0.0,px.y*22.0)).r * texture(uWall, uv-vec2(0.0,px.y*22.0)).r;
        rock += vec3(0.10,0.14,0.19)*clamp(inn - inn2, 0.0, 1.0)*0.55;
        float deep = smoothstep(0.5, 1.0, inn2);
        rock += vec3(0.006,0.008,0.011)*deep*step(0.5, fract(w.x/46.0 + floor(w.y/260.0)*0.37));
        vec2 sg = w/vec2(150.0, 110.0); vec2 si = floor(sg), sf = fract(sg);
        float lit = step(0.90, hash21(si+2.0));
        float pane = step(0.25, sf.x)*step(sf.x, 0.75)*step(0.3, sf.y)*step(sf.y, 0.7);
        float mull = step(0.04, abs(sf.x-0.5))*step(0.05, abs(sf.y-0.5));
        rock += vec3(1.0,0.74,0.36)*deep*lit*pane*mull*(0.10 + 0.05*sin(uTime*0.7 + hash21(si)*40.0));
        rock += vec3(0.05,0.07,0.10)*deep*(1.0-lit)*step(0.72, hash21(si+9.0))*pane*(1.0-mull)*0.28;
      }
    } else if(wl.b > 0.5){
      // verre : presque noir, un liseré lumineux sur la paroi
      rock = vec3(0.004,0.006,0.009) + vec3(0.010,0.016,0.022)*fbm(w*0.004+3.0);
      float rim = smoothstep(0.42,0.5,wl.r)*smoothstep(0.75,0.5,wl.r);
      rock += vec3(0.20,0.34,0.42)*rim*(0.55+0.45*sin(atan(gy,gx)*3.0+uTime*0.2));
      rock += vec3(0.05,0.08,0.10)*smoothstep(0.995,0.6,wl.r)*0.6;
    } else if(uFloor > 3.5){
      // os et tendons : ivoire sombre, fibres dans le sens de la longueur, bord rosé
      float fib = fbm(vec2(w.x*0.012, w.y*0.09) + 2.0);
      rock = vec3(0.060,0.050,0.046)*(0.5 + 0.8*fib) + vec3(0.020,0.012,0.012)*vnoise(w*0.5);
      float rim = clamp(dot(wn, L), 0.0, 1.0) * edgeK;
      rock += vec3(0.40,0.20,0.19)*rim*0.7 + vec3(0.12,0.03,0.04)*edgeK*0.7;
      vec4 near4 = texture(uTrail, uv - wn.xy*px*7.0);
      for(int s=0;s<4;s++) rock += uMid[s]*(1.0-exp(-near4[s]*0.8))*0.24*edgeK;
    } else if(uFloor > 1.5){
      // terre en coupe : strates, racines, bord chaud qui s'effrite
      float st = fbm(vec2(w.x*0.005, w.y*0.028)+5.0);
      rock = vec3(0.011,0.007,0.005) + vec3(0.024,0.015,0.008)*st + vec3(0.010,0.007,0.004)*vnoise(w*0.4);
      float rt = smoothstep(0.018, 0.0, abs(fbm(w*0.007+21.0)-0.5));
      rock += vec3(0.034,0.025,0.013)*rt;
      float rim = clamp(dot(wn, L), 0.0, 1.0) * edgeK;
      rock += vec3(0.34,0.22,0.10)*rim*0.75 + vec3(0.10,0.062,0.028)*edgeK*(0.5+0.5*vnoise(w*0.25));
      vec4 near3 = texture(uTrail, uv - wn.xy*px*7.0);
      for(int s=0;s<4;s++) rock += uMid[s]*(1.0-exp(-near3[s]*0.8))*0.24*edgeK;
    } else {
      // éclats de verre posés dans la gélose : des facettes qui prennent la lumière chacune à sa façon, des arêtes vives, un éclat qui passe
      vec2 vg = w*0.024; vec2 vi = floor(vg), vf = fract(vg);
      float v1 = 9.0, v2 = 9.0, vid = 0.0;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 o = vec2(float(x), float(y));
        vec2 pnt = o + vec2(hash21(vi+o), hash21(vi+o+7.7)) - vf;
        float dd = dot(pnt, pnt);
        if(dd < v1){ v2 = v1; v1 = dd; vid = hash21(vi+o+3.1); } else if(dd < v2) v2 = dd;
      }
      float vedge = 1.0 - smoothstep(0.0, 0.07, sqrt(v2) - sqrt(v1));
      vec3 fn = normalize(vec3(cos(vid*6.2832)*0.55, sin(vid*6.2832)*0.55, 1.0));
      float fl = clamp(dot(fn, L), 0.0, 1.0);
      rock = vec3(0.012,0.017,0.027) + vec3(0.030,0.042,0.062)*fl*fl + col*0.30;
      rock += vec3(0.20,0.30,0.40)*vedge*0.20;
      rock += vec3(0.55,0.75,1.0)*pow(fl, 30.0)*0.22*(0.6 + 0.4*sin(uTime*0.6 + vid*40.0));
      float rim = clamp(dot(wn, L), 0.0, 1.0) * edgeK;
      rock += vec3(0.20,0.30,0.42)*rim*0.9 + vec3(0.06,0.09,0.13)*edgeK*0.6;
      // la lueur de l'organisme voisin lèche la roche
      vec4 near = texture(uTrail, uv - wn.xy*px*7.0);
      for(int s=0;s<4;s++) rock += uMid[s]*(1.0-exp(-near[s]*0.8))*0.22*edgeK;
    }
    col = mix(col, rock, wallM);
  }

  // --- lampes : cônes de lumière brûlante ---
  for(int i=0;i<uLightN;i++){
    vec2 d = w - uLight[i].xy; float dl = length(d);
    float a = atan(d.y,d.x);
    float da = abs(mod(a - uLight[i].z + 3.14159265, 6.2831853) - 3.14159265);
    float cone = smoothstep(uLight[i].w, uLight[i].w*0.55, da) * smoothstep(uLightB[i].x, uLightB[i].x*0.75, dl);
    float dust = 0.6 + 0.4*vnoise(w*0.05 + vec2(uTime*0.3, 0.0));
    float shadow = 1.0 - wallM;
    if(uLightB[i].z > 0.5){
      // javel pulvérisée : une brume pâle qui file vers l'avant
      float mist = fbm(vec2(dl*0.03 - uTime*2.2, a*6.0));
      col += vec3(0.62,0.92,0.86) * cone * (0.10 + 0.55*mist) * shadow * min(uLightB[i].y, 1.0) * (0.4 + 0.6*smoothstep(uLightB[i].x, 0.0, dl));
    } else if(uLight[i].w > 3.0){
      // réverbère : une flaque de lumière ronde, chaude au centre, qui s'éteint vers le bord ; un liseré marque où elle brûle
      float k = clamp(1.0 - dl/uLightB[i].x, 0.0, 1.0);
      float haze = 0.85 + 0.15*fbm(w*0.02 + vec2(uTime*0.08, 0.0));
      col += vec3(1.0,0.70,0.34) * (0.045*smoothstep(0.0, 0.12, k) + 0.30*k*k + 0.5*pow(k, 7.0)) * haze * shadow * min(uLightB[i].y, 1.0);
      col += vec3(1.0,0.78,0.45) * smoothstep(0.018, 0.0, abs(dl/uLightB[i].x - 0.86)) * 0.10 * shadow;
    } else
    col += vec3(1.0,0.86,0.58) * cone * (0.16 + 0.30/(1.0+dl*0.012)) * dust * shadow * min(uLightB[i].y,1.0);
  }

  // --- le laborantin, vu de haut : ombre portée, épaules en blouse, tête, bras tendu vers le pulvérisateur ---
  for(int mi=0; mi<2; mi++){ if(uMan[mi].w < 0.5) continue;
    vec2 mp = w - uMan[mi].xy; float ca = cos(-uMan[mi].z), sa = sin(-uMan[mi].z);
    vec2 lp = vec2(ca*mp.x - sa*mp.y, sa*mp.x + ca*mp.y);   // repère du corps : x vers l'avant
    float sway = sin(uManWalk[mi]*5.6)*4.0;
    float mShadow = smoothstep(120.0, 30.0, length((mp - vec2(16.0, 22.0))*vec2(1.0, 0.9)));
    col *= 1.0 - 0.6*mShadow;
    float sh = length((lp - vec2(sway*0.5, 0.0))/vec2(36.0, 68.0));
    float torso = smoothstep(1.04, 0.92, sh);
    vec2 a0 = vec2(8.0, 46.0), a1 = vec2(74.0 + sway, 30.0);
    vec2 pa = lp - a0, ba = a1 - a0; float hh = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0);
    float arm = smoothstep(15.0, 11.0, length(pa - ba*hh));
    vec2 b0 = vec2(8.0, -46.0), b1 = vec2(34.0 - sway, -50.0);
    vec2 pb = lp - b0, bb = b1 - b0; float h2 = clamp(dot(pb,bb)/dot(bb,bb), 0.0, 1.0);
    float arm2 = smoothstep(14.0, 10.0, length(pb - bb*h2));
    float coatM = max(torso, max(arm, arm2));
    vec3 coat = (mi == 0 ? vec3(0.50,0.56,0.62) : vec3(0.40,0.50,0.46))*(0.75 + 0.25*smoothstep(1.0, 0.2, sh)) + vec3(0.10,0.12,0.14)*fbm(lp*0.08);
    // la contamination : des veines de la couleur de la souche montent sous la blouse
    float mInf = uManInf[mi];
    if(mInf > 0.01){
      float mv = smoothstep(0.50 - 0.2*mInf, 0.62, fbm(lp*0.07 + vec2(0.0, uTime*0.15)));
      coat = mix(coat, uMid[0]*(0.35 + 1.1*mv*(0.7+0.3*sin(uTime*3.0 + lp.x*0.1))), clamp(mInf*1.1, 0.0, 1.0)*mv*0.95);
    }
    col = mix(col, coat, coatM);
    float head = smoothstep(27.0, 24.0, length(lp - vec2(6.0, 0.0)));
    col = mix(col, vec3(0.085,0.07,0.06) + vec3(0.10,0.09,0.08)*smoothstep(20.0, 0.0, length(lp - vec2(0.0, -6.0))), head);
    float bottle = smoothstep(11.0, 8.0, length(lp - vec2(86.0 + sway, 30.0)));
    col = mix(col, vec3(0.35,0.75,0.70), bottle*step(mInf, 0.99));
    if(mInf > 0.01){ vec2 st0 = lp - vec2(-4.0, -10.0); col += (uHot[0]*1.2 + vec3(0.5))*exp(-dot(st0, st0)*0.02)*mInf*(0.6+0.4*sin(uTime*3.0)); }
  }

  // --- ombres des hôtes : la matière s'efface sous leurs pattes, ils se lisent même sur le réseau le plus vif ---
  for(int hi=0; hi<16; hi++){ if(hi >= uHostN) break; vec3 hs = uHosts[hi]; float hd = length(w - hs.xy - vec2(2.0, 3.0))/hs.z; col *= 1.0 - 0.93*smoothstep(1.3, 0.5, hd); }

  // --- la vapeur : un mur blanc qui avance, bouillonnant, bordé d'un liseré brûlant ---
  if(uFront.y > 0.0){
    float edge = uFront.x + 14.0*sin(w.y*0.035 + uTime*1.3) + 9.0*sin(w.y*0.11 - uTime*2.1);
    float inS = smoothstep(edge, edge - 70.0, w.x);
    float boil = fbm(vec2(w.x*0.012 - uTime*0.35, w.y*0.012 + uTime*0.1));
    vec3 steam = vec3(0.62,0.66,0.70)*(0.45 + 0.75*boil);
    col = mix(col, steam, inS*0.93);
    float lip = exp(-abs(w.x - edge)*0.06);
    col += vec3(1.0,0.82,0.6)*lip*(0.5 + 0.5*boil)*0.9;
    col += vec3(1.0,0.9,0.75)*smoothstep(edge + 160.0, edge, w.x)*0.06;   // la chaleur se sent avant d'arriver
  }
  col += uFlash*vec3(0.5,0.42,0.2)*cover;
  if(inside < 0.5) col = vec3(0.004,0.006,0.009);
  o = vec4(max(col, 0.0), 1.0);
}`;

// ======================================================================================================================
// v2 — composition de la peau (piste C, « dentelle procédurale »). Même gélose, même relief, même halo que la v1 ; mais la
// matière n'est plus la piste d'agents : c'est une dentelle cellulaire (bruit de Worley, brins et trous polygonaux) que la
// composition dessine elle-même sur un champ lisse du corps (B-spline des textures du pilote, lues à travers les ondes qui
// courbent la maille). Son échelle, son étirement et sa densité suivent la hiérarchie : les veines ont une dentelle serrée,
// étirée le long de leur direction, autour d'un cœur plein dont la largeur suit D^(1/4) ; le tissu, une dentelle ouverte ; le
// front, des brins fins et vifs. La dentelle des veines coule vers l'aval (carte de flux à deux phases, au rythme du pouls),
// une vague lente y court dans le sens du flux net. La densité de matière ainsi obtenue passe par l'ombrage de la v1 (rampe
// de couleur, relief humide, reflet, halo). Les porteurs de lumière (SimPeau) s'ajoutent par la piste des effets.
// Aucune passe de plus que la composition de la v1.
// ======================================================================================================================
const COMPOSE_PEAU_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uTrail, uFx, uCorps, uAretes, uFlux, uDentelle, uOrient;
uniform vec2 uSim, uRes, uTexel, uMaille;
uniform float uCell, uTime, uFlash;
uniform vec4 uView;       // centre x, y (unités de monde), échelle (pixels par unité), -
uniform vec3 uDeep[2], uMid[2], uHot[2];   // palette : veines, tissu
uniform vec3 uTint;
uniform vec4 uPouls;      // battement de l'écoulement, battement des porteurs, phase des tirets, systole (0..1)
uniform vec4 uFlot;       // temps d'écoulement (en phases de la carte de flux), phase du pouls, vague (en battements), -
uniform vec4 uTrait;      // trait de secours (débogage) : demi-largeur de base, pente (× force), plancher, demi-pixel (unités de monde)
uniform vec4 uDisque;     // boîte ronde : centre x, y, rayon ; w = 1 si elle existe
uniform vec4 uCible;      // cible de croissance : x, y, rayon, force
uniform vec4 uVoir;       // éclat du trait de secours, de la matière, du tissu (membrane), des grains nourriciers
uniform vec4 uDent;       // seuil de crête (B-spline), échelle du tissu, échelle des veines (en travers), étirement le long des veines
uniform vec4 uDent2;      // avance de la dentelle par phase (unités), longueur de la vague (unités), vitesse de la vague, mode (1 : matière seule)
out vec4 o;
${COMMON}
${ONDES_GLSL}
// lecture lisse d'une texture à la résolution de la maille (B-spline cubique en quatre lectures bilinéaires)
vec4 lisse(sampler2D tx, vec2 uv, vec2 n){
  vec2 st = uv*n - 0.5, i = floor(st), f = st - i;
  vec2 w0 = (1.0 - f)*(1.0 - f)*(1.0 - f)/6.0, w1 = (4.0 - 6.0*f*f + 3.0*f*f*f)/6.0;
  vec2 w2 = (1.0 + 3.0*f + 3.0*f*f - 3.0*f*f*f)/6.0, w3 = f*f*f/6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i - 0.5 + w1/g0)/n, h1 = (i + 1.5 + w3/g1)/n;
  return g0.y*(g0.x*texture(tx, h0) + g1.x*texture(tx, vec2(h1.x, h0.y))) + g1.y*(g0.x*texture(tx, vec2(h0.x, h1.y)) + g1.x*texture(tx, h1));
}
// ---- la dentelle : cellules de Voronoï, germes agités lentement ----
vec2 hash22(vec2 p){ vec3 q = fract(p.xyx*vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
// distance aux bords de la cellule où tombe x : au bord le plus proche (germes 1 et 2) et au suivant (germes 1 et 3), mesurées
// en travers (x.y) dans un repère étiré de et le long de x.x : les brins gardent la même épaisseur quelle que soit leur direction
vec2 voronoi(vec2 x, float t, float et){
  vec2 i = floor(x), f = x - i;
  vec2 r1 = vec2(8.0), r2 = vec2(8.0), r3 = vec2(8.0);
  float d1 = 64.0, d2 = 64.0, d3 = 64.0;
  for(int dy = -1; dy <= 1; dy++) for(int dx = -1; dx <= 1; dx++){
    vec2 g = vec2(float(dx), float(dy)), h = hash22(i + g);
    vec2 r = g + 0.5 + 0.38*vec2(sin(t*(0.7 + 0.6*h.y) + 6.2831853*h.x), cos(t*(0.6 + 0.5*h.x) + 6.2831853*h.y)) - f;
    float d = dot(r, r);
    if(d < d1){ d3 = d2; r3 = r2; d2 = d1; r2 = r1; d1 = d; r1 = r; }
    else if(d < d2){ d3 = d2; r3 = r2; d2 = d; r2 = r; }
    else if(d < d3){ d3 = d; r3 = r; }
  }
  vec2 a = r2 - r1, b = r3 - r1;
  float la = max(length(a), 1e-4), lb = max(length(b), 1e-4);
  // distance à la médiatrice dans le repère étiré, ramenée au repère du monde (en unités de la largeur des cellules)
  float e12 = (d2 - d1)/(2.0*la)/length(vec2(a.x/(la*et), a.y/la));
  float e13 = (d3 - d1)/(2.0*lb)/length(vec2(b.x/(lb*et), b.y/lb));
  return vec2(e12, e13);
}
// minimum adouci : les trous s'arrondissent aux jonctions des brins
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0 - h); }
// gauchit les coordonnées de la dentelle : les brins se courbent
vec2 gauchir(vec2 x, float k){ return x + k*(vec2(vnoise(x*0.47), vnoise(x*0.47 + 7.31)) - 0.5); }
// profil d'un brin : 1 sur le brin (demi-largeur w), 0 dans le trou ; aa : un pixel, dans les mêmes unités (bord lissé)
float brin(vec2 e, float w, float aa){ float d = smin(e.x, e.y, 0.9*w + 0.04); return 1.0 - smoothstep(max(w - aa, 0.25*w), w + aa, d); }
float gLigne, gChaud;
float hwTrait(float st){ return min(max(uTrait.x + uTrait.y*st, uTrait.z), 0.2*uCell) + uTrait.w; }
float profil(float d){ float u = max(0.0, 1.0 - d*d/1.69); return u*u; }
void trait(vec2 f, vec2 a, vec2 b, float code){
  float A = floor(code);
  if(A < 0.5) return;
  float st = (A - 1.0)/254.0;
  float hw = hwTrait(st);
  vec2 ba = b - a, pa = f - a;
  float hh = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
  float d = length(pa - ba*hh)*uCell/hw;
  if(d >= 1.3) return;
  float al = profil(d);
  gLigne = max(gLigne, al*(0.35 + 0.65*st));
  gChaud = max(gChaud, al*st);
}
const vec2 TK[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(0.70710678, 0.70710678), vec2(-0.70710678, 0.70710678));
void main(){
  vec2 scr = (vUv-0.5)*uRes;
  vec2 w = uView.xy + vec2(scr.x, -scr.y)/uView.z;
  vec2 uv = w/uSim;
  vec2 px = 1.0/uSim;
  bool seule = uDent2.w > 0.5;      // outil de banc : la matière seule, sur fond noir, sans halo ni grain

  // --- gélose (celle de la v1) ---
  float n1 = fbm(w*0.006 + vec2(uTime*0.01, 0.0));
  float n2 = fbm(w*0.021 - vec2(0.0, uTime*0.016));
  float caust = pow(abs(sin(n1*9.0 + uTime*0.12)*sin(n2*7.0 - uTime*0.09)), 3.0);
  vec3 col = vec3(0.012,0.021,0.030) + vec3(0.016,0.034,0.042)*n1 + vec3(0.010,0.026,0.030)*caust;
  col += vec3(0.02,0.012,0.03)*smoothstep(0.55,0.9,n2);
  col *= uTint;
#ifndef LITE
  vec2 dg = w*0.07 + vec2(uTime*0.06, uTime*0.025);
  vec2 dj = vec2(hash21(floor(dg)+2.0), hash21(floor(dg)+5.0))*0.6+0.2;
  float mote = step(0.93, hash21(floor(dg))) * smoothstep(0.16, 0.0, length(fract(dg)-dj));
  col += vec3(0.10,0.17,0.18)*mote*(0.5+0.5*sin(uTime*1.3+hash21(floor(dg)+1.0)*30.0));
#endif
  vec2 dc = w - uDisque.xy;
  float rd = length(dc)/max(uDisque.z, 1.0);
  col *= 1.0 - 0.62*smoothstep(0.30, 1.02, rd)*uDisque.w;
  if(seule) col = vec3(0.0);

  // --- le corps logique, lu à travers les ondes : p est le point de la maille que montre ce pixel ---
  vec2 p = logique(w);
  vec2 cuv = clamp(p/uSim, 0.0, 1.0);
  vec4 cp = lisse(uCorps, cuv, uMaille);           // biomasse, force au sommet, satisfaction, grain
  vec4 de = lisse(uDentelle, cuv, uMaille);        // présence, amplitude de crête, amplitude × niveau, présence du tissu
  float env = smoothstep(0.10, 0.40, de.r);        // l'enveloppe du corps : toute cellule vivante, quelle que soit sa biomasse
  float sc = uDent.x;
  float cr = smoothstep(0.80*sc, 1.7*sc, de.g);    // l'intérieur des veines : le bord est à la ligne de niveau sc (demi-largeur ∝ D^(1/4))
  float niv = clamp(de.b/max(de.g, 1e-3), 0.0, 1.0);
  // la paroi du tube : un brin le long du bord de la crête, d'épaisseur constante (dérivées prises hors de toute branche)
  float gpx = length(vec2(dFdx(de.g), dFdy(de.g)));
  float lw = max(0.8, 0.55*uView.z);               // demi-épaisseur de la paroi, en pixels (0,55 unité de monde, au moins 0,8 px)
  float dpx = (de.g - sc)/max(gpx, 1e-6) - lw;     // distance au milieu de la paroi, en pixels
  float paroi = gpx > 1e-6 ? 1.0 - smoothstep(lw - 0.6, lw + 0.8, abs(dpx)) : 0.0;
  // le bord du tissu : une membrane fine le long de la ligne de niveau 0,3 de la présence du tissu (un cordon de tissu devient un fil)
  float gpt = length(vec2(dFdx(de.a), dFdy(de.a)));
  float lt = max(0.6, 0.30*uView.z), dpt = (de.a - 0.30)/max(gpt, 1e-6) - lt;
  float bordT = gpt > 1e-6 ? 1.0 - smoothstep(lt - 0.5, lt + 0.8, abs(dpt)) : 0.0;
  float px1 = 1.0/uView.z;                         // un pixel, en unités de monde
  float T = 0.0, Tv = 0.0, chaud = 0.0;            // densité de matière (comme la piste de la v1), part des veines, cœur chaud
  float trou = 0.0;                                // la membrane entre les brins
  if(env + cr > 0.002){
    vec4 fl = texture(uFlux, cuv);
    vec2 vd = (fl.rg*255.0 - 128.0)/63.5*fl.b;      // flux net : direction × intensité
    float jeune = fl.a;
    float bm = clamp(cp.r, 0.0, 1.0);
    // le tissu : une dentelle ouverte, isotrope, aux trous polygonaux arrondis
    float LT = uDent.y;
    vec2 xt = gauchir(p/LT, 0.55);
    float wt = max(0.055*(0.75 + 0.5*vnoise(xt*0.29 + 3.7))*(0.8 + 0.4*bm), 1.1*px1/LT);   // au moins 1,1 px de demi-largeur
    float st = brin(voronoi(xt, uTime*0.35, 1.0), wt, px1/LT);
    // les veines : une dentelle serrée, étirée le long de la direction dominante, qui coule vers l'aval
    float sv = 0.0, vague = 0.0;
    if(cr > 0.002){
      vec4 ow = lisse(uOrient, cuv, uMaille);
      float so = ow.x + ow.y + ow.z + ow.w;
      ow = so > 1e-4 ? ow/so : vec4(0.25);
      float ph0 = fract(uFlot.x), ph1 = fract(uFlot.x + 0.5), lp = abs(1.0 - 2.0*ph0);
      float LC = uDent.z, ET = uDent.w, aa = px1/LC, wv = max(0.085 + 0.045*niv, 1.4*aa);   // au moins 1,4 px de demi-largeur
      for(int k = 0; k < 4; k++){
        float wk = ow[k];
        if(wk < 0.05) continue;
        vec2 t = TK[k], n = vec2(-t.y, t.x);
        float sk = dot(vd, t);                                        // vitesse le long de cette direction (−1..1)
        vec2 xk = vec2(dot(p, t)/(LC*ET), dot(p, n)/LC);
        xk = gauchir(xk, 0.30);
        float av = uDent2.x/(LC*ET)*sk;
        float s0 = brin(voronoi(xk - vec2(av*ph0, 0.0), uTime*0.45, ET), wv, aa);
        float s1 = brin(voronoi(xk - vec2(av*ph1, 0.0) + vec2(0.37, 0.61), uTime*0.45, ET), wv, aa);
        sv += wk*mix(s0, s1, lp);
        // la vague : une bande un peu plus vive qui court vers l'aval, dans le sens du flux net
        float al = dot(p, t)*(sk >= 0.0 ? 1.0 : -1.0);
        vague += wk*abs(sk)*(0.5 + 0.5*cos(6.2831853*(al/uDent2.y - uDent2.z*uFlot.z)));
      }
    }
    // le front : des brins fins et vifs sur les cellules jeunes
    float sf = 0.0;
    if(jeune > 0.02){ float LF = 0.5*uDent.y; sf = brin(voronoi(gauchir(p/LF + 3.1, 0.5), uTime*0.9, 1.0), max(0.07, 0.9*px1/LF), px1/LF); }
    float tissu = smoothstep(0.10, 0.40, de.a)*(1.0 - cr);   // le tissu : les cellules vivantes que ne traverse aucune veine
    T = tissu*((0.10 + 0.08*bm) + (0.60 + 0.60*bm)*st) + bordT*(1.0 - cr)*(0.55 + 0.45*bm) + env*jeune*(0.25 + 1.6*sf);
    Tv = (cr*(0.22 + 2.4*sv)*(0.70 + 0.60*niv) + env*paroi*(1.3 + 1.2*niv))*(0.92 + 0.16*vague);
    T += Tv;
    chaud = cr*cr*niv*sv;
    trou = (0.10*tissu + 0.30*cr)*(1.0 - max(st*tissu, sv*cr));
  }

  // --- la membrane : le corps, ambré et translucide, teinte la gélose entre les brins ---
  col = mix(col, vec3(0.14,0.06,0.012)*(0.7 + 0.6*n2), trou*uVoir.z);

  // --- trait de secours (débogage, bouton « Veines ») ---
  if(uVoir.x > 0.0){
    vec2 g = p/uCell - 0.5, c0 = floor(g), f = g - c0;
    ivec2 ic = ivec2(c0), mx = ivec2(uMaille) - 1;
    if(ic.x >= -1 && ic.y >= -1 && ic.x <= mx.x && ic.y <= mx.y){
      ivec2 i00 = clamp(ic, ivec2(0), mx), i10 = clamp(ic + ivec2(1, 0), ivec2(0), mx), i01 = clamp(ic + ivec2(0, 1), ivec2(0), mx);
      vec4 e00 = texelFetch(uAretes, i00, 0), e10 = texelFetch(uAretes, i10, 0), e01 = texelFetch(uAretes, i01, 0);
      gLigne = 0.0; gChaud = 0.0;
      trait(f, vec2(0.0, 0.0), vec2(1.0, 0.0), e00.r);
      trait(f, vec2(0.0, 0.0), vec2(0.0, 1.0), e00.g);
      trait(f, vec2(0.0, 0.0), vec2(1.0, 1.0), e00.b);
      trait(f, vec2(1.0, 0.0), vec2(1.0, 1.0), e10.g);
      trait(f, vec2(1.0, 0.0), vec2(0.0, 1.0), e10.a);
      trait(f, vec2(0.0, 1.0), vec2(1.0, 1.0), e01.r);
      col += mix(vec3(0.20,0.40,0.60), vec3(0.6,0.9,1.0), gChaud)*gLigne*uVoir.x;
    }
  }

  // --- la matière : ombrage de la v1 (rampe de couleur, relief humide, reflet) sur la densité de la dentelle ---
  T *= uVoir.y; Tv *= uVoir.y;
  float d = 1.0 - exp(-T*0.9);
  float hx = dFdx(d)*uView.z*2.6, hy = dFdy(d)*uView.z*2.6;   // pente de la hauteur (par unité de monde, comme la v1 sur trois texels)
  vec3 nrm = normalize(vec3(-hx*2.2, hy*2.2, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.6, 0.66));
  float diff = clamp(dot(nrm, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, nrm), vec3(0.0,0.0,1.0)), 0.0, 1.0), 26.0);
  float fed = smoothstep(0.12, 0.5, cp.b);
  vec3 body = vec3(0.0);
  float cover = 0.0;
  if(d > 0.0005){
    float kv = clamp(Tv/max(T, 1e-4), 0.0, 1.0);     // part des veines dans la matière : leur palette
    vec3 dp = mix(uDeep[1], uDeep[0], kv), mp = mix(uMid[1], uMid[0], kv), hp = mix(uHot[1], uHot[0], kv);
    vec3 c = mix(dp, mp, smoothstep(0.05,0.7,d));
    c = mix(c, hp, smoothstep(0.82,1.0,d)*0.55 + 0.35*chaud);
    float lum = dot(c, vec3(0.3,0.5,0.2));
    c = mix(mix(vec3(lum), c, 0.3)*vec3(0.20,0.17,0.23), c, fed);
    c *= 0.35 + 0.5*d + 0.30*uPouls.w*d;
    if(uCible.w != 0.0){
      float cd = distance(w, uCible.xy);
      float wave = pow(0.5+0.5*sin(cd*0.16 + uTime*9.0), 4.0);
      c *= 1.0 + smoothstep(uCible.z*5.0, uCible.z*2.5, cd)*abs(uCible.w)*0.6*(0.10 + 0.55*wave);
    }
    body = c*d;
    cover = d;
  }
#ifndef LITE
  if(!seule){
    // la matière et le bord de la boîte portent une ombre douce, vers le bas à droite (la piste des effets fait l'ombre des porteurs)
    float wsh = smoothstep(-3.0, 5.0, length(dc - vec2(6.0, 9.0)) - uDisque.z)*uDisque.w;
    col *= 1.0 - 0.18*wsh;
  }
#endif
  col = col*(1.0-cover*0.92) + body*(0.5 + 0.7*diff);
  col += vec3(1.0,0.97,0.9) * spec * cover * 0.35;

  // --- grain nourricier : des cristaux vert pâle, qui s'éteignent à mesure qu'on les mange. Le corps est translucide : sous la
  // matière, le grain teinte encore la matière et ses cristaux scintillent au travers ---
  if(cp.a > 0.004 && !seule){
    float cr2 = vnoise(w*0.33 + 11.0);
    float gl = pow(vnoise(w*0.8 + uTime*0.4), 6.0);
    float m = smoothstep(0.0, 0.5, cp.a)*(0.35 + 0.65*cp.a)*uVoir.w;
    col = mix(col, col*vec3(0.60, 0.95, 0.68), m*cover*0.6);
    col += (vec3(0.045,0.105,0.040)*(0.45 + 0.55*cr2) + vec3(0.25,0.45,0.22)*gl*0.35)*m*(1.0 + 1.5*cover);
  }

  // --- la cible : un anneau froid qui respire, d'au moins 1,6 pixel d'épaisseur, par-dessus la matière ---
  if(uCible.w > 0.0 && !seule){
    float cd = distance(w, uCible.xy), r0 = uCible.z*(1.0 + 0.07*sin(uTime*3.2));
    float an = exp(-pow((cd - r0)*uView.z/max(1.6, 0.06*uCible.z*uView.z), 2.0));
    col = mix(col, vec3(0.62, 0.95, 1.0), clamp(an*uCible.w, 0.0, 1.0)*0.9);
    col += vec3(0.10, 0.26, 0.32)*smoothstep(r0, 0.0, cd)*uCible.w*(0.6 + 0.4*sin(uTime*3.2));
  }

  // --- les porteurs de lumière qui filent dans les veines (piste des effets), braises de ce qui meurt ---
  vec4 fx = texture(uFx, uv)*uVoir.y;
  col += vec3(1.0,0.76,0.36) * min(fx.r, 1.6) * 0.55;
  col += vec3(0.42,0.34,0.52) * fx.g * 0.22;

  // --- le verre de la boîte ronde : rien de la matière n'y paraît ---
  if(uDisque.w > 0.5){
    float ed = length(dc) - uDisque.z;       // > 0 : dans le verre
    float wallM = smoothstep(-1.0/uView.z, 1.0/uView.z, ed);
    if(wallM > 0.0){
      vec3 rock = vec3(0.004,0.006,0.009) + vec3(0.010,0.016,0.022)*fbm(w*0.004+3.0);
      float rim = smoothstep(0.0, 2.5, ed)*smoothstep(11.0, 2.5, ed);
      rock += vec3(0.20,0.34,0.42)*rim*(0.55+0.45*sin(atan(dc.y, dc.x)*3.0+uTime*0.2));
      rock += vec3(0.05,0.08,0.10)*smoothstep(70.0, 0.0, ed)*0.6;
      if(seule) rock = vec3(0.0);
      col = mix(col, rock, wallM);
    }
  } else if(uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) col = vec3(0.004,0.006,0.009);
  col += uFlash*vec3(0.5,0.42,0.2)*cover;
  o = vec4(max(col, 0.0), 1.0);
}`;

// accéléré de fin de boîte : la carte de densité, basse résolution, rendue comme des nappes lumineuses
const LAPSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uA, uB, uWall;
uniform vec2 uSim, uRes;
uniform vec4 uView;
uniform float uMix, uTime;
uniform vec3 uMid[4], uHot[4];
uniform vec3 uTint;
out vec4 o;
${COMMON}
vec4 dens(vec2 uv){
  vec2 e = vec2(1.0/215.0, 1.0/90.0)*0.6;
  vec4 a = texture(uA, uv)*2.0 + texture(uA, uv+vec2(e.x,0.0)) + texture(uA, uv-vec2(e.x,0.0)) + texture(uA, uv+vec2(0.0,e.y)) + texture(uA, uv-vec2(0.0,e.y));
  vec4 b = texture(uB, uv)*2.0 + texture(uB, uv+vec2(e.x,0.0)) + texture(uB, uv-vec2(e.x,0.0)) + texture(uB, uv+vec2(0.0,e.y)) + texture(uB, uv-vec2(0.0,e.y));
  return mix(a, b, uMix)/6.0*85.0;   // unités de matière par cellule
}
void main(){
  vec2 scr = (vUv-0.5)*uRes;
  vec2 w = uView.xy + vec2(scr.x, -scr.y)/uView.z;
  vec2 uv = w/uSim;
  float n1 = fbm(w*0.006 + vec2(uTime*0.01, 0.0));
  vec3 col = (vec3(0.012,0.021,0.030) + vec3(0.016,0.034,0.042)*n1) * uTint;
  vec4 d = dens(uv);
  for(int s=0;s<4;s++){
    float v = 1.0 - exp(-d[s]*0.045);
    col += mix(uMid[s], uHot[s], v*v*0.35) * v * 0.55;
  }
  vec4 wl = texture(uWall, uv);
  float wallM = smoothstep(0.42, 0.58, wl.r);
  col = mix(col, vec3(0.006,0.009,0.013), wallM);
  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) col = vec3(0.004,0.006,0.009);
  o = vec4(max(col,0.0), 1.0);
}`;

// obscurité : on ne voit que ce que sa matière éclaire ; l'exploré reste en pénombre, la nourriture se devine à l'odeur
const DARK_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uV, uScent;
uniform vec2 uSim, uRes;
uniform vec4 uView;
uniform float uTime;
out vec4 o;
void main(){
  vec2 scr = (vUv-0.5)*uRes;
  vec2 w = uView.xy + vec2(scr.x, -scr.y)/uView.z;
  vec2 uv = clamp(w/uSim, 0.0, 1.0);
  vec4 v = texture(uV, uv);
  float vis = smoothstep(0.06, 0.5, v.r);
  float seen = smoothstep(0.1, 0.6, v.g)*0.16;
  float smell = min(texture(uScent, uv).r, 1.0)*0.10*(0.7+0.3*sin(uTime*1.7 + w.x*0.02));
  float k = max(vis, max(seen, smell));
  o = vec4(vec3(0.007 + 0.993*k), 1.0);
}`;

const SPRITE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aA; // x, y, taille, type
layout(location=1) in vec4 aB; // r, g, b, progression
layout(location=2) in vec4 aC; // paramètres
uniform vec2 uRes; uniform vec4 uView;
out vec2 vP; out vec4 vA; out vec4 vB; out vec4 vC;
void main(){
  vec2 q = vec2(float(gl_VertexID&1), float((gl_VertexID>>1)&1))*2.0-1.0;
  vP = q; vA = aA; vB = aB; vC = aC;
  vec2 w = aA.xy + q*aA.z;
  vec2 scr = (w - uView.xy)*uView.z;
  gl_Position = vec4(scr.x/(uRes.x*0.5), -scr.y/(uRes.y*0.5), 0.0, 1.0);
}`;
const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 vP; in vec4 vA; in vec4 vB; in vec4 vC;
uniform float uTime;
out vec4 o;
${COMMON}
float ring(float r, float r0, float w){ return smoothstep(w, 0.0, abs(r-r0)); }
void main(){
  float r = length(vP);
  float ang = atan(vP.y, vP.x);
  int kind = int(vA.w+0.5);
  vec3 c = vB.rgb; float prog = vB.a;
  vec3 col = vec3(0.0);
  if(kind==0 || kind==1){
    // nœud nourricier (0) ou cœur (1). vC : x = phase, y = relié (0/1), z = possédé (0/1), w = valeur
    float owned = vC.z;
    float beat = kind==1 ? 0.5+0.5*pow(0.5+0.5*sin(uTime*2.4+vC.x), 3.0) : 0.5+0.5*sin(uTime*1.3+vC.x);
    float core = exp(-r*r*(kind==1?9.0:14.0));
    float petals = 0.5+0.5*sin(ang*(kind==1?5.0:7.0) + uTime*0.5 + vC.x);
    float halo = exp(-r*3.4)*(0.45+0.55*petals);
    float k = mix(1.0, 0.28, owned);
    col += c*(core*(0.42+0.38*beat) + halo*0.24)*k;
    col += vec3(1.0)*exp(-r*r*90.0)*mix(0.3, 0.12, owned);
    // anneau : fin, toujours lisible ; l'arc de capture s'y dessine
    float a01 = fract(ang/6.2831853 + 0.25);
    float arc = step(a01, prog);
    col += mix(c, vec3(1.0), 0.25) * ring(r, 0.62, 0.03) * (0.22 + 1.7*arc);
    if(kind==1){
      col += c*ring(r, 0.80+0.04*sin(uTime*2.4+vC.x), 0.022)*0.7;
      col += c*ring(r, 0.93, 0.012)*0.35*(0.5+0.5*sin(ang*24.0 - uTime*1.5));
    }
    // nœud isolé : clignote
    if(vC.y < 0.5) col *= 0.3 + 0.9*step(0.5, fract(uTime*2.2));
  } else if(kind==2){
    // curseur : vC.x = mode (1 attire, -1 repousse, 0 repos), vC.y = intensité
    float m = vC.x;
    float spin = uTime*(m>=0.0?1.0:-1.0)*0.9;
    float dash = smoothstep(0.35,0.65, 0.5+0.5*sin(ang*12.0 + spin*4.0));
    float rr = ring(r, 0.96, 0.02);
    col += c*rr*(0.35+0.65*dash)*(0.5+vC.y);
    float wave = fract(r*3.0 + (m>0.0?1.0:-1.0)*uTime*1.2);
    col += c*abs(m)*vC.y*0.10*smoothstep(0.92,1.0,wave)*smoothstep(1.0,0.2,r);
  } else if(kind==3){
    // onde de choc : prog = âge 0..1
    float rr = ring(r, prog, 0.05+0.05*prog);
    col += c*rr*(1.0-prog)*2.0;
    col += c*exp(-r*r*8.0)*(1.0-prog)*(1.0-prog)*1.5;
  } else if(kind==4){
    // lampe
    float core = exp(-r*r*20.0);
    col += c*(core*3.0 + exp(-r*4.0)*0.6);
    float rays = pow(0.5+0.5*sin(ang*8.0+uTime), 6.0);
    col += c*rays*exp(-r*5.0)*0.4;
  } else if(kind==5){
    // nuage toxique
    float n = fbm(vP*3.0 + vec2(uTime*0.4, vC.x));
    col += c*smoothstep(1.0,0.2,r)*n*n*prog*0.38;
    col += c*ring(r, 0.9, 0.03)*prog*0.25;
  } else if(kind==6){
    // amibe : membrane ondulante, noyau, vacuoles ; prog = indigestion (elle rougit avant d'éclater)
    float wob = 0.78 + 0.10*sin(ang*3.0 + uTime*1.3 + vC.x) + 0.06*sin(ang*7.0 - uTime*2.1 + vC.x*2.0);
    float body = smoothstep(wob, wob-0.25, r);
    float mem = smoothstep(0.06, 0.0, abs(r-wob));
    vec3 tint = mix(c, vec3(1.0,0.25,0.2), prog);
    col += tint*(body*0.16 + mem*0.9);
    vec2 nuc = vP - 0.22*vec2(cos(uTime*0.4+vC.x), sin(uTime*0.5+vC.x));
    col += tint*exp(-dot(nuc,nuc)*28.0)*0.9;
    for(int i=0;i<4;i++){ float fi=float(i); vec2 q = vP - 0.45*vec2(cos(fi*1.9+uTime*0.3+vC.x), sin(fi*2.3+uTime*0.37)); col += tint*ring(length(q), 0.08, 0.02)*0.5*body; }
    col *= 1.0 + prog*0.8*sin(uTime*14.0);
  } else if(kind==7){
    // épine : couronne de pointes ; prog = croissance (0..1)
    float sp = pow(abs(sin(ang*6.0)), 5.0);
    float len = 0.62 + 0.30*sp*prog;
    col += c*smoothstep(0.05, 0.0, abs(r-len)*(1.0+3.0*sp))*0.9*(0.4+0.6*prog);
    col += c*ring(r, 0.98, 0.012)*0.12*prog;   // portée
  } else if(kind==8){
    // sporange : chapelet de sphères qui tournent ; vC.y = charge (0..1)
    float a2 = ang + uTime*0.6;
    float bead = pow(0.5+0.5*cos(a2*5.0), 10.0);
    col += c*ring(r, 0.74, 0.06)*bead*(0.5+1.2*vC.y)*(0.4+0.6*prog);
    col += c*ring(r, 0.74, 0.012)*0.4*prog;
  } else if(kind==9){
    // ganglion : arcs concentriques qui tournent en sens contraires ; vC.y = mémoire présente
    float a1 = step(0.0, sin(ang*2.0 + uTime*1.1)), a2 = step(0.0, sin(ang*3.0 - uTime*0.8));
    col += c*ring(r, 0.72, 0.022)*a1*(0.5+0.5*prog);
    col += c*ring(r, 0.88, 0.018)*a2*(0.35+0.65*vC.y)*(0.5+0.5*prog);
  } else if(kind==11){
    // œil : une amande, une pupille qui respire ; prog = croissance
    float lid = abs(vP.y) + 0.55*vP.x*vP.x;
    col += c*smoothstep(0.06, 0.0, abs(lid-0.42))*0.9*(0.4+0.6*prog);
    col += c*exp(-dot(vP,vP)*(26.0+10.0*sin(uTime*1.6+vC.x)))*1.2*prog;
    col += c*ring(r, 0.2+0.02*sin(uTime*1.6+vC.x), 0.02)*0.7*prog;
  } else if(kind==12){
    // hôte : une fourmi vue de dessus. vC.x = cap, vC.y = phase des pattes, vC.z = contamination 0..1,
    // vC.w = type (0 ouvrière, 1 soldat, 2 reine) ; prog = vie 0..1
    float ca = cos(vC.x), sa = sin(vC.x);
    vec2 p = vec2(ca*vP.x + sa*vP.y, -sa*vP.x + ca*vP.y);   // repère du corps : +x vers la tête
    vec2 q = vec2(p.x, abs(p.y));
    float inf = vC.z, sold = step(0.5, vC.w)*step(vC.w, 1.5), queen = step(1.5, vC.w);
    float breath = 1.0 + 0.04*sin(uTime*(queen>0.5?1.4:3.0) + vC.y);
    // abdomen (gastre annelé), pétiole, thorax, tête
    vec2 abC = vec2(mix(-0.45, -0.20, queen), 0.0), abR = mix(vec2(0.29, 0.185), vec2(0.66, 0.40), queen)*breath;
    float ax = (p.x - abC.x)/abR.x;
    float scal = 1.0 + mix(0.035, 0.05, queen)*cos(ax*mix(9.0, 13.0, queen) + 1.2);
    float dAb = (length((p-abC)/(abR*vec2(1.0, scal))) - 1.0)*abR.y;
    float dPe = length(p - vec2(mix(-0.135, 0.485, queen), 0.0)) - mix(0.05, 0.04, queen);
    vec2 thC = vec2(mix(0.07, 0.60, queen), 0.0), thR = mix(vec2(0.205, 0.118), vec2(0.12, 0.09), queen);
    float dTh = (length((p-thC)/thR) - 1.0)*thR.y;
    vec2 hdC = vec2(mix(mix(0.43, 0.46, sold), 0.80, queen), 0.0), hdR = mix(mix(vec2(0.15, 0.14), vec2(0.215, 0.21), sold), vec2(0.09, 0.085), queen);
    float dHd = (length((p-hdC)/hdR) - 1.0)*hdR.y;
    float d = min(min(dAb, dPe), min(dTh, dHd));
    float fill = smoothstep(0.012, -0.02, d), rim = smoothstep(0.03, 0.0, abs(d));
    float depth = clamp(-d*7.0, 0.0, 1.0);                       // 0 au bord, 1 au cœur de la chitine
    // anneaux du gastre, reflet le long du dos
    float segs = fill*step(dAb, 0.0)*pow(0.5+0.5*cos(ax*mix(9.0, 13.0, queen) + 1.2 + 3.1416), 8.0);
    float gloss = fill*exp(-p.y*p.y*mix(520.0, 90.0, queen))*smoothstep(-0.02, -0.08, d);
    // pattes : trois paires, démarche en trépied, fémur plus épais que le tibia
    float legs = 0.0;
    if(queen < 0.5){
      for(int i=0;i<3;i++){
        float fi = float(i);
        float side = sign(p.y) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
        float sw = 0.085*sin(vC.y + side*1.5708);
        vec2 hip = vec2(0.18 - fi*0.11, 0.075);
        vec2 knee = vec2(0.31 - fi*0.27 + sw*0.3, 0.32 + 0.03*fi);
        vec2 foot = vec2(0.52 - fi*0.52 + sw, 0.60 + 0.05*(1.0-abs(fi-1.0)));
        legs = max(legs, smoothstep(0.030, 0.008, sdSeg(q, hip, knee)));
        legs = max(legs, smoothstep(0.019, 0.004, sdSeg(q, knee, foot))*0.85);
      }
    } else {
      for(int i=0;i<3;i++){ float fi=float(i); vec2 hip = vec2(0.64 - fi*0.05, 0.06), foot = vec2(0.76 - fi*0.17, 0.25 + 0.02*sin(uTime*2.0+fi)); legs = max(legs, smoothstep(0.018, 0.004, sdSeg(q, hip, foot))); }
    }
    // antennes coudées, mandibules du soldat
    float wig = 0.045*sin(uTime*5.0 + vC.y*0.7);
    vec2 a0 = hdC + vec2(hdR.x*0.72, hdR.y*0.5), a1 = a0 + vec2(0.12, 0.14)*mix(1.0, 0.5, queen), a2 = a1 + vec2(0.18, -0.02 + wig)*mix(1.0, 0.5, queen);
    float ant = max(smoothstep(0.020, 0.005, sdSeg(q, a0, a1)), smoothstep(0.013, 0.003, sdSeg(q, a1, a2)));
    float mop = 0.03*sin(uTime*7.0+vC.y);
    float mand = sold*smoothstep(0.034, 0.008, sdSeg(q, hdC + vec2(hdR.x*0.85, 0.105), hdC + vec2(hdR.x*0.85 + 0.18, 0.03 + mop)));
    float eyes = fill*exp(-dot(q-hdC-vec2(hdR.x*0.25, hdR.y*0.62), q-hdC-vec2(hdR.x*0.25, hdR.y*0.62))*900.0);
    col += c*(fill*(0.10 + 0.22*depth) + rim*0.80 + segs*0.30 + legs*0.55 + ant*0.5 + mand*1.1);
    col += (c*0.6+vec3(0.4))*(gloss*0.16 + eyes*0.9);
    // la reine : des œufs qui glissent sous la peau du gastre
    if(queen > 0.5){
      vec2 eg = vec2(ax*5.0 + uTime*0.12, p.y/abR.y*3.0); vec2 ei = floor(eg), ef = fract(eg)-0.5;
      float egg = step(0.45, hash21(ei+4.0))*smoothstep(0.34, 0.16, length(ef*vec2(0.8,1.0)))*step(dAb, -0.04);
      col += (c*0.7+vec3(0.3))*egg*0.22*(0.7+0.3*sin(uTime*1.4+hash21(ei)*20.0));
    }
    // la contamination : des veines qui battent sous la chitine, puis la tige et sa capsule
    if(inf > 0.01){
      float veins = smoothstep(0.50, 0.60, fbm(p*9.0 + vec2(0.0, uTime*0.3)));
      col += c*fill*veins*inf*(0.55 + 0.45*sin(uTime*4.0 + vC.y));
      vec2 s0 = hdC - vec2(hdR.x*0.5, 0.0), s1 = s0 + vec2(-0.16, -0.31 - 0.04*sin(uTime*1.7+vC.y))*inf*mix(1.0, 1.6, queen);
      float stalk = smoothstep(0.022, 0.004, sdSeg(p, s0, s1));
      float bulb = exp(-dot(p-s1, p-s1)*240.0);
      col += c*stalk*0.8*inf + (c*1.5 + vec3(0.7))*bulb*inf*(0.7 + 0.3*sin(uTime*3.0+vC.y));
      col += c*exp(-r*r*5.0)*0.08*inf;
    }
    // blessé : la silhouette vire au rouge
    col = mix(col, vec3(1.0, 0.16, 0.12)*dot(col, vec3(0.5)), clamp((1.0-prog)*0.85, 0.0, 0.85));
  } else if(kind==13){
    // une personne vue de haut : épaules, tête, bras et pieds qui se balancent. vC.x = cap, vC.y = phase de marche,
    // vC.z = contamination 0..1, vC.w = type (0 passant, 1 agent en combinaison, 2 blouse) ; prog = vie 0..1
    float ca = cos(vC.x), sa = sin(vC.x);
    vec2 p = vec2(ca*vP.x + sa*vP.y, -sa*vP.x + ca*vP.y);   // repère du corps : +x vers l'avant
    float inf = vC.z, agent = step(0.5, vC.w)*step(vC.w, 1.5);
    float sw = sin(vC.y)*0.09;
    float dF1 = length((p - vec2(0.16 + sw*2.6, 0.20))/vec2(1.5, 1.0)) - 0.085;
    float dF2 = length((p - vec2(0.16 - sw*2.6, -0.20))/vec2(1.5, 1.0)) - 0.085;
    float feet = smoothstep(0.02, -0.01, min(dF1, dF2));
    float dSh = (length((p - vec2(sw*0.3, 0.0))/vec2(0.27, 0.60)) - 1.0)*0.27;
    float dA1 = sdSeg(p, vec2(0.0, 0.50), vec2(0.26 + sw*2.2, 0.50)) - 0.085;
    float dA2 = sdSeg(p, vec2(0.0, -0.50), vec2(0.26 - sw*2.2, -0.50)) - 0.085;
    float dBody = min(dSh, min(dA1, dA2));
    float dHd = length(p - vec2(0.05, 0.0)) - 0.225;
    float fill = smoothstep(0.012, -0.02, dBody), rim = smoothstep(0.03, 0.0, abs(dBody));
    float head = smoothstep(0.012, -0.02, dHd), hrim = smoothstep(0.03, 0.0, abs(dHd));
    float fold = fill*pow(0.5+0.5*sin(p.y*26.0 + fbm(p*5.0)*4.0), 6.0);
    col += c*feet*0.22*(1.0-fill);
    col += c*(fill*(0.13 + 0.10*clamp(-dBody*6.0, 0.0, 1.0)) + rim*0.72 + fold*0.10)*(1.0-head);
    col += c*(head*0.26 + hrim*0.85) + (c*0.5+vec3(0.5))*head*exp(-dot(p-vec2(0.0,-0.06), p-vec2(0.0,-0.06))*90.0)*0.2;
    if(agent > 0.5){
      // visière, bonbonne dans le dos, lance tenue devant
      col += vec3(0.5,0.95,0.9)*smoothstep(0.025, 0.0, abs(length(p - vec2(0.13, 0.0)) - 0.11))*head*1.3;
      float tank = smoothstep(0.02, -0.02, length((p - vec2(-0.27, 0.0))/vec2(0.55, 1.0)) - 0.21);
      col += c*tank*0.30 + c*smoothstep(0.03, 0.0, abs(length((p - vec2(-0.27, 0.0))/vec2(0.55, 1.0)) - 0.21))*0.5;
      col += vec3(0.5,0.95,0.9)*smoothstep(0.03, 0.006, sdSeg(p, vec2(0.26 + sw*2.2, 0.50), vec2(0.66, 0.40)))*0.9;
    }
    if(inf > 0.01){
      float veins = smoothstep(0.50, 0.60, fbm(p*8.0 + vec2(0.0, uTime*0.3)));
      col += c*(fill + head)*veins*inf*(0.5 + 0.4*sin(uTime*4.0 + vC.y));
      vec2 s0 = vec2(-0.02, 0.0), s1 = s0 + vec2(-0.14, -0.36 - 0.04*sin(uTime*1.7 + vC.y))*inf;
      float stalk = smoothstep(0.03, 0.006, sdSeg(p, s0, s1));
      float bulb = exp(-dot(p-s1, p-s1)*160.0);
      col += c*stalk*0.8*inf + (c*1.5 + vec3(0.7))*bulb*inf*(0.7 + 0.3*sin(uTime*3.0 + vC.y));
    }
    col = mix(col, vec3(1.0, 0.16, 0.12)*dot(col, vec3(0.5)), clamp((1.0-prog)*0.85, 0.0, 0.85));
  } else if(kind==10){
    // spore en vol
    col += c*exp(-r*r*6.0)*1.6 + vec3(1.0)*exp(-r*r*40.0)*0.8;
  }
  col *= smoothstep(1.0, 0.9, r);
  o = vec4(col, 1.0);
}`;

const DOWN_FS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uT; uniform vec2 uTexel; uniform float uThresh;
out vec4 o;
void main(){
  vec3 c = texture(uT, vUv).rgb*4.0;
  c += texture(uT, vUv+uTexel*vec2(-1,-1)).rgb + texture(uT, vUv+uTexel*vec2(1,-1)).rgb
     + texture(uT, vUv+uTexel*vec2(-1,1)).rgb + texture(uT, vUv+uTexel*vec2(1,1)).rgb;
  c /= 8.0;
  if(uThresh > 0.0){
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(uThresh*0.5, uThresh*1.6, l);
    c = min(c, vec3(12.0));
  }
  o = vec4(c, 1.0);
}`;
const UP_FS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uT; uniform vec2 uTexel;
out vec4 o;
void main(){
  vec3 c = texture(uT, vUv+uTexel*vec2(-1,0)).rgb + texture(uT, vUv+uTexel*vec2(1,0)).rgb
         + texture(uT, vUv+uTexel*vec2(0,-1)).rgb + texture(uT, vUv+uTexel*vec2(0,1)).rgb;
  c = c*2.0 + texture(uT, vUv+uTexel*vec2(-1,-1)).rgb + texture(uT, vUv+uTexel*vec2(1,-1)).rgb
     + texture(uT, vUv+uTexel*vec2(-1,1)).rgb + texture(uT, vUv+uTexel*vec2(1,1)).rgb;
  o = vec4(c/12.0, 1.0);
}`;
const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uScene, uBloom; uniform vec2 uRes; uniform float uTime, uBloomK, uFade, uAberr;
uniform vec4 uMasque;   // peau v2 : le halo s'arrête au verre de la boîte ronde (centre et rayon en pixels de la toile ; w = 1) ; v1 : 0
out vec4 o;
${COMMON}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){
  vec2 c = vUv-0.5;
#ifdef LITE
  vec3 s = texture(uScene, vUv).rgb, b = texture(uBloom, vUv).rgb;
#else
  vec2 off = c*dot(c,c)*uAberr;
  vec3 s = vec3(texture(uScene, vUv+off).r, texture(uScene, vUv).g, texture(uScene, vUv-off).b);
  vec3 b = vec3(texture(uBloom, vUv+off*2.0).r, texture(uBloom, vUv).g, texture(uBloom, vUv-off*2.0).b);
#endif
  if(uMasque.w > 0.5) b *= 1.0 - smoothstep(-1.0, 2.0, length(gl_FragCoord.xy - uMasque.xy) - uMasque.z);
  vec3 col = s + b*uBloomK;
  col *= 1.0 - 0.35*smoothstep(0.35, 0.95, length(c*vec2(1.0, 1.25)));
  col = aces(col*1.15);
  col = pow(col, vec3(1.0/2.2));
#ifndef LITE
  float g = hash21(gl_FragCoord.xy + fract(uTime)*731.0) - 0.5;
  col += g*0.018;
#endif
  col *= uFade;
  o = vec4(col, 1.0);
}`;

const MAX_SPRITES = 256;
const LITE = src => src.replace('#version 300 es\n', '#version 300 es\n#define LITE 1\n');

export class Renderer {
  // options.peau : la page ne dessine que la peau de la v2 (drawPeau) ; la composition de la v1 n'est alors pas compilée
  constructor(gl, canvas, options = {}) {
    this.gl = gl; this.canvas = canvas;
    this.pCompose = this.pComposeFull = options.peau ? null : program(gl, FULL_VS, COMPOSE_FS, 'compose');
    this.pSprite = program(gl, SPRITE_VS, SPRITE_FS, 'sprite');
    this.pDown = program(gl, FULL_VS, DOWN_FS, 'down');
    this.pUp = program(gl, FULL_VS, UP_FS, 'up');
    this.pFinal = this.pFinalFull = program(gl, FULL_VS, FINAL_FS, 'final');
    this.lite = false; this.bloomMips = 6;   // profil de qualité : shaders allégés, nombre de niveaux du halo (0 : pas de halo)
    this.pLapse = program(gl, FULL_VS, LAPSE_FS, 'lapse');
    this.pDark = program(gl, FULL_VS, DARK_FS, 'dark');
    this.dark = false;
    this.lapseTex = [0, 1].map(() => tex(gl, 215, 90, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR));
    this.lapseIdx = [-1, -1];
    this.vao = gl.createVertexArray();
    this.spriteVao = gl.createVertexArray();
    this.spriteBuf = gl.createBuffer();
    this.spriteData = new Float32Array(MAX_SPRITES * 12);
    this.spriteN = 0;
    this.hosts = new Float32Array(48); this.hostN = 0; this.manInf = [0, 0];
    gl.bindVertexArray(this.spriteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.spriteData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    this.w = 0; this.h = 0;
    this.view = [SIM_W / 2, SIM_H / 2, 1, 0];
    this.fade = 1; this.flash = 0; this.bloomK = 0.55; this.aberr = 0.012; this.flowVis = 1;
    this.pulse = new Float32Array([1, 1, 1, 1]);
    this.call = new Float32Array(4);
    this.tint = new Float32Array([1, 1, 1]);
    this.fedFloor = new Float32Array(4);
    this.eyes = new Float32Array(18); this.eyeN = 0;
    this.front = [0, 0];
    this.floor = 0;
    this.man = new Float32Array(8); this.manWalk = [0, 0];
    this.deep = new Float32Array(12); this.mid = new Float32Array(12); this.hot = new Float32Array(12);
    this.masque = new Float32Array(4);     // peau v2 : disque hors duquel le halo s'éteint (rempli par drawPeau ; nul pour la v1)
  }

  // shaders allégés (profil Fluide) : compilés à la première demande seulement
  setLite(on) {
    on = !!on; if (on === this.lite) return; this.lite = on;
    if (on && !this.pFinalLite) {
      if (this.pComposeFull) this.pComposeLite = program(this.gl, FULL_VS, LITE(COMPOSE_FS), 'compose-lite');
      this.pFinalLite = program(this.gl, FULL_VS, LITE(FINAL_FS), 'final-lite');
    }
    this.pCompose = on ? this.pComposeLite : this.pComposeFull;
    this.pFinal = on ? this.pFinalLite : this.pFinalFull;
  }

  resize() {
    const gl = this.gl, c = this.canvas;
    const w = c.width, h = c.height;
    if ((w === this.w && h === this.h) || !w || !h) return;
    // la vue suit la toile tout de suite : sans cela, entre ce changement de résolution (le régulateur en fait souvent
    // sur téléphone) et la prochaine image, le doigt immobile désignait un autre point du monde et peignait un courant parasite
    if (this.w && this.view[2]) this.view[2] *= Math.min(w / SIM_W, h / SIM_H) / Math.min(this.w / SIM_W, this.h / SIM_H);
    this.w = w; this.h = h;
    const mk = (tw, th) => {
      const t = tex(gl, tw, th, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
      return { w: tw, h: th, t, f: fbo(gl, [t]) };
    };
    if (this.scene) { gl.deleteTexture(this.scene.t); gl.deleteFramebuffer(this.scene.f); this.mips.forEach(m => { gl.deleteTexture(m.t); gl.deleteFramebuffer(m.f); }); }
    this.scene = mk(w, h);
    this.mips = [];
    let mw = w, mh = h;
    for (let i = 0; i < 6; i++) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); this.mips.push(mk(mw, mh)); }
  }

  baseScale() { return Math.min(this.w / SIM_W, this.h / SIM_H); }
  // écran (px canvas, origine haut-gauche) -> monde (px sim, origine bas-gauche comme GL)
  screenToWorld(x, y) {
    const z = this.view[2];
    return [this.view[0] + (x - this.w / 2) / z, this.view[1] + (y - this.h / 2) / z];
  }
  worldToScreen(x, y) {
    const z = this.view[2];
    return [(x - this.view[0]) * z + this.w / 2, (y - this.view[1]) * z + this.h / 2];
  }

  clearSprites() { this.spriteN = 0; }
  sprite(x, y, size, kind, r, g, b, prog = 0, c0 = 0, c1 = 0, c2 = 0, c3 = 0) {
    if (this.spriteN >= MAX_SPRITES) return;
    const d = this.spriteData, i = this.spriteN++ * 12;
    d[i] = x; d[i + 1] = y; d[i + 2] = size; d[i + 3] = kind;
    d[i + 4] = r; d[i + 5] = g; d[i + 6] = b; d[i + 7] = prog;
    d[i + 8] = c0; d[i + 9] = c1; d[i + 10] = c2; d[i + 11] = c3;
  }

  // lapse : { frames: [Uint8Array], f: position flottante dans les images } pour l'accéléré, sinon rendu normal
  draw(sim, time, loss, lights, lightsB, lightN, lapse = null) {
    const gl = this.gl;
    this.resize();
    if (!this.scene) return;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    let pr;
    if (lapse) {
      const n = lapse.frames.length, i0 = Math.max(0, Math.min(n - 1, Math.floor(lapse.f))), i1 = Math.min(n - 1, i0 + 1);
      [i0, i1].forEach((idx, k) => {
        if (this.lapseIdx[k] !== idx || this.lapseSrc !== lapse.frames) {
          gl.bindTexture(gl.TEXTURE_2D, this.lapseTex[k]);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 215, 90, gl.RGBA, gl.UNSIGNED_BYTE, lapse.frames[idx]);
          this.lapseIdx[k] = idx;
        }
      });
      this.lapseSrc = lapse.frames;
      pr = this.pLapse;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f);
      gl.viewport(0, 0, this.w, this.h);
      bindTex(gl, 0, this.lapseTex[0], pr.u.uA);
      bindTex(gl, 1, this.lapseTex[1], pr.u.uB);
      bindTex(gl, 2, sim.wall, pr.u.uWall);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      gl.uniform2f(pr.u.uRes, this.w, this.h);
      gl.uniform4fv(pr.u.uView, this.view);
      gl.uniform1f(pr.u.uMix, Math.max(0, Math.min(1, lapse.f - i0)));
      gl.uniform1f(pr.u.uTime, time);
      gl.uniform3fv(pr.u.uMid, this.mid);
      gl.uniform3fv(pr.u.uHot, this.hot);
      gl.uniform3fv(pr.u.uTint, this.tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
    // composition
    pr = this.pCompose;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f);
    gl.viewport(0, 0, this.w, this.h);
    bindTex(gl, 0, sim.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 1, sim.trail.a.t[1], pr.u.uFx);
    bindTex(gl, 2, sim.nutr.a.t[0], pr.u.uNutr);
    bindTex(gl, 3, sim.wall, pr.u.uWall);
    bindTex(gl, 4, sim.scent.t[0], pr.u.uScent);
    bindTex(gl, 5, sim.flow.t[0], pr.u.uFlow);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform2f(pr.u.uTexel, 1 / sim.TW, 1 / sim.TH);
    gl.uniform2f(pr.u.uRes, this.w, this.h);
    gl.uniform4fv(pr.u.uView, this.view);
    gl.uniform1f(pr.u.uTime, time);
    gl.uniform1f(pr.u.uFlowVis, this.flowVis);
    gl.uniform3fv(pr.u.uDeep, this.deep);
    gl.uniform3fv(pr.u.uMid, this.mid);
    gl.uniform3fv(pr.u.uHot, this.hot);
    gl.uniform4fv(pr.u.uLoss, loss);
    gl.uniform4fv(pr.u.uLight, lights);
    gl.uniform4fv(pr.u.uLightB, lightsB);
    gl.uniform1i(pr.u.uLightN, lightN);
    gl.uniform4fv(pr.u.uPulse, this.pulse);
    gl.uniform1f(pr.u.uFlash, this.flash);
    gl.uniform4fv(pr.u.uCall, this.call);
    gl.uniform3fv(pr.u.uTint, this.tint);
    gl.uniform4fv(pr.u.uFedFloor, this.fedFloor);
    gl.uniform2f(pr.u.uFront, this.front[0], this.front[1]);
    gl.uniform1f(pr.u.uFloor, this.floor);
    gl.uniform4fv(pr.u.uMan, this.man);
    gl.uniform3fv(pr.u.uHosts, this.hosts); gl.uniform1i(pr.u.uHostN, this.hostN);
    gl.uniform2f(pr.u.uManWalk, this.manWalk[0], this.manWalk[1]); gl.uniform2f(pr.u.uManInf, this.manInf[0], this.manInf[1]);
    bindTex(gl, 6, sim.zone, pr.u.uZone);
    gl.uniform3fv(pr.u.uEye, this.eyes);
    gl.uniform1i(pr.u.uEyeN, this.eyeN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    }
    this._suite(sim, time, lapse);
  }

  // v2 : la peau. sim : SimPeau ; E : { pouls, flot, ondes, dent, dent2 (Peau.P), trait, disque [x, y, rayon, 1], cible [x, y, rayon, force],
  // voir [trait, matière, tissu, grains] }
  drawPeau(sim, time, E) {
    const gl = this.gl;
    this.resize();
    if (!this.scene) return;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    const cle = this.lite ? 'pPeauLite' : 'pPeauFull';
    if (!this[cle]) this[cle] = program(gl, FULL_VS, this.lite ? LITE(COMPOSE_PEAU_FS) : COMPOSE_PEAU_FS, 'compose-peau');
    const pr = this[cle], z = this.view[2];
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f);
    gl.viewport(0, 0, this.w, this.h);
    bindTex(gl, 0, sim.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 1, sim.trail.a.t[1], pr.u.uFx);
    bindTex(gl, 2, sim.corps, pr.u.uCorps);
    bindTex(gl, 3, sim.aretes, pr.u.uAretes);
    bindTex(gl, 4, sim.flux, pr.u.uFlux);
    bindTex(gl, 5, sim.dentelle, pr.u.uDentelle);
    bindTex(gl, 6, sim.orient, pr.u.uOrient);
    gl.uniform2f(pr.u.uSim, sim.MW, sim.MH);
    gl.uniform2f(pr.u.uMaille, sim.W, sim.H);
    gl.uniform1f(pr.u.uCell, sim.cell);
    gl.uniform2f(pr.u.uTexel, 1 / sim.TW, 1 / sim.TH);
    gl.uniform2f(pr.u.uRes, this.w, this.h);
    gl.uniform4fv(pr.u.uView, this.view);
    gl.uniform1f(pr.u.uTime, time);
    gl.uniform3fv(pr.u.uDeep, this.deep.subarray(0, 6));
    gl.uniform3fv(pr.u.uMid, this.mid.subarray(0, 6));
    gl.uniform3fv(pr.u.uHot, this.hot.subarray(0, 6));
    gl.uniform3fv(pr.u.uTint, this.tint);
    gl.uniform4fv(pr.u.uPouls, E.pouls);
    gl.uniform4fv(pr.u.uFlot, E.flot);
    gl.uniform4fv(pr.u.uOndes, E.ondes);
    gl.uniform4fv(pr.u.uDent, E.dent);
    gl.uniform4fv(pr.u.uDent2, E.dent2);
    gl.uniform4f(pr.u.uTrait, E.trait[0], E.trait[1], 0.55 / z, 0.6 / z);     // jamais plus fin qu'un pixel, bord lissé sur un pixel
    gl.uniform4fv(pr.u.uDisque, E.disque);
    gl.uniform4fv(pr.u.uCible, E.cible);
    gl.uniform4fv(pr.u.uVoir, E.voir);
    gl.uniform1f(pr.u.uFlash, this.flash);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // le halo s'arrête au verre : disque de la boîte en pixels de la toile (origine en bas à gauche, comme gl_FragCoord)
    const D = E.disque;
    if (D && D[3] > 0.5) this.masque.set([this.w / 2 + (D[0] - this.view[0]) * z, this.h / 2 - (D[1] - this.view[1]) * z, D[2] * z, 1]);
    else this.masque.fill(0);
    const seule = E.dent2 && E.dent2[3] > 0.5;      // outil de banc : la matière seule (ni sprites ni halo)
    if (seule) this.spriteN = 0;
    this._suite(sim, time, null, seule);
  }

  // la suite commune aux deux compositions : sprites, obscurité, halo, étalonnage final
  _suite(sim, time, lapse, sansHalo = false) {
    const gl = this.gl;
    let pr;

    // sprites
    if (!lapse && this.spriteN > 0) {
      pr = this.pSprite;
      gl.useProgram(pr.p);
      gl.bindVertexArray(this.spriteVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.spriteData, 0, this.spriteN * 12);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform2f(pr.u.uRes, this.w, this.h);
      gl.uniform4fv(pr.u.uView, this.view);
      gl.uniform1f(pr.u.uTime, time);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.spriteN);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.vao);
    }

    // obscurité : multiplie la scène (sprites compris) par ce que le joueur voit
    if (this.dark && !lapse) {
      pr = this.pDark;
      gl.useProgram(pr.p);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      bindTex(gl, 0, sim.vision.a.t[0], pr.u.uV);
      bindTex(gl, 1, sim.scent.t[0], pr.u.uScent);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      gl.uniform2f(pr.u.uRes, this.w, this.h);
      gl.uniform4fv(pr.u.uView, this.view);
      gl.uniform1f(pr.u.uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }

    // bloom (sur bloomMips niveaux seulement ; aucun si le profil l'a éteint)
    const nm = sansHalo ? 0 : Math.max(0, Math.min(this.mips.length, this.bloomMips | 0));
    pr = this.pDown;
    gl.useProgram(pr.p);
    let src = this.scene;
    for (let i = 0; i < nm; i++) {
      const m = this.mips[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.f);
      gl.viewport(0, 0, m.w, m.h);
      bindTex(gl, 0, src.t, pr.u.uT);
      gl.uniform2f(pr.u.uTexel, 1 / src.w, 1 / src.h);
      gl.uniform1f(pr.u.uThresh, i === 0 ? 0.8 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = m;
    }
    pr = this.pUp;
    gl.useProgram(pr.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = nm - 1; i > 0; i--) {
      const m = this.mips[i], d = this.mips[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.f);
      gl.viewport(0, 0, d.w, d.h);
      bindTex(gl, 0, m.t, pr.u.uT);
      gl.uniform2f(pr.u.uTexel, 1 / m.w, 1 / m.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    // final
    pr = this.pFinal;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    bindTex(gl, 0, this.scene.t, pr.u.uScene);
    bindTex(gl, 1, this.mips[0].t, pr.u.uBloom);
    gl.uniform2f(pr.u.uRes, this.w, this.h);
    gl.uniform1f(pr.u.uTime, time);
    gl.uniform1f(pr.u.uBloomK, nm ? this.bloomK : 0);
    gl.uniform1f(pr.u.uFade, this.fade);
    gl.uniform1f(pr.u.uAberr, this.aberr);
    gl.uniform4fv(pr.u.uMasque, this.masque);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
