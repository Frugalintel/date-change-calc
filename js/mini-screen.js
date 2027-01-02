/* THE SCREEN OF THE MINI WINDOW
   Draws the small device as light, in one WebGL picture:
     1. The words are read from the page's own elements (.tube) and painted into a text picture (red: how bright, blue: dark
        letters on a lit key). The elements stay where they
        are, see-through, and do all the work: typing, clicking, Tab, screen readers.
     2. Phosphor: new letters strike brighter and settle, old ones fade out.
     3. Two sizes of glow are made from that.
     4. The last step bends the picture over the bulging glass, adds the glass itself (its inner reflection, the window of the
        room, dust) and lights the rim and the keys by how bright each part of the screen is.
   The light on the device comes from js/mini-light/<layout>.js. Without WebGL the page keeps its plain look. */
const MiniScreen = (() => {
    // What sets the look
    const SET = {
        lamp: .62,          // the room's light on the housing
        spill: 2.1,         // the screen's light on the rim
        key: .8,            // the Copy key's own light
        core: 1.45,         // letters
        hot: .95,           // how white their middle is
        halo: [.48, .25, .17],   // glow close to a letter, round it, and all over the glass
        lines: .2,          // dark lines between the rows
        grain: .1,
        bend: .011,
        inner: .075,        // second image from the inside of the glass
        window: .06,        // the window of the room in the glass
        dust: .5,
        breath: .012, band: .018, noise: .012,      // at rest
        strike: 1.25, settle: 230, fade: 85,        // how much brighter a new letter is, and how fast it settles and goes, in ms
        caret: { on: 400, off: 280, hold: 520, fade: 28 },      // the cursor: lit, dark, steady after a key, and how fast it goes out
        press: { hold: 110, down: 20, up: 48, words: 170, flash: 190 }      // keys: shortest press, speed down and up, change of the words, flash after copying
    };
    const REST = 1000 / 24, AWAY = 1000 / 12;       // time between pictures at rest, and while another program is in front
    const MARGIN = 14;                              // room for the glow round the words, in px of the device

    const VERT = `#version 300 es
in vec2 a; out vec2 uv; uniform float flip; void main(){ uv=a*.5+.5; if(flip>.5) uv.y=1.-uv.y; gl_Position=vec4(a,0,1); }`;
    const HEAD = '#version 300 es\nprecision highp float; in vec2 uv; out vec4 o;\n';
    // r: all that glows now. g: what has glowed for a while, so the difference is what is new. b: the words alone. a: the cursor alone,
    // which goes out faster than letters do and turns a letter under it dark
    const PHOSPHOR = HEAD + `uniform sampler2D text, last; uniform vec2 k; uniform vec4 caret; uniform float strike, open, caretOn, caretK; void main(){
        vec2 q=uv; float y=(uv.y-.5)/max(open,.004)+.5; q.y=y; float on=step(abs(y-.5),.5);
        float t=texture(text,q).r*on; t=min(1.,t+(1.-open)*.8*on*step(.02,1.-open)); vec4 b=texture(last,uv);
        float held=b.g*2.; float g=mix(held,t,k.y); float want=(t+strike*max(0.,t-held))*.44, w=max(want,b.b*k.x-.003);
        vec2 in1=step(caret.xy,q)*step(q,caret.zw); float c=max(in1.x*in1.y*on*caretOn*.5,b.a*caretK-.004); o=vec4(max(w*(1.-min(1.,c*2.)),c*(1.-.9*min(1.,t))),g*.5,w,c); }`;
    const BLUR = HEAD + `uniform sampler2D from; uniform vec2 step1; uniform float gain; void main(){ float s=texture(from,uv).r*.2270270;
        s+=(texture(from,uv+step1*1.3846154).r+texture(from,uv-step1*1.3846154).r)*.3162162; s+=(texture(from,uv+step1*3.2307692).r+texture(from,uv-step1*3.2307692).r)*.0702703; o=vec4(min(s*gain,1.)); }`;
    // The light of the screen on everything round it: each part of the screen has its own light picture, added up by how bright it is
    const LIGHT = HEAD + `uniform sampler2D zoneT; uniform vec2 zn; uniform float z[15]; void main(){ vec2 p=vec2(uv.x,1.-uv.y), e=.5*zn/vec2(textureSize(zoneT,0)); p=clamp(p,e,1.-e);
        float sum=0.; for(int i=0;i<int(zn.x*zn.y);i++){ float v=texture(zoneT,(vec2(float(i%int(zn.x)),float(i/int(zn.x)))+p)/zn).r; sum+=v*v*z[i]; }
        float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(sqrt(sum*.25)+d/255.); }`;
    const LAST = HEAD + `
uniform sampler2D lampT, downT, capsT, lightT, keyT, textT, wordsT, g0, g1, g2, dustT;
uniform vec2 size, head; uniform vec4 glass, seen, tube, pane; uniform vec3 tint; uniform float keyOn, lamp, spill, keyK, core, hot, lines, pitch, grain, bend, inner, win, dust, breath, band, noise, now, radius;
uniform vec3 halo, split; uniform vec4 keyBox; uniform vec2 press; uniform float swap, flash;
vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec3 srgb(vec3 c){ c=max(c,0.); c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c)); return mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c)); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ return h2(p.xy+p.z*17.13); }
float box(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
// the room in the glass: a window with blinds, and a little light from the ceiling. d is where the glass looks
float room(vec2 d){
    vec2 w=(d-pane.xy)/pane.zw; w.x+=w.y*.12; float e=.16;
    float pane=smoothstep(1.+e,1.-e,abs(w.x))*smoothstep(1.+e,1.-e,abs(w.y));
    pane*=1.-.85*smoothstep(.10,.04,abs(w.x+.02)); pane*=.62+.38*smoothstep(-.5,.5,sin(w.y*19.)); pane*=.75+.35*smoothstep(1.,-1.,w.y);
    float top=exp(-pow((d.y+.93)/.10,2.))*.3*smoothstep(.95,.2,abs(d.x-.1));
    float door=smoothstep(.05,.0,abs(d.x+.86)-.02)*smoothstep(.55,.1,abs(d.y-.1))*.2;
    return pane+top+door; }
void main(){
    vec2 p=vec2(uv.x,1.-uv.y)*size, duv=p/size; float side=smoothstep(-1.5,1.5,dot(p,split.xy)-split.z), down=mix(press.y,press.x,side); vec4 L=texture(lampT,duv); if(down>0.) L.rgb=mix(L.rgb,texture(downT,duv).rgb,down); float m=L.a;
    vec3 col=lin(L.rgb)*lamp;
    if(m<.999){ float v=texture(lightT,uv).r, li=v*v*4.;
        float kv=texture(keyT,duv).r, hole=box(p,keyBox.xy,keyBox.zw,7.); kv*=1.-press.x*.8*smoothstep(-2.6,-.9,hole)*smoothstep(7.,2.,hole); kv*=(1.-.14*press.x)*(1.+.22*flash); col+=tint*(li*spill+kv*kv*keyOn*keyK); col+=vec3(.5,.55,.5)*pow(kv*kv*keyOn,2.)*.16;
        // what is printed on the keys
        vec3 cap=texture(capsT,duv-vec2(0.,1.5*down)/size).rgb; col=mix(col,mix(vec3(.49,.51,.38),vec3(.004,.006,.005),keyOn),(cap.g*smoothstep(.42,0.,swap)+cap.r*smoothstep(.42,1.,swap))*side); col=mix(col,vec3(.84,.80,.64),cap.b*(1.-side)); }
    if(m>.001){
        vec2 n=clamp((p-glass.xy)/glass.zw,-1.,1.), a=pow(abs(n),vec2(2.6)), s=24.*2.6*pow(abs(n),vec2(1.6))*sign(n)/glass.zw*(1.-a.yx);
        vec3 N=normalize(vec3(s,1.)); float sd=-box(p,seen.xy,seen.zw,radius);
        vec2 c=p-glass.xy, q=glass.xy+c*(1.+bend*(n.yx*n.yx)*1.3+bend*.25*n*n-bend*.35); q-=head*.5*(1.-a.x*a.y);
        vec2 t=(q-tube.xy)/tube.zw; vec2 tt=vec2(t.x,1.-t.y); float in1=step(abs(t.x-.5),.5)*step(abs(t.y-.5),.5);
        float I=texture(textT,tt).r/.44*in1, b0=texture(g0,tt).r, b1=texture(g1,tt).r, b2=texture(g2,tt).r;
        float row=.5+.5*cos(6.28318*q.y/pitch), wide=b1*.5+b2;
        float live=1.+breath*sin(now*1.7)+band*exp(-pow((fract(now*.11)*1.5-.25-duv.y)/.09,2.));
        float dots=1.-grain*h2(floor(q*2.)); float beam=I*(1.-lines*row*(1.-.35*min(I,1.)))*dots;
        float shade=smoothstep(-.5,11.,sd); shade=.25+.75*shade;
        vec3 light=tint*beam*core+mix(tint,vec3(1.),.55)*pow(min(beam,2.),2.)*hot*(.12+1.25*b0*b0);
        light+=tint*(b0*halo.x+b1*halo.y+b2*halo.z)*(.94+.06*row);
        light+=tint*.0045*(1.-.6*dot(n,n)*.5)+vec3(.0016,.0019,.0018)*lamp*3.;
        vec3 w=texture(wordsT,tt).rgb; light*=live*shade*(1.-.86*max(0.,w.b-w.r)*in1);
        // the inside of the glass throws a second, soft image
        vec2 t2=tt+vec2(.9+head.x*.9,-3.6+head.y*.9)/tube.zw*vec2(1.,1.); light+=mix(tint,vec3(1.),.15)*texture(g0,t2).r*inner*shade;
        // the front of the glass shows the room
        vec2 d=n*(1.-.16*n.yx*n.yx*min(vec2(1.),glass.wz/glass.zw))-head*vec2(.05,.035); float fres=1.+5.*pow(1.-N.z,1.5); float r=room(d);
        light+=vec3(.78,.9,1.)*r*win*fres*lamp*1.5;
        // dust and a wiped place, only where light falls on them
        vec2 du=texture(dustT,duv).rg; light+=(vec3(.8,.9,1.)*(r*.10+.012)*lamp+tint*wide*.16)*(du.r*.9+du.g*.35)*dust;
        // where the glass meets the rim: a dark gap, and its edge catches the light
        float line=smoothstep(1.3,0.,abs(sd-1.9))*.9+smoothstep(4.,0.,abs(sd-4.5))*.25; light+=(tint*(wide*.9+.006)+vec3(.02,.022,.025)*lamp*smoothstep(-.2,1.,n.y*.7+n.x*.5))*line;
        light*=smoothstep(-.6,1.1,sd)*.96+.04;
        light*=1.+noise*(h3(vec3(gl_FragCoord.xy,fract(now*7.)*91.))-.5)*2.;
        col=mix(col,light,m); }
    o=vec4(srgb(col)+(h3(vec3(gl_FragCoord.xy,3.))-.5)/255.,1.); }`;

    const load = src => new Promise((done, fail) => { const img = new Image(); img.onload = () => done(img); img.onerror = fail; img.src = src; });
    const rgb = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
    const TINT = { green: [151, .89, .55], amber: [36, 1, .58], blue: [204, .9, .66], white: [150, .08, .9] };
    const linear = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    const tintOf = color => rgb(...TINT[color]).map(linear);

    /* ---------- The words: read from the elements, painted in shades of gray (how hard the beam hits) ---------- */

    // What is still to be typed of MM/DD/YYYY
    function rest(text) {
        if (!/^\d{0,2}(\/\d{0,2}(\/\d{0,4})?)?$/.test(text)) return '';
        const parts = text.split('/'), now = parts.length - 1;
        return ['MM', 'DD', 'YYYY'].slice(now).map((part, i) => i ? part : part.slice(parts[now].length)).join('/');
    }
    // Gives back where the cursor is, as parts of the picture counted from its lower left corner
    function paint(tube, ctx, area, unit, scale) {
        let caret = null;
        const win = tube.ownerDocument.defaultView, doc = tube.ownerDocument, base = tube.parentElement.getBoundingClientRect();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        // from px of the window to px of the picture
        const s = scale / unit;
        ctx.setTransform(s, 0, 0, s, -(base.left * s + area[0] * scale), -(base.top * s + area[1] * scale));
        ctx.textBaseline = 'alphabetic';
        const clear = color => color === 'transparent' || /[,/] ?0\)$/.test(color);
        const words = (text, x, top, height, style, clip) => {
            ctx.font = `${style.fontSize} ${style.fontFamily}`;
            const size = ctx.measureText('x'), up = size.fontBoundingBoxAscent, down = size.fontBoundingBoxDescent;
            ctx.fillStyle = style.color;
            if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(clip.left, clip.top - 2, clip.width, clip.height + 4); ctx.clip(); }
            ctx.fillText(text, x, top + (height - up - down) / 2 + up);
            if (clip) ctx.restore();
        };
        const visit = el => {
            if (el.nodeName === 'OPTION' || !el.checkVisibility({ visibilityProperty: true })) return;
            const style = win.getComputedStyle(el), box = el.getBoundingClientRect(), input = el.matches('input:not([type="radio"])'), select = el.nodeName === 'SELECT';
            if (el.matches('input[type="radio"]')) return;
            if (!clear(style.backgroundColor)) { ctx.fillStyle = style.backgroundColor; ctx.fillRect(box.left, box.top, box.width, box.height); }
            const edge = (side, x, y, w, h) => { if (parseFloat(style[`border${side}Width`]) && style[`border${side}Style`] !== 'none' && !clear(style[`border${side}Color`])) { ctx.fillStyle = style[`border${side}Color`]; ctx.fillRect(x, y, w, h); } };
            const fine = Math.max(1, unit * .9);
            edge('Top', box.left, box.top, box.width, fine); edge('Bottom', box.left, box.bottom - fine, box.width, fine);
            edge('Left', box.left, box.top, fine, box.height); edge('Right', box.right - fine, box.top, fine, box.height);
            if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth)) { const gap = parseFloat(style.outlineOffset) + fine / 2; ctx.strokeStyle = style.outlineColor; ctx.lineWidth = fine; ctx.strokeRect(box.left - gap, box.top - gap, box.width + 2 * gap, box.height + 2 * gap); }
            if (style.textDecorationLine.includes('underline')) { ctx.fillStyle = style.color; const pad = [parseFloat(style.paddingLeft), parseFloat(style.paddingRight), parseFloat(style.paddingBottom)]; if (el.parentElement.className === 'days') { const r = doc.createRange(); r.selectNodeContents(el); const t = r.getBoundingClientRect(); ctx.fillRect(t.left, t.bottom - fine, t.width, fine); } else ctx.fillRect(box.left + pad[0], box.bottom - pad[2], box.width - pad[0] - pad[1], fine); }
            if (select) {
                const text = el.selectedOptions[0]?.textContent || '', x = box.left + parseFloat(style.paddingLeft);
                words(text, x, box.top, box.height, style);
                const size = parseFloat(style.fontSize), w = size * .5, ax = x + ctx.measureText(text).width + size * .35, ay = box.top + box.height / 2 - w * .2;
                ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + w, ay); ctx.lineTo(ax + w / 2, ay + w * .62); ctx.fill();
                return;
            }
            if (input) {
                const focused = doc.activeElement === el, text = el.value, x = box.left - el.scrollLeft;
                const ghost = focused && el.dataset.date ? rest(text) : '';
                if (text) words(text, x, box.top, box.height, style, box);
                if (ghost) { ctx.font = `${style.fontSize} ${style.fontFamily}`; words(ghost, x + ctx.measureText(text).width, box.top, box.height, { fontSize: style.fontSize, fontFamily: style.fontFamily, color: '#585858' }); }
                else if (!text && el.placeholder) { const hint = win.getComputedStyle(el, '::placeholder'); words(el.placeholder, box.left, box.top, box.height, { fontSize: hint.fontSize, fontFamily: style.fontFamily, color: hint.color }); }
                if (!focused) return;
                ctx.font = `${style.fontSize} ${style.fontFamily}`;
                const at = n => x + ctx.measureText(text.slice(0, n)).width, from = at(el.selectionStart), to = at(el.selectionEnd), size = parseFloat(style.fontSize), top = box.top + (box.height - size * 1.06) / 2, tall = size * 1.06;
                if (to > from) {
                    ctx.save(); ctx.beginPath(); ctx.rect(box.left, box.top - 2, box.width, box.height + 4); ctx.clip();
                    ctx.fillStyle = style.caretColor; ctx.fillRect(from, top, to - from, tall);
                    ctx.beginPath(); ctx.rect(from, top, to - from, tall); ctx.clip();
                    words(text, x, box.top, box.height, { fontSize: style.fontSize, fontFamily: style.fontFamily, color: '#00f' });
                    ctx.restore();
                } else if (doc.hasFocus()) {
                    // A block behind the last letter, a line between two letters
                    const [left, w] = el.selectionEnd === text.length ? [from + unit * .4, ctx.measureText('0').width - unit * .4] : [from - unit * .75, Math.max(1.5, unit * 1.5)];
                    const across = v => ((v - base.left) / unit - area[0]) / area[2], up = v => 1 - ((v - base.top) / unit - area[1]) / area[3];
                    caret = [across(left), up(top + tall), across(left + w), up(top)];
                }
                return;
            }
            for (const child of el.childNodes) {
                if (child.nodeType === 1) visit(child);
                else if (child.nodeType === 3 && child.data.trim()) {
                    const range = doc.createRange(), line = [];
                    range.selectNodeContents(child);
                    if (range.getClientRects().length < 2) { const r = range.getBoundingClientRect(), lead = child.data.length - child.data.trimStart().length; words(lead ? child.data.trim() : child.data.trimEnd(), r.left, r.top, r.height, style); continue; }
                    // Words on two lines: found word by word
                    for (const match of child.data.matchAll(/\S+/g)) { range.setStart(child, match.index); range.setEnd(child, match.index + match[0].length); const r = range.getBoundingClientRect(); line.push([match[0], r]); }
                    line.forEach(([word, r]) => words(word, r.left, r.top, r.height, style));
                }
            }
        };
        for (const child of tube.children) visit(child);
        return caret;
    }

    // When the cursor is lit: steady while keys are pressed, then blinking. `since` is the time of the last key
    const blinkAt = (now, since) => { const { on, off, hold } = SET.caret, t = now - since - hold; return t < 0 || t % (on + off) >= off; };
    const nextBlink = (now, since) => { const { on, off, hold } = SET.caret, t = now - since - hold; if (t < 0) return -t; const p = t % (on + off); return p < off ? off - p : on + off - p; };

    /* ---------- The words on the keys. They are printed on them, so they move with them ---------- */

    // A picture as big as the device. red: what the Copy key says now, green: what it said before, blue: the sign on the layout key
    function caps(mini, scale, w, h) {
        const doc = mini.ownerDocument, canvas = Object.assign(doc.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) }), ctx = canvas.getContext('2d');
        let now = null, before = [], said = '';
        // `unit` is how many px of the window one px of the device is. True when something has changed
        return { canvas, draw(unit) {
            const win = doc.defaultView, base = mini.getBoundingClientRect(), place = r => [(r.left - base.left) / unit, (r.top - base.top) / unit, r.width / unit, r.height / unit];
            const words = [...mini.querySelectorAll('.copy > *')].filter(el => el.textContent).map(el => {
                const range = doc.createRange(), style = win.getComputedStyle(el); range.selectNodeContents(el);
                return [el.textContent, parseFloat(style.fontSize) / unit, style.fontFamily, ...place(range.getBoundingClientRect())];
            });
            const svg = mini.querySelector('.size svg'), sign = [svg.querySelector('path').getAttribute('d'), ...place(svg.getBoundingClientRect())], text = JSON.stringify(words), all = text + sign;
            if (all === said) return false;
            const only = list => list.map(w => w[0]).join(), changed = now && only(now) !== only(words);      // not when only the size changes
            if (changed) before = now;
            now = words; said = all;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'lighter'; ctx.textBaseline = 'alphabetic';
            [[now, '#f00'], [before, '#0f0']].forEach(([list, color]) => list.forEach(([t, size, family, x, y, , high]) => {
                ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.font = `${size}px ${family}`; ctx.fillStyle = color;
                const m = ctx.measureText('x'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
                ctx.fillText(t, x, y + (high - up - down) / 2 + up);
            }));
            const [d, x, y, wide] = sign, k = wide / 24 * scale;
            ctx.setTransform(k, 0, 0, k, x * scale, y * scale); ctx.strokeStyle = '#00f'; ctx.lineWidth = 1.8; ctx.lineJoin = 'miter'; ctx.stroke(new (win.Path2D)(d));
            return changed ? 'words' : true;
        } };
    }
    // How far each key is down. A short click still goes all the way, so the movement is always whole
    function pressing(state, now, near) {
        const { hold, down, up } = SET.press;
        if (state.pushed && !state.since) state.since = now;      // pressed and let go between two pictures
        if (state.down) { if (state.pushed !== state.down || state.up) state.since = now; state.pushed = state.down; state.up = false; }
        else if (state.pushed) { state.up = true; if (now - state.since > hold) state.pushed = ''; }
        ['copy', 'size'].forEach(name => { const to = state.pushed === name ? 1 : 0; state[name] += (to - state[name]) * near(to ? down : up); if (Math.abs(to - state[name]) < .004) state[name] = to; });
        return Boolean(state.pushed) || state.copy > 0 || state.size > 0;
    }

    /* ---------- Dust, tiny scratches and the trace of a cloth ---------- */

    function dustPicture(w, h) {
        const c = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }), x = c.getContext('2d');
        let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < w * h / 190; i++) { const a = .1 + r() ** 3 * .9; x.fillStyle = `rgba(255,0,0,${a})`; x.beginPath(); x.ellipse(r() * c.width, r() * c.height, .35 + r() * .8, .35 + r() * .5, r() * 3, 0, 7); x.fill(); }
        x.lineCap = 'round';
        for (let i = 0; i < 16; i++) { const px = r() * c.width, py = r() * c.height, a = r() * 6.3, l = 4 + r() * 16; x.strokeStyle = `rgba(255,0,0,${.15 + r() * .35})`; x.lineWidth = .6; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + r() * 4, py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
        for (let i = 0; i < 46; i++) { const y = c.height * (.2 + i * .013); x.strokeStyle = `rgba(0,255,0,${.05 + r() * .22})`; x.lineWidth = 1 + r() * 5; x.beginPath(); x.moveTo(c.width * (.1 + r() * .1), y + 60 + r() * 9); x.bezierCurveTo(c.width * .4, y - 40, c.width * .7, y - 46 + r() * 9, c.width * (.8 + r() * .12), y + 30); x.stroke(); }
        return c;
    }

    /* ---------- One screen ---------- */

    async function make(mini, data) {
        const tube = mini.querySelector('.tube'), doc = mini.ownerDocument, win = doc.defaultView;
        const canvas = Object.assign(doc.createElement('canvas'), { className: 'screen' });
        canvas.setAttribute('aria-hidden', 'true');
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
        if (!gl) return null;
        const pictures = Object.fromEntries(await Promise.all(Object.entries(data.pictures).map(async ([name, src]) => [name, await load(src)])));
        const info = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|software|llvmpipe|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');

        const programs = {};
        const quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        for (const [name, code] of Object.entries({ PHOSPHOR, BLUR, LIGHT, LAST })) {
            const program = gl.createProgram();
            [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, code]].forEach(([kind, text]) => { const shader = gl.createShader(kind); gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader); });
            gl.bindAttribLocation(program, 0, 'a');
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('mini screen:', gl.getProgramInfoLog(program), gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n')); return null; }
            const at = {};
            for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const u = gl.getActiveUniform(program, i); at[u.name.replace('[0]', '')] = [gl.getUniformLocation(program, u.name), u.type]; }
            programs[name] = { program, at };
        }
        function use(name, values) {
            const { program, at } = programs[name];
            gl.useProgram(program);
            let unit = 0;
            for (const [key, value] of Object.entries(values)) {
                if (!at[key]) continue;
                const [place, type] = at[key];
                if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, value); gl.uniform1i(place, unit++); }
                else if (type === gl.FLOAT) Array.isArray(value) ? gl.uniform1fv(place, value) : gl.uniform1f(place, value);
                else if (type === gl.FLOAT_VEC2) gl.uniform2fv(place, value);
                else if (type === gl.FLOAT_VEC3) gl.uniform3fv(place, value);
                else gl.uniform4fv(place, value);
            }
        }
        const texture = (source, flip) => {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
            if (source) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, Boolean(flip)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); }
            return t;
        };
        const target = (w, h) => {
            const t = texture();
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            const f = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, f);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
            return { t, f, w, h };
        };
        const into = (to, name, values) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); use(name, { flip: 0, ...values }); gl.drawArrays(gl.TRIANGLES, 0, 3); };

        /* Keys that are down and the knob are patches in the picture of the device */
        const face = Object.assign(doc.createElement('canvas'), { width: pictures.device.width, height: pictures.device.height }), fx = face.getContext('2d', { willReadFrequently: true });
        const mask = (() => { fx.drawImage(pictures.glass, 0, 0, face.width, face.height); return fx.getImageData(0, 0, face.width, face.height).data.filter((_, i) => i % 4 === 0); })();
        const faceT = texture(), downT = texture(), capsT = texture(), zoneT = texture(pictures.zones), spread = target(data.w / 2, data.h / 2), keyT = texture(pictures.key), dustT = texture(dustPicture(data.w, data.h));
        let worn = '';
        function wearFace() {
            if (state.color === worn) return;
            worn = state.color;
            fx.drawImage(pictures.device, 0, 0);
            const patch = name => { const box = data.patches[name]; if (pictures[name]) fx.drawImage(pictures[name], box[0], box[1]); };
            const turn = Object.keys(TINT).indexOf(state.color);
            if (turn) patch(`knob${turn}`);
            // Keys up, and both keys down
            [faceT, downT].forEach((to, i) => {
                if (i) { patch('size'); patch('copy'); }
                const all = fx.getImageData(0, 0, face.width, face.height);
                for (let j = 0; j < mask.length; j++) all.data[j * 4 + 3] = mask[j];
                gl.bindTexture(gl.TEXTURE_2D, to);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, all);
            });
        }

        const style = win.getComputedStyle(mini), number = name => parseFloat(style.getPropertyValue(name));
        const area = [number('--x') - MARGIN, number('--y') - MARGIN, number('--tw') + 2 * MARGIN, number('--th') + 2 * MARGIN];
        // The Copy key, and the line between the two keys
        const keyAt = ['--bx', '--by', '--bw', '--bh'].map(name => parseFloat(win.getComputedStyle(mini.querySelector('.copy')).getPropertyValue(name))), sizeAt = ['--bx', '--by', '--bw', '--bh'].map(name => parseFloat(win.getComputedStyle(mini.querySelector('.size')).getPropertyValue(name)));
        const keyBox = [keyAt[0] + keyAt[2] / 2, keyAt[1] + keyAt[3] / 2, keyAt[2] / 2, keyAt[3] / 2], split = mini.dataset.layout === 'wide' ? [0, -1, -(keyAt[1] + keyAt[3] + sizeAt[1]) / 2] : [1, 0, (sizeAt[0] + sizeAt[2] + keyAt[0]) / 2];
        const [nx, ny] = data.zones, z = new Array(15).fill(0);
        const state = { color: mini.dataset.color, down: '', ready: mini.dataset.state === 'ready', still: false, tint: tintOf(mini.dataset.color), key: 0, head: [0, 0], look: [0, 0], open: 0, copy: 0, size: 0, swap: 1, flash: 0, calm: 1 };
        let print, caret = null, typed = 0, lit = true, forced = null, words, wctx, wordsT, back, front, glow, scale = 0, unit = 1, tiny, tctx, want = new Array(nx * ny).fill(0);
        let dirty = true, born = null, last = null, drawn = -1e9, until = 0, gone = false, asked = 0, level = soft ? 2 : 0, slow = 0;

        function measure() {
            const k = parseFloat(mini.style.getPropertyValue('--k')) || 1, ratio = win.devicePixelRatio || 1;
            unit = k;
            // At least two dots for each px of the monitor, so letters stay crisp on the bend. Weak machines get one
            const s = Math.min(k * ratio * (level > 1 && !screen.test ? Math.max(1, 1.5 / ratio) : ratio >= 2 ? 1 : 2), 4);
            if (Math.abs(s - scale) < .001) return;
            scale = s;
            canvas.width = Math.round(data.w * s); canvas.height = Math.round(data.h * s);
            [back, front, ...(glow || []).flat()].filter(Boolean).forEach(({ t, f }) => { gl.deleteTexture(t); gl.deleteFramebuffer(f); });
            if (wordsT) gl.deleteTexture(wordsT);
            const w = Math.round(area[2] * s), h = Math.round(area[3] * s);
            words = Object.assign(doc.createElement('canvas'), { width: w, height: h }); wctx = words.getContext('2d');
            tiny = Object.assign(doc.createElement('canvas'), { width: nx * 8, height: ny * 8 }); tctx = tiny.getContext('2d', { willReadFrequently: true });
            wordsT = texture(); back = target(w, h); front = target(w, h);
            const part = px => { const q = Math.max(1, px * s); return [target(Math.ceil(w / q), Math.ceil(h / q)), target(Math.ceil(w / q), Math.ceil(h / q))]; };
            glow = [part(1), part(2.6), part(6.5)];
            print = caps(mini, s, data.w, data.h);
            dirty = true;
        }
        function write() {
            measure();
            caret = paint(tube, wctx, area, unit, scale);
            gl.bindTexture(gl.TEXTURE_2D, wordsT);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            const printed = print.draw(unit);
            if (printed) { gl.bindTexture(gl.TEXTURE_2D, capsT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print.canvas); if (printed === 'words') state.swap = 0; }
            // How bright each part of the screen is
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
            wearFace();
            born ??= now;
            const t = now - born;
            state.open = state.still ? 1 : Math.min(1, Math.max(0, (t - 60) / 380)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (t - 60) / 380)));
            tintOf(state.color).forEach((v, i) => { state.tint[i] += (v - state.tint[i]) * near(70); });
            if (pressing(state, now, near)) until = Math.max(until, now + 60);
            state.swap = state.still ? 1 : Math.min(1, state.swap + dt / SET.press.words);      // the old words go out, then the new ones come
            state.flash -= state.flash * near(SET.press.flash);
            state.calm += ((mini.dataset.dates ? .3 : 1) - state.calm) * near(90);      // the window in the glass gives way to the small days of the calendar
            state.key += ((state.ready ? 1 : 0) - state.key) * near(state.ready ? 45 : 110);
            state.look.forEach((v, i) => { state.head[i] += (v - state.head[i]) * near(160); });
            for (let i = 0; i < nx * ny; i++) {
                const goal = (want[i] ** .85) * state.open * 1.9;
                z[i] += (goal + Math.max(0, goal - z[i]) * (state.still ? 0 : .9) - z[i]) * near(goal > z[i] ? 40 : 190);
            }
            if (fresh || now < until || screen.test || state.open < 1 || state.still) {
                into(back, 'PHOSPHOR', { text: wordsT, last: front.t, k: [Math.exp(-dt / SET.fade) * (state.still ? 0 : 1), near(SET.settle)], strike: state.still ? 0 : SET.strike, open: state.open, caret: caret || [2, 2, 2, 2], caretOn: forced ?? (lit || state.still) ? 1 : 0, caretK: state.still || level > 1 ? 0 : Math.exp(-dt / SET.caret.fade) });
                [back, front] = [front, back];
                let from = front;
                glow.forEach(([a, b], i) => {
                    const reach = [1.15, 1.35, 1.6][i];
                    into(a, 'BLUR', { from: from.t, step1: [reach / a.w, 0], gain: i ? 1 : 1.5 });
                    into(b, 'BLUR', { from: a.t, step1: [0, reach / a.h], gain: [1.25, 1.35, 1.5][i] });
                    if (i) { into(a, 'BLUR', { from: b.t, step1: [reach * 1.9 / a.w, 0], gain: 1 }); into(b, 'BLUR', { from: a.t, step1: [0, reach * 1.9 / a.h], gain: 1 }); }
                    from = b;
                });
            }
            const rest = state.still ? 0 : 1, sec = (now % 1e6) / 1000;
            if (fresh || now < until || state.still || screen.test) into(spread, 'LIGHT', { zoneT, zn: [nx, ny], z });
            into(null, 'LAST', {
                lampT: faceT, downT, capsT, press: [state.copy, state.size], swap: state.swap, flash: state.flash, keyBox, split, lightT: spread.t, keyT, textT: front.t, wordsT, pane: data.pane, g0: glow[0][1].t, g1: glow[1][1].t, g2: glow[2][1].t, dustT,
                size: [data.w, data.h], head: state.head, glass: data.glass, seen: data.seen, radius: data.radius, tube: area, tint: state.tint, keyOn: state.key * data.keyMax, keyK: SET.key,
                lamp: SET.lamp, spill: SET.spill * data.zoneMax, core: SET.core, hot: SET.hot, halo: SET.halo, lines: SET.lines, pitch: Math.max(2, Math.round(2 * scale)) / scale, grain: SET.grain, bend: SET.bend, inner: SET.inner,
                win: SET.window * state.calm, dust: SET.dust, breath: SET.breath * rest, band: SET.band * rest, noise: SET.noise * rest, now: sec
            });
            screen.count++;
        }

        function loop(now) {
            asked = 0;
            if (gone || doc.hidden || screen.test) { last = null; return; }
            const busy = dirty || now < until, every = busy ? 0 : doc.hasFocus() ? REST : AWAY;
            // The cursor goes on and off by itself, the words need no new picture for that
            if (caret && !state.still && lit !== blinkAt(now, typed)) { lit = !lit; until = Math.max(until, now + (level > 1 ? 30 : 130)); drawn = -1e9; }
            if (now - drawn >= every - 2) {
                // Pictures that come too slowly: fewer of them, then only when something changes
                if (busy && last !== null && now - last < 400) { slow = now - last > 42 ? slow + 1 : Math.max(0, slow - 2); if (slow > 14 && level < 2) { level++; slow = 0; dirty = true; } }
                draw(now, last === null ? 16 : now - last);
                last = drawn = now;
            }
            if (state.still && !dirty && now >= until) return;
            if (level > 1 && now >= until && !dirty) { if (caret) win.setTimeout(ask, nextBlink(now, typed) + 4); last = null; return; }
            ask();
        }
        const ask = () => { if (!asked && !gone) asked = win.requestAnimationFrame(loop); };
        function wake(ms = 900) { until = Math.max(until, win.performance.now() + ms); ask(); }

        const quiet = win.matchMedia('(prefers-reduced-motion: reduce)');
        const calm = () => { state.still = quiet.matches; wake(); };
        const touch = () => { dirty = true; wake(); };
        const key = () => { typed = win.performance.now(); lit = true; };
        const move = event => {
            if (state.still) return;
            const box = mini.getBoundingClientRect();
            state.look = [Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1)), Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1))];
            wake(500);
        };
        const on = [];
        const listen = (what, names, run) => names.split(' ').forEach(name => { what.addEventListener(name, run); on.push(() => what.removeEventListener(name, run)); });
        listen(mini, 'input change focusin focusout pointerover pointerout click keyup scroll', touch);
        listen(mini, 'input focusin keydown pointerdown', key);
        listen(doc, 'selectionchange visibilitychange', touch);
        listen(win, 'focus blur resize', touch);
        listen(doc, 'pointermove', move);
        listen(quiet, 'change', calm);
        listen(canvas, 'webglcontextlost', event => { event.preventDefault(); screen.lost?.(); });
        state.still = quiet.matches;

        const screen = {
            canvas, state, count: 0, test: false, soft, set: SET, step: (now, dt) => draw(now, dt), blink: n => { forced = n % 2 === 0; dirty = true; },
            touch,
            set(part) { Object.assign(state, part); touch(); },
            stop() { gone = true; on.forEach(off => off()); canvas.remove(); delete mini.dataset.live; gl.getExtension('WEBGL_lose_context')?.loseContext(); }
        };
        await doc.fonts.load('16px Monofonto').catch(() => {});
        // The elements are measured in gray shades from here on, still under their plain look
        wake();
        return screen;
    }
    return { make, paint, caps, pressing, blinkAt, nextBlink, dustPicture, load, tintOf, SET, TINT };      // the parts are used by js/mini-3d.js too
})();
