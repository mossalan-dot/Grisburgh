// ════════════════════════════════════════════════════════════════════════════
//  DRUPPELS: vloeibare magie uit een handvol onzichtbare bollen
// ════════════════════════════════════════════════════════════════════════════
// Dit heet *metaballs*. Elke druppel straalt een veld uit dat naar buiten toe
// afneemt. Per beeldpunt tellen we alle velden op, en waar de som boven een grens
// komt zit "vloeistof". Komen twee druppels bij elkaar, dan loopt het veld ertussen
// vanzelf dicht: daarom smelten en scheuren ze zonder dat iemand dat uittekent.
//
// Dat optellen gebeurt voor elk beeldpunt, zestig keer per seconde. Daar is de
// grafische kaart voor (WebGL, het programmaatje `FRAG`). Kan een apparaat dat niet,
// dan tekent `eenvoudig()` zachte vlekken op een gewoon canvas.
import { STRAAL, TAU } from './gebaren.js?v=1';

const klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const MAX = 34;

// ── Kleur ────────────────────────────────────────────────────────────────────
// Per schadesoort: het hart, het lijf, de rand, en hoe het vanbinnen beweegt
// (`aard`: hoe fijn, hoe snel, hoe scherp, en of het omhoog trekt).
const K = (hart, lijf, rand, ...aard) => ({ hart, lijf, rand, aard });
export const KLEUR = {
  Fire:        K([1, .86, .42], [.96, .33, .06], [.36, .04, .03], 2.6, .9, .55, 1),
  Cold:        K([.93, .99, 1], [.38, .73, .95], [.06, .18, .46], 3.4, .18, .85, 0),
  Lightning:   K([.95, .98, 1], [.36, .55, 1], [.12, .08, .5], 4.2, 1.5, 1, 0),
  Thunder:     K([.92, .9, 1], [.45, .44, .74], [.1, .1, .28], 1.7, 1.2, .7, 0),
  Poison:      K([.88, 1, .5], [.36, .7, .16], [.05, .22, .08], 3, .5, .25, .5),
  Acid:        K([.97, 1, .5], [.72, .86, .08], [.2, .3, .02], 3.8, .8, .4, .7),
  Force:       K([1, .9, 1], [.85, .4, .88], [.26, .06, .4], 2.2, .6, .5, 0),
  Necrotic:    K([.62, .95, .7], [.16, .34, .26], [.02, .05, .06], 2.4, .35, .6, .3),
  Psychic:     K([1, .82, .93], [.93, .3, .6], [.3, .03, .28], 2.8, 1, .4, 0),
  Radiant:     K([1, 1, .9], [1, .8, .34], [.55, .28, .03], 1.8, .4, .3, .3),
  Bludgeoning: K([1, .93, .8], [.66, .53, .4], [.2, .13, .09], 2, .3, .6, 0),
};
KLEUR.Piercing = KLEUR.Slashing = KLEUR.Bludgeoning;
// Wie de magie draagt. `patroon`: 1 schubben, 2 wild, 3 raderwerk, 4 aderen.
export const AFKOMST = [
  [/draconic|dragon/i,  { patroon: 1, kleur: K([1, .84, .42], [.8, .2, .08], [.24, .03, .04], 2.2, .5, .5, .5) }],
  [/wild ?magic/i,      { patroon: 2, kleur: K([1, .97, .6], [.75, .25, .85], [.1, .16, .5], 2.7, 1.3, .5, 0) }],
  [/clockwork/i,        { patroon: 3, kleur: K([1, .95, .74], [.83, .6, .24], [.27, .15, .05], 1.9, .35, .8, 0) }],
  [/aberrant/i,         { patroon: 4, kleur: K([.88, 1, .82], [.42, .28, .62], [.09, .06, .22], 2.5, .45, .45, 0) }],
  [/divine soul/i,      { kleur: KLEUR.Radiant }],
  [/shadow/i,           { kleur: K([.78, .74, .92], [.24, .2, .36], [.03, .02, .07], 2, .5, .3, .6) }],
  [/storm/i,            { kleur: KLEUR.Lightning }],
  [/spellfire/i,        { kleur: K([.95, .99, 1], [.2, .62, 1], [.05, .1, .42], 2.8, 1, .55, 1) }],
  [/lunar|moon/i,       { kleur: K([1, 1, 1], [.66, .72, .9], [.16, .18, .38], 1.8, .25, .5, 0) }],
];
const RUWE = K([1, .87, .6], [.86, .3, .3], [.3, .06, .3], 2.3, .6, .45, .3);
export const afkomst = (naam) => ({ patroon: 0, kleur: RUWE, ...(AFKOMST.find(([r]) => r.test(naam || ''))?.[1] || {}) });

