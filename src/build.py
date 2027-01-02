import re,shutil,os
SRC='/home/claude/mooksimpson/voiceless/';OUT='/home/claude/lurker/dist/'
h=open(SRC+'index.html',encoding='utf8').read()
def sub(a,b,n=1):
    global h
    c=h.count(a); assert c>=1,('missing',a[:80]); assert n==0 or c==n,('count',c,a[:80]); h=h.replace(a,b)
h=re.sub(r'^<!doctype html>.*?<body>\n','',h,count=1,flags=re.S)
sub('<title>Golden Summers</title>','')
sub('<meta name="claude:viewport-fit-sides" content="cover">','')
desc='A browser game set in a painterly 3D paddock after a famous Australian landscape. You play a house-sized mirror sphere with black eyes and fangs that rolls over sheep, horses, cows, foxes, crops, weeds and a cottage garden, all introduced species, and collects them, legs and stalks sticking out of its surface, a bit like Katamari. Stop and it turns to look at you and smiles. The air bends more the more you carry. Touch and keyboard.'
h='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Silver Drover</title>\n<meta name="claude:search" content="'+desc+'">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0">\n'+h
# new UI goes in before the engine's libraries so its first words show while they load
lib='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
sub(lib,open('ui.html',encoding='utf8').read()+lib)
sub('<script src="models/coach.glb.js"></script>','');
# leave out other lands' furniture: ponds, flags, old spheres, saved layouts
sub('  pickBongs(A);\n','  A.bongs=[];\n')
sub('buildBongs(c);siteMarkers(c);placeOrbs(c);','')
sub("LAYOUT=JSON.parse(localStorage.getItem(LAYOUT_KEY)||'{}')||{}",'LAYOUT={}')
# the flock watches the sphere, and leaves the player's sheep alone
sub("if(q.taken)continue;\n      const dx=P.x-q.x,dz=P.z-q.z","if(q.taken)continue;\n      const dx=FEAR.x-q.x,dz=FEAR.z-q.z")
sub('keys.add(k);\n','keys.add(k);if(lurkKey(k,e))return;\n')
sub("else if(!p.moved&&!formOpen&&started&&!travelling)tryTalk(e.clientX,e.clientY)}",'}')
sub("[['magpie','audio/magpie.mp3'],['flock','audio/cockatoo-flock.mp3'],['calls','audio/cockatoo-calls.mp3'],['owl','audio/mopoke.mp3'],","[['magpie','audio/magpie.mp3'],")
sub(",['noisybush','audio/noisy-bush.mp3']",'')
# sheep bolt from a moving sphere, miss a creeping one, and freeze when its eyes open
sub("else if(dp<9&&started)q.state='flee';","else if(dp<FEAR.r&&started)q.state='flee';")
sub("if(dp>16){q.state='graze'","if(dp>26){q.state='graze'");sub("const speed=q.state==='flee'?1.8:","const speed=q.state==='flee'?5.6:")
sub('  for(const k in A.veg)if(A.veg[k].length)billboards(','  clearField(A);for(const k in A.veg)if(A.veg[k].length)billboards(')
# Mook's song, which is mastered quieter than the old track
sub("summer:'audio/music-golden-summer.mp3'","summer:'audio/great-southern-friend.mp3'");sub("const MUSIC_VOL=.32;","const MUSIC_VOL=.62;")
# mute: everything the game plays goes through one volume, and the music through its own
sub("if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();","if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const g=AC.createGain();g.connect(AC.destination);g.gain.value=window.MUTED?0:1;Object.defineProperty(AC,'destination',{value:g});AC._master=g}")
sub("const a=new Audio(MUSIC[id]);","const a=new Audio(MUSIC[id]);a.muted=!!window.MUTED;")
# music drops right down under the whisper
sub('(talkOrb&&performance.now()<(window._duckUntil||0))||tun.on?.35:1','performance.now()<(window._duckUntil||0)?.22:1')
sub('want-a.volume)*Math.min(1,dt*1.2)','want-a.volume)*Math.min(1,dt*(want<a.volume?6:1.2))')
# emissive tone: sheep were blowing out to white
sub('multiplyScalar(.42),skinning','multiplyScalar(.16),skinning')
sub('w=.012+r()*.014','w=.026+r()*.024')
# ---- the 3D bend: every shader that places something in the world runs its position through warpW ----
sub("  uShadowMap:{value:null}","  uWC:{value:new THREE.Vector3(0,-9999,0)},uWP:{value:new THREE.Vector4(7,0,0,0)},uWT:{value:0},\n  uShadowMap:{value:null}")
WARP="""uniform vec3 uWC;uniform vec4 uWP;uniform float uWT;   /* uWP: where it starts, how wide, twist, heave */
vec3 warpW(vec3 p){if(uWP.y<.01)return p;vec3 v=p-uWC;float d=length(v),e=(d-uWP.x)/uWP.y;if(e<=0.||e>=1.)return p;
  float k=(1.-e)*(1.-e)*smoothstep(0.,.3,e),a=uWP.z*k,c=cos(a),s=sin(a);
  v=vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);v.xz*=1.-.34*k*min(1.,uWP.z+.2);
  v.y+=uWP.w*k*(1.1+.75*sin(d*.36));return uWC+v;}
"""
sub("const GLSL_NOISE=`","const GLSL_WARP=`"+WARP+"`;\n/* the same bend for sheep, horses and rocks, which use three.js's own materials */\nTHREE.ShaderChunk.common+='\\n#ifndef WARP_DONE\\n#define WARP_DONE\\n'+GLSL_WARP+'\\n#endif\\n';\nTHREE.ShaderChunk.project_vertex='vec4 mvPosition=viewMatrix*vec4(warpW((modelMatrix*vec4(transformed,1.)).xyz),1.);\\ngl_Position=projectionMatrix*mvPosition;';\nTHREE.Material.prototype.onBeforeCompile=function(s){s.uniforms.uWC=U.uWC;s.uniforms.uWP=U.uWP;s.uniforms.uWT=U.uWT};\nconst GLSL_NOISE=`",1)
sub("const TERRAIN_VERT=`attribute vec3 aMask;","const TERRAIN_VERT=`${GLSL_WARP}attribute vec3 aMask;varying vec3 vWs;")
sub("vW=w.xyz;vN=normal;vMask=aMask;vec4 mv=viewMatrix*w;","vW=w.xyz;vN=normal;vMask=aMask;vec3 q=warpW(w.xyz);vWs=q;\n    if(distance(q,w.xyz)>.001){float ny=max(normal.y,.2);vN=normalize(cross(warpW(w.xyz+vec3(0.,-normal.z/ny,1.))-q,warpW(w.xyz+vec3(1.,-normal.x/ny,0.))-q));}\n    vec4 mv=viewMatrix*vec4(q,1.);")
sub("varying vec3 vW;varying vec3 vN;varying vec3 vMask;varying float vD;\n  ${GLSL_NOISE}","varying vec3 vW;varying vec3 vWs;varying vec3 vN;varying vec3 vMask;varying float vD;\n  ${GLSL_NOISE}")
i0=h.index('const TERRAIN_FRAG');i1=h.index('shadowAt(vW,n,.0015)',i0);h=h[:i1]+h[i1:].replace('shadowAt(vW,n','shadowAt(vWs,n',1)
sub("const MEADOW_VERT=`","const MEADOW_VERT=`${GLSL_WARP}");sub("vec3 w=iPos+p;vW=w;","vec3 w=warpW(iPos+p);vW=w;")
sub("const BB_VERT=`","const BB_VERT=`${GLSL_WARP}");
sub("+vec3(0.,position.y*scale,0.);\n","+vec3(0.,position.y*scale,0.);wp=warpW(wp);\n")
# trees stay put and stay solid: they only ride up and down with the ground they stand on.
# one between you and the sphere goes see-through instead of moving
i0=h.index('const BB_VERT');i1=h.index('const BB_FRAG',i0);v=h[i0:i1]
v=v.replace("varying vec3 vWP;","varying vec3 vWP;varying float vSee;",1)
v=v.replace("void main(){vec3 right","""void main(){vSee=1.;vec2 ab=uWC.xz-cameraPosition.xz;float al=length(ab);
    if(scale>2.5&&al>4.&&al<60.){vec2 ao=offset.xz-cameraPosition.xz;float tt=dot(ao,ab)/(al*al),pd=abs(ao.x*ab.y-ao.y*ab.x)/al;vSee=1.-.8*(1.-smoothstep(4.+scale*.3,8.+scale*.55,pd))*smoothstep(1.,.85,tt)*smoothstep(-.3,-.05,tt);}
    vec3 right""",1)
