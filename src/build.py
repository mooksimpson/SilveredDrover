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
h='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>It was here first</title>\n<meta name="claude:search" content="'+desc+'">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0">\n'+h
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

i=h.index('updatePaint();\nenterArea(AREAS[0]);');h=h[:i]+open('lurk.js',encoding='utf8').read()+'</body></html>\n'
os.makedirs(OUT,exist_ok=True);open(OUT+'index.html','w',encoding='utf8').write(h)
for f in re.findall(r'src="((?:lib|models)/[^"]+)"',h)+['audio/magpie.mp3','audio/sheep.mp3','audio/kookaburra.mp3','audio/quiet-bush.mp3','audio/whipbird.mp3','audio/music-golden-summer.mp3']:
    os.makedirs(os.path.dirname(OUT+f),exist_ok=True);shutil.copy(SRC+f,OUT+f)
print(len(h),sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(OUT) for f in fs))
