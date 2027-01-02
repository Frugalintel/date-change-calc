/* THE MINI WINDOW AS REAL SHAPES (test), made with Three.js. Source of js/mini-3d.js.
   Housing, well, glass, keys and knob are meshes with physical (PBR) materials: each has its color, roughness, metalness and
   fine bumps in pictures made in Blender, seen from the front. Worked out live: the highlights of the lamps, the room mirrored in
   glass, metal and plastic, the words and their light, their mirror image in the black rim, the keys and the knob.
   Worked out in Blender: the soft light of the room (a light map) and how each part of the screen lights what is round it.
   The words are read from the page by the same code as in js/mini-screen.js. */
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, MeshPhysicalMaterial, MeshBasicMaterial, BoxGeometry, PlaneGeometry, LatheGeometry, AdditiveBlending, BackSide, DoubleSide, Group, PMREMGenerator, CubeCamera, WebGLCubeRenderTarget, HalfFloatType, LinearMipmapLinearFilter, NoToneMapping, GLSL3, Texture, CanvasTexture, WebGLRenderTarget, LinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';

const SET = {
    lamp: .72, spill: .75, key: .8,
    core: 1.5, hot: 1, halo: [.48, .26, .18],
    lines: .2, grain: .1, bend: .010,
    mirror: 3,                // the words in the rim
    inner: .075, window: .46, dust: .55,
    breath: .012, band: .018, noise: .012,
    bulb: { rest: .15, on: 1, cast: 1.5, halo: .6 }      // the color lamps: the three that are not chosen, the chosen one, its light on the housing, its glow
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
const PHOSPHOR = `in vec2 vUv; out vec4 o; uniform sampler2D text, last; uniform vec2 k; uniform vec4 caret; uniform float strike, open, caretOn, caretK; void main(){
    float y=(vUv.y-.5)/max(open,.004)+.5, on=step(abs(y-.5),.5), t=texture(text,vec2(vUv.x,y)).r*on; t=min(1.,t+(1.-open)*.8*on*step(.02,1.-open));
    vec4 b=texture(last,vUv); float held=b.g*2., g=mix(held,t,k.y), want=(t+strike*max(0.,t-held))*.44, w=max(want,b.b*k.x-.003);
    vec2 q=vec2(vUv.x,y), in1=step(caret.xy,q)*step(q,caret.zw); float c=max(in1.x*in1.y*on*caretOn*.5,b.a*caretK-.004); o=vec4(max(w*(1.-min(1.,c*2.)),c*(1.-.9*min(1.,t))),g*.5,w,c); }`;
const BLUR = `in vec2 vUv; out vec4 o; uniform sampler2D from; uniform vec2 step1; uniform float gain; void main(){ float s=texture(from,vUv).r*.2270270;
    s+=(texture(from,vUv+step1*1.3846154).r+texture(from,vUv-step1*1.3846154).r)*.3162162; s+=(texture(from,vUv+step1*3.2307692).r+texture(from,vUv-step1*3.2307692).r)*.0702703; o=vec4(min(s*gain,1.)); }`;
const LIGHT = `in vec2 vUv; out vec4 o; uniform sampler2D zoneT; uniform vec2 zn; uniform float z[15]; void main(){ vec2 p=vec2(vUv.x,1.-vUv.y), e=.5*zn/vec2(textureSize(zoneT,0)); p=clamp(p,e,1.-e);
    float sum=0.; for(int i=0;i<int(zn.x*zn.y);i++){ float v=texture(zoneT,(vec2(float(i%int(zn.x)),float(i/int(zn.x)))+p)/zn).r; sum+=v*v*z[i]; } o=vec4(sqrt(sum*.25)+(h2(gl_FragCoord.xy)-.5)/255.); }`;

// The lamps of the room: middle, two half sides, color and strength. The same as in the Blender scene
const LAMPS = (w, h) => { const m = Math.max(w, h); return [
    [[-w * .8 - 1, h * .6 + 2.6, 4.2], [0, -h * .1, 0], 2.1, 1.6, 980 * (m / 5.6) ** 1.2, [1, .95, .86]],
    [[w * .5 + 4, -h * .3, 6], [0, 0, 0], 4, 4, 170, [.72, .84, 1]],
    [[0, h * .5 + 5.5, 2.4], [0, h * .2, 0], 5, .8, 150, [1, .97, .9]]
]; };
// Added to Three's own physical material
const VERT_HEAD = 'attribute vec2 front; varying vec2 vFront; varying vec3 vPlace;\n';
const FRAG_HEAD = `varying vec2 vFront; varying vec3 vPlace; uniform mat3 normalMatrix;
uniform sampler2D capsT, colorT, normalT, surfaceT, lightMapT, glowT, keyT, g0, g1, g2; uniform vec3 tint; uniform vec4 words; uniform vec2 size;
uniform float lightK, albedoK, room, spill, keyK, keyOn, mirror, gloss, sunk, turning, cap, swap, flash, pressed; uniform vec4 hole; uniform vec3 bulbAt[4], bulbC[4]; uniform float bulbOn[4], bulbCast; uniform vec3 lampAt[3], lampX[3], lampY[3], lampC[3];
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 unsrgb(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
float part(sampler2D t,vec2 at,float i,float n){ vec2 e=.5/vec2(textureSize(t,0)); return texture2D(t,vec2(at.x,(i+clamp(1.-at.y,e.y*n,1.-e.y*n))/n)).r; }
// The highlight of a lamp with a size: the point of it that is nearest to the way the look bounces off
vec3 lampShine(vec3 P,vec3 n,vec3 v,vec3 f0,float rough){ vec3 sum=vec3(0.), r=reflect(-v,n); float a=rough*rough, nv=max(dot(n,v),.001);
    for(int i=0;i<3;i++){ vec3 L=lampAt[i]-P, nL=normalize(cross(lampX[i],lampY[i])); float hx=length(lampX[i]), hy=length(lampY[i]); vec3 X=lampX[i]/hx, Y=lampY[i]/hy;
        float t=dot(L,nL)/dot(r,nL); vec3 hit=t>0.?r*t-L:normalize(r-nL*dot(r,nL))*1e3; vec3 q=L+X*clamp(dot(hit,X),-hx,hx)+Y*clamp(dot(hit,Y),-hy,hy);
        float d=length(q); vec3 l=q/d, h=normalize(l+v); float nl=max(dot(n,l),0.), nh=max(dot(n,h),0.), wide=clamp(sqrt(hx*hy)/(2.*d)+a,0.,1.), a2=a*a, k=nh*nh*(a2-1.)+1.;
        float D=a2/(3.14159*k*k)*(a*a)/(wide*wide), g=(a+1.)*(a+1.)/8., G=1./((nl*(1.-g)+g)*(nv*(1.-g)+g)*4.); vec3 F=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.);
        float area=4.*hx*hy; sum+=F*D*G*nl*lampC[i]*area*max(dot(-l,-nL)*sign(dot(L,nL)),0.)/(d*d); }
    return sum; }
`;
const shaped = {      // pieces of Three's shader, and what stands there instead
    '#include <map_fragment>': `vec2 here=vFront; if(turning>.5) here=vPlace.xy*${DIST}./(${DIST}.-vPlace.z)/size+.5;      // the knob turns, its light stays where it is
        diffuseColor.rgb=turning>.5?mix(vec3(.030,.030,.027),vec3(.62,.6,.5),step(19.9,vPlace.z)):unsrgb(texture2D(colorT,here).rgb);
        // what is printed on the keys: dark on a lit key, light on a dark one
        float print=0.; if(cap>0.){ vec3 c=texture2D(capsT,vFront).rgb; print=cap<1.5?c.g*smoothstep(.42,0.,swap)+c.r*smoothstep(.42,1.,swap):c.b; diffuseColor.rgb=mix(diffuseColor.rgb,cap<1.5?mix(vec3(.5,.52,.40),vec3(.006),keyOn):vec3(.8,.76,.6),print); }`,
    '#include <roughnessmap_fragment>': 'float roughnessFactor=turning>.5?.36:clamp(part(surfaceT,here,0.,3.),.06,1.);',
    '#include <metalnessmap_fragment>': 'float metalnessFactor=turning>.5?0.:part(surfaceT,here,1.,3.);',
    '#include <normal_fragment_maps>': 'vec2 bumpXY=vec2(part(normalT,here,0.,2.),part(normalT,here,1.,2.))*2.-1.; if(turning<.5) normal=normalize(normalMatrix*vec3(bumpXY,sqrt(max(1.-dot(bumpXY,bumpXY),.0004)))); ',
    '#include <lights_fragment_maps>': `float openTo=turning>.5?.85:part(surfaceT,here,2.,3.); vec3 map=texture2D(lightMapT,here).rgb;
        if(turning>.5){ vec2 d=vec2(7.,0.)/size.x, e=vec2(0.,7.)/size.y; map=(texture2D(lightMapT,here+d).rgb+texture2D(lightMapT,here-d).rgb+texture2D(lightMapT,here+e).rgb+texture2D(lightMapT,here-e).rgb)*.25; } map*=map*lightK/albedoK; vec3 eye=normalize(vec3(0.,0.,${DIST}.)-vPlace);
        irradiance+=PI*map*room*mix(.62,1.,1.-sunk); radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*room;
        #ifdef USE_CLEARCOAT
            clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness)*room;
        #endif`,
    '#include <aomap_fragment>': `float nv=saturate(dot(geometryNormal,geometryViewDir)), so=saturate(pow(nv+openTo,exp2(-16.*material.roughness-1.))-1.+openTo); so*=smoothstep(.0,.12,nv); reflectedLight.indirectSpecular*=so; 
        #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect*=so;
        #endif
        float reached=smoothstep(.01,.16,dot(map,vec3(.33))); vec3 shine=lampShine(vPlace*.01,geometryNormal,eye,material.specularColor,material.roughness);
        #ifdef USE_CLEARCOAT
            shine+=lampShine(vPlace*.01,normalize(nonPerturbedNormal),eye,vec3(.04),material.clearcoatRoughness)*material.clearcoat;
        #endif
        reflectedLight.directSpecular+=min(shine,vec3(1.6))*reached*room*smoothstep(.03,.2,nv);
        float lit=texture2D(glowT,here).r, kv=texture2D(keyT,here).r;
        if(cap<.5){ vec2 d=abs(vFront*size-hole.xy)-hole.zw+7.; float away=length(max(d,0.))+min(max(d.x,d.y),0.)-7.; kv*=1.-pressed*.9*smoothstep(7.,2.,away); }      // a key that is down shines less on the edge round it
        kv*=kv*keyOn*(1.-print)*(1.+.35*flash);
        totalEmissiveRadiance+=tint*lit*lit*4.*spill+tint*kv*keyK*mix(1.,.76,sunk)+vec3(.5,.55,.5)*kv*kv*.16;
        if(cap>0.) totalEmissiveRadiance+=(cap<1.5?vec3(.27,.28,.21)*(1.-keyOn):vec3(.30,.285,.23))*print;
        // the little color lamps shine on the metal round them, and on the knob
        if(cap<.5) for(int i=0;i<4;i++){ vec3 L=bulbAt[i]-vPlace; float d2=dot(L,L); if(d2<2500.) totalEmissiveRadiance+=bulbC[i]*bulbOn[i]*bulbCast*diffuseColor.rgb*max(dot(geometryNormal,L/sqrt(d2)),0.)*30./(d2+9.); }
        if(gloss>0.){ // the words in the black rim: where does the look go when it bounces off here?
            vec3 r=reflect(-eye,geometryNormal); float far=(-44.-vPlace.z)/min(r.z,-.02); vec3 h=vPlace+r*far; vec2 q=h.xy*${DIST}./(${DIST}.-h.z), t=(vec2(q.x,-q.y)+size*.5-words.xy)/words.zw; t.y=1.-t.y;
            vec3 F=material.specularColor+(1.-material.specularColor)*pow(1.-max(dot(geometryNormal,eye),0.),5.); float blur=clamp(far/60.*material.roughness*3.,0.,1.);
            float hit=step(r.z,-.02)*smoothstep(-.10,.06,t.x)*smoothstep(1.10,.94,t.x)*smoothstep(-.06,.03,t.y)*smoothstep(1.06,.97,t.y);
            float w=mix(texture2D(g0,t).r,texture2D(g1,t).r*1.3,smoothstep(0.,.5,blur)); w=mix(w,texture2D(g2,t).r*1.5,smoothstep(.4,1.,blur));
            totalEmissiveRadiance+=mix(tint,vec3(1.),.08)*w*F*hit*mirror*smoothstep(.02,.14,nv); }`,
    '#include <opaque_fragment>': '#include <opaque_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,.6+.4*(1.-exp(-(gl_FragColor.rgb-.6)/.4)),step(.6,gl_FragColor.rgb));',
    '#include <dithering_fragment>': 'gl_FragColor.rgb+=(h2(gl_FragCoord.xy)-.5)/255.;'
};
const GLASS_HEAD = `varying vec2 vFront; varying vec3 vPlace;
uniform sampler2D textT, wordsT, glowT, g0, g1, g2, dustT; uniform samplerCube roomT; uniform vec2 size, head; uniform vec4 glass, seen, words; uniform vec3 tint, halo; uniform float room, core, hot, lines, pitch, grain, bend, inner, win, dust, breath, band, noise, now, radius;
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ return h2(p.xy+p.z*17.13); }
float box(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
float sd, edgeOn; vec2 nn;
`;
const glassed = {
    '#include <normal_fragment_maps>': `vec2 p=vec2(vFront.x,1.-vFront.y)*size; nn=clamp((p-glass.xy)/glass.zw,-1.,1.); sd=-box(p,seen.xy,seen.zw,radius);
        normal=normalize(vec3(nn.x*${.33}+head.x*.012,-nn.y*${.5}-head.y*.012,1.)); edgeOn=smoothstep(14.,0.,sd); normal=normalize(normal+vec3(nn.x,-nn.y,0.)*edgeOn*edgeOn*.5);`,
    '#include <lights_fragment_maps>': '',
    '#include <aomap_fragment>': `vec2 duv=p/size, a=pow(abs(nn),vec2(2.6)), c=p-glass.xy; vec3 eye=normalize(vec3(0.,0.,${DIST}.)-vPlace);
        vec2 q=glass.xy+c*(1.+bend*(nn.yx*nn.yx)*1.3+bend*.25*nn*nn-bend*.35); q-=head*.5*(1.-a.x*a.y);
        vec2 t=(q-words.xy)/words.zw, tt=vec2(t.x,1.-t.y); float in1=step(abs(t.x-.5),.5)*step(abs(t.y-.5),.5);
        float I=texture2D(textT,tt).r/.44*in1, b0=texture2D(g0,tt).r, b1=texture2D(g1,tt).r, b2=texture2D(g2,tt).r, row=.5+.5*cos(6.28318*q.y/pitch), wide=b1*.5+b2;
        float live=1.+breath*sin(now*1.7)+band*exp(-pow((fract(now*.11)*1.5-.25-duv.y)/.09,2.)), beam=I*(1.-lines*row*(1.-.35*min(I,1.)))*(1.-grain*h2(floor(q*2.))), shade=.25+.75*smoothstep(-.5,11.,sd);
        vec3 light=tint*beam*core+mix(tint,vec3(1.),.55)*min(beam,2.)*min(beam,2.)*hot*(.12+1.25*b0*b0);
        light+=tint*(b0*halo.x+b1*halo.y+b2*halo.z)*(.94+.06*row)+tint*.0035+vec3(.0042,.005,.0047)*room;
        vec3 w=texture2D(wordsT,tt).rgb; light*=live*shade*(1.-.86*max(0.,w.b-w.r)*in1);
        light+=mix(tint,vec3(1.),.15)*texture2D(g0,tt+vec2(.9+head.x*.9,-3.6+head.y*.9)/words.zw).r*inner*shade;
        // the glass itself: the room mirrored in its front
        vec3 r=reflect(-eye,normal); float f=.043+.957*pow(1.-max(dot(normal,eye),0.),5.); vec3 seenRoom=textureCube(roomT,r,1.5).rgb; light+=seenRoom*f*win*room;
        float l=texture2D(glowT,vFront).r; vec2 o1=normalize(c/glass.zw+1e-4); float wall=texture2D(glowT,vec2(duv.x+o1.x*.055,1.-duv.y-o1.y*.035)).r; light+=tint*wall*wall*4.*edgeOn*edgeOn*.35;
        vec2 du=texture2D(dustT,vec2(duv.x,1.-duv.y)).rg; light+=(vec3(.8,.9,1.)*(dot(seenRoom,vec3(.33))*.02+.014)*room+tint*wide*.17)*(du.r*.9+du.g*.35)*dust;
        float line=smoothstep(1.2,0.,abs(sd-1.7))*.9+smoothstep(4.,0.,abs(sd-4.5))*.22; light+=(tint*(wide*.9+wall*wall*.5)+vec3(.03,.033,.037)*room*smoothstep(-.2,1.,nn.y*.7+nn.x*.5))*line;
        light*=smoothstep(-1.,1.4,sd)*.97+.03; light*=1.+noise*(h3(vec3(gl_FragCoord.xy,fract(now*7.)*91.))-.5)*2.;
        totalEmissiveRadiance=light; reflectedLight.indirectSpecular=reflectedLight.directSpecular=vec3(0.);`,
    '#include <opaque_fragment>': shaped['#include <opaque_fragment>'],
    '#include <dithering_fragment>': shaped['#include <dithering_fragment>']
};

// One of the four color lamps: a small metal ring with a glass dome in it. `rim` is where the glass ends
const BULB_VERT = 'varying vec3 vPlace, vN; varying vec2 vAt, vFront; uniform vec2 size; void main(){ vec4 p=modelMatrix*vec4(position,1.); vPlace=p.xyz; vN=normalize(mat3(modelMatrix)*normal); vAt=position.xy; vFront=p.xy/size+.5; gl_Position=projectionMatrix*viewMatrix*p; }';
const BULB_FRAG = FRAG_HEAD.replace('varying vec2 vFront; varying vec3 vPlace; uniform mat3 normalMatrix;', 'varying vec3 vPlace, vN; varying vec2 vAt, vFront; uniform samplerCube roomT; uniform vec3 own; uniform float on, rim;') + `
vec3 tosrgb(vec3 c){ c=max(c,0.); c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c)); return mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){ vec3 n=normalize(vN), eye=normalize(vec3(0.,0.,${DIST}.)-vPlace), r=reflect(-eye,n), c; float d=length(vAt)/rim, f=pow(1.-max(dot(n,eye),0.),5.), lit=texture2D(glowT,vFront).r;
    if(d<1.){      // glass: deep color at the edge, the glowing wire shows through the middle
        float wire=exp(-pow(length(vAt*vec2(.8,1.25))/rim/.42,2.)), body=.35+.65*sqrt(max(1.-d*d,0.));
        c=own*own*.05*room+own*on*(.30+.9*body*body)+mix(own,vec3(1.),.62)*wire*on*1.5+own*wire*.05;
        c+=(textureCube(roomT,r,1.).rgb*(.045+.9*f)+min(lampShine(vPlace*.01,n,eye,vec3(.05),.16),vec3(.9)))*room*1.2; }
    else {         // metal
        vec3 steel=vec3(.46,.45,.42); c=(textureCube(roomT,r,4.).rgb*.8+.018)*mix(steel,vec3(1.),f)*room+min(lampShine(vPlace*.01,n,eye,steel,.34),vec3(1.1))*room*.8;
        c+=steel*own*on*max(dot(n.xy,-normalize(vAt)),0.)*.9+own*on*.06; }
    c+=tint*lit*lit*4.*spill*.10; gl_FragColor=vec4(tosrgb(c),1.); }`;
const HALO_FRAG = 'varying vec2 vAt; uniform vec3 own; uniform float on, rim, halo; void main(){ float d=length(vAt)/rim; vec3 c=own*on*halo*(exp(-d*d*.55)*.55+exp(-d*1.15)*.5)*smoothstep(5.,2.6,d); gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c)),1.); }';

// The office behind the viewer, for the reflections: a window with blinds and a long ceiling light
function office(data) {
    const room = new Scene(), paint = (r, g, b, side = DoubleSide) => { const m = new MeshBasicMaterial({ side }); m.color.setRGB(r, g, b); return m; };
    const add = (geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); room.add(m); return m; };
    add(new BoxGeometry(12, 8, 14), paint(.05, .052, .05, BackSide), 0, 1, 1);
    add(new PlaneGeometry(12, 14), paint(.10, .10, .095), 0, 4.9, 1).rotation.x = Math.PI / 2;
    add(new PlaneGeometry(12, 14), paint(.022, .022, .021), 0, -2.9, 1).rotation.x = Math.PI / 2;
    add(new PlaneGeometry(6.5, .3), paint(1.7, 1.8, 1.75), 0, 4.85, -3.4).rotation.x = Math.PI / 2;
    // The window stands where it is mirrored in an empty part of the glass
    const [px, py, pw, ph] = data.pane, bounce = (x, y) => {
        const n = new Vector3(x * .33, -y * .5, 1).normalize(), eye = new Vector3(data.w / 2 - data.glass[0] - x * data.glass[2], data.glass[1] + y * data.glass[3] - data.h / 2, DIST).normalize();
        return n.multiplyScalar(2 * n.dot(eye)).sub(eye).normalize();
    };
    const far = 4.4, at = bounce(px, py).multiplyScalar(far), w = bounce(px + pw, py).multiplyScalar(far).distanceTo(at) * 2, h = bounce(px, py + ph).multiplyScalar(far).distanceTo(at) * 2, win = new Group();
    const piece = (geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); win.add(m); };
    piece(new PlaneGeometry(w, h), paint(7, 8.4, 9.6), 0, 0, 0);
    piece(new PlaneGeometry(w, h * .3), paint(3.2, 3.9, 3.6), 0, -h * .35, .01);
    for (let i = 0; i < 11; i++) piece(new PlaneGeometry(w, h * .034), paint(1.5, 1.6, 1.6), 0, h * (.46 - i * .092), .03);
    piece(new PlaneGeometry(w * .05, h), paint(.12, .12, .12), 0, 0, .05); piece(new PlaneGeometry(w * 1.1, h * .05), paint(.12, .12, .12), 0, -h * .5, .05); piece(new PlaneGeometry(w * 1.1, h * .05), paint(.12, .12, .12), 0, h * .5, .05);
    win.position.copy(at); win.lookAt(0, 0, 0); win.rotateZ(px * .25); room.add(win);
    return room;
}