v=v.replace("vec3(0.,position.y*scale,0.);wp=warpW(wp);","vec3(0.,position.y*scale,0.);wp+=warpW(offset)-offset;",1)
assert 'wp+=warpW(offset)' in v and 'vSee=1.;' in v
h=h[:i0]+v+h[i1:]
sub("varying float vWY;varying vec3 vWP;${GLSL_SHADOW}\n  void main(){if(vWY<uClipY)discard;vec4 t=texture2D(map,vUv);","varying float vWY;varying vec3 vWP;varying float vSee;${GLSL_SHADOW}\n  void main(){if(vWY<uClipY)discard;if(vSee<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>vSee)discard;vec4 t=texture2D(map,vUv);")

# ---- grazing: same cure as Feeding Time. The neck stretches down to the grass instead of folding the head back into the chest
sub("bend(rig,'Neck',graze*1.9+Math.sin(ph*2)*.04*amt);bend(rig,'Head',graze*.9+(graze>.5?Math.sin(t*5)*.06*graze:0))}",
 "const hb=rig.bones.Head;if(hb){if(!rig.hp){rig.hp=hb.position.clone();sheepNeck(rig)}hb.position.copy(rig.hp).multiplyScalar(1+1.6*graze);if(rig.nk)rig.nk.visible=graze>.05}\n  bend(rig,'Neck',graze*1.6+Math.sin(ph*2)*.04*amt);bend(rig,'Head',graze*-.5+(graze>.5?Math.sin(t*5)*.07:0))}")
