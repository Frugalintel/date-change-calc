/* THE MINI WINDOW AS REAL SHAPES (test), made with Three.js. Source of js/mini-3d.js.
   The housing, the well, the glass, the keys and the knob are meshes. The light of the room on them was worked out in Blender
   and is laid over the shapes from the front. What moves is worked out live: the words, their light on everything round them,
   their mirror image in the black rim, the room in the glass, the keys going down and the knob turning.
   The words are read from the page by the same code as in js/mini-screen.js. */
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, GLSL3, Texture, CanvasTexture, WebGLRenderTarget, LinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';

const SET = {
    lamp: .95, spill: .75, key: .8,
    core: 1.5, hot: 1, halo: [.48, .26, .18],
    lines: .2, grain: .1, bend: .010,
    mirror: 1.5,                // the words in the rim
    inner: .075, window: .075, dust: .55,
    breath: .012, band: .018, noise: .012,
    strike: 1.25, settle: 230, fade: 85
};
const REST = 1000 / 24, AWAY = 1000 / 12, MARGIN = 14;
const DIST = 640;               // how far the eye is from the front of the housing, in px of the device

const COMMON = `precision highp float;
vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec3 srgb(vec3 c){ c=max(c,0.); c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c)); return mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c)); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ return h2(p.xy+p.z*17.13); }
`;
const FLAT_VERT = 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const PHOSPHOR = `in vec2 vUv; out vec4 o; uniform sampler2D text, last; uniform vec2 k; uniform float strike, open; void main(){
    float y=(vUv.y-.5)/max(open,.004)+.5, on=step(abs(y-.5),.5), t=texture(text,vec2(vUv.x,y)).r*on; t=min(1.,t+(1.-open)*.8*on*step(.02,1.-open));
    vec2 b=texture(last,vUv).rg; float held=b.g*2., g=mix(held,t,k.y), want=(t+strike*max(0.,t-held))*.44; o=vec4(max(want,b.r*k.x-.003),g*.5,0,1); }`;
const BLUR = `in vec2 vUv; out vec4 o; uniform sampler2D from; uniform vec2 step1; uniform float gain; void main(){ float s=texture(from,vUv).r*.2270270;
    s+=(texture(from,vUv+step1*1.3846154).r+texture(from,vUv-step1*1.3846154).r)*.3162162; s+=(texture(from,vUv+step1*3.2307692).r+texture(from,vUv-step1*3.2307692).r)*.0702703; o=vec4(min(s*gain,1.)); }`;
const LIGHT = `in vec2 vUv; out vec4 o; uniform sampler2D zoneT; uniform vec2 zn; uniform float z[15]; void main(){ vec2 p=vec2(vUv.x,1.-vUv.y), e=.5*zn/vec2(textureSize(zoneT,0)); p=clamp(p,e,1.-e);
    float sum=0.; for(int i=0;i<int(zn.x*zn.y);i++){ float v=texture(zoneT,(vec2(float(i%int(zn.x)),float(i/int(zn.x)))+p)/zn).r; sum+=v*v*z[i]; } o=vec4(sqrt(sum*.25)+(h2(gl_FragCoord.xy)-.5)/255.); }`;

