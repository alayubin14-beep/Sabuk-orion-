/* GLSL shader — langit, bintang masif berplasma, sinar cahaya, rasi Orion */
window.EARTHORIA = window.EARTHORIA || {};

EARTHORIA.SHADERS = {};

EARTHORIA.SHADERS.vert = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

EARTHORIA.SHADERS.frag = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2  uRes;
uniform float uTime;
uniform vec3  uRight, uUp, uFwd;
uniform float uTan;
uniform vec3  uS[9];      // posisi bintang relatif kamera
uniform float uR[9];      // radius (0 = hanya titik cahaya)
uniform vec3  uC[9];      // warna
uniform float uGain[9];
uniform float uSeed[9];
uniform vec3  uEarth;     // posisi Bumi relatif kamera
uniform float uEarthOn;
uniform float uBeams;     // sinar garis pandang
uniform float uLines;     // garis rasi
uniform float uPhoton;    // jarak tempuh foton (tahun cahaya)
uniform float uNeb;
uniform float uExposure;
uniform float uFade;
uniform vec3  uNeb1, uNeb2;

const vec3 GALPOLE = vec3(-0.8676, -0.1884, 0.4602);

float h13(vec3 p3){ p3=fract(p3*.1031); p3+=dot(p3,p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec3  h33(vec3 p3){ p3=fract(p3*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yxz+33.33); return fract((p3.xxy+p3.yxx)*p3.zyx); }
float noise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y), f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<3;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }

float angBetween(vec3 a, vec3 b){ return sqrt(max(2.0*(1.0-dot(a,b)),0.0)); }

// lapisan bintang latar (tetap saat kamera zoom: skala sel konstan)
vec3 starLayer(vec3 d, float scale, float dens, float bright, float focal, float pxS){
  vec3 p = d*scale; vec3 id = floor(p);
  vec3 r = h33(id);
  if(r.x > dens) return vec3(0.0);
  vec3 c = id + 0.5 + (h33(id+7.7)-0.5)*0.5;
  float cellPx = focal/scale;
  float sig = clamp(1.05*pxS/cellPx, 0.004, 0.2);
  float dd = length(p-c);
  float m = exp(-dd*dd/(2.0*sig*sig));
  float mag = pow(h13(id+3.3), 3.0);
  float t = h13(id+9.1);
  vec3 col = mix(vec3(1.0,0.74,0.52), vec3(0.64,0.77,1.0), smoothstep(0.1,0.85,t));
  col = mix(col, vec3(1.0), 0.25);
  return col*m*(0.22+mag*1.7)*bright;
}

vec3 background(vec3 d, float focal, float pxS){
  float galLat = dot(d, GALPOLE);
  float band = exp(-galLat*galLat/(2.0*0.15*0.15));
  float dust = fbm3(d*3.5+4.0);
  float lanes = smoothstep(0.5,0.78,fbm3(d*9.0+11.0));
  float mw = band*(0.25+0.95*dust)*(1.0-0.65*lanes);
  vec3 col = vec3(0.0035,0.0055,0.012);
  col += mw*mix(vec3(0.40,0.48,0.80), vec3(0.86,0.62,0.44), noise(d*6.0))*0.095;
  float bd = 1.0 + 2.2*band*dust;
  col += starLayer(d, 30.0,  0.045,     1.9, focal, pxS);
  col += starLayer(d, 70.0,  0.045*bd,  1.1, focal, pxS);
  col += starLayer(d, 160.0, 0.032*bd,  0.7, focal, pxS);
  col += starLayer(d, 380.0, 0.022*bd,  0.45,focal, pxS);
  col += starLayer(d, 900.0, 0.03*bd,   0.5, focal, pxS);
  col += starLayer(d, 2200.0,0.04*bd,   0.55,focal, pxS);

  // nebula Orion (M42, Flame, IC 434) — sangat halus sebagai latar
  float a1 = angBetween(d,uNeb1), a2 = angBetween(d,uNeb2);
  float f = fbm3(d*45.0+2.0), f2 = fbm3(d*130.0+9.0);
  vec3 n = vec3(0.0);
  n += vec3(0.90,0.25,0.50)*exp(-a1*a1/(2.0*0.05*0.05))*(0.4+1.2*f)*0.9;
  n += vec3(0.25,0.50,1.00)*exp(-a1*a1/(2.0*0.09*0.09))*(0.2+f2)*0.5;
  n += vec3(1.00,0.45,0.15)*exp(-a2*a2/(2.0*0.035*0.035))*(0.3+1.3*f)*0.8;
  n += vec3(0.80,0.20,0.30)*exp(-a2*a2/(2.0*0.09*0.09))*(0.2+f2)*0.35;
  col += n*0.045*uNeb;
  return col;
}