# ---- shadows fade in and out as the sun comes and goes, instead of switching
sub("if(uShadowOn<.5)return 1.;","if(uShadowOn<.01)return 1.;");sub("return mix(1.,s/9.,fade);}","return mix(1.,s/9.,fade*uShadowOn);}")
sub("U.uShadowMap.value=shadowRT.depthTexture;U.uShadowOn.value=1}","U.uShadowMap.value=shadowRT.depthTexture;U.uShadowOn.value=smooth(.08,.2,sd.y)}")
# ---- the ground remembers where the sphere has been, and the grass blows away from it
sub("  uWC:{value:new THREE.Vector3(0,-9999,0)}","  uTrail:{value:null},uTrB:{value:new THREE.Vector4(0,0,1,0)},uPush:{value:new THREE.Vector4(0,-9999,0,0)},uShk:{value:new THREE.Vector4(0,-9999,0,0)},\n  uWC:{value:new THREE.Vector3(0,-9999,0)}")
ROLL="""uniform sampler2D uTrail;uniform vec4 uTrB,uPush,uShk;
vec3 rollAt(vec2 p){vec2 q=(p-uTrB.xy)/uTrB.z;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);vec3 t=texture2D(uTrail,q).rgb;return vec3(t.r,t.gb*2.-1.);}   /* how flat, and which way it was pushed */
"""
WIND="""vec2 windAt(vec2 p,float tm){vec2 d=p-uPush.xy;float r=length(d)+.01,w=uPush.z*smoothstep(1.5,4.,r)*(1.-smoothstep(5.,15.,r));vec2 o=d/r*w*(.78+.34*sin(tm*12.-r*1.5));
  float s=r-uShk.z;return o+d/r*uShk.w*exp(-s*s*.1);}
"""
sub("const GLSL_NOISE=`","const GLSL_ROLL=`"+ROLL+"`,GLSL_WIND=`"+WIND+"`;\nconst GLSL_NOISE=`")
sub("const MEADOW_VERT=`${GLSL_WARP}","const MEADOW_VERT=`${GLSL_WARP}${GLSL_ROLL}${GLSL_WIND}")
sub("vec3 w=warpW(iPos+p);vW=w;","""vec3 rl=rollAt(iPos.xz);vec2 dv=iPos.xz-uPush.xy;float r=length(dv)+.01,sp=uPush.z;vec2 ou=dv/r;
    float dn=uPush.w*(.62+.38*min(1.,sp))*(1.-smoothstep(4.2+1.2*sp,8.+6.*sp,r+1.2*sin(iSeed*40.)));                         /* pressed flat underneath and around it */
    float rp=uPush.w*sp*.42*(.5+.5*sin(r*1.05-uTime*9.+iSeed*1.5))*smoothstep(4.,8.,r)*(1.-smoothstep(13.,24.,r));       /* gusts running outward */
    float s0=r-uShk.z;float f=clamp(max(rl.x*.94,dn)+rp+uShk.w*.8*exp(-s0*s0*.09),0.,.96);vec2 dr=ou*(dn+rp+.25)+rl.yz*rl.x*1.1;dr/=length(dr)+.001;
    float an=(iSeed-.5)*.9+sin(uTime*13.+iSeed*50.)*.10*dn;dr=mat2(cos(an),-sin(an),sin(an),cos(an))*dr;
    p.xz=mix(p.xz,p.xz*.55+dr*position.y*iSc*fade*1.75,f);p.y*=1.-.84*f;vF=f;vec3 w=warpW(iPos+p);vW=w;""")