const SHAPE_VERT = `uniform float press, turn; uniform vec2 axis; out vec3 P, N; out vec2 rest;
    const float D=${DIST}.; void main(){ vec3 p=position, n=normal; vec2 r=p.xy*D/(D-p.z); rest=r;
    if(turn!=0.){ float c=cos(turn), s=sin(turn); mat2 m=mat2(c,s,-s,c); p.xy=axis+m*(p.xy-axis); n.xy=m*n.xy; }
    p.z-=press; P=p; N=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
// Everything that isn't glass
const SHAPE = `in vec3 P, N; in vec2 rest; out vec4 o;
uniform sampler2D upT, downT, lightT, keyT, knobT, g0, g1, g2; uniform vec2 size; uniform vec3 tint; uniform vec4 tube, knobBox; uniform float down, press1, mine, gloss, lamp, spill, keyK, keyOn, mirror, own;
void main(){ const float D=${DIST}.; vec2 s=P.xy*D/(D-P.z), a=rest/size+.5, b=s/size+.5; vec2 duv=vec2(b.x,1.-b.y), ruv=vec2(a.x,1.-a.y);
    vec3 room; if(mine>1.5) room=lin(texture(knobT,(duv*size-knobBox.xy)/knobBox.zw).rgb);
    else room=mix(lin(texture(upT,mine>.5?ruv:duv).rgb),lin(texture(downT,duv).rgb),down);
    vec3 col=room*lamp; float l=texture(lightT,b).r; col+=tint*l*l*4.*spill;
    float kv=texture(keyT,mine>.5&&mine<1.5?ruv:duv).r; kv*=kv*keyOn; col+=tint*kv*keyK*(1.-.22*press1*own); col+=vec3(.5,.55,.5)*kv*kv*.16;
    if(gloss>0.){ // the words, mirrored in the black plastic: where does the look go when it bounces off here?
        vec3 n=normalize(N), v=normalize(vec3(0.,0.,D)-P), r=reflect(-v,n);
        r=normalize(r+(vec3(h3(vec3(floor(P.xy*1.5),1.)),h3(vec3(floor(P.xy*1.5),2.)),0.)-vec3(.5,.5,0.))*.03);
        float far=(-44.-P.z)/min(r.z,-.02); vec3 h=P+r*far; vec2 q=h.xy*D/(D-h.z); vec2 t=(vec2(q.x,-q.y)+size*.5-tube.xy)/tube.zw; t.y=1.-t.y;
        float f=.045+.955*pow(1.-max(dot(n,v),0.),4.), blur=clamp(far/70.,0.,1.);
        float hit=step(r.z,-.02)*smoothstep(-.10,.06,t.x)*smoothstep(1.10,.94,t.x)*smoothstep(-.06,.03,t.y)*smoothstep(1.06,.97,t.y);
        float w=mix(texture(g0,t).r,texture(g1,t).r*1.3,smoothstep(0.,.5,blur)); w=mix(w,texture(g2,t).r*1.5,smoothstep(.4,1.,blur));
        col+=mix(tint,vec3(1.),.08)*w*f*hit*mirror*gloss; }
    o=vec4(srgb(col)+(h3(vec3(gl_FragCoord.xy,3.))-.5)/255.,1.); }`;
const GLASS = `in vec3 P, N; in vec2 rest; out vec4 o;
uniform sampler2D textT, wordsT, lightT, g0, g1, g2, dustT; uniform vec2 size, head; uniform vec4 glass, seen, tube, pane; uniform vec3 tint, halo; uniform float lamp, core, hot, lines, pitch, grain, bend, inner, win, dust, breath, band, noise, now, radius;
float box(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
// the room behind the viewer: a window with blinds, a strip of ceiling light, an open door
float room(vec2 d){ vec2 w=(d-pane.xy)/pane.zw; w.x+=w.y*.12; float e=.14;
    float p=smoothstep(1.+e,1.-e,abs(w.x))*smoothstep(1.+e,1.-e,abs(w.y)); p*=1.-.85*smoothstep(.10,.04,abs(w.x+.02)); p*=.62+.38*smoothstep(-.5,.5,sin(w.y*19.)); p*=.75+.35*smoothstep(1.,-1.,w.y);
    float top=exp(-pow((d.y+.93)/.09,2.))*.34*smoothstep(.95,.2,abs(d.x-.1)), door=smoothstep(.05,.0,abs(d.x+.86)-.02)*smoothstep(.55,.1,abs(d.y-.1))*.2; return p+top+door; }
void main(){ const float D=${DIST}.; vec2 s=P.xy*D/(D-P.z), p=vec2(s.x,-s.y)+size*.5, duv=p/size; vec3 nn=normalize(N), v=normalize(vec3(0.,0.,D)-P);
    vec2 n=clamp((p-glass.xy)/glass.zw,-1.,1.), a=pow(abs(n),vec2(2.6)), c=p-glass.xy; float sd=-box(p,seen.xy,seen.zw,radius);
    vec2 q=glass.xy+c*(1.+bend*(n.yx*n.yx)*1.3+bend*.25*n*n-bend*.35); q-=head*.5*(1.-a.x*a.y);
    vec2 t=(q-tube.xy)/tube.zw, tt=vec2(t.x,1.-t.y); float in1=step(abs(t.x-.5),.5)*step(abs(t.y-.5),.5);
    float I=texture(textT,tt).r/.44*in1, b0=texture(g0,tt).r, b1=texture(g1,tt).r, b2=texture(g2,tt).r, row=.5+.5*cos(6.28318*q.y/pitch), wide=b1*.5+b2;
    float live=1.+breath*sin(now*1.7)+band*exp(-pow((fract(now*.11)*1.5-.25-duv.y)/.09,2.));
    float beam=I*(1.-lines*row*(1.-.35*min(I,1.)))*(1.-grain*h2(floor(q*2.))), shade=.25+.75*smoothstep(-.5,11.,sd);
    vec3 light=tint*beam*core+mix(tint,vec3(1.),.55)*pow(min(beam,2.),2.)*hot*(.12+1.25*b0*b0);
    light+=tint*(b0*halo.x+b1*halo.y+b2*halo.z)*(.94+.06*row)+tint*.0035+vec3(.0042,.005,.0047)*lamp;
    vec3 w=texture(wordsT,tt).rgb; light*=live*shade*(1.-.86*max(0.,w.b-w.r)*in1);
    light+=mix(tint,vec3(1.),.15)*texture(g0,tt+vec2(.9+head.x*.9,-3.6+head.y*.9)/tube.zw).r*inner*shade;      // second image from the inside of the glass
    float fres=.04+.96*pow(1.-max(dot(nn,v),0.),5.); vec2 d=n*(1.-.16*n.yx*n.yx*min(vec2(1.),glass.wz/glass.zw))-head*vec2(.05,.035); float r=room(d);
    light+=vec3(.78,.9,1.)*r*win*(.9+6.*fres)*lamp;
    // at its edge the glass turns away and shows the lit wall of the well
    vec2 o1=normalize(c/glass.zw+1e-4); float l=texture(lightT,vec2(duv.x+o1.x*.055,1.-duv.y-o1.y*.035)).r; float edge=smoothstep(26.,0.,sd); light+=tint*l*l*4.*edge*edge*.30;
    vec2 du=texture(dustT,duv).rg; light+=(vec3(.8,.9,1.)*(r*.10+.014)*lamp+tint*wide*.17)*(du.r*.9+du.g*.35)*dust;
    float line=smoothstep(1.2,0.,abs(sd-1.7))*.9+smoothstep(4.,0.,abs(sd-4.5))*.22; light+=(tint*(wide*.9+l*l*.5)+vec3(.03,.033,.037)*lamp*smoothstep(-.2,1.,n.y*.7+n.x*.5))*line;
    light*=smoothstep(-1.,1.4,sd)*.97+.03; light*=1.+noise*(h3(vec3(gl_FragCoord.xy,fract(now*7.)*91.))-.5)*2.;
    o=vec4(srgb(light)+(h3(vec3(gl_FragCoord.xy,3.))-.5)/255.,1.); }`;

const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer;

async function make(mini, data) {
    const { paint, dustPicture, load, tintOf, TINT } = MiniScreen;
    const tube = mini.querySelector('.tube'), doc = mini.ownerDocument, win = doc.defaultView, W = data.w, H = data.h;
    const canvas = Object.assign(doc.createElement('canvas'), { className: 'screen' });
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const pictures = Object.fromEntries(await Promise.all(Object.entries(data.pictures).map(async ([name, src]) => [name, await load(src)])));
    const info = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|software|llvmpipe|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
    const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);

    /* ---------- Shapes ---------- */
    const scene = new Scene(), camera = new PerspectiveCamera(2 * Math.atan(H / 2 / DIST) * 180 / Math.PI, W / H, 200, 1200);
    camera.position.z = DIST;
    const shape = name => {
        const m = data.mesh[name], g = new BufferGeometry(), p = new Float32Array(new Int16Array(bytes(m.p))).map(v => v / 40), n = new Float32Array(new Int8Array(bytes(m.n))).map(v => v / 120);
        g.setAttribute('position', new BufferAttribute(p, 3));
        g.setAttribute('normal', new BufferAttribute(n, 3));
        g.setIndex(new BufferAttribute(m.big ? new Uint32Array(bytes(m.i)) : new Uint16Array(bytes(m.i)), 1));
        return g;
    };
    const picture = (image, flip = false) => Object.assign(new Texture(image), { flipY: flip, colorSpace: NoColorSpace, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, needsUpdate: true });
    const canvasOf = (w, h) => Object.assign(doc.createElement('canvas'), { width: w, height: h });
    const down = canvasOf(pictures.device.width, pictures.device.height), dx = down.getContext('2d');
    dx.drawImage(pictures.device, 0, 0);
    ['copy', 'size'].forEach(name => dx.drawImage(pictures[name], ...data.patches[name]));
    const turns = data.turns, knobC = canvasOf(turns.w, turns.h), kx = knobC.getContext('2d'), knobT = Object.assign(new CanvasTexture(knobC), { flipY: false, colorSpace: NoColorSpace, generateMipmaps: false, minFilter: LinearFilter });

    const number = name => parseFloat(win.getComputedStyle(mini).getPropertyValue(name));
    const area = [number('--x') - MARGIN, number('--y') - MARGIN, number('--tw') + 2 * MARGIN, number('--th') + 2 * MARGIN], [nx, ny] = data.zones;
    const u = value => ({ value });
    const shared = {
        upT: u(picture(pictures.device)), downT: u(picture(down)), lightT: u(null), keyT: u(picture(pictures.key)), knobT: u(knobT), dustT: u(picture(dustPicture(W, H))), textT: u(null), wordsT: u(null), g0: u(null), g1: u(null), g2: u(null),
        size: u(new Vector2(W, H)), head: u(new Vector2()), tint: u(new Vector3()), tube: u(new Vector4(...area)), knobBox: u(new Vector4(...turns.box)), glass: u(new Vector4(...data.glass)), seen: u(new Vector4(...data.seen)), pane: u(new Vector4(...data.pane)), radius: u(data.radius),
        lamp: u(SET.lamp), spill: u(SET.spill * data.zoneMax), keyK: u(SET.key), keyOn: u(0), mirror: u(SET.mirror), core: u(SET.core), hot: u(SET.hot), halo: u(new Vector3(...SET.halo)), lines: u(SET.lines), pitch: u(2), grain: u(SET.grain), bend: u(SET.bend), inner: u(SET.inner), win: u(SET.window), dust: u(SET.dust), breath: u(0), band: u(0), noise: u(0), now: u(0)
    };
    const solid = (name, own = {}, fragment = SHAPE) => {
        const uniforms = { ...shared, press: u(0), turn: u(0), axis: u(new Vector2()), down: u(0), press1: u(0), mine: u(0), gloss: u(0), own: u(0), ...own };
        const mesh = new Mesh(shape(name), new ShaderMaterial({ glslVersion: GLSL3, vertexShader: SHAPE_VERT, fragmentShader: COMMON + fragment, uniforms }));
        mesh.frustumCulled = false;
        scene.add(mesh);
        return uniforms;
    };
    const plate = solid('plate'), ring = solid('ring', { gloss: u(1) }), copy = solid('copy', { mine: u(1), own: u(1) }), size = solid('lay', { mine: u(1) }), knob = solid('knob', { mine: u(2), axis: u(new Vector2(data.axis[0] - W / 2, H / 2 - data.axis[1])) });
    solid('glass', {}, GLASS);

    /* ---------- The words, and their glow ---------- */
    const flatCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), full = new BufferGeometry();
    full.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const pass = (fragment, uniforms) => { const mesh = new Mesh(full, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: FLAT_VERT, fragmentShader: COMMON + fragment, uniforms, depthTest: false, depthWrite: false })), own = new Scene(); mesh.frustumCulled = false; own.add(mesh); return { uniforms, draw(to) { renderer.setRenderTarget(to); renderer.render(own, flatCam); } }; };
    const target = (w, h) => new WebGLRenderTarget(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, format: RGBAFormat, type: UnsignedByteType, generateMipmaps: false });
    const phosphor = pass(PHOSPHOR, { text: u(null), last: u(null), k: u(new Vector2()), strike: u(0), open: u(1) }), blur = pass(BLUR, { from: u(null), step1: u(new Vector2()), gain: u(1) });
    const z = new Float32Array(15), spread = target(W / 2, H / 2), lit = pass(LIGHT, { zoneT: u(picture(pictures.zones)), zn: u(new Vector2(nx, ny)), z: u(z) });
    shared.lightT.value = spread.texture;

    const colors = Object.keys(TINT);
    const state = { color: mini.dataset.color, down: '', ready: mini.dataset.state === 'ready', still: false, tint: tintOf(mini.dataset.color), key: 0, head: [0, 0], look: [0, 0], open: 0, copy: 0, size: 0, angle: colors.indexOf(mini.dataset.color) * 36 };
    let words, wctx, wordsT, back, front, glow, scale = 0, unit = 1, want = new Array(nx * ny).fill(0), shownTurn = -1;
    const tiny = canvasOf(nx * 8, ny * 8), tctx = tiny.getContext('2d', { willReadFrequently: true });
    let dirty = true, born = null, last = null, drawn = -1e9, until = 0, blink = 0, gone = false, asked = 0, level = soft ? 2 : 0, slow = 0;

    function measure() {
        unit = parseFloat(mini.style.getPropertyValue('--k')) || 1;
        const ratio = win.devicePixelRatio || 1, s = Math.min(unit * ratio * (level > 1 && !screen.test ? Math.max(1, 1.5 / ratio) : ratio >= 2 ? 1 : 2), 4);
        if (Math.abs(s - scale) < .001) return;
        scale = s;
        renderer.setPixelRatio(1);
        renderer.setSize(Math.round(W * s), Math.round(H * s), false);
        [back, front, ...(glow || []).flat(), wordsT].forEach(t => t?.dispose());
        const w = Math.round(area[2] * s), h = Math.round(area[3] * s);
        words = canvasOf(w, h); wctx = words.getContext('2d');
        wordsT = Object.assign(new CanvasTexture(words), { colorSpace: NoColorSpace, generateMipmaps: false, minFilter: LinearFilter });
        back = target(w, h); front = target(w, h);
        glow = [1, 2.6, 6.5].map(px => { const q = Math.max(1, px * s); return [target(w / q, h / q), target(w / q, h / q)]; });
        shared.wordsT.value = wordsT; phosphor.uniforms.text.value = wordsT;
        ['g0', 'g1', 'g2'].forEach((name, i) => { shared[name].value = glow[i][1].texture; });
        shared.pitch.value = Math.max(2, Math.round(2 * s)) / s;
        dirty = true;
    }
    function write() {
        measure();
        paint(tube, wctx, area, unit, scale, blink % 2 === 0 || state.still);
        wordsT.needsUpdate = true;
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(words, 0, 0, tiny.width, tiny.height);
        const dots = tctx.getImageData(0, 0, tiny.width, tiny.height).data;
        want = want.map((_, i) => { let sum = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sum += dots[(((i / nx | 0) * 8 + y) * tiny.width + (i % nx) * 8 + x) * 4]; return sum / 64 / 255; });
    }

    function draw(now, step) {
        if (gl.isContextLost()) return;
        const dt = Math.min(step, 120), near = ms => state.still ? 1 : 1 - Math.exp(-dt / ms);
        if (canvas.parentElement !== mini) { mini.prepend(canvas); mini.dataset.live = 'yes'; dirty = true; }
        const fresh = dirty;
        if (dirty) { write(); dirty = false; }
        born ??= now;
        const warm = Math.min(1, Math.max(0, (now - born - 60) / 380));
        state.open = state.still ? 1 : warm * warm * (3 - 2 * warm);
        tintOf(state.color).forEach((v, i) => { state.tint[i] += (v - state.tint[i]) * near(70); });
        state.key += ((state.ready ? 1 : 0) - state.key) * near(state.ready ? 45 : 110);
        ['copy', 'size'].forEach(name => { state[name] += ((state.down === name) - state[name]) * near(state.down === name ? 22 : 55); });
        state.angle += (colors.indexOf(state.color) * 36 - state.angle) * near(60);
        state.look.forEach((v, i) => { state.head[i] += (v - state.head[i]) * near(160); });
        for (let i = 0; i < nx * ny; i++) { const goal = (want[i] ** .85) * state.open * 1.9; z[i] += (goal + Math.max(0, goal - z[i]) * (state.still ? 0 : .9) - z[i]) * near(goal > z[i] ? 40 : 190); }
        if (fresh || now < until || state.open < 1 || state.still || screen.test) {
            Object.assign(phosphor.uniforms.last, { value: front.texture });
            phosphor.uniforms.k.value.set(Math.exp(-dt / SET.fade) * (state.still ? 0 : 1), near(SET.settle));
            phosphor.uniforms.strike.value = state.still ? 0 : SET.strike;
            phosphor.uniforms.open.value = state.open;
            phosphor.draw(back);
            [back, front] = [front, back];
            let from = front;
            const soften = (a, to, x, y, gain) => { blur.uniforms.from.value = a.texture; blur.uniforms.step1.value.set(x / to.width, y / to.height); blur.uniforms.gain.value = gain; blur.draw(to); };
            glow.forEach(([a, b], i) => {
                const reach = [1.15, 1.35, 1.6][i];
                soften(from, a, reach, 0, i ? 1 : 1.5); soften(a, b, 0, reach, [1.25, 1.35, 1.5][i]);
                if (i) { soften(b, a, reach * 1.9, 0, 1); soften(a, b, 0, reach * 1.9, 1); }
                from = b;
            });
            lit.draw(spread);
        }
        // The knob: the picture of it at this angle
        const turn = Math.max(0, Math.min(turns.count - 1, Math.round(state.angle / turns.step)));
        if (turn !== shownTurn) { shownTurn = turn; kx.drawImage(pictures.turns, -(turn % turns.columns) * turns.w, -Math.floor(turn / turns.columns) * turns.h); knobT.needsUpdate = true; }
        knob.turn.value = -turn * turns.step * Math.PI / 180;
        copy.press.value = state.copy * 8; copy.press1.value = state.copy; copy.down.value = state.copy;
        size.press.value = state.size * 7; size.down.value = state.size;
        plate.down.value = Math.max(state.copy, state.size);
        shared.textT.value = front.texture;
        shared.tint.value.set(...state.tint); shared.head.value.set(...state.head); shared.keyOn.value = state.key * data.keyMax;
        ['breath', 'band', 'noise'].forEach(name => { shared[name].value = state.still ? 0 : SET[name]; });
        shared.now.value = (now % 1e6) / 1000;
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(scene, camera);
        screen.count++;
    }

    /* ---------- When to draw: on every change, and calmly at rest (as in js/mini-screen.js) ---------- */
    const typing = () => tube.querySelector('input:not([type="radio"]):focus');
    function loop(now) {
        asked = 0;
        if (gone || doc.hidden || screen.test) { last = null; return; }
        const busy = dirty || now < until, every = busy ? 0 : doc.hasFocus() ? REST : AWAY, beat = Math.floor(now / 530);
        if (beat !== blink) { blink = beat; if (typing()) { dirty = true; until = Math.max(until, now + 250); } }
        if (now - drawn >= every - 2) {
            if (busy && last !== null && now - last < 400) { slow = slow * .9 + (now - last) * .1; if (slow > 42 && level < 2) { level++; slow = 0; dirty = true; } }
            draw(now, last === null ? 16 : now - last);
            last = drawn = now;
        }
        if (state.still && !dirty && now >= until) return;
        if (level > 1 && now >= until && !dirty) { if (typing()) win.setTimeout(ask, 530); last = null; return; }
        ask();
    }
    const ask = () => { if (!asked && !gone) asked = win.requestAnimationFrame(loop); };
    const wake = (ms = 900) => { until = Math.max(until, win.performance.now() + ms); ask(); };
    const touch = () => { dirty = true; wake(); }, quiet = win.matchMedia('(prefers-reduced-motion: reduce)'), on = [];
    const listen = (what, names, run) => names.split(' ').forEach(name => { what.addEventListener(name, run); on.push(() => what.removeEventListener(name, run)); });
    listen(mini, 'input change focusin focusout pointerover pointerout click keyup scroll', touch);
    listen(doc, 'selectionchange visibilitychange', touch);
    listen(win, 'focus blur resize', touch);
    listen(doc, 'pointermove', event => {
        if (state.still) return;
        const box = mini.getBoundingClientRect(), side = (v, from, size) => Math.max(-1, Math.min(1, (v - from) / size * 2 - 1));
        state.look = [side(event.clientX, box.left, box.width), side(event.clientY, box.top, box.height)];
        wake(500);
    });
    listen(quiet, 'change', () => { state.still = quiet.matches; wake(); });
    listen(canvas, 'webglcontextlost', event => { event.preventDefault(); screen.lost?.(); });
    state.still = quiet.matches;

    const screen = {
        canvas, state, count: 0, test: false, soft, set3: shared, step: draw, blink: n => { blink = n; dirty = true; }, touch,
        set(part) { Object.assign(state, part); touch(); },
        stop() { gone = true; on.forEach(off => off()); canvas.remove(); delete mini.dataset.live; renderer.dispose(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
    await doc.fonts.load('16px Monofonto').catch(() => {});
    wake();
    return screen;
}
window.Mini3D = { make };