// ── De natuurkunde ───────────────────────────────────────────────────────────
// Elke druppel heeft een plek in de bol waar hij hoort, en een veer trekt hem daarheen.
// Verzet je de ankers, dan komt de hele bol vanzelf achter je aan.
export function maakDruppels(n = 22, tentakels = 0) {
  const lijst = [];
  for (let i = 0; i < n; i++) {
    // Zonnebloem-verdeling: gelijkmatig gevuld, zonder rijen.
    const a = i * 2.39996, d = Math.sqrt((i + .5) / n);
    lijst.push({ hx: Math.cos(a) * d * STRAAL * .8, hy: Math.sin(a) * d * STRAAL * .8, x: Math.cos(a) * d * .1, y: Math.sin(a) * d * .1, vx: 0, vy: 0, r: .2 - d * .055, a, i });
  }
  for (let t = 0; t < tentakels; t++) for (let j = 0; j < 2; j++) lijst.push({ arm: t, j, hx: 0, hy: 0, x: 0, y: 0, vx: 0, vy: 0, r: .1 - j * .032, a: t * TAU / tentakels, i: n + t * 2 + j });
  const uit = {
    lijst,
    /** Eén stap. `v` is de vorm uit gebaren.js, `t` de tijd, `vinger` waar iemand hem aanraakt. */
    stap(v, dt, t, vinger) {
      dt = Math.min(dt, .033); const c = Math.cos(v.hoek), s = Math.sin(v.hoek), adem = 1 + Math.sin(t * 1.4) * .025;
      for (const b of lijst) {
        let hx = b.hx, hy = b.hy;
        if (b.arm != null) { const h = b.a + Math.sin(t * .9 + b.arm * 1.7) * .3 + Math.sin(t * 1.7 + b.j + b.arm) * .2 * b.j, r = STRAAL * (.98 + b.j * .27); hx = Math.cos(h) * r; hy = Math.sin(h) * r; }
        const M = v.maat * adem, k = v.ankers[b.i % v.ankers.length], half = v.ankers.length > 1 ? .76 : 1;
        // Uitrekken in één richting, en in de andere net zoveel smaller.
        const u = (hx * c + hy * s) * (1 + v.rek), w = (-hx * s + hy * c) / (1 + v.rek * .7);
        let dx = k[0] + (u * c - w * s) * M * half, dy = k[1] + (u * s + w * c) * M * half;
        dx += Math.sin(t * 1.1 + b.i * 2.1) * .022; dy += Math.cos(t * .9 + b.i * 1.3) * .022;
        if (v.tril) { dx += Math.sin(t * 41 + b.i * 7) * .035 * v.tril; dy += Math.cos(t * 47 + b.i * 5) * .035 * v.tril; }
        if (vinger) { const vx = vinger[0] - dx, vy = vinger[1] - dy, q = Math.exp(-(vx * vx + vy * vy) * 7) * .3; dx += vx * q; dy += vy * q; }
        for (const d of v.deuk) { const ex = dx - d[0], ey = dy - d[1], l = Math.hypot(ex, ey) || 1, w2 = Math.max(0, .66 - l) * .85; dx += ex / l * w2; dy += ey / l * w2; }
        const stijf = b.arm != null ? 46 : 70;
        b.vx += ((dx - b.x) * stijf - b.vx * 9.5) * dt; b.vy += ((dy - b.y) * stijf - b.vy * 9.5) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      }
    },
    /** Zet alles meteen waar het hoort, voor een stilstaand beeld. */
    zet(v, t = 0) { for (let i = 0; i < 90; i++) uit.stap(v, .033, t); for (const b of lijst) b.vx = b.vy = 0; },
    maat: (v) => (v.maat < 1 ? .55 + v.maat * .45 : .4 + v.maat * .6),
  };
  return uit;
}