sub("varying float vSeed;\n  void main(){float d=distance(iPos,uCam);","varying float vSeed;varying float vF;\n  void main(){float d=distance(iPos,uCam);")
sub("varying float vSeed;${GLSL_NOISE}${GLSL_SHADOW}\n  void main(){if(vW.y<uClipY)discard;","varying float vSeed;varying float vF;${GLSL_NOISE}${GLSL_SHADOW}\n  void main(){if(vW.y<uClipY)discard;")
# standing grass is deeper with pale tips, so you can see where it's been laid down and turned silver
sub("vec3 col=mix(base*.86,tip*1.12,smoothstep(.05,1.,vH))*(.94+.12*vSeed);","vec3 deep=mix(vec3(.40,.34,.14),vec3(.52,.40,.15),vSeed),col=mix(deep*.8,mix(deep,vec3(.90,.76,.40),.62),smoothstep(.15,1.,vH));col=mix(col,mix(vec3(.97,.86,.58),vec3(1.06,1.,.82),vSeed)*(.74+.34*vH),vF*.92);")
# chunkier blades, fewer of them, in a patch that follows the sphere
sub("const B=11,SEG=4,","const B=8,SEG=2,");sub("lean=.12+r()*.5,hj=.55+r()*.55,w=.026+r()*.024","lean=.14+r()*.4,hj=.8+r()*.6,w=.085+r()*.075")
i0=h.index('function meadowFor(A)');i1=h.index('function setGrass(lv)');h=h[:i0]+h[i0:i1].replace('.95','.72')+h[i1:]
sub("const ratio=keep/((.55+.45*patch)*.8);","const drift=Math.max(0,Math.min(1,(fbm(x*.032+7,z*.032-3,3)+.10)*3.2+.42)),ratio=drift<.06?9:keep/(.25+.75*drift);")
sub("(.55+rr()*.7)*(1+.5*patch)*.8","(.62+rr()*.5)*(.55+.6*drift)")
sub("const GRASS_LV=[['Full',52,1],['Medium',40,.6],['Light',28,.35],['Off',0,0]];","const GRASS_LV=[['Thick',46,1],['Medium',38,.8],['Light',28,.55],['Off',0,0]];")
i0=h.index('const BB_VERT=`${GLSL_WARP}');h=h.replace('const BB_VERT=`${GLSL_WARP}','const BB_VERT=`${GLSL_WARP}${GLSL_ROLL}${GLSL_WIND}',1)
sub("wp+=warpW(offset)-offset;","if(scale<2.6){vec3 rl=rollAt(offset.xz);wp.y-=position.y*scale*.78*rl.x;wp.xz+=(rl.yz*rl.x*.8+windAt(offset.xz,uTime)*.7)*position.y*position.y*scale*.6;}wp+=warpW(offset)-offset;")
i0=h.index('const TERRAIN_FRAG');i1=h.index('const MEADOW_VERT');t=h[i0:i1]
assert t.count('${GLSL_NOISE}')==1 and t.count('base*=.9+.18*n3;')==1
t=t.replace('${GLSL_NOISE}','${GLSL_NOISE}${GLSL_ROLL}').replace('base*=.9+.18*n3;',"""base*=.9+.18*n3;
    vec3 rl=rollAt(vW.xz);if(rl.x>.01){float st=vnoise(vW.xz*.75)*.6+vnoise(vW.xz*2.3)*.4,e=rl.x*(1.-rl.x)*4.;
      base=mix(base,base*mix(vec3(.68,.58,.50),vec3(1.02,.96,.84),smoothstep(.3,.7,st)),rl.x*.85);base=mix(base,base*vec3(.70,.60,.52),e*.5);}
    {float gr=distance(vW.xz,uPush.xy),gw=uPush.z*smoothstep(3.,6.,gr)*(1.-smoothstep(9.,21.,gr)),gs=gr-uShk.z;   /* gusts running out over the grass */
      if(gw>.01)base*=1.+gw*.13*smoothstep(-.2,.9,sin(gr*.95-uTime*8.5+vnoise(vW.xz*.3)*5.))*(.5+.5*vnoise(vW.xz*.8));base*=1.+uShk.w*.18*exp(-gs*gs*.14);}""")