// permukaan plasma bintang biru-putih
vec3 plasma(vec3 n, vec3 rd, float seed, vec3 base, float t){
  float a = t*0.03; mat2 r = mat2(cos(a),-sin(a),sin(a),cos(a));
  vec3 p = n; p.xz = r*p.xz;
  float big  = fbm(p*2.0+seed);
  float gran = fbm(p*11.0+big*1.8+vec3(t*0.06,t*0.04,-t*0.05)+seed);
  float fine = noise(p*40.0+gran*3.0+t*0.15+seed);
  float ridge = 1.0-abs(2.0*gran-1.0);
  float heat = 0.55 + 0.75*gran + 0.35*ridge*ridge + 0.15*fine + 0.45*(big-0.5);
  float mu = clamp(dot(n,-rd),0.0,1.0);
  float h = clamp((heat-0.7)*1.5,0.0,1.7);
  vec3 bs = pow(base, vec3(1.6));
  vec3 c = mix(bs*vec3(0.5,0.65,1.0)*0.45, bs*1.7, smoothstep(0.0,1.0,h));
  c = mix(c, vec3(1.3,1.4,1.6), smoothstep(1.0,1.7,h)*0.85);
  float fil = smoothstep(0.66,0.86,fbm(p*5.0-big*2.0+7.0+t*0.02));
  c *= 1.0 - 0.14*fil;
  c *= mix(0.22,1.0,pow(mu,0.6));
  c += bs*pow(1.0-mu,3.0)*0.9;
  return c;
}

// jarak sinar-pandang ke segmen AB (ruang relatif kamera)
float segGlow(vec3 rd, vec3 A, vec3 B, float wpx, float pa, out float q){
  vec3 v=B-A;
  float b=dot(rd,v), c=dot(v,v), d=dot(rd,-A), e=dot(v,-A);
  float den=max(c-b*b,1e-4);
  q = clamp((e-b*d)/den,0.0,1.0);
  float s = max(b*q-d,0.0);
  float dist = length(rd*s-(A+v*q));
  float w = max(s*pa*wpx,1e-4);
  return exp(-dist*dist/(2.0*w*w));
}

vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }

void main(){
  vec2 s = (gl_FragCoord.xy-0.5*uRes)/(0.5*uRes.y);
  vec3 rd = normalize(uFwd + (s.x*uRight+s.y*uUp)*uTan);
  float pxS = uRes.y/1280.0;
  float focal = 0.5*uRes.y/uTan;
  float pa = 2.0*uTan/uRes.y;

  vec3 col = background(rd, focal, pxS);

  // ---- sinar cahaya Bumi -> bintang sabuk
  if(uBeams > 0.001){
    for(int i=0;i<3;i++){
      float q; float g = segGlow(rd, uEarth, uS[i], 1.3, pa, q);
      vec3 v = uS[i]-uEarth; float L = length(v);
      float qp = uPhoton/L;
      float lit = (qp<1.0) ? smoothstep(qp-0.18,qp,q)*step(q,qp) : 0.0;
      col += vec3(0.35,0.62,1.0)*g*(0.16+0.5*q*q+1.8*lit)*uBeams;
      if(qp<1.0){
        vec3 Pp = uEarth+v*qp; float tt = dot(Pp,rd);
        if(tt>0.0){
          float dist = length(Pp-rd*tt); float w = tt*pa*5.0;
          col += vec3(0.75,0.9,1.0)*exp(-dist*dist/(2.0*w*w))*1.6*uBeams;
        }
      }
    }
  }

  // ---- garis rasi Orion
  if(uLines > 0.001){
    int la[8] = int[8](0,1,3,7,5,0,2,2);
    int lb[8] = int[8](1,2,7,5,2,6,4,5);
    for(int i=0;i<8;i++){
      vec3 A=uS[la[i]], B=uS[lb[i]]; float q;
      float g = segGlow(rd, A, B, 0.9, pa, q);
      float gap = smoothstep(0.0,0.07,q)*smoothstep(0.0,0.07,1.0-q);
      col += vec3(0.5,0.7,1.0)*g*gap*0.2*uLines;
    }
  }

  // ---- bintang
  float hitT = 1e20; vec3 surf = vec3(0.0); int hitI = -1;
  vec3 glow = vec3(0.0);
  for(int i=0;i<9;i++){
    vec3 C = uS[i]; float zc = dot(C,uFwd);
    if(zc <= 0.0) continue;
    vec2 cs = vec2(dot(C,uRight), dot(C,uUp))/zc/uTan;
    vec2 dv = (s-cs)*0.5*uRes.y;
    float x = length(dv);
    float R = (length(C) < 40.0) ? uR[i] : 0.0;   // bintang jauh = titik cahaya (bukan cakram)
    float Rpx = R/zc*focal;
    bool inside = false;
    if(R>0.0){
      float tc = dot(C,rd);
      vec3 perp = C-rd*tc; float dp = length(perp);
      if(tc>0.0 && dp<R){
        float th = tc-sqrt(R*R-dp*dp);
        if(th<hitT){
          hitT=th; hitI=i;
          vec3 n = normalize(rd*th-C);
          surf = plasma(n, rd, uSeed[i], uC[i], uTime);
        }
        inside = true;
      }
    }
    if(inside) continue;
    float xn = x/pxS;
    float k = smoothstep(2.0,30.0,Rpx/pxS);
    // titik cahaya (bintang jauh)
    float core = exp(-xn*xn/1.6)*1.9;
    float halo = 0.55*exp(-xn/7.0)+0.16*exp(-xn/38.0);
    float streak = 0.28*exp(-abs(dv.y)/(1.7*pxS))*exp(-abs(dv.x)/(70.0*pxS));
    float pt = core+halo+streak;
    // korona (bintang yang sudah terlihat sebagai cakram)
    float h = max(Rpx, 1.0*pxS);
    float rr = max(x/h, 1.0);
    float ang = atan(dv.y,dv.x);
    float wisp = 0.62+0.38*noise(vec3(cos(ang)*2.3, sin(ang)*2.3, uTime*0.15+uSeed[i]));
    float cor = exp(-(rr-1.0)*3.4)*wisp*0.8 + 0.05/(rr*rr);
    glow += uC[i]*uGain[i]*mix(pt, cor, k);
  }
  if(hitI>=0) col = surf;
  col += glow;

  // ---- Bumi (titik biru + cincin tipis)
  if(uEarthOn>0.001){
    float zc = dot(uEarth,uFwd);
    if(zc>0.0){
      vec2 cs = vec2(dot(uEarth,uRight),dot(uEarth,uUp))/zc/uTan;
      float x = length((s-cs)*0.5*uRes.y)/pxS;
      float e = exp(-x*x/5.0)*2.0 + 0.7*exp(-x/9.0) + 0.1*exp(-x/40.0);
      float ring = exp(-pow((x-16.0)/1.1,2.0))*0.35;
      col += vec3(0.35,0.62,1.0)*(e+ring)*uEarthOn;
    }
  }

  // ---- gradasi film
  col *= uExposure;
  col = aces(col);
  col = pow(col, vec3(0.94));
  col = mix(col, col*vec3(0.93,1.0,1.08), 0.5);
  vec2 vq = gl_FragCoord.xy/uRes-0.5;
  col *= 1.0-0.55*dot(vq,vq)*1.6;
  float gr = h13(vec3(gl_FragCoord.xy, floor(uTime*24.0)))-0.5;
  col += gr*0.018;
  col *= uFade;
  fragColor = vec4(col,1.0);
}
`;

// bintang medan 3D (paralaks): titik-titik dengan kedalaman nyata
EARTHORIA.SHADERS.ptVert = `#version 300 es
in vec3 aPos;
in vec2 aAttr;
uniform vec3 uCam, uRight, uUp, uFwd;
uniform float uTan, uAspect, uPx, uFade;
uniform vec3 uHero[3];
uniform float uHeroR[3];
out vec3 vCol;
void main(){
  vec3 rel = aPos-uCam;
  float zc = dot(rel,uFwd);
  gl_PointSize = 0.0; vCol = vec3(0.0);
  gl_Position = vec4(2.0,2.0,2.0,1.0);
  if(zc<3.0) return;
  float dist = length(rel);
  for(int i=0;i<3;i++){
    float hd = length(uHero[i]);
    if(dist>hd){
      float c = dot(rel/dist, uHero[i]/hd);
      float lim = cos(min(uHeroR[i]/hd*1.15, 1.2));
      if(c>lim){ return; }
    }
  }
  vec2 ndc = vec2(dot(rel,uRight)/(zc*uTan*uAspect), dot(rel,uUp)/(zc*uTan));
  if(abs(ndc.x)>1.1 || abs(ndc.y)>1.1) return;
  float b = aAttr.x*pow(clamp(300.0/dist,0.03,1.0),0.6);
  gl_Position = vec4(ndc,0.0,1.0);
  gl_PointSize = clamp(2.0+b*7.0,1.5,13.0)*uPx;
  vec3 warm = vec3(1.0,0.78,0.58), cool = vec3(0.66,0.78,1.0);
  vCol = mix(warm,cool,aAttr.y)*b*uFade;
}
`;

EARTHORIA.SHADERS.ptFrag = `#version 300 es
precision mediump float;
in vec3 vCol;
out vec4 fragColor;
void main(){
  vec2 c = gl_PointCoord-0.5;
  float a = exp(-dot(c,c)*22.0);
  fragColor = vec4(vCol*a,1.0);
}
`;