// ── Het schilderen op de grafische kaart ─────────────────────────────────────
const VERT = 'attribute vec2 q;varying vec2 p;uniform vec2 maat;void main(){p=q*maat;p.y=-p.y;gl_Position=vec4(q,0.,1.);}';
const FRAG = `precision highp float;varying vec2 p;uniform vec3 B[${MAX}];uniform float t,gloed,dof,patroon;uniform vec3 hart,lijf,rand;uniform vec4 aard;
float af(float a,float b,float x){return 1.-smoothstep(a,b,x);}
float ruis(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float golf(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(ruis(i),ruis(i+vec2(1,0)),f.x),mix(ruis(i+vec2(0,1)),ruis(i+vec2(1,1)),f.x),f.y);}
float wolk(vec2 v){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*golf(v);v=v*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){
  float f=0.,ver=0.;vec2 g=vec2(0.);
  for(int i=0;i<${MAX};i++){float r=B[i].z;if(r<=0.)continue;vec2 d=p-B[i].xy;float q=dot(d,d),R=r*r*4.4;ver+=r*r/(q+.05);if(q<R){float k=1.-q/R;f+=k*k*k;g+=-6.*k*k*d/R;}}
  float T=.42,in_=smoothstep(T-.03,T+.03,f);
  // De halo in het donker eromheen.
  vec3 uit=vec3(.022,.014,.036)*(1.25-length(p)*.35);
  float halo=ver*.085;uit+=mix(rand,lijf,clamp(halo*1.5,0.,1.))*halo*(.6+halo*(1.9+gloed*2.6))*(1.-dof*.95);
  if(in_>0.){
    // De hoogte van het veld maakt er een bolle huid van; de helling geeft het licht.
    float h=clamp((f-T)*.17,0.,1.),bol=sqrt(h);
    vec3 n=normalize(vec3(-g*.075,.34+bol));
    vec2 s=p*aard.x;s.y+=t*aard.y*aard.w*.8;
    vec2 w=vec2(wolk(s+t*aard.y*.25),wolk(s+vec2(5.2,1.3)-t*aard.y*.2));
    float a=wolk(s*1.15+w*2.2-n.xy*.5),diep=clamp(bol*1.1,0.,1.);
    // Draden: waar de wolk precies halverwege is loopt een heldere ader.
    float draad=pow(1.-clamp(abs(a-.5)*mix(3.2,6.5,aard.z),0.,1.),2.4);
    vec3 k=mix(rand,lijf,smoothstep(.12,.85,diep*.72+(a-.5)*1.1));k=mix(k,hart,clamp(draad*(.25+diep*.8)+gloed*.13*diep,0.,1.));k+=mix(lijf,hart,.5)*pow(diep,2.4)*.2;
    if(patroon>.5&&patroon<1.5){ // schubben: rijen halve bogen, om en om
      vec2 c=(p+n.xy*.07)*vec2(8.5,8.);float rij=floor(c.y);c.x+=mod(rij,2.)*.5;vec2 z=fract(c)-vec2(.5,.0);float o=length(z*vec2(1.,.92));
      k*=.62+.62*af(.3,.72,o);k+=hart*.38*af(0.,.07,abs(o-.6))*diep;
    }else if(patroon>1.5&&patroon<2.5){ // wild: de kleur weet zelf niet waar hij heen wil
      vec3 r=.5+.5*cos(6.283*(a*.9+t*.07+vec3(0.,.33,.67)+p.x*.4+n.y*.3));float naad=af(0.,.13,abs(a-.52));k=mix(k,r*(.5+.8*diep),.2+naad*.7);k+=r*naad*.3;
    }else if(patroon>2.5&&patroon<3.5){ // raderwerk: ringen die in stapjes draaien
      float l=length(p)*9.,ring=floor(l),hk=atan(p.y,p.x)+(mod(ring,2.)*2.-1.)*(floor(t*2.)+smoothstep(.0,.25,fract(t*2.)))*.13;
      k*=1.-step(.5,fract(hk*(ring*2.+6.)/6.283))*.3;k+=hart*.3*af(0.,.1,abs(fract(l)-.06));
    }else if(patroon>3.5){ // aderen
      float v=abs(wolk(p*3.4+w*1.4)-.5);k=mix(k,hart,af(0.,.055,v)*(.5+.35*sin(t*2.+p.y*6.)));
    }
    float rim=pow(1.-n.z,1.6);k*=.4+.75*sqrt(diep);k+=lijf*rim*.5;k+=mix(lijf,hart,.35)*gloed*(.07+.4*draad);
    vec3 L=normalize(vec3(-.45,-.62,.72));float licht=max(dot(n,L),0.);k*=.7+.5*licht;
    k+=vec3(1.,.97,.92)*pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),46.)*.75;
    k+=lijf*pow(max(dot(reflect(-normalize(vec3(.6,.7,.35)),n),vec3(0.,0.,1.)),0.),9.)*.3;
    // Gedimd blijft er alleen een randje van over.
    // Zacht afknijpen, zodat een gloeiende bol zijn kleur houdt in plaats van wit te worden.
    k=k/(1.+max(k-vec3(.55),vec3(0.))*.34);
    k=mix(k,uit+mix(lijf,hart,.3)*(pow(1.-diep,5.)*.55+draad*.05),smoothstep(0.,.8,dof));uit=mix(uit,k,in_);
  }
  gl_FragColor=vec4(pow(clamp(uit,0.,1.),vec3(.92)),1.);
}`;
function kaart(doek) {
  let gl = null; try { gl = doek.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); } catch { /* dan eenvoudig */ }
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [soort, bron] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(soort); gl.shaderSource(s, bron); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (!gl.isContextLost()) console.warn('Druppels:', gl.getShaderInfoLog(s)); return null; } gl.attachShader(pr, s); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const q = gl.getAttribLocation(pr, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['B', 'maat', 't', 'gloed', 'dof', 'patroon', 'hart', 'lijf', 'rand', 'aard']) u[n] = gl.getUniformLocation(pr, n);
  const B = new Float32Array(MAX * 3);
  return (z) => {
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, doek.width, doek.height); B.fill(0); z.bollen.slice(0, MAX).forEach((b, i) => B.set(b, i * 3));
    gl.uniform3fv(u.B, B); gl.uniform2f(u.maat, z.breed, z.hoog); for (const n of ['t', 'gloed', 'dof', 'patroon']) gl.uniform1f(u[n], z[n]);
    for (const n of ['hart', 'lijf', 'rand']) gl.uniform3fv(u[n], z[n]); gl.uniform4fv(u.aard, z.aard); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