h=h[:i0]+t+h[i1:]
# near grass: not in the mirror or the shadow map. And no second opinion about speed from the old game
sub("m.frustumCulled=false;A.group.add(m);MEADOW.mesh=m;","m.frustumCulled=false;m.layers.set(4);A.group.add(m);MEADOW.mesh=m;")
h=re.sub(r"if\(!LITE&&window\.TV\)TV\.watchSpeed\(.*?\}\);\n","",h,count=1)
# painting: 36 looks per pixel instead of 64, spread over the same brush
sub("for(int j=0;j<=3;j++){for(int i=0;i<=3;i++){vec2 o=vec2(float(i),float(j))*px;","for(int j=0;j<=2;j++){for(int i=0;i<=2;i++){vec2 o=vec2(float(i),float(j))*px*1.5;")
sub("m0/=16.;m1/=16.;m2/=16.;m3/=16.;","m0/=9.;m1/=9.;m2/=9.;m3/=9.;")
sub("abs(s0/16.-m0*m0),v1=abs(s1/16.-m1*m1),v2=abs(s2/16.-m2*m2),v3=abs(s3/16.-m3*m3)","abs(s0/9.-m0*m0),v1=abs(s1/9.-m1*m1),v2=abs(s2/9.-m2*m2),v3=abs(s3/9.-m3*m3)")
# shadow map: nothing in it needs to look up shadows, and it can be a bit smaller
sub("renderer.setRenderTarget(shadowRT);renderer.clear();renderer.render(scene,sunCam);","U.uShadowOn.value=0;renderer.setRenderTarget(shadowRT);renderer.clear();renderer.render(scene,sunCam);")
sub("const SHS=LITE?1024:2048,","const SHS=LITE?1024:1536,")
# the sphere is marked by alpha .75
sub("vec2 px=uRad/uRes;","float mk=texture2D(tDiffuse,uv).a;vec2 px=uRad/uRes;")
# the landscape is painted without the animals in it (they are marked by alpha 0), so they don't smear into the paint
sub("m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0,c;","m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0,c;vec4 w=vec4(0.),t;float q,all=1.-step(.5,texture2D(tDiffuse,uv).a);")
for n,o in((0,"-o.x,-o.y"),(1,"o.x,-o.y"),(2,"o.x,o.y"),(3,"-o.x,o.y")):
    sub("c=texture2D(tDiffuse,uv+vec2(%s)).rgb;m%d+=c;s%d+=c*c;"%(o,n,n),"t=texture2D(tDiffuse,uv+vec2(%s));q=max(all,step(.5,t.a));c=t.rgb*q;m%d+=c;s%d+=c*t.rgb;w[%d]+=q;"%(o,n,n,n))