const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer;

async function make(mini, data) {
    const { paint, caps, pressing, blinkAt, nextBlink, dustPicture, load, tintOf, TINT, SET: { caret: CARET, press: PRESS, strike, settle, fade } } = MiniScreen;
    const tube = mini.querySelector('.tube'), doc = mini.ownerDocument, win = doc.defaultView, W = data.w, H = data.h;
    const canvas = Object.assign(doc.createElement('canvas'), { className: 'screen' });
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|software|llvmpipe|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
    if (soft && !new URLSearchParams(location.search).has('always')) return null;      // drawn by the processor: too slow
    const pictures = Object.fromEntries(await Promise.all(Object.entries(data.pictures).map(async ([name, src]) => [name, await load(src)])));
    const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
    renderer.toneMapping = NoToneMapping;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);

    /* ---------- Shapes ---------- */
    const scene = new Scene(), camera = new PerspectiveCamera(2 * Math.atan(H / 2 / DIST) * 180 / Math.PI, W / H, 200, 1200);
    camera.position.z = DIST;
    const shape = name => {
        const m = data.mesh[name], g = new BufferGeometry(), p = new Float32Array(new Int16Array(bytes(m.p))).map(v => v / 40), n = new Float32Array(new Int8Array(bytes(m.n))).map(v => v / 120);
        g.setAttribute('position', new BufferAttribute(p, 3));
        g.setAttribute('front', new BufferAttribute(new Float32Array(p.length / 3 * 2).map((_, i) => { const q = Math.floor(i / 2) * 3, d = DIST / (DIST - p[q + 2]); return i % 2 ? p[q + 1] * d / H + .5 : p[q] * d / W + .5; }), 2));
        g.setAttribute('normal', new BufferAttribute(n, 3));
        g.setIndex(new BufferAttribute(m.big ? new Uint32Array(bytes(m.i)) : new Uint16Array(bytes(m.i)), 1));
        return g;
    };
    const picture = (image, flip = false) => Object.assign(new Texture(image), { flipY: flip, colorSpace: NoColorSpace, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, needsUpdate: true });
    const canvasOf = (w, h) => Object.assign(doc.createElement('canvas'), { width: w, height: h });
    const number = name => parseFloat(win.getComputedStyle(mini).getPropertyValue(name));
    const area = [number('--x') - MARGIN, number('--y') - MARGIN, number('--tw') + 2 * MARGIN, number('--th') + 2 * MARGIN], [nx, ny] = data.zones;
    const u = value => ({ value });
    const sheen = new PMREMGenerator(renderer), behind = office(data), cube = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }), eye = new CubeCamera(.05, 40, cube);
    eye.update(renderer, behind);
    const around = sheen.fromScene(behind, .01, .05, 40);
    sheen.dispose();
    renderer.setRenderTarget(null);
    const lamps = LAMPS(W / 100, H / 100).map(([at, to, w, h, power, color]) => { const o = new Group(); o.up.set(0, 1, 0); o.position.set(...at); o.lookAt(...to); o.updateMatrixWorld(); return { at: o.position.clone(), x: new Vector3(w / 2, 0, 0).applyQuaternion(o.quaternion), y: new Vector3(0, h / 2, 0).applyQuaternion(o.quaternion), color: new Vector3(...color).multiplyScalar(power / (Math.PI * w * h)) }; });
    // The color lamps stand in a bow over the knob, where its pointer turns to
    const colors = Object.keys(TINT), wide = mini.dataset.layout === 'wide', bow = wide ? 23.4 : 27, ring = wide ? 3.5 : 4.2, rim = ring * .74;
    const lampsAt = colors.map((_, i) => { const a = (i * 36 - 54) * Math.PI / 180; return new Vector3(data.axis[0] - W / 2 + Math.sin(a) * bow, H / 2 - data.axis[1] + Math.cos(a) * bow, 0); });
    const hole = (b => new Vector4(b[0] + b[2] / 2, H - b[1] - b[3] / 2, b[2] / 2, b[3] / 2))(data.boxes.copy);
    const shared = {
        capsT: u(null), swap: u(1), flash: u(0), pressed: u(0), hole: u(hole), bulbAt: u(lampsAt.map(v => v.clone().setZ(3.4))), bulbC: u(colors.map(c => new Vector3(...tintOf(c)))), bulbOn: u([0, 0, 0, 0]), bulbCast: u(SET.bulb.cast),
        colorT: u(picture(pictures.color, true)), normalT: u(picture(pictures.normal)), surfaceT: u(picture(pictures.surface)), lightMapT: u(picture(pictures.light, true)), glowT: u(null), keyT: u(picture(pictures.key, true)), dustT: u(picture(dustPicture(W, H), true)), textT: u(null), wordsT: u(null), g0: u(null), g1: u(null), g2: u(null), roomT: u(cube.texture),
        size: u(new Vector2(W, H)), head: u(new Vector2()), tint: u(new Vector3()), words: u(new Vector4(...area)), glass: u(new Vector4(...data.glass)), seen: u(new Vector4(...data.seen)), radius: u(data.radius), lightK: u(data.lightMax),
        lampAt: u(lamps.map(l => l.at)), lampX: u(lamps.map(l => l.x)), lampY: u(lamps.map(l => l.y)), lampC: u(lamps.map(l => l.color)),
        room: u(SET.lamp), spill: u(SET.spill * data.zoneMax), keyK: u(SET.key), keyOn: u(0), mirror: u(SET.mirror), core: u(SET.core), hot: u(SET.hot), halo: u(new Vector3(...SET.halo)), lines: u(SET.lines), pitch: u(2), grain: u(SET.grain), bend: u(SET.bend), inner: u(SET.inner), win: u(SET.window), dust: u(SET.dust), breath: u(0), band: u(0), noise: u(0), now: u(0)
    };
    // `of` is how bright the material was while its light map was made
    const solid = (name, of, own = {}, looks = {}, head = FRAG_HEAD, pieces = shaped) => {
        const uniforms = { ...shared, albedoK: u(of), sunk: u(0), gloss: u(0), turning: u(0), cap: u(0), ...own }, material = new MeshPhysicalMaterial({ envMap: around.texture, ...looks });
        material.customProgramCacheKey = () => name === 'glass' ? 'glass' : `shape ${Boolean(looks.clearcoat)}`;
        material.onBeforeCompile = shader => {
            Object.assign(shader.uniforms, uniforms);
            shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFront=front; vPlace=(modelMatrix*vec4(position,1.)).xyz;');
            shader.fragmentShader = head + Object.entries(pieces).reduce((code, [from, to]) => { if (!code.includes(from)) console.warn('mini 3d: not found', from); return code.replace(from, () => to); }, shader.fragmentShader);
        };
        const mesh = new Mesh(shape(name), material);
        mesh.frustumCulled = false;
        scene.add(mesh);
        return { mesh, uniforms };
    };
    solid('plate', .16);
    solid('ring', .05, { gloss: u(1) }, { clearcoat: .35, clearcoatRoughness: .12 });
    const copy = solid('copy', .10, { cap: u(1) }, { clearcoat: .5, clearcoatRoughness: .12 }), size = solid('lay', .06, { cap: u(2) }, { clearcoat: .35, clearcoatRoughness: .18 }), knob = solid('knob', .06, { turning: u(1) }, { clearcoat: .25, clearcoatRoughness: .2 });
    solid('glass', 1, {}, { color: 0x000000, roughness: .05, side: DoubleSide }, GLASS_HEAD, glassed);
    // The knob turns round its own middle
    const axis = new Group(); axis.position.set(data.axis[0] - W / 2, H / 2 - data.axis[1], 0); scene.add(axis); axis.add(knob.mesh); knob.mesh.position.copy(axis.position).negate();

    const dome = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return new Vector2(Math.max(.001, Math.sin(a) * rim), 1.2 + Math.cos(a) * rim * .95); });
    const bulbShape = new LatheGeometry([new Vector2(ring, -1), new Vector2(ring, 1.1), new Vector2(ring - .25, 1.75), new Vector2(ring - .65, 2), new Vector2(rim + .1, 1.7), new Vector2(rim + .02, 1), ...dome.reverse()], 40).rotateX(Math.PI / 2), haloShape = new PlaneGeometry(rim * 10, rim * 10);
    const bulbs = lampsAt.map((at, i) => {
        const uniforms = { ...shared, own: u(shared.bulbC.value[i]), on: u(0), rim: u(rim), halo: u(SET.bulb.halo) }, place = mesh => { mesh.position.copy(at); scene.add(mesh); return mesh; };
        place(new Mesh(bulbShape, new ShaderMaterial({ uniforms, vertexShader: BULB_VERT, fragmentShader: BULB_FRAG, side: DoubleSide })));
        const glow = place(new Mesh(haloShape, new ShaderMaterial({ uniforms, vertexShader: BULB_VERT, fragmentShader: HALO_FRAG, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false })));
        glow.position.z = 4; glow.renderOrder = 5;
        return uniforms.on;
    });

    /* ---------- The words, and their glow ---------- */
    const flatCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), full = new BufferGeometry();
    full.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const pass = (fragment, uniforms) => { const mesh = new Mesh(full, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: FLAT_VERT, fragmentShader: COMMON + fragment, uniforms, depthTest: false, depthWrite: false })), own = new Scene(); mesh.frustumCulled = false; own.add(mesh); return { uniforms, draw(to) { renderer.setRenderTarget(to); renderer.render(own, flatCam); } }; };
    const target = (w, h) => new WebGLRenderTarget(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, format: RGBAFormat, type: UnsignedByteType, generateMipmaps: false });
    const phosphor = pass(PHOSPHOR, { text: u(null), last: u(null), k: u(new Vector2()), strike: u(0), open: u(1), caret: u(new Vector4(2, 2, 2, 2)), caretOn: u(0), caretK: u(0) }), blur = pass(BLUR, { from: u(null), step1: u(new Vector2()), gain: u(1) });
    const z = new Float32Array(15), spread = target(W / 2, H / 2), lit = pass(LIGHT, { zoneT: u(picture(pictures.zones)), zn: u(new Vector2(nx, ny)), z: u(z) });
    shared.glowT.value = spread.texture;

    const state = { color: mini.dataset.color, down: '', ready: mini.dataset.state === 'ready', still: false, tint: tintOf(mini.dataset.color), key: 0, head: [0, 0], look: [0, 0], open: 0, copy: 0, size: 0, swap: 1, flash: 0, calm: 1, angle: colors.indexOf(mini.dataset.color) * 36, bulbs: colors.map(c => c === mini.dataset.color ? SET.bulb.on : SET.bulb.rest) };
    let print, capsT, caret = null, typed = 0, lighted = true, forced = null;
    let words, wctx, wordsT, back, front, glow, scale = 0, unit = 1, want = new Array(nx * ny).fill(0);
    const tiny = canvasOf(nx * 8, ny * 8), tctx = tiny.getContext('2d', { willReadFrequently: true });
    let dirty = true, born = null, last = null, drawn = -1e9, until = 0, gone = false, asked = 0, level = soft ? 2 : 0, slow = 0;

    function measure() {
        unit = parseFloat(mini.style.getPropertyValue('--k')) || 1;
        const ratio = win.devicePixelRatio || 1, s = Math.min(unit * ratio * (level > 1 && !screen.test ? Math.max(1, 1.5 / ratio) : ratio >= 2 ? 1 : 2), 4);
        if (Math.abs(s - scale) < .001) return;
        scale = s;
        renderer.setPixelRatio(1);
        renderer.setSize(Math.round(W * s), Math.round(H * s), false);
        [back, front, ...(glow || []).flat(), wordsT, capsT].forEach(t => t?.dispose());
        const w = Math.round(area[2] * s), h = Math.round(area[3] * s);
        words = canvasOf(w, h); wctx = words.getContext('2d');
        wordsT = Object.assign(new CanvasTexture(words), { colorSpace: NoColorSpace, generateMipmaps: false, minFilter: LinearFilter });
        print = caps(mini, s, W, H);
        capsT = Object.assign(new CanvasTexture(print.canvas), { colorSpace: NoColorSpace, generateMipmaps: false, minFilter: LinearFilter });
        shared.capsT.value = capsT;
        back = target(w, h); front = target(w, h);
        glow = [1, 2.6, 6.5].map(px => { const q = Math.max(1, px * s); return [target(w / q, h / q), target(w / q, h / q)]; });
        shared.wordsT.value = wordsT; phosphor.uniforms.text.value = wordsT;
        ['g0', 'g1', 'g2'].forEach((name, i) => { shared[name].value = glow[i][1].texture; });
        shared.pitch.value = Math.max(2, Math.round(2 * s)) / s;
        dirty = true;
    }
    function write() {
        measure();
        caret = paint(tube, wctx, area, unit, scale);
        wordsT.needsUpdate = true;
        const printed = print.draw(unit);
        if (printed) { capsT.needsUpdate = true; if (printed === 'words') state.swap = 0; }
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(words, 0, 0, tiny.width, tiny.height);
        const dots = tctx.getImageData(0, 0, tiny.width, tiny.height).data;
        want = want.map((_, i) => { let sum = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sum += dots[(((i / nx | 0) * 8 + y) * tiny.width + (i % nx) * 8 + x) * 4]; return sum / 64 / 255; });
    }

    function draw(now, step) {
        if (gl.isContextLost()) return;
        const dt = Math.min(step, 120), near = ms => state.still ? 1 : 1 - Math.exp(-dt / ms);
        if (canvas.parentElement !== mini) { mini.prepend(canvas); mini.dataset.live = 'solid'; dirty = true; }
        const fresh = dirty;
        if (dirty) { write(); dirty = false; }
        born ??= now;
        const warm = Math.min(1, Math.max(0, (now - born - 60) / 380));
        state.open = state.still ? 1 : warm * warm * (3 - 2 * warm);
        tintOf(state.color).forEach((v, i) => { state.tint[i] += (v - state.tint[i]) * near(70); });
        state.key += ((state.ready ? 1 : 0) - state.key) * near(state.ready ? 45 : 110);
        if (pressing(state, now, near)) until = Math.max(until, now + 60);
        state.swap = state.still ? 1 : Math.min(1, state.swap + dt / PRESS.words); state.flash -= state.flash * near(PRESS.flash);
        state.calm += ((mini.dataset.dates ? .3 : 1) - state.calm) * near(90); shared.win.value = SET.window * state.calm;      // the window in the glass gives way to the small days of the calendar
        state.bulbs = state.bulbs.map((v, i) => { const to = colors[i] === state.color ? SET.bulb.on : SET.bulb.rest; return v + (to - v) * near(to > v ? 45 : 130); });      // a wire takes a moment to cool down
        state.angle += (colors.indexOf(state.color) * 36 - state.angle) * near(60);
        state.look.forEach((v, i) => { state.head[i] += (v - state.head[i]) * near(160); });
        for (let i = 0; i < nx * ny; i++) { const goal = (want[i] ** .85) * state.open * 1.9; z[i] += (goal + Math.max(0, goal - z[i]) * (state.still ? 0 : .9) - z[i]) * near(goal > z[i] ? 40 : 190); }
        if (fresh || now < until || state.open < 1 || state.still || screen.test) {
            Object.assign(phosphor.uniforms.last, { value: front.texture });
            phosphor.uniforms.k.value.set(Math.exp(-dt / fade) * (state.still ? 0 : 1), near(settle));
            phosphor.uniforms.strike.value = state.still ? 0 : strike;
            phosphor.uniforms.caret.value.set(...(caret || [2, 2, 2, 2])); phosphor.uniforms.caretOn.value = forced ?? (lighted || state.still) ? 1 : 0; phosphor.uniforms.caretK.value = state.still || level > 1 ? 0 : Math.exp(-dt / CARET.fade);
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
        axis.rotation.z = -state.angle * Math.PI / 180;
        copy.mesh.position.z = -8 * state.copy; copy.uniforms.sunk.value = state.copy;
        size.mesh.position.z = -7 * state.size; size.uniforms.sunk.value = state.size;
        shared.pressed.value = state.copy; shared.swap.value = state.swap; shared.flash.value = state.flash;
        const power = state.bulbs.map((v, i) => v * (.35 + .65 * state.open) * (state.still || colors[i] !== state.color ? 1 : 1 + .03 * Math.sin(now * .0061) * Math.sin(now * .0137)));
        shared.bulbOn.value = power; bulbs.forEach((on, i) => { on.value = power[i]; });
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
    function loop(now) {
        asked = 0;
        if (gone || doc.hidden || screen.test) { last = null; return; }
        const busy = dirty || now < until, every = busy ? 0 : doc.hasFocus() ? REST : AWAY;
        if (caret && !state.still && lighted !== blinkAt(now, typed)) { lighted = !lighted; until = Math.max(until, now + (level > 1 ? 30 : 130)); drawn = -1e9; }
        if (now - drawn >= every - 2) {
            if (busy && last !== null && now - last < 400) { slow = now - last > 42 ? slow + 1 : Math.max(0, slow - 2); if (slow > 14 && level < 2) { level++; slow = 0; dirty = true; } }
            draw(now, last === null ? 16 : now - last);
            last = drawn = now;
        }
        if (state.still && !dirty && now >= until) return;
        if (level > 1 && now >= until && !dirty) { if (caret) win.setTimeout(ask, nextBlink(now, typed) + 4); last = null; return; }
        ask();
    }
    const ask = () => { if (!asked && !gone) asked = win.requestAnimationFrame(loop); };
    const wake = (ms = 900) => { until = Math.max(until, win.performance.now() + ms); ask(); };
    const touch = () => { dirty = true; wake(); }, quiet = win.matchMedia('(prefers-reduced-motion: reduce)'), on = [];
    const listen = (what, names, run) => names.split(' ').forEach(name => { what.addEventListener(name, run); on.push(() => what.removeEventListener(name, run)); });
    listen(mini, 'input change focusin focusout pointerover pointerout click keyup scroll', touch);
    listen(mini, 'input focusin keydown pointerdown', () => { typed = win.performance.now(); lighted = true; });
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
        canvas, state, count: 0, test: false, soft, set3: shared, step: draw, blink: n => { forced = n % 2 === 0; dirty = true; }, touch,
        set(part) { Object.assign(state, part); touch(); },
        stop() { gone = true; on.forEach(off => off()); canvas.remove(); delete mini.dataset.live; around.dispose(); cube.dispose(); renderer.dispose(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
    await doc.fonts.load('16px Monofonto').catch(() => {});
    wake();
    return screen;
}
window.Mini3D = { make };