function eenvoudig(doek) {
  const c = doek.getContext('2d'); if (!c) return () => {};
  const kl = (k, a) => `rgba(${k.map(x => Math.round(klem(x) * 255)).join(',')},${a})`;
  return (z) => {
    const w = doek.width, h = doek.height, s = h / 2 / z.hoog; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#08050d'; c.fillRect(0, 0, w, h);
    for (const [maat, k, a] of [[2.4, z.rand, .5], [1.5, z.lijf, .55], [.75, z.hart, .3 + z.gloed * .2]]) for (const [x, y, r] of z.bollen) { const X = w / 2 + x * s, Y = h / 2 + y * s, R = Math.max(1, r * s * maat), g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, kl(k, a * (1 - z.dof * .9))); g.addColorStop(1, kl(k, 0)); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); }
  };
}

/** Maak een schilder op dit canvas. `kleur(k)` en `patroon` zeggen hoe hij eruitziet; de kleur loopt over. */
export function maakSchilder(doek) {
  const teken = kaart(doek) || eenvoudig(doek); let nu = null, schaal = 1, traag = 0, n = 0;
  return {
    /** Past het canvas aan zijn plek aan. Geeft terug hoeveel wereld er in beeld is. */
    maat() {
      const r = doek.getBoundingClientRect(), d = Math.min(globalThis.devicePixelRatio || 1, 1.5) * schaal, w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
      if (doek.width !== w || doek.height !== h) { doek.width = w; doek.height = h; }
      // De bol past altijd: op een smal scherm zie je meer boven en onder.
      const e = Math.max(1, 1.02 * r.height / Math.max(1, r.width)); return { breed: e * r.width / Math.max(1, r.height), hoog: e, w: r.width, h: r.height };
    },
    /** Haalt een apparaat het niet, dan tekenen we grover in plaats van schokkerig. */
    tempo(ms) { traag += (Math.min(ms, 120) - traag) * .1; if (++n > 24 && traag > 30 && schaal > .35) { schaal *= .75; n = 0; traag = 16; } },
    teken(z) {
      const k = z.kleur, f = nu ? klem((z.dt || .016) * 5) : 1;
      nu = nu || { hart: [...k.hart], lijf: [...k.lijf], rand: [...k.rand], aard: [...k.aard] };
      for (const x of ['hart', 'lijf', 'rand', 'aard']) for (let i = 0; i < k[x].length; i++) nu[x][i] += (k[x][i] - nu[x][i]) * f;
      // Snelheid laten verspringen laat het patroon springen; die nemen we dus direct over.
      nu.aard[1] = k.aard[1]; nu.aard[3] = k.aard[3];
      teken({ gloed: 0, dof: 0, patroon: 0, ...z, ...nu });
    },
    get kleur() { return nu; },
  };
}