sub("m0/=9.;m1/=9.;m2/=9.;m3/=9.;","w=max(w,vec4(.001));m0/=w.x;m1/=w.y;m2/=w.z;m3/=w.w;")
sub("abs(s0/9.-m0*m0),v1=abs(s1/9.-m1*m1),v2=abs(s2/9.-m2*m2),v3=abs(s3/9.-m3*m3)","abs(s0/w.x-m0*m0),v1=abs(s1/w.y-m1*m1),v2=abs(s2/w.z-m2*m2),v3=abs(s3/w.w-m3*m3)")
sub("float a0=v0.r+v0.g+v0.b,a1=v1.r+v1.g+v1.b,a2=v2.r+v2.g+v2.b,a3=v3.r+v3.g+v3.b;","vec4 few=step(w,vec4(1.5))*9.;float a0=v0.r+v0.g+v0.b+few.x,a1=v1.r+v1.g+v1.b+few.y,a2=v2.r+v2.g+v2.b+few.z,a3=v3.r+v3.g+v3.b+few.w;")
# the ball and the land never mix under the brush, so the ball keeps a clean round edge. Inside or outside is worked out from where
# the ball really is, not from the marks, so a half-faded tree in front of it still gets painted together with it
assert h.count("q=max(all,step(.5,t.a));")==4
for o in("-o.x,-o.y","o.x,-o.y","o.x,o.y","-o.x,o.y"):
    sub("t=texture2D(tDiffuse,uv+vec2(%s));q=max(all,step(.5,t.a));"%o,"t=texture2D(tDiffuse,uv+vec2(%s));q=max(all,step(.5,t.a)*(rim?1.-abs(inB(uv+vec2(%s))-ball):1.));"%(o,o))
sub("float mk=texture2D(tDiffuse,uv).a;","float g0=ballAt(uv),ball=step(0.,g0);bool rim=uBC.w>0.&&abs(g0)<uRim;")
sub("uniform float uRad,uWarp,uWob,uWT;varying vec2 vUv;","uniform float uRad,uWarp,uWob,uWT,uRim;uniform vec4 uBC;uniform vec2 uTan;varying vec2 vUv;\n    float ballAt(vec2 u){vec3 r=vec3((u*2.-1.)*uTan,-1.);float d=dot(r,uBC.xyz);return d*d/dot(r,r)-uBC.w;}float inB(vec2 u){return step(0.,ballAt(u));}")
sub("uWarp:{value:0},uWob:{value:0},uWT:{value:0}}","uWarp:{value:0},uWob:{value:0},uWT:{value:0},uBC:{value:new THREE.Vector4()},uRim:{value:.05},uTan:{value:new THREE.Vector2(1,1)}}")
i=h.index('updatePaint();\nenterArea(AREAS[0]);');h=h[:i]+open('lurk.js',encoding='utf8').read()+'</body></html>\n'
os.makedirs(OUT,exist_ok=True);open(OUT+'index.html','w',encoding='utf8').write(h)
for f in re.findall(r'src="((?:lib|models)/[^"]+)"',h)+['audio/magpie.mp3','audio/sheep.mp3','audio/kookaburra.mp3','audio/quiet-bush.mp3','audio/whipbird.mp3']:
    os.makedirs(os.path.dirname(OUT+f),exist_ok=True);shutil.copy(SRC+f,OUT+f)
shutil.copy('song.mp3',OUT+'audio/great-southern-friend.mp3')
if os.path.exists(OUT+'audio/music-golden-summer.mp3'):os.remove(OUT+'audio/music-golden-summer.mp3')
print(len(h),sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(OUT) for f in fs))
