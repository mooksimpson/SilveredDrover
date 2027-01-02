/* =====================================================================
   IT WAS HERE FIRST: you are the mirror sphere
   Everything below is the new game. The landscape, sheep, light and paint come from Golden Summers.
   Numbers worth playing with are all in TUNE.
   ===================================================================== */
const TUNE={hang:1,R:5,speed:12,sprint:1.9,jump:20,gravity:27,bump:3.4,
  /* how things sit on the sphere: size, leg stretch, how far they stick out */
  sheep:{size:2.17,stretch:1.4,out:1.05},horse:{size:1.3,stretch:1.25,out:1.65},wheat:{size:1.25,stretch:1,out:-.25,plant:1,sep:.2},
  cow:{size:1.25,stretch:1.2,out:1.35},fox:{size:1.9,stretch:1.3,out:.85},maize:{size:1.05,stretch:1,out:-.5,plant:1,sep:.2},thistle:{size:1.1,stretch:1,out:-.45,plant:1,sep:.2},burr:{size:1.5,stretch:1,out:.12,plant:1,sep:.16},
  capeweed:{size:1.7,stretch:1,out:.02,plant:1,sep:.17},rose:{size:1.25,stretch:1,out:-.5,plant:1,sep:.18},hollyhock:{size:1,stretch:1,out:-.6,plant:1,sep:.17},foxglove:{size:1.15,stretch:1,out:-.3,plant:1,sep:.17},agapanthus:{size:1.25,stretch:1,out:-.1,plant:1,sep:.18},
  lavender:{size:1.6,stretch:1,out:-.1,plant:1,sep:.17},curse:{size:1.4,stretch:1,out:-.1,plant:1,sep:.17},box:{size:1.1,stretch:1,out:-.2,plant:1,sep:.18},picket:{size:1.3,stretch:1,out:-.3,plant:1,sep:.18},palm:{size:.75,stretch:1,out:-.6,plant:1,sep:.4},
  idle:2.2,                       /* seconds of standing still before it turns to look at you */
  turnTo:1.5,turnAway:1.15,        /* how fast it turns to you, and away again (radians a second) */
  smile:[.2,.06],bigSmile:[1,.34], /* [width, opening]: the little one is normal, the big one is only for the very end of the day */
  fearHidden:7,fearMoving:14,horses:6,
  field:{u0:34,u1:84,v0:-62,v1:-19},sheaves:34,
  day:200,                        /* seconds from mid-afternoon to nightfall */
  bend:[.1,.33],bendUp:.66,          /* and while it hangs in the air at nightfall */
  flies:[220,380]}         /* fireflies on a phone, on a computer */;                 /* distortion with nothing aboard and with a full load, 0 to 1. */
const LK={mode:'title',t:0,hour:16.4,over:false,stuck:[],flung:[],fin:null,rest:null,horses:[],palms:[],got:{},big:0,nSheep:0,cut:0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angD=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),pick=a=>a[(Math.random()*a.length)|0];
const COARSE=matchMedia('(pointer:coarse)').matches;
const FEAR={x:1e6,z:1e6,r:9,hold:false};                         /* what the flock is wary of: always the sphere */
let S=null,VW=null,WH=null;

/* wool over the gap when a sheep stretches down to eat: tucked inside the fleece the rest of the time */
let NECKG=null;
function sheepNeck(rig){const h=rig.bones.Head,root=rig.o;if(!h)return;const keep=root.parent;if(keep)keep.remove(root);root.updateMatrixWorld(true);const hm=new THREE.Matrix4().copy(h.matrixWorld).invert(),p=new THREE.Vector3().setFromMatrixPosition(h.matrixWorld),k=rig.M.sc*h.matrixWorld.getMaxScaleOnAxis()/rig.M.sc;
  if(!NECKG){const a=p.clone().add(new THREE.Vector3(0,-.015,-.01)),b=p.clone().add(new THREE.Vector3(0,-.13,-.42));NECKG=new THREE.TubeGeometry(new THREE.LineCurve3(a,b),5,.088,12);NECKG.applyMatrix4(hm)}
  let col=new THREE.Color('#e8dcc2');root.traverse(m=>{if(m.isSkinnedMesh){const L=[].concat(m.material).slice().sort((x,y)=>y.color.getHSL({}).l-x.color.getHSL({}).l);rig.nk=rig.nk||new THREE.Mesh(NECKG,NECKM||(NECKM=new THREE.MeshLambertMaterial({color:L[0].color.clone(),emissive:L[0].emissive.clone(),opacity:0})))}});
  if(rig.nk){rig.nk.frustumCulled=false;h.add(rig.nk)}if(keep)keep.add(root)}
let NECKM=null;

/* ---------- the sphere ---------- */
function makeSphere(){const R=TUNE.R,crt=new THREE.WebGLCubeRenderTarget(COARSE?256:384,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const cam=new THREE.CubeCamera(R*.9,4000,crt);cam.children.forEach(k=>k.layers.enable(2));scene.add(cam);
  const g=new THREE.Group(),un=Object.assign({},U,{env:{value:crt.texture},uGhost:{value:.9},uRip:{value:0}});
  const ball=new THREE.Mesh(new THREE.SphereGeometry(R,96,72),new THREE.ShaderMaterial({uniforms:un,
    vertexShader:`varying vec3 vWP;varying vec3 vWN;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vWN=normalize(mat3(modelMatrix)*normal);vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`precision highp float;uniform samplerCube env;uniform vec3 uSunDir,uSun,uFogColor,uZenith;uniform float uFogDensity,uGhost,uRip,uTime;varying vec3 vWP;varying vec3 vWN;varying float vD;
      void main(){vec3 V=normalize(vWP-cameraPosition),N=normalize(vWN);
        if(uRip>.01){float a=acos(clamp(N.y,-1.,1.));N=normalize(N+vec3(0.,1.,0.)*sin(a*18.-uTime*7.)*uRip*.12);}
        float nv=max(dot(-V,N),0.);vec3 Rf=reflect(V,N);
        /* mirror, sliding towards a bent view of what is behind it when it hides */
        vec3 Th=normalize(V+N*.42*(1.-nv)*(1.-nv));
        vec3 c=mix(textureCube(env,Rf).rgb,textureCube(env,Th).rgb,uGhost*mix(.5,.94,smoothstep(.05,.75,nv)));
        c=mix(c,mix(vec3(.86,.89,.96),uZenith,.25),.16*(1.-uGhost));
        c=mix(c,vec3(.97,.97,1.),pow(1.-nv,2.6)*.55*(1.-uGhost*.6));
        c+=uSun*(pow(max(dot(Rf,uSunDir),0.),260.)*1.5+pow(max(dot(Rf,uSunDir),0.),12.)*.07)*(1.-uGhost*.55);
        float f=1.-exp(-uFogDensity*uFogDensity*vD*vD);gl_FragColor=vec4(mix(c,uFogColor,f),.75);}`}));   /* alpha .75 tells the painter this is the sphere: it gets a bigger brush */
  g.add(ball);
  const face=new THREE.Group();face.rotation.order='YXZ';g.add(face);
  const on=(lon,lat,r)=>{const a=lon*Math.PI/180,b=lat*Math.PI/180;return new THREE.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(r)};
  /* the Golden Summers bead eyes, same places, same slightly uneven sizes */
  const bead=new THREE.MeshBasicMaterial({color:0x15110f}),glint=new THREE.MeshBasicMaterial({color:0xf6f3ec}),eyes=[];
  [[-34,-22,.085],[31,-28,.076]].forEach(([lo,la,k])=>{const r=R*k,b=new THREE.Group(),n=on(lo,la,1);b.position.copy(n).multiplyScalar(R*.99);
    b.add(new THREE.Mesh(new THREE.SphereGeometry(r,20,16),bead));const gl=new THREE.Mesh(new THREE.SphereGeometry(r*.26,8,6),glint);gl.position.copy(n).multiplyScalar(r*.72).add(new THREE.Vector3(-r*.28,r*.42,0));b.add(gl);face.add(b);eyes.push(b)});
  /* the mouth: at rest the flat little line with fangs from "The Visitor"; smiling, it grows past the eyes */
  const NX=36,NY=7,mg=new THREE.BufferGeometry(),mp=new Float32Array((NX+1)*(NY+1)*3),mc=new Float32Array(mp.length),ix=[];
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const k=(j*(NX+1)+i)*3,e=Math.abs(j/NY-.5)*2;mc[k]=.05+.30*e*e;mc[k+1]=.02+.045*e*e;mc[k+2]=.02+.05*e*e;if(i<NX&&j<NY){const a=j*(NX+1)+i;ix.push(a,a+NX+1,a+1,a+1,a+NX+1,a+NX+2)}}
  mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.setAttribute('color',new THREE.BufferAttribute(mc,3));mg.setIndex(ix);
  const mouth=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));mouth.frustumCulled=false;face.add(mouth);
  const cone=new THREE.ConeGeometry(1,1,10);cone.rotateX(Math.PI);cone.translate(0,-.5,0);
  const ivory=new THREE.MeshLambertMaterial({color:0xf3ead2,emissive:0x6b6250,side:THREE.DoubleSide}),teeth=[],rr=mulberry32(77);
  const tooth=(s,up,rest,big)=>{const m=new THREE.Mesh(cone,ivory);m.matrixAutoUpdate=false;m.frustumCulled=false;face.add(m);teeth.push({m,s,up,rest,big})};
  tooth(-.42,1,.62,2.0);tooth(.36,1,.5,1.75);tooth(.62,1,.24,1.0);
  [-.86,-.7,-.56,-.26,-.1,.06,.2,.5,.76,.9].forEach(s=>tooth(s+(rr()-.5)*.03,1,0,.6+rr()*.5));
  [-.78,-.6,-.4,-.2,0,.17,.35,.55,.74].forEach((s,i)=>tooth(s+(rr()-.5)*.03,-1,0,.55+rr()*.45+(i===1||i===7?.6:0)));
  const M=new THREE.Matrix4(),ax=new THREE.Vector3(),ay=new THREE.Vector3(),az=new THREE.Vector3();
  function pose(show,wide,open){mouth.visible=show>.02;teeth.forEach(q=>q.m.visible=false);if(show<=.02)return;
    const hw=lerp(12,52,wide)*show,curl=22*wide,base=lerp(-31,-46,wide),lat=(s)=>base+curl*s*s,gap=s=>lerp(1.7,46,open)*Math.pow(Math.max(0,1-s*s),.55)+.25;
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const s=i/NX*2-1,v=on(s*hw,lat(s)+gap(s)*.25-gap(s)*j/NY,R*1.008),k=(j*(NX+1)+i)*3;mp[k]=v.x;mp[k+1]=v.y;mp[k+2]=v.z}
    mg.attributes.position.needsUpdate=true;
    for(const q of teeth){const len=(q.rest*(1-wide)+q.big*wide*(q.rest?lerp(.75,1,open):smooth(.35,.9,wide)*lerp(.55,1,open)))*show*(q.up<0?smooth(.12,.5,open):1);if(len<.03)continue;
      const la=lat(q.s)+gap(q.s)*.25-(q.up<0?gap(q.s):0),p=on(q.s*hw,la,R*1.012);az.copy(p).normalize();ax.set(0,1,0).cross(az).normalize();ay.copy(az).cross(ax).normalize();
      const w=len*(q.rest?.2:.27);M.makeBasis(ax.multiplyScalar(w),ay.multiplyScalar(len*q.up),az.multiplyScalar(w*.8));M.setPosition(p);q.m.matrix.copy(M);q.m.matrixWorldNeedsUpdate=true;q.m.visible=true}}
  const roll=new THREE.Group();g.add(roll);          /* everything it has picked up turns with it */
  A.group.add(g);
  return{R,g,roll,ball,un,face,eyes,pose,crt,cam,x:0,y:0,z:0,vx:0,vz:0,sp:0,wantEyes:false,eye:0,wantSmile:false,smile:0,open:0,ghost:.9,look:0,tilt:0,still:0,faced:false,leaving:null,fy:0,ft:0,tv:0,fi:0}}
const _ax=new THREE.Vector3(),_rq=new THREE.Quaternion(),_up=new THREE.Vector3(0,1,0);
function sphereGround(x,z){return groundUnder(A,x,z,TUNE.R)+TUNE.R+.45+(S&&LK.nSheep?.4:0)+(S&&LK.big>1.2?.3:0)}
function placeSphere(x,z){S.x=x;S.z=z;S.y=sphereGround(x,z);S.vx=S.vz=0}
const _q0=new THREE.Quaternion(),_dq=new THREE.Quaternion(),_eu=new THREE.Euler(0,0,0,'YXZ');
/* turn the face, and swing everything stuck to the ball round with it. Returns how far is left to go */
function turnTo(yaw,tilt,rate,dt){const F=S.face.quaternion,off=angD(yaw,S.fy);S.tv=lerp(S.tv||0,rate,Math.min(1,dt*2.2));
  const st=S.tv*dt*Math.min(1,Math.abs(off)/.6+.06);S.fy+=clamp(off,-st,st);S.ft+=clamp(tilt-S.ft,-st*.6,st*.6);
  _q0.copy(F);F.setFromEuler(_eu.set(S.ft,S.fy,0));_dq.copy(F).multiply(_q0.invert());S.roll.quaternion.premultiply(_dq).normalize();return Math.abs(off)}
function sphereStep(dt,t,moving){
  /* space: jump */
  if(keys.has(' ')&&!LK.auto&&!S.hop&&LK.mode==='sphere'&&!LK.over){S.vy=TUNE.jump;S.hop=.01;noiseHit(320,90,.25,.2,1)}
  if(S.hop){S.still=0;S.vy-=TUNE.gravity*dt;S.hop+=S.vy*dt;if(S.hop<=0){S.hop=0;S.vy=0;noiseHit(150,45,.4,.5,1);bubble(.35);thump(1)}}
  S.x+=S.vx*dt;S.z+=S.vz*dt;const dx=S.x-VW.cx,dz=S.z-VW.cz,d=Math.hypot(dx,dz);if(d>200){S.x=VW.cx+dx/d*200;S.z=VW.cz+dz/d*200}
  const gy=sphereGround(S.x+S.vx*.4,S.z+S.vz*.4);S.y+=(gy-S.y)*Math.min(1,dt*(gy>S.y?4:2));S.y=Math.max(S.y,sphereGround(S.x,S.z)-.4);
  S.sp=Math.hypot(S.vx,S.vz);S.still=moving?0:S.still+dt;const q=S.roll.quaternion;
  let smile=null;
  if(S.still>TUNE.idle||LK.mode==='title'||LK.over){            /* left alone: turn right round to you, then a small smile */
    if(!S.faced){S.faced=true;S.tv=0}const c=camera.position,off=turnTo(Math.atan2(c.x-S.x,c.z-S.z),clamp(Math.atan2(S.y-c.y,Math.hypot(c.x-S.x,c.z-S.z))-.56,-.9,.4),TUNE.turnTo,dt);
    if(off<.3)smile=LK.fin&&LK.fin.p>5.7&&LK.fin.p<8.3?TUNE.bigSmile:TUNE.smile}
  if(S.sp>.25&&!(S.still>TUNE.idle)){const h=Math.atan2(S.vx,S.vz);let roll=1;
    if(S.leaving==null&&S.faced&&moving){S.leaving=1;S.tv=0}
    if(moving||!S.faced){const off=turnTo(h,-.56,S.faced?TUNE.turnAway:6,dt);if(S.faced){roll=1-smooth(.15,1.5,off);if(off<.12){S.faced=false;S.leaving=null}}}
    /* the legs roll underneath; the face stays level, looking where it's going */
    _ax.set(S.vz/S.sp,0,-S.vx/S.sp);q.premultiply(_rq.setFromAxisAngle(_ax,S.sp*dt/TUNE.R*roll)).normalize()}
  if(!moving&&S.still>TUNE.idle)S.leaving=null;
  const sm=smile||[0,0];S.smile+=(sm[0]-S.smile)*Math.min(1,dt*(smile?2:3));S.open+=(sm[1]-S.open)*Math.min(1,dt*(smile?1.8:4));
  const gh=S.faced?(smile?0:.2):lerp(.85,.3,clamp(S.sp/6,0,1));S.ghost+=(gh-S.ghost)*Math.min(1,dt*2.2);S.un.uGhost.value=S.ghost;
  S.un.uRip.value+=((S.sp>7?.3:0)-S.un.uRip.value)*Math.min(1,dt*2);
  S.g.position.set(S.x,S.y+(S.lift||0)+(S.hop||0)+Math.sin(t*.8)*.09,S.z);FEAR.x=LK.fin||LK.dawn?1e6:S.x;FEAR.z=S.z;FEAR.r=S.sp<4?TUNE.fearHidden:TUNE.fearMoving;
  const bl=Math.sin(t*.55)>.992?.12:1;S.eyes.forEach(b=>b.scale.y=bl);S.pose(1,S.smile,S.open)}
function sphereCube(n){if(!S)return;S.g.visible=false;S.cam.position.copy(S.g.position);S.cam.updateMatrixWorld(true);sky.position.copy(S.g.position);
  for(let i=0;i<n;i++){const f=S.fi++%6;renderer.setRenderTarget(S.crt,f);renderer.render(scene,S.cam.children[f])}
  S.g.visible=true;sky.position.copy(camera.position)}

function lineClear(ax,ay,az,bx,by,bz){for(let i=1;i<7;i++){const k=i/7;if(A.height(lerp(ax,bx,k),lerp(az,bz,k))>lerp(ay,by,k)+.2)return false}return true}
/* ---------- collecting sheep: body inside, legs out, still kicking ---------- */
const pale=new Map();function paleLegs(q,on){q.g.traverse(m=>{if(!m.isMesh)return;const f=x=>{if(!on)return x.userData.was||x;if(x.userData.was)return x;let p=pale.get(x);if(!p){p=x.clone();p.emissive.copy(x.color).multiplyScalar(.5);p.userData={was:x};pale.set(x,p)}return p};m.material=Array.isArray(m.material)?m.material.map(f):f(m.material)})}
function freeSheep(){return A.allSheep.filter(q=>!q.taken)}
const FACE=new THREE.Vector3(0,Math.sin(-.58),Math.cos(-.58));     /* the middle of the face: stuck things part around it */
function stick(kind,o,q){const T=TUNE[kind];S.g.updateMatrixWorld(true);
  const from=S.roll.worldToLocal(o.position.clone()),fq=S.roll.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(o.quaternion),n=from.clone().normalize(),c=new THREE.Vector3();
  /* find a gap so they don't all pile into one spot */
  let best=n.clone(),bs=-9;for(let i=0;i<110;i++){c.copy(n);if(i){const k=.12+i*.018;c.x+=(Math.random()-.5)*2*k;c.y+=(Math.random()-.5)*2*k;c.z+=(Math.random()-.5)*2*k;c.normalize()}
    let m=.5;for(const e of LK.stuck)m=Math.min(m,e.n.angleTo(c)-(e.kind==='horse'?.1:0));if(m>bs){bs=m;best.copy(c)}if(m>(T.sep||.3))break}
  const to=new THREE.Quaternion().setFromUnitVectors(_up,T.plant?best:best.clone().negate()).multiply(new THREE.Quaternion().setFromAxisAngle(_up,Math.random()*TAU));
  const s1=T.size*(.88+Math.random()*.24);S.roll.add(o);LK.stuck.push({kind,o,q,n:best,from,fq,to,t:0,s0:T.plant&&kind!=='palm'?.3:o.scale.x,s1,out:T.out*s1/T.size,st:T.stretch});LK.big=Math.max(LK.big,kind==='palm'?2.2:T.plant?.9:T.out)}
function progress(){}
const _fl=new THREE.Vector3(),_nn=new THREE.Vector3(),_cx=new THREE.Vector3(),_pq=new THREE.Quaternion();
function stuckStep(dt,t){_fl.copy(FACE).applyQuaternion(S.face.quaternion).applyQuaternion(_pq.copy(S.roll.quaternion).invert());for(const k of LK.stuck){k.t+=dt*3.4;const u=Math.min(1,k.t),e=u*u*(3-2*u),q=k.q,sc=lerp(k.s0,k.s1,e);k.o.scale.set(sc,sc*lerp(1,k.st,e),sc);
    /* slide aside to leave the face clear */
    const an=k.n.angleTo(_fl);_pq.identity();if(an<1.7&&an>.001){_cx.crossVectors(_fl,k.n).normalize();_pq.setFromAxisAngle(_cx,.62*(1-an/1.7))}_nn.copy(k.n).applyQuaternion(_pq);
    _v3.copy(_nn).multiplyScalar(TUNE.R+k.out);k.o.position.copy(k.from).lerp(_v3,e);k.o.quaternion.copy(k.fq).slerp(_dq.copy(_pq).multiply(k.to),e);
    if(k.kind==='sheep'&&q.rig){const kick=.25+.95*smooth(.1,.7,Math.sin(t*.9+q.phase*3));poseSheep(q.rig,t*(7+q.phase%3)+q.phase*5,kick,0,t)}   /* bursts of kicking */
    else if(k.kind==='horse')horseLegs(q,t*1.5+q.ph,.35+.5*smooth(0,.7,Math.sin(t*.7+q.ph)));else if(k.kind==='cow'||k.kind==='fox'){quadLegs(q,t*(k.kind==='fox'?3.2:1.4)+q.ph,.3+.5*smooth(0,.7,Math.sin(t*.8+q.ph)))}}}
function runOver(){for(const q of A.allSheep)if(!q.taken&&Math.hypot(q.x-S.x,q.z-S.z)<TUNE.bump){q.taken=true;q.sh.visible=false;stick('sheep',q.g,q);paleLegs(q,true);LK.nSheep++;got('sheep');callOut('sheep');baa(new THREE.Vector3(S.x,S.y,S.z),.5);bubble(.3);progress()}
  for(const h of LK.horses)if(!h.taken&&Math.hypot(h.x-S.x,h.z-S.z)<TUNE.bump+.6){h.taken=true;h.sh.visible=false;stick(h.kind,h.g,h);got(h.kind);callOut(h.kind);bubble(.5);if(h.kind==='horse'){h.r.mesh.material.emissiveIntensity=.7;neigh()}else h.kind==='cow'?moo():yap()}
  reap();reapCrops()}
/* ---------- nightfall: up it goes, shakes like a wet dog, everything flies off ---------- */
function startFinale(){LK.over=true;hud(true);$('lkMap').hidden=true;hint('');LK.fin={t:0,p:0,said:false,done:false,T:LK.t-LK.t0,n:LK.nSheep,sp:speciesN(),G:Object.assign({},LK.got)};LK.stuck.forEach(k=>{k.off=3.15+Math.random()*1.75})}
const _wv=new THREE.Vector3(),_wq=new THREE.Quaternion();
function finaleStep(dt,t){const F=LK.fin;if(!F){if(!LK.dawn)S.lift=0;S.g.rotation.set(0,0,0);return}F.t+=dt;const T=F.p=F.t<3?F.t:Math.max(3,F.t-TUNE.hang);
  S.lift=22*smooth(.4,2.95,T)-13*smooth(6.4,8.8,T);
  const env=smooth(3,3.35,T)*(1-smooth(4.9,5.5,T)),an=Math.sin(T*25)*.62*env;                      /* the shake rolls it about the line towards you */
  _ax.set(Math.sin(S.fy),0,Math.cos(S.fy));S.g.quaternion.setFromAxisAngle(_ax,an);if(env>.3&&(F.fl||0)<T){F.fl=T+.1;noiseHit(700,240,.1,.34,1.2)}
  for(let i=LK.stuck.length-1;i>=0;i--){const k=LK.stuck[i];if(T<k.off)continue;shed(i)}
  if(T>5.9&&!F.said){F.said=true;say('cracker')}
  if(T>8.7&&!F.done){F.done=true;if(LK.auto){startDawn(true);return}const G=F.G,N=Object.keys(SPECIES).length,bits=[];for(const[k,a,b]of[['horse','horse','horses'],['cow','cow','cows'],['fox','fox','foxes']])if(G[k])bits.push(G[k]+' '+(G[k]>1?b:a));
    say('again');card('What a cracker of a day',`${F.n} sheep${bits.length?', '+bits.join(', '):''}. ${F.sp} of ${N} introduced species.`,F.sp===N?'For a minute there, I thought we had it.':'All back where they started. Can’t shake them for long.','Go again','No thanks')}}
/* one thing comes unstuck and goes flying */
function shed(i){const k=LK.stuck[i];LK.stuck.splice(i,1);S.g.updateMatrixWorld(true);A.group.attach(k.o);
    _wv.copy(k.o.position).sub(S.g.position).normalize();const side=Math.random()<.5?-1:1;k.v=_wv.clone().multiplyScalar(7+Math.random()*9);k.v.x+=Math.cos(S.fy)*side*(3+Math.random()*7);k.v.z-=Math.sin(S.fy)*side*(3+Math.random()*7);k.v.y+=3+Math.random()*6;
    k.w=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(14);k.sc=k.o.scale.clone();k.land=0;LK.flung.push(k);if(k.kind==='sheep'&&Math.random()<.45)baa(k.o.position,.8);if(k.kind==='horse')neigh(.5);if(k.kind==='cow')moo()}
/* flying, landing, and getting back up as if nothing happened */
function flungStep(dt){for(const k of LK.flung){if(k.land===2)continue;const o=k.o,animal=!!k.q&&k.kind!=='palm';
    if(!k.land){k.v.y-=13*dt;o.position.addScaledVector(k.v,dt);const w=k.w.length();o.quaternion.premultiply(_wq.setFromAxisAngle(_wv.copy(k.w).normalize(),w*dt));const y=A.height(o.position.x,o.position.z);
      if(o.position.y<y+.15){o.position.y=y;if(Math.abs(k.v.y)>5&&!k.bn){k.bn=1;k.v.multiplyScalar(.4);k.v.y=Math.abs(k.v.y);k.w.multiplyScalar(.5)}else{k.land=1;k.lt=0;k.lq=o.quaternion.clone();k.yaw=Math.random()*TAU;if(!animal){k.land=2;if(k.kind==='burr')o.position.y+=.2}}}}
    else{k.lt+=dt*1.6;const u=smooth(0,1,k.lt);o.quaternion.copy(k.lq).slerp(_wq.setFromAxisAngle(_up,k.yaw),u);o.scale.copy(k.sc).lerp(_wv.setScalar(k.s0),u);
      if(k.lt>=1){k.land=2;const q=k.q;q.x=o.position.x;q.z=o.position.z;q.yaw=k.yaw;q.taken=false;q.sh.visible=true;o.scale.setScalar(k.s0);if(k.kind==='sheep'){paleLegs(q,false);q.tx=q.x;q.tz=q.z;q.state='graze';q.timer=2+Math.random()*4}else{q.st='graze';q.t=3+Math.random()*4;q.sp=0;if(k.kind==='horse')q.r.mesh.material.emissiveIntensity=.34}}}}}

/* ---------- fireflies: shaken loose with everything else, they drift down and settle in the grass ---------- */
let FLY=null;
function makeFlies(){const n=TUNE.flies[COARSE?0:1],g=new THREE.BufferGeometry(),p=new Float32Array(n*3),a=new Float32Array(n*2);for(let i=0;i<n;i++)a[i*2+1]=Math.random();
  g.setAttribute('position',new THREE.BufferAttribute(p,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aF',new THREE.BufferAttribute(a,2).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uPx:{value:1},uFade:{value:1}}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`${GLSL_WARP}attribute vec2 aF;uniform float uTime,uPx,uFade;varying float vA,vR;void main(){vec4 mv=viewMatrix*vec4(warpW(position),1.);gl_Position=projectionMatrix*mv;vR=aF.y;
      float tw=.5+.5*sin(uTime*(1.4+aF.y*2.2)+aF.y*40.);vA=aF.x*(.3+.7*tw*tw)*uFade;gl_PointSize=clamp(uPx*(.75+.5*aF.y)/max(.5,-mv.z),3.,46.);if(aF.x<.01)gl_Position=vec4(0.,0.,2.,1.);}`,
    fragmentShader:`precision highp float;varying float vA,vR;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float c=smoothstep(.42,.0,d),h=pow(1.-d,2.2);vec3 g=mix(vec3(1.,.78,.25),vec3(.72,1.,.32),vR);gl_FragColor=vec4((g*h*.75+vec3(1.,.97,.7)*c)*vA,1.);}`}));
  m.frustumCulled=false;m.layers.set(3);A.group.add(m);camera.layers.enable(3);camera.layers.enable(4);S.cam.children.forEach(c=>c.layers.enable(3));
  FLY={m,g,p,a,n,on:0,L:Array.from({length:n},()=>({st:0,v:new THREE.Vector3(),s:Math.random()*TAU,y:0,out:0}))}}
function clearFlies(){if(!FLY)return;FLY.on=0;FLY.L.forEach((f,i)=>{f.st=0;FLY.a[i*2]=0});FLY.g.attributes.aF.needsUpdate=true}
function flyStep(dt,t){if(!FLY)return;const F=LK.fin,W=LK.dawn,on=!!F||!!W&&FLY.on>0&&W.t<4;FLY.m.visible=on;if(!on)return;FLY.m.material.uniforms.uFade.value=W?1-smooth(.4,3.6,W.t):1;const{p,a,L,n}=FLY,h=new THREE.Vector2();renderer.getDrawingBufferSize(h);FLY.m.material.uniforms.uPx.value=h.y*(camera.aspect<.9?1.25:.75);
  const want=F?n*smooth(3.05,5.3,F.p):0;while(FLY.on<want&&FLY.on<n){const i=FLY.on++,f=L[i],y=Math.random()*2-1,q=Math.sqrt(1-y*y),b=Math.random()*TAU;_wv.set(Math.cos(b)*q,y,Math.sin(b)*q);
    p[i*3]=S.g.position.x+_wv.x*TUNE.R*1.06;p[i*3+1]=S.g.position.y+_wv.y*TUNE.R*1.06;p[i*3+2]=S.g.position.z+_wv.z*TUNE.R*1.06;f.v.copy(_wv).multiplyScalar(7+Math.random()*13);f.v.y+=2+Math.random()*4;f.st=1}
  for(let i=0;i<FLY.on;i++){const f=L[i],k=i*3;a[i*2]=Math.min(1,a[i*2]+dt*4);if(f.st===1){const dr=Math.exp(-dt*1.35);f.v.multiplyScalar(dr);f.v.y-=dt*2.5;   /* light as they are, they float more than fall */
      const w=1.5;p[k]+=(f.v.x+Math.sin(t*1.7+f.s)*w)*dt;p[k+1]+=(f.v.y+Math.sin(t*2.3+f.s*2)*.7)*dt;p[k+2]+=(f.v.z+Math.cos(t*1.4+f.s*1.3)*w)*dt;
      const y=A.height(p[k],p[k+2])+.2+(i%5)*.07;if(p[k+1]<y){p[k+1]=y;f.st=2;f.y=y;f.out=t+6+Math.random()*14}}
    else if(f.st===2&&t>f.out){f.st=1;f.v.set((Math.random()-.5)*1.5,2.2+Math.random(),(Math.random()-.5)*1.5)}}      /* now and then one gets up and moves */
  FLY.g.attributes.position.needsUpdate=true;FLY.g.attributes.aF.needsUpdate=true}

/* ---------- his voice ---------- */
const LINES={beaut:'What a beaut!',pearler:'What a pearler!',ripper:'Little ripper!',beauty:'You beauty!',cracker:'What a cracker of a day!',again:'Go again?',crack:'Have a crack!',more:'Let’s grab some more of these little bastards',dusk:'What a cracker!',slow:'Christ, couldn\'t organise a piss up in a brewery',
  sheep1:'Sheep!',sheep2:'Another sheep!',sheep3:'What a woolly one!',sheep4:'Come on Jumbuck',horse1:'Come on horsie!',horse2:'Giddy up, horse!',cow1:'Moo Cow!',cow2:'Big cow!',fox1:'Fox!',fox2:'Got the fox!',garden:'Do some Gardening!',getem:'Go get ’em!',letsgo:'Let’s go!',yes:'Yes!'};
const GARDENY=/rose|hollyhock|foxglove|agapanthus|lavender|curse/,VOX={},CHAT=['beaut','pearler','ripper','beauty','yes','getem'];let voxBusy=0,spoke=0,voxLoad=false,sayT=0,chatT=0,lastChat='',sheepCall=0;
let voxP=null,catchT=0;function loadVoice(){return voxP||(voxP=fetchVoice())}
async function fetchVoice(){const c=audio();if(!c||voxLoad)return;voxLoad=true;await Promise.all(Object.keys(LINES).map(async k=>{try{const b=await fetch('audio/voice/'+k+'.mp3',{cache:'no-cache'}).then(q=>{if(!q.ok)throw 0;return q.arrayBuffer()});VOX[k]=await new Promise((ok,no)=>c.decodeAudioData(b,ok,no))}catch(e){}}))}
/* silence he keeps between lines, in seconds. The start, the garden and nightfall always get their say */
const HUSH=14,HUSH_BIG=8,ALWAYS=/^(crack|letsgo|cracker|again|garden)$/;
function say(k,late){if(k==='garden'){if(LK.t<gardenSaid+90)return;gardenSaid=LK.t}if(!ALWAYS.test(k)&&LK.t<voxBusy+(/^(horse|cow|fox)/.test(k)?HUSH_BIG:HUSH))return;const c=audio(),b=VOX[k];if(c&&b){const n=c.createBufferSource(),g=c.createGain();n.buffer=b;n.playbackRate.value=.97+Math.random()*.06;g.gain.value=.8;n.connect(g);g.connect(c.destination);n.start(c.currentTime+(late||0));window._duckUntil=performance.now()+((late||0)+b.duration-1)*1000}
  spoke++;const e=$('lkSay');e.textContent=LINES[k];sayT=LK.t+Math.max(1.9,(b?b.duration-1.5:LINES[k].length*.07)+(late||0)+.3);voxBusy=LK.t+(late||0)+(b?b.duration-1.6:1.4)}
/* animals get called out; a run of sheep doesn't get shouted one by one */
function callOut(kind){catchT=LK.t;if(kind==='sheep'){sheepCall++;if(LK.t<voxBusy+.15)return;say(sheepCall%5===0?'sheep4':pick(sheepCall<2?['sheep1']:['sheep1','sheep2','sheep3','yes']),.1)}else say(kind+(Math.random()<.5?1:2),.5);chatT=Math.max(chatT,LK.t+20)}
/* rolling up to the cottage garden while there's still a good bit of it standing: said once each visit */
let gardenNear=false,gardenT=0,gardenSaid=-999;
function gardenCall(){if(LK.t<gardenT)return;gardenT=LK.t+.3;let on=0,all=0,d=1e9;for(const c of CROPS)if(GARDENY.test(c.kind))for(const q of c.L){all++;if(q.on){on++;d=Math.min(d,Math.hypot(q.x-S.x,q.z-S.z))}}
  if(d>45)gardenNear=false;else if(!gardenNear&&d<20&&on>all*.35&&LK.t>voxBusy+4){gardenNear=true;say('garden');chatT=Math.max(chatT,LK.t+20);catchT=Math.max(catchT,LK.t-12)}}
function chatter(){if(LK.fin||LK.dawn||LK.mode!=='sphere')return;if(!chatT)chatT=LK.t+24;gardenCall();const quiet=LK.t>voxBusy+HUSH;
  /* half a minute without catching a thing: a nudge, or the brewery if they've got next to nothing after a full minute */
  if(!LK.auto&&LK.t-catchT>30&&quiet&&freeSheep().length&&LK.hour<19.6){const hopeless=LK.t-LK.t0>60&&LK.stuck.length<4;say(hopeless?'slow':'more');catchT=LK.t+(hopeless?30:12);chatT=LK.t+14;return}
  if(LK.t>chatT&&quiet&&S.sp>3){const late=LK.hour>=18.2;let k='dusk';if(!late){do k=pick(CHAT);while(k===lastChat);lastChat=k}say(k);chatT=LK.t+(late?34:30)+Math.random()*16}}
function sayPlace(){const e=$('lkSay');const on=LK.t<sayT;if(e.hidden===on)e.hidden=!on;if(!on)return;_v3.set(S.g.position.x,S.g.position.y+TUNE.R+1.4,S.g.position.z).project(camera);if(e._t!==e.textContent||e._w!==innerWidth){e._t=e.textContent;e._w=innerWidth;e._h=e.offsetWidth/2}const hw=e._h;e.style.transform=`translate(-50%,-100%) translate(${clamp((_v3.x*.5+.5)*innerWidth,hw+10,innerWidth-hw-10)}px,${Math.max(70,(-_v3.y*.5+.5)*innerHeight)}px)`}

/* the sheep model comes in dozens of little pieces: sort them so each colour is drawn in one go */
function tidySheep(){const seen=new Set();for(const q of A.allSheep)q.g.traverse(o=>{const g=o.isSkinnedMesh&&o.geometry;if(!g||seen.has(g)||g.groups.length<2)return;seen.add(g);
    const by=new Map(),ix=g.index&&g.index.array;for(const k of g.groups){const L=by.get(k.materialIndex)||[];for(let i=k.start;i<k.start+k.count;i++)L.push(ix?ix[i]:i);by.set(k.materialIndex,L)}
    const all=[];g.clearGroups();for(const[m,L]of by){g.addGroup(all.length,L.length,m);for(const i of L)all.push(i)}g.setIndex(all)})}
/* the ground in squares, so the parts you can't see aren't drawn */
function tileGround(){const T=A.terrain,g=T.geometry,ix=g.index.array,n=Math.round(Math.sqrt(ix.length/6)),K=10,coarse=[],p=g.attributes.position,w=Math.ceil(n/K);if(n*n*6!==ix.length)return;
  for(let a=0;a<K;a++)for(let b=0;b<K;b++){const L=[],bx=new THREE.Box3(),v=new THREE.Vector3();for(let j=a*w;j<Math.min(n,a*w+w);j++)for(let i=b*w;i<Math.min(n,b*w+w);i++){const o=(j*n+i)*6;for(let k=0;k<6;k++){L.push(ix[o+k]);bx.expandByPoint(v.fromBufferAttribute(p,ix[o+k]))}}
    if(!L.length)continue;const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(new Uint32Array(L),1));q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());q.boundingSphere.radius+=10;const m=new THREE.Mesh(q,T.material);m.position.copy(T.position);m.quaternion.copy(T.quaternion);m.scale.copy(T.scale);m.layers.set(3);T.parent.add(m);
    /* the same square with a quarter of the triangles, for when it's a long way off */
    const c=[],V=n+1;for(let j=a*w;j<Math.min(n,a*w+w);j+=2)for(let i=b*w;i<Math.min(n,b*w+w);i+=2){const i2=Math.min(n,i+2),j2=Math.min(n,j+2),A0=i+V*j,B0=i+V*j2,C0=i2+V*j2,D0=i2+V*j;c.push(A0,B0,D0,B0,C0,D0)}for(const k of c)coarse.push(k);
    const f=new THREE.BufferGeometry();for(const k in g.attributes)f.setAttribute(k,g.attributes[k]);f.setIndex(new THREE.BufferAttribute(new Uint32Array(c),1));f.boundingSphere=q.boundingSphere;const o=q.boundingSphere.center;TILES.push({m,G:[q,f],x:o.x,z:o.z,R:q.boundingSphere.radius*.7,near:70})}
  /* for the shadow map only: a plain, slightly sunken copy, with no colours to work out */
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',p);sg.setIndex(new THREE.BufferAttribute(new Uint32Array(coarse),1));
  const sm=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:{uWC:U.uWC,uWP:U.uWP,uWT:U.uWT},vertexShader:GLSL_WARP+'void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;w.y-=.3;gl_Position=projectionMatrix*viewMatrix*vec4(warpW(w),1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'}));
  sm.position.copy(T.position);sm.quaternion.copy(T.quaternion);sm.scale.copy(T.scale);sm.frustumCulled=false;sm.layers.set(5);T.parent.add(sm);sunCam.layers.enable(5);T.visible=false}
function cullSheep(){const done=new Set();for(const q of A.allSheep)q.g.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry;if(!done.has(g)){done.add(g);g.computeBoundingSphere();g.boundingSphere.radius*=2}o.frustumCulled=true})}
/* animals, and whatever is stuck to the sphere, are marked (alpha 0) so they can be painted with a finer brush than the land */
let LEAFTAG=null;
function crisp(o,v=0){o.traverse(m=>{if(!m.isMesh)return;for(const x of[].concat(m.material))if(!x.isShaderMaterial&&!x.transparent)x.opacity=v})}
/* ---------- introduced species ---------- */
/* first time you pick one up, the game tells you what it is */
const SPECIES={sheep:'Merino sheep',horse:'Horses',cow:'Cattle',fox:'Red fox',wheat:'Wheat',maize:'Maize',thistle:'Scotch thistle',burr:'Bathurst burr',capeweed:'Capeweed',rose:'Roses',hollyhock:'Hollyhocks',foxglove:'Foxgloves',
  agapanthus:'Agapanthus!',lavender:'Lavender',curse:'Paterson’s curse',box:'Box hedge',palm:'Canary Island palm'};
function got(kind){LK.got[kind]=(LK.got[kind]||0)+1;if(!LK.auto){showGot(kind);coachGot(kind)}}
/* the name of what just got stuck to you. More of the same just counts up */
const ONE={sheep:'Merino sheep',horse:'Horse',cow:'Cow',fox:'Red fox',wheat:'Wheat',maize:'Maize',thistle:'Scotch thistle',burr:'Bathurst burr',capeweed:'Capeweed',rose:'Rose',hollyhock:'Hollyhock',foxglove:'Foxglove',agapanthus:'Agapanthus',lavender:'Lavender',curse:'Paterson’s curse',box:'Box hedge',palm:'Canary Island palm',picket:'Picket fence'};
const POPS=[],POPN=7,popAt={},FOOT={x:0,y:0};let popSide=0;
function showGot(kind){const beast=/sheep|horse|cow|fox|palm/.test(kind),w=popAt[kind];
  if(w&&LK.t-w.t0<(beast?.35:1.1)){w.n++;w.w=0;w.el.textContent=ONE[kind]+' × '+w.n;return}                       /* a mouthful of the same thing is one name with a count */
  let p=POPS.length<POPN?null:POPS.reduce((a,b)=>a.t0<b.t0?a:b);if(!p){p={el:document.createElement('b')};$('lkPops').appendChild(p.el);POPS.push(p)}
  for(const k in popAt)if(popAt[k]===p)delete popAt[k];p.kind=kind;p.n=1;p.t0=LK.t;p.beast=beast;p.w=0;p.side=[0,-1,1][popSide++%3];p.on=true;p.el.textContent=ONE[kind];p.el.className=beast?'beast':'';popAt[kind]=p}
const _pa=new THREE.Vector3(),_pb=new THREE.Vector3(),CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function noteStep(){const off=LK.auto||LK.fin||LK.dawn;if(!POPS.length)return;camera.getWorldDirection(_pb);_pa.copy(S.g.position).addScaledVector(_pb,-TUNE.R*.6);_pa.y-=TUNE.R*.8;_pa.project(camera);FOOT.x=clamp((_pa.x*.5+.5)*innerWidth,innerWidth*.25,innerWidth*.75);FOOT.y=Math.min((-_pa.y*.5+.5)*innerHeight,innerHeight*.86);
  for(const p of POPS){if(!p.on)continue;const u=(LK.t-p.t0)/(p.beast?1.7:1.35);if(u>=1||off){p.on=false;p.el.style.opacity=0;if(popAt[p.kind]===p)delete popAt[p.kind];continue}
    /* from the near foot of the sphere, down the screen and right up to you, getting bigger the whole way */
    const e=CALM?.25:Math.pow(u,1.7),W=innerWidth,H=innerHeight,x=FOOT.x+p.side*W*lerp(.05,.2,e),y=lerp(FOOT.y+(p.row||0)*H*.035,H*(1.02+Math.abs(p.side)*-.05),e);if(!p.w)p.w=p.el.offsetWidth||1;
    const sc=Math.min(lerp(.5,p.beast?2.1:1.8,e)*smooth(0,.14,u),W*.86/p.w);p.el.style.opacity=(1-smooth(.6,1,u)).toFixed(3);p.el.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sc.toFixed(3)})`}}

/* ---------- a nudge for anyone drifting about: says what to go for, with arrows hopping over it, and points out the map ---------- */
const GOALS=[
  {k:'horse',say:'Don’t forget to grab some horses',at:()=>LK.horses.filter(q=>!q.taken&&q.kind==='horse'),up:2.9},
  {k:'cow',say:'Roll over some cows to collect them',at:()=>LK.horses.filter(q=>!q.taken&&q.kind==='cow'),up:2.4},
  {k:'fox',say:'There’s a fox about. Bet you can’t catch it',at:()=>LK.horses.filter(q=>!q.taken&&q.kind==='fox'),up:1.8,far:45},
  {k:'garden',say:'Don’t forget to wipe out the cottage garden',at:()=>left(CROPS.filter(c=>/rose|hollyhock|foxglove|agapanthus|lavender|curse/.test(c.kind)).flatMap(c=>c.L),.3),up:3,got:/rose|hollyhock|foxglove|agapanthus|lavender|curse|box|picket|palm/},
  {k:'wheat',say:'How about that wheat field over there?',at:()=>left(WH.L.map(c=>({x:c[0],z:c[2],on:c[5]})),.3),up:2.6},
  {k:'maize',say:'That maize could do with flattening',at:()=>left(CROPS.filter(c=>c.kind==='maize').flatMap(c=>c.L),.35),up:4},
  {k:'thistle',say:'Those thistles won’t clear themselves',at:()=>left(CROPS.filter(c=>c.kind==='thistle').flatMap(c=>c.L),.35),up:2.4,far:45},
  {k:'sheep',say:'Roll over those sheep to collect them',at:()=>freeSheep(),up:1.9,far:22}];
/* a patch still worth visiting: a few spots spread across what is standing */
function left(L,min){const on=L.filter(c=>c.on);if(on.length<L.length*min||!on.length)return[];const a=on[0],far=(p,q)=>on.reduce((m,c)=>{const d=Math.min(Math.hypot(c.x-p.x,c.z-p.z),q?Math.hypot(c.x-q.x,c.z-q.z):1e9);return d>m.d?{c,d}:m},{c:p,d:0}).c,b=far(a),c=far(b),m=far(b,c);return[b,c,m]}
const CO={goal:null,t:0,last:0,lost:0,chk:0,mapT:-99,mapN:0,text:'',until:0,said:{},mk:null};
function makeArrows(){const sh=new THREE.Shape([[0,0],[.62,.72],[.25,.72],[.25,1.55],[-.25,1.55],[-.25,.72],[-.62,.72]].map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(sh),bk=new THREE.ShapeGeometry(new THREE.Shape([[0,-.17],[.82,.79],[.35,.79],[.35,1.65],[-.35,1.65],[-.35,.79],[-.82,.79]].map(q=>new THREE.Vector2(...q))));
  const mt=c=>new THREE.MeshBasicMaterial({color:c,opacity:0,fog:false,depthTest:false,depthWrite:false,side:THREE.DoubleSide});const A1=mt(0xfff4d6),B1=mt(0x2a1c10);
  CO.mk=[0,1,2].map(i=>{const o=new THREE.Group(),a=new THREE.Mesh(bk,B1),c=new THREE.Mesh(g,A1);a.renderOrder=20;c.renderOrder=21;o.add(a,c);a.layers.set(4);c.layers.set(4);a.frustumCulled=c.frustumCulled=false;o.visible=false;A.group.add(o);return o})}
const onScreen=q=>{_v3.set(q.x,A.height(q.x,q.z)+1,q.z).project(camera);return _v3.z<1&&Math.abs(_v3.x)<.92&&Math.abs(_v3.y)<.95&&!behindBall(_v3.x,_v3.y)};
/* hidden behind the sphere, on screen: an arrow there would look as if it meant the sphere */
function behindBall(x,y){_pa.copy(S.g.position).project(camera);const k=TUNE.R*1.08/(S.g.position.distanceTo(camera.position)*Math.tan(camera.fov*Math.PI/360));return Math.hypot((x-_pa.x)*camera.aspect,y-_pa.y)<k}
function pingMap(txt){CO.mapT=LK.t;CO.mapN++;const m=$('lkMap');m.classList.remove('look');void m.offsetWidth;m.classList.add('look');if(txt){CO.text=txt;CO.until=LK.t+5}}
function coachReset(){CO.goal=null;CO.t=0;CO.last=LK.t+1;CO.lost=0;CO.mapT=-99;CO.mapN=0;CO.until=0;CO.said={};$('lkMap').classList.remove('look')}
function coachGot(kind){CO.last=LK.t;CO.lost=0;const G=CO.goal;if(G&&(G.got?G.got.test(kind):G.k===kind)){G.hit=(G.hit||0)+1;CO.t=Math.min(CO.t,LK.t+1.2);CO.until=Math.min(CO.until,LK.t+.3)}}
function coach(dt){const off=LK.mode!=='sphere'||LK.auto||LK.over||LK.fin||LK.dawn;if(off){CO.goal=null;CO.until=0}
  else if((CO.chk-=dt)<=0){CO.chk=.5;
    /* rolling along with nothing ahead worth hitting: probably hasn't noticed the map */
    const ahead=q=>{const dx=q.x-S.x,dz=q.z-S.z,d=Math.hypot(dx,dz);return d<14||d<85&&(dx*S.vx+dz*S.vz)/(d*Math.max(S.sp,.1))>.86};
    const near=S.sp>3&&(freeSheep().some(ahead)||LK.horses.some(q=>!q.taken&&ahead(q))||CROPS.some(c=>c.kind!=='capeweed'&&c.L.some((q,i)=>i%9===0&&q.on&&ahead(q)))||WH.L.some((c,i)=>i%40===0&&c[5]&&ahead({x:c[0],z:c[2]})));
    CO.lost=S.sp>3&&!near?CO.lost+.5:near?0:CO.lost;const quiet=LK.t-CO.last,left=LK.hour<19.7;
    if(!CO.goal&&left&&LK.t>CO.until){
      if(CO.lost>=4.5&&quiet>5&&CO.mapN<3&&LK.t-CO.mapT>28&&LK.t>voxBusy){CO.lost=0;CO.last=Math.max(CO.last,LK.t-5);pingMap('Have a look at the map. The white dots are sheep. Go Get ’em.');say('getem')}
      else if(quiet>(near?15:9)&&LK.t>voxBusy){let best=null,bs=1e9;for(const G of GOALS){const L=G.at();if(!L.length)continue;const d=Math.min(...L.map(q=>Math.hypot(q.x-S.x,q.z-S.z))),seen=L.some(onScreen),sc=d+(G.far||0)+(seen?0:30)+(CO.said[G.k]||0)*70+((LK.got[G.k]||0)>2?25:0);if(sc<bs){bs=sc;best=G}}
        if(best){if(best.k==='garden'&&LK.t>voxBusy+4){say('garden');gardenNear=true}CO.goal=best;best.hit=0;CO.said[best.k]=(CO.said[best.k]||0)+1;CO.t=LK.t+13;CO.text=best.say;CO.until=LK.t+5.5;CO.L=null;if(!best.at().some(onScreen))pingMap()}}}}
  const G=CO.goal;if(G&&LK.t>CO.t){CO.goal=null;CO.last=Math.max(CO.last,LK.t-1)}
  const L=CO.goal?G.at().map(q=>({q,d:Math.hypot(q.x-S.x,q.z-S.z)})).sort((a,b)=>a.d-b.d).slice(0,3):[];CO.L=L.map(o=>o.q);
  if(CO.mk)CO.mk.forEach((o,i)=>{const e=L[i];o.visible=!!e&&(e.d<9||onScreen(e.q));if(!o.visible)return;const q=e.q,c=Math.hypot(q.x-camera.position.x,q.z-camera.position.z),s=clamp(c*.034,1,6.5),hp=Math.abs(Math.sin(LK.t*4.6+i*.9));o.position.set(q.x,A.height(q.x,q.z)+G.up+(.25+hp*.95)*s,q.z);o.scale.set(s*(1+.12*(1-hp)),s*(1-.14*(1-hp)),s);o.rotation.set(0,Math.atan2(camera.position.x-q.x,camera.position.z-q.z),0)})}
const speciesN=()=>Object.keys(LK.got).filter(k=>SPECIES[k]).length;

/* small modelling kit: everything is merged coloured triangles */
const C3=hexRGB,ico=d=>new THREE.IcosahedronGeometry(1,d||0);
/* a leaf or petal: runs from a to b, bowed by up, w wide in the middle */
function leaf(a,b,w,up,seg){seg=seg||3;const A0=new THREE.Vector3(...a),B0=new THREE.Vector3(...b),d=B0.clone().sub(A0),s=new THREE.Vector3(d.z,0,-d.x);if(s.length()<1e-3)s.set(1,0,0);s.normalize();const L=[],pos=[];
  for(let i=0;i<=seg;i++){const t=i/seg,c=A0.clone().addScaledVector(d,t);c.y+=up*4*t*(1-t);const ww=w*(i===seg?.05:Math.sin(Math.PI*(.18+.75*t)));L.push([c.clone().addScaledVector(s,ww),c.clone().addScaledVector(s,-ww)])}
  for(let i=0;i<seg;i++){const[p,q]=L[i],[u,v]=L[i+1];for(const k of[p,q,u,q,v,u])pos.push(k.x,k.y,k.z)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
const I4=new THREE.Matrix4(),stem=(x0,y0,z0,x1,y1,z1,r)=>{const a=new THREE.Vector3(x0,y0,z0),b=new THREE.Vector3(x1,y1,z1),d=b.clone().sub(a),l=d.length(),m=new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(_up,d.normalize()),new THREE.Vector3(1,1,1));return[new THREE.CylinderGeometry(r*.75,r,l,4,1,true),m]};
const ball=(x,y,z,s,sy)=>M4(x,y,z,s,sy||s,s);
const PLANT={
  maize(r){const p=[],[g,m]=stem(0,0,0,.05,2.3,0,.035);p.push([g,C3('#8aa04a'),m]);
    for(let i=0;i<8;i++){const a=i*2.4+r()*.4,y=.35+i*.22,l=.75-.03*i;p.push([leaf([0,y,0],[Math.cos(a)*l,y+.05-r()*.25,Math.sin(a)*l],.055,.24,3),C3(i%2?'#6f8f3a':'#86a548'),I4])}
    for(let i=0;i<6;i++){const a=i*1.05;p.push([leaf([.05,2.25,0],[.05+Math.cos(a)*.17,2.62,Math.sin(a)*.17],.018,.02,2),C3('#e3c67a'),I4])}
    p.push([ico(1),C3('#f0c437'),M4(.1,1.15,.03,.055,.17,.055,0,0,-.35)]);p.push([ico(1),C3('#a9bd62'),M4(-.09,1.4,-.03,.06,.17,.06,0,0,.35)]);return p},
  thistle(r){const p=[],gr='#8f9d86',tips=[[0,1.75,0],[.34,1.42,.12],[-.3,1.36,.16],[.05,1.25,-.34]];let[g,m]=stem(0,0,0,0,1.75,0,.04);p.push([g,C3(gr),m]);
    tips.forEach(([x,y,z],i)=>{if(i){[g,m]=stem(0,y-.55,0,x,y,z,.026);p.push([g,C3(gr),m])}p.push([ico(1),C3('#7d8f6d'),ball(x,y,z,.1)]);p.push([new THREE.ConeGeometry(.12,.2,8),C3('#a23fa8'),M4(x,y+.13,z,1,1,1,Math.PI,0,0)]);p.push([ico(0),C3('#c969cc'),ball(x,y+.21,z,.085,.05)])});
    for(let i=0;i<11;i++){const a=i*2.4,y=.05+i*.1,l=.62-i*.03;p.push([leaf([0,y,0],[Math.cos(a)*l,y+.12,Math.sin(a)*l],.1,.12,3),C3(i%2?'#a3b09a':'#7f8f78'),I4])}return p},
  burr(r){const p=[];for(let i=0;i<7;i++){const a=i*.9,h=.45+r()*.4,x=Math.cos(a)*.42,z=Math.sin(a)*.42,[g,m]=stem(0,0,0,x,h,z,.02);p.push([g,C3('#8a7a3c'),m]);
      for(let k=0;k<4;k++){const t=.3+k*.2,b=a+k*2;p.push([leaf([x*t,h*t,z*t],[x*t+Math.cos(b)*.2,h*t+.08,z*t+Math.sin(b)*.2],.035,.03,2),C3(k%2?'#5f7440':'#90a07a'),I4])}
      p.push([ico(0),C3('#c9a94a'),ball(x*.8,h*.86,z*.8,.055)]);p.push([ico(0),C3('#b8933a'),ball(x*.55,h*.6,z*.55,.05)])}return p},
  capeweed(r){const p=[];for(let i=0;i<7;i++){const a=i*.9+r()*.3;p.push([leaf([0,.02,0],[Math.cos(a)*.42,.05,Math.sin(a)*.42],.075,.07,2),C3(i%2?'#7f9550':'#a2ad78'),I4])}
    for(let i=0;i<5;i++){const a=i*1.26+r()*.5,q=i?.33:.05,x=Math.cos(a)*q,z=Math.sin(a)*q,h=.26+r()*.14;p.push([new THREE.CylinderGeometry(.2,.03,.05,9),C3('#ffd91c'),M4(x,h,z,1,1,1,(r()-.5)*.5,0,(r()-.5)*.5)]);p.push([new THREE.CylinderGeometry(.06,.06,.06,6),C3('#2c2620'),M4(x,h+.015,z,1,1,1)])}return p},
  rose(r){const p=[],[g,m]=stem(0,0,0,0,.95,0,.035);p.push([g,C3('#6b5236'),m]);for(let i=0;i<9;i++){const a=i*2.4,q=.12+r()*.24;p.push([ico(0),C3(i%2?'#3f5a30':'#55713e'),ball(Math.cos(a)*q,1.05+(r()-.5)*.45,Math.sin(a)*q,.19)])}
    for(let i=0;i<9;i++){const a=i*2.4+1,y=1.05+(r()-.4)*.5,q=.36;p.push([ico(1),C3(['#c2263f','#f1b9c0','#f7ecd9'][i%3]),ball(Math.cos(a)*q,y,Math.sin(a)*q,.095)])}return p},
  hollyhock(r){const p=[],[g,m]=stem(0,0,0,.04,2,0,.03);p.push([g,C3('#7f9550'),m]);for(let i=0;i<6;i++){const a=i*2.4;p.push([leaf([0,.1+i*.1,0],[Math.cos(a)*.38,.25+i*.1,Math.sin(a)*.38],.13,.05,2),C3('#6b8745'),I4])}
    const c=['#d8447c','#f3a6b8','#7d1f3f'][(r()*3)|0];for(let i=0;i<12;i++){const a=i*2.4,y=.75+i*.105,q=.105-i*.003;p.push([new THREE.ConeGeometry(.115-.005*i,.09,7),C3(i%4===3?'#f7d9de':c),M4(Math.cos(a)*q,y,Math.sin(a)*q,1,1,1,Math.PI/2*Math.sin(a)+Math.PI,0,Math.PI/2*Math.cos(a))])}return p},
  foxglove(r){const p=[],[g,m]=stem(0,0,0,.03,1.4,0,.025);p.push([g,C3('#7f9550'),m]);for(let i=0;i<6;i++){const a=i*1.05;p.push([leaf([0,.04,0],[Math.cos(a)*.34,.12,Math.sin(a)*.34],.08,.08,2),C3('#6b8745'),I4])}
    for(let i=0;i<13;i++){const a=i*2.4,y=.5+i*.068,s=1-i*.05;p.push([new THREE.ConeGeometry(.06*s,.17*s,6,1,true),C3(i%3?'#b45ab8':'#dba4da'),M4(Math.cos(a)*.085,y,Math.sin(a)*.085,1,1,1,Math.sin(a)*.9,0,-Math.cos(a)*.9)])}return p},
  agapanthus(r){const p=[];for(let i=0;i<12;i++){const a=i*.55,l=.5+r()*.15;p.push([leaf([0,.02,0],[Math.cos(a)*l,.12,Math.sin(a)*l],.035,.28,3),C3(i%2?'#4d7238':'#6a8f48'),I4])}
    for(let k=0;k<2;k++){const x=k?.16:-.1,z=k?-.08:.1,h=1.05+k*.12,[g,m]=stem(0,0,0,x,h,z,.02);p.push([g,C3('#6a8f48'),m]);for(let i=0;i<13;i++){const y=1-2*(i+.5)/13,q=Math.sqrt(1-y*y),a=i*2.4;p.push([ico(0),C3(i%3?'#5a6fd0':'#8fa2ec'),ball(x+Math.cos(a)*q*.17,h+.05+y*.15,z+Math.sin(a)*q*.17,.055)])}}return p},
  lavender(r){const p=[];p.push([ico(1),C3('#8d9a7e'),ball(0,.2,0,.3,.24)]);for(let i=0;i<16;i++){const a=i*2.4,q=.06+.018*i,x=Math.cos(a)*q,z=Math.sin(a)*q,[g,m]=stem(x*.6,.2,z*.6,x*1.3,.62,z*1.3,.01);p.push([g,C3('#8d9a7e'),m]);p.push([ico(0),C3(i%2?'#7c62b8':'#9a84d2'),M4(x*1.36,.66,z*1.36,.035,.1,.035)])}return p},
  curse(r){const p=[];for(let i=0;i<5;i++){const a=i*1.25,x=Math.cos(a)*.2,z=Math.sin(a)*.2,h=.65+r()*.3,[g,m]=stem(0,0,0,x,h,z,.02);p.push([g,C3('#62794a'),m]);p.push([leaf([0,.04,0],[x*2.1,.1,z*2.1],.07,.06,2),C3('#6f8a52'),I4]);
      for(let k=0;k<5;k++){const t=.5+k*.12,b=k*2.4;p.push([new THREE.ConeGeometry(.05,.12,6,1,true),C3(k%3?'#6a2fa6':'#8f4fc4'),M4(x*t+Math.cos(b)*.06,h*t,z*t+Math.sin(b)*.06,1,1,1,Math.PI+Math.sin(b),0,-Math.cos(b))])}}return p},
  box(r){const p=[];for(let i=0;i<7;i++)p.push([ico(1),C3(['#3d5a2f','#4a6b38','#35502a'][i%3]),M4((i%3-1)*.27,.28+((i/3)|0)*.24,(r()-.5)*.12,.3,.27,.33)]);return p},
  picket(){const w=C3('#f4eede'),p=[];for(let i=0;i<3;i++){p.push([box(.09,.95,.03),w,M4(-.24+i*.24,.5,0,1,1,1)]);p.push([new THREE.ConeGeometry(.064,.1,4),w,M4(-.24+i*.24,1.02,0,1,1,.4,0,Math.PI/4,0)])}p.push([box(.74,.06,.03),w,M4(0,.35,-.03,1,1,1)]);p.push([box(.74,.06,.03),w,M4(0,.75,-.03,1,1,1)]);return p}};
/* one round spiky burr, for sticking */
function burrBall(){const p=[[ico(1),C3('#c2a043'),ball(0,0,0,.2)]];for(let i=0;i<26;i++){const y=1-2*(i+.5)/26,q=Math.sqrt(1-y*y),a=i*2.4,d=new THREE.Vector3(Math.cos(a)*q,y,Math.sin(a)*q),m=new THREE.Matrix4().compose(d.clone().multiplyScalar(.27),new THREE.Quaternion().setFromUnitVectors(_up,d),new THREE.Vector3(1,1,1));p.push([new THREE.ConeGeometry(.032,.2,4),C3('#e6cf7c'),m])}return mergeGeos(p)}
function palmGeo(){const p=[],r=mulberry32(4),br=C3('#7a5c3e');for(let i=0;i<9;i++)p.push([new THREE.CylinderGeometry(.25,.32,.4,8),i%2?br:C3('#90704c'),M4(0,.2+i*.36,0,1,1,1)]);
  for(let i=0;i<26;i++){const a=i*2.4,l=1.9+r()*.5,e=i<13?1.2:.1;p.push([leaf([0,3.35,0],[Math.cos(a)*l,3.2+e-(i>20?1:0),Math.sin(a)*l],.24,.75,5),C3(i%2?'#54743a':'#6d8d45'),I4])}p.push([ico(1),C3('#d08a2e'),ball(0,3.2,0,.36,.26)]);return mergeGeos(p)}

/* where things grow, in painting coordinates: u away from the easel, v to the right */
const MAIZE={u:104,v:-44,w:13,h:9},GARDEN={u:14,v:46,w:14,h:13};
const PATCHES={thistle:[[34,16,7],[92,4,9],[62,-8,5]],burr:[[52,6,6],[112,18,8],[12,-36,7]],capeweed:[[44,26,10],[70,10,11],[92,34,9],[6,-14,8]]};
const uvAt=(u,v)=>{const V=gsView();return[V.ox+V.fx*u+V.rx*v,V.oz+V.fz*u+V.rz*v]};
function planted(x,z){const[u,v]=gsUV(x,z);for(const F of[MAIZE,GARDEN])if(Math.abs(u-F.u)<F.w+1.5&&Math.abs(v-F.v)<F.h+1.5)return true;return false}
let CROPS=[],LEAFMAT=null;
const TILES=[],cellOf=(x,z)=>Math.floor((x+2000)/36)*1000+Math.floor((z+2000)/36);
/* far version of a plant: a third of the triangles, each one bigger */
function thin(geo,every,grow){const P0=geo.attributes.position,N0=geo.attributes.normal,C0=geo.attributes.color,p=[],n=[],c=[];for(let t=0;t<P0.count/3;t+=every){let mx=0,my=0,mz=0;for(let k=0;k<3;k++){mx+=P0.getX(t*3+k)/3;my+=P0.getY(t*3+k)/3;mz+=P0.getZ(t*3+k)/3}
    for(let k=0;k<3;k++){const i=t*3+k;p.push(mx+(P0.getX(i)-mx)*grow,Math.max(0,my+(P0.getY(i)-my)*grow),mz+(P0.getZ(i)-mz)*grow);n.push(N0.getX(i),N0.getY(i),N0.getZ(i));c.push(C0.getX(i),C0.getY(i),C0.getZ(i))}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
/* at(i) gives an item's x,y,z; items must already be sorted by cell. near and far are lists of [name, attribute], plus an index */
function tiled(near,far,n,at,p,d,mat,layer){const das=[];for(let a=0;a<n;){const k=cellOf(...at(a,1));let b=a,x=0,y=0,z=0,R=0;while(b<n&&cellOf(...at(b,1))===k)b++;for(let i=a;i<b;i++){const q=at(i);x+=q[0]/(b-a);y+=q[1]/(b-a);z+=q[2]/(b-a)}for(let i=a;i<b;i++){const q=at(i);R=Math.max(R,Math.hypot(q[0]-x,q[1]-y,q[2]-z))}
    const ip=new THREE.InstancedBufferAttribute(p.subarray(a*3,b*3),3),da=new THREE.InstancedBufferAttribute(d.subarray(a*3,b*3),3);da.setUsage(THREE.DynamicDrawUsage);das.push(da);
    const mk=q=>{const g=new THREE.InstancedBufferGeometry();for(const[w,v]of q.at)g.setAttribute(w,v);if(q.ix)g.setIndex(q.ix);g.setAttribute('iPos',ip);g.setAttribute('iD',da);g.instanceCount=b-a;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,y+1,z),R+9);return g};
    const G=[mk(near),mk(far)],m=new THREE.Mesh(G[0],mat);m.layers.set(layer);A.group.add(m);TILES.push({m,G,x,z,R});a=b}
  return{array:d,set needsUpdate(v){for(const q of das)q.needsUpdate=true}}}
function tileStep(){const c=camera.position;for(const t of TILES){const g=t.G[Math.hypot(t.x-c.x,t.z-c.z)-t.R<(t.near||30)?0:1];if(t.m.geometry!==g)t.m.geometry=g}}
function crop(kind,spots,o){if(!spots.length)return;o=o||{};const r=mulberry32(kind.length*977+7),geo=mergeGeos(PLANT[kind](r)),lo=kind==='picket'||kind==='box'&&0?geo:thin(geo,kind==='capeweed'?2:3,kind==='capeweed'?1.5:1.8);geo.computeBoundingBox();const H=geo.boundingBox.max.y;
  const L=spots.map(([u,v,yaw,s])=>{const[x,z]=uvAt(u,v);return{x,y:(A.meshH?Math.min(A.height(x,z),A.meshH(x,z)):A.height(x,z))-.04,z,on:1,yaw:yaw==null?r()*TAU:yaw+Math.PI/2-VW.yaw*0,s:(s||1)*(o.even?1:.82+r()*.36)}}).sort((a,b)=>cellOf(a.x,a.z)-cellOf(b.x,b.z));
  const p=new Float32Array(L.length*3),d=new Float32Array(L.length*3);L.forEach((c,i)=>{p.set([c.x,c.y,c.z],i*3);d.set([c.yaw,c.s,1],i*3)});
  const mat=new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uH:{value:H},uSwy:{value:o.sway==null?.12:o.sway}}),side:THREE.DoubleSide,
    vertexShader:`${GLSL_WARP}${GLSL_ROLL}${GLSL_WIND}attribute vec3 iPos,iD,aC;uniform float uTime,uH,uSwy;varying vec3 vC,vN;varying float vH,vD;
      void main(){float c=cos(iD.x),s=sin(iD.x),h=clamp(position.y/uH,0.,1.);vec3 p=position*iD.y*iD.z;p.xz=mat2(c,-s,s,c)*p.xz;vec3 n=normal;n.xz=mat2(c,-s,s,c)*n.xz;
        float g=sin(uTime*1.3+iPos.x*.16+iPos.z*.11)*.6+sin(uTime*2.7+iPos.x*.7)*.25+.35;p.x+=g*uSwy*h*h*iD.z*uH;p.z+=g*.4*uSwy*h*h*iD.z*uH;if(uSwy>.001)p.xz+=windAt(iPos.xz,uTime)*h*h*iD.z*min(uH,1.6)*.55;
        vC=aC;vN=n;vH=h;vec4 mv=viewMatrix*vec4(warpW(iPos+p),1.);vD=-mv.z;gl_Position=projectionMatrix*mv;if(iD.z<.01)gl_Position=vec4(0.,0.,2.,1.);}`,
    fragmentShader:`precision highp float;uniform vec3 uSunDir,uSun,uShadow,uFogColor;uniform float uFogDensity;varying vec3 vC,vN;varying float vH,vD;
      void main(){float l=abs(dot(normalize(vN),uSunDir));vec3 c=vC*mix(uShadow,uSun,smoothstep(-.05,.5,uSunDir.y)*(.45+.55*l))*(.82+.34*vH);float f=1.-exp(-uFogDensity*uFogDensity*vD*vD);gl_FragColor=vec4(mix(c,uFogColor,f),1.);}`});
  const wr=q=>({at:[['position',q.attributes.position],['normal',q.attributes.normal],['aC',q.attributes.color]]}),da=tiled(wr(geo),wr(lo),L.length,(i,f)=>f?[L[i].x,L[i].z]:[L[i].x,L[i].y,L[i].z],p,d,mat,4);let x=0,z=0,R=0;L.forEach(c=>{x+=c.x/L.length;z+=c.z/L.length});L.forEach(c=>R=Math.max(R,Math.hypot(c.x-x,c.z-z)));
  CROPS.push({kind,L,da,x,z,R:R+5,each:o.each||4,pend:0,prop:kind==='burr'?burrBall():geo})}
function makePlants(){LEAFMAT=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x2c2a20});LEAFTAG=LEAFMAT.clone();LEAFTAG.opacity=0;const r=mulberry32(1891),ok=(u,v)=>{const F=TUNE.field;return!(u>F.u0-2&&u<F.u1+2&&v>F.v0-2&&v<F.v1+2)&&!(Math.abs(u-GARDEN.u)<GARDEN.w+1&&Math.abs(v-GARDEN.v)<GARDEN.h+1)};
  const mz=[];for(let u=-MAIZE.w;u<=MAIZE.w;u+=1.35)for(let v=-MAIZE.h;v<=MAIZE.h;v+=.8)mz.push([MAIZE.u+u+(r()-.5)*.25,MAIZE.v+v+(r()-.5)*.3]);crop('maize',mz,{each:16,sway:.05});
  const each={thistle:5,burr:2,capeweed:16},gap={thistle:1.5,burr:1.5,capeweed:.8};for(const k in PATCHES){const L=[];for(const[cu,cv,R]of PATCHES[k])for(let u=-R;u<=R;u+=gap[k])for(let v=-R;v<=R;v+=gap[k]){const q=Math.hypot(u,v)/R,a=cu+u+(r()-.5)*gap[k],b=cv+v+(r()-.5)*gap[k];if(r()<1.15-q*q*1.2&&q<1.05&&ok(a,b))L.push([a,b])}crop(k,L,{each:each[k],sway:k==='capeweed'?.05:.08})}
  /* the homestead garden: picket fence, box hedge cross, eight beds */
  const G=GARDEN,fence=[],hedge=[],beds={rose:[],hollyhock:[],foxglove:[],agapanthus:[],lavender:[],curse:[]};
  for(let u=-G.w;u<=G.w;u+=.74)for(const s of[-1,1])if(!(s<0&&Math.abs(u)<1.4))fence.push([G.u+u,G.v+s*G.h,0]);for(let v=-G.h;v<=G.h;v+=.74)for(const s of[-1,1])fence.push([G.u+s*G.w,G.v+v,Math.PI/2]);
  for(let q=2.2;q<G.w-2;q+=.85)for(const s of[-1,1])for(const e of[-1.5,1.5]){hedge.push([G.u+s*q,G.v+e,0]);if(q<G.h-2)hedge.push([G.u+e,G.v+s*q,Math.PI/2])}
  const fill=(k,u0,u1,v0,v1,st)=>{for(let u=u0;u<=u1;u+=st)for(let v=v0;v<=v1;v+=st)beds[k].push([G.u+u+(r()-.5)*.3,G.v+v+(r()-.5)*.3])};
  fill('rose',3,7,3,10.5,1.7);fill('lavender',8.6,12.4,3,10.5,.95);fill('foxglove',-7,-3,3,6.4,.95);fill('hollyhock',-12.4,-3,10,11.6,1);fill('curse',-12.4,-8.5,3,8.5,.9);fill('agapanthus',-12.4,-3,-6.5,-3,1.15);fill('rose',-12,-3,-10.5,-8.4,1.8);fill('foxglove',3,7,-10.5,-3,1.1);fill('hollyhock',8.6,12.4,-10.5,-8,1);fill('agapanthus',8.6,12.4,-6.6,-3,1.15);
  crop('picket',fence,{each:6,sway:0,even:1});crop('box',hedge,{each:7,sway:.01});const ev={rose:4,hollyhock:7,foxglove:10,agapanthus:6,lavender:9,curse:7};for(const k in beds)crop(k,beds[k],{each:ev[k]});
  const pg=palmGeo();for(const[u,v]of[[-10.5,0],[10.5,0]]){const[x,z]=uvAt(G.u+u,G.v+v),m=new THREE.Mesh(pg,LEAFMAT),o=new THREE.Group();o.add(m);o.position.set(x,A.height(x,z)-.1,z);o.rotation.y=u;o.scale.setScalar(1.25);A.group.add(o);LK.palms.push({g:o,x,z,x0:x,z0:z,y:o.position.y,ry:u,taken:false})}}
function reapCrops(){for(const C of CROPS){if(Math.hypot(C.x-S.x,C.z-S.z)>C.R)continue;let hit=0;for(let i=0;i<C.L.length;i++){const c=C.L[i];if(!c.on)continue;const dx=c.x-S.x,dz=c.z-S.z;if(dx*dx+dz*dz<13.5){c.on=0;C.da.array[i*3+2]=0;hit++;if(hit<4&&Math.random()<.3)chaff(c.x,c.y+.6,c.z,1,BITS[C.kind]||'#9fb070');if(C.pend++%C.each===0){const o=new THREE.Mesh(C.prop,LEAFTAG);o.position.set(c.x,c.y,c.z);stick(C.kind,o,null);got(C.kind)}}}
    if(hit){C.da.needsUpdate=true;if(LK.t>WH.snd){WH.snd=LK.t+.12;if(C.kind==='picket')noiseHit(1400,500,.09,.3,3);else noiseHit(4200,1700,.18,.09,.8)}}}
  for(const q of LK.palms)if(!q.taken&&Math.hypot(q.x-S.x,q.z-S.z)<TUNE.bump+.4){q.taken=true;q.g.children[0].material=LEAFTAG;stick('palm',q.g,q);got('palm');noiseHit(900,200,.4,.35,1)}}

/* ---------- the odd cow, and foxes ---------- */
function quadKit(sp){const S6=(w,h)=>new THREE.SphereGeometry(1,w||8,h||6);
  if(sp==='cow'){const R=C3('#8a3b20'),D=C3('#743018'),W=C3('#f1e7d3'),P=C3('#d9a690'),H=C3('#3a2a20');
    return{hip:.86,legs:[[.2,.5],[-.2,.5],[.2,-.58],[-.2,-.58]],head:[0,1.36,1.0],tail:[0,1.38,-.92],
      body:[[lumpGeo(1),R,M4(0,1.13,0,.4,.4,.82)],[lumpGeo(2),R,M4(0,1.17,.5,.34,.4,.4)],[lumpGeo(3),D,M4(0,1.17,-.55,.37,.38,.42)],[lumpGeo(4),W,M4(0,.9,.05,.3,.22,.66)],[lumpGeo(5),R,M4(0,1.28,.86,.18,.27,.3)],[lumpGeo(6),W,M4(0,1.08,.9,.13,.24,.2)]],
      leg:[[cyl(.1,.065,.5,7),R,M4(0,-.22,0,1,1,1)],[cyl(.06,.055,.36,7),W,M4(0,-.63,0,1,1,1)],[cyl(.07,.075,.09,7),H,M4(0,-.82,.01,1,1,1)]],
      hd:[[S6(10,8),W,M4(0,.02,.2,.13,.16,.27)],[S6(8,6),P,M4(0,-.06,.45,.1,.085,.08)],[lumpGeo(7),R,M4(0,.05,0,.15,.17,.15)],[S6(6,5),R,M4(.21,.07,.04,.13,.05,.06,0,0,-.2)],[S6(6,5),R,M4(-.21,.07,.04,.13,.05,.06,0,0,.2)],[new THREE.ConeGeometry(.035,.26,6),C3('#e9ddbd'),M4(.17,.2,.02,1,1,1,0,0,-.9)],[new THREE.ConeGeometry(.035,.26,6),C3('#e9ddbd'),M4(-.17,.2,.02,1,1,1,0,0,.9)],[S6(6,5),H,M4(.115,.07,.27,.024,.024,.024)],[S6(6,5),H,M4(-.115,.07,.27,.024,.024,.024)]],
      tl:[[cyl(.022,.018,.75,5),R,M4(0,-.36,-.04,1,1,1)],[lumpGeo(8),W,M4(0,-.78,-.04,.055,.13,.055)]]}}
  const R=C3('#c8571f'),D=C3('#a8431a'),W=C3('#f6ead6'),K=C3('#231a16');
  return{hip:.34,legs:[[.075,.2],[-.075,.2],[.075,-.22],[-.075,-.22]],head:[0,.56,.36],tail:[0,.47,-.32],
    body:[[S6(10,8),R,M4(0,.44,0,.125,.135,.34)],[S6(8,6),R,M4(0,.47,.2,.115,.14,.17)],[S6(8,6),W,M4(0,.4,.28,.075,.1,.1)],[S6(8,6),D,M4(0,.46,-.2,.12,.13,.16)]],
    leg:[[cyl(.035,.022,.17,6),R,M4(0,-.06,0,1,1,1)],[cyl(.021,.024,.2,6),K,M4(0,-.23,0,1,1,1)]],
    hd:[[S6(8,6),R,M4(0,0,.06,.095,.085,.11)],[new THREE.ConeGeometry(.052,.19,7),R,M4(0,-.02,.21,1,1,1,Math.PI/2,0,0)],[new THREE.ConeGeometry(.045,.16,7),W,M4(0,-.045,.19,1,.9,.8,Math.PI/2,0,0)],[S6(5,4),K,M4(0,-.015,.31,.02,.02,.02)],[new THREE.ConeGeometry(.042,.13,4),R,M4(.062,.115,.02,1,1,.6)],[new THREE.ConeGeometry(.042,.13,4),R,M4(-.062,.115,.02,1,1,.6)],[new THREE.ConeGeometry(.022,.06,4),K,M4(.062,.155,.015,1,1,.6)],[new THREE.ConeGeometry(.022,.06,4),K,M4(-.062,.155,.015,1,1,.6)],[S6(5,4),K,M4(.05,.025,.145,.014,.014,.014)],[S6(5,4),K,M4(-.05,.025,.145,.014,.014,.014)]],
    tl:[[S6(8,6),R,M4(0,-.02,-.16,.06,.06,.18)],[S6(8,6),D,M4(0,-.04,-.33,.08,.08,.18)],[S6(8,6),W,M4(0,-.05,-.5,.055,.055,.1)]]}}
const KITS={};
function makeQuad(sp){const K=KITS[sp]||(KITS[sp]=(k=>({k,body:mergeGeos(k.body),leg:mergeGeos(k.leg),hd:mergeGeos(k.hd),tl:mergeGeos(k.tl)}))(quadKit(sp))),g=new THREE.Group(),at=(geo,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);p.add(new THREE.Mesh(geo,LEAFTAG));g.add(p);return p};
  at(K.body,0,0,0);return{g,legs:K.k.legs.map(([x,z])=>at(K.leg,x,K.k.hip,z)),head:at(K.hd,...K.k.head),tail:at(K.tl,...K.k.tail),hy:K.k.head[1]}}
const BEAST={horse:{v:9,fear:19,run:2.6,stride:4.2},cow:{v:5.5,fear:13,run:3,stride:2.6},fox:{v:11.6,fear:24,run:3.4,stride:2.4}};
function setupQuads(){const put=(kind,u,v,sc)=>{const[x,z]=VW.at(u,v),r=makeQuad(kind),sh=new THREE.Mesh(sheepShadowGeo,sheepShadowMat);sh.rotation.x=-Math.PI/2;sh.scale.setScalar(kind==='cow'?1.5:.75);A.group.add(r.g,sh);r.g.scale.setScalar(sc);crisp(r.g);LK.horses.push({kind,g:r.g,r,sh,x,z,hx:x,hz:z,yaw:u,ph:u,st:'graze',t:2+Math.random()*5,gait:0,eat:1,sp:0,s0:sc,taken:false})};
  put('cow',58,14,1.15);put('cow',98,28,1.05);put('cow',8,-22,1.1);put('fox',92,-62,1.7);put('fox',30,30,1.7);put('fox',118,2,1.7)}
function quadLegs(h,ph,amt){[0,.5,.55,.05].forEach((o,i)=>h.r.legs[i].rotation.x=Math.sin((ph+o)*TAU)*amt)}
function moo(){const c=audio();if(!c)return;const t=c.currentTime,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(118,t);o.frequency.linearRampToValueAtTime(165,t+.35);o.frequency.linearRampToValueAtTime(104,t+1.4);f.type='lowpass';f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(900,t+.45);f.frequency.linearRampToValueAtTime(300,t+1.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.15);g.gain.linearRampToValueAtTime(0,t+1.45);o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+1.5)}
function yap(){const c=audio();if(!c)return;for(let i=0;i<3;i++){const t=c.currentTime+i*.19,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(1150,t+.04);o.frequency.exponentialRampToValueAtTime(380,t+.13);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.linearRampToValueAtTime(0,t+.14);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.16)}}

/* ---------- horses ---------- */
function horseLegs(h,ph,amt){[[0,.25],[1,.75],[2,0],[3,.5]].forEach(([k,off])=>{const p=(ph+off)*TAU,[u,lo]=h.r.b.legs[k];u.rotation.x=-Math.sin(p)*amt;lo.rotation.x=Math.max(0,Math.cos(p))*(k<2?1.1:-.8)*amt*1.5})}
function setupHorses(){const tints=['#9a6f4c','#ffffff','#6b4a36','#c79a6a','#4a3a33','#b98058'],spots=[[72,16],[78,24],[66,28],[116,-24],[122,-14],[20,-52]];
  whenModels(()=>{for(let i=0;i<TUNE.horses;i++){const[x,z]=VW.at(...spots[i%6]),r=makeHorse(tints[i%6]),g=new THREE.Group();g.add(r.o);A.group.add(g);
      const sh=new THREE.Mesh(sheepShadowGeo,sheepShadowMat);sh.rotation.x=-Math.PI/2;sh.scale.setScalar(1.7);A.group.add(sh);
      crisp(g);LK.horses.push({kind:'horse',s0:1,g,r,sh,x,z,hx:x,hz:z,yaw:i*1.9,ph:i*1.7,st:'graze',t:2+i,gait:0,eat:1,sp:0,taken:false})}})}
function horseStep(dt,t){for(const h of LK.horses){if(h.taken)continue;const dx=h.x-S.x,dz=h.z-S.z,d=Math.hypot(dx,dz)||1,B=BEAST[h.kind];h.t-=dt;let v=0,ty=h.yaw;
    if(LK.mode==='sphere'&&!LK.fin&&!LK.dawn&&d<(S.sp<4?TUNE.fearHidden+2:B.fear)&&h.st!=='bolt'&&h.st!=='puffed'){h.st='bolt';h.t=B.run+Math.random();h.ty=Math.atan2(dx,dz)+(Math.random()-.5)*.9;if(h.kind==='horse'&&Math.random()<.5)neigh(.35);if(h.kind==='fox')yap()}
    if(h.st==='bolt'){v=B.v;if(h.kind==='fox')h.ty+=Math.sin(t*3.1+h.ph)*dt*2.4;const cx=h.x-VW.cx,cz=h.z-VW.cz;if(Math.hypot(cx,cz)>140)h.ty+=angD(Math.atan2(-cx,-cz),h.ty)*Math.min(1,dt*3);ty=h.ty;if(h.t<0){h.st='puffed';h.t=2.2}}
    else if(h.t<0){if(h.st==='graze'){h.st='walk';h.t=3+Math.random()*4;h.ty=Math.hypot(h.x-h.hx,h.z-h.hz)>25?Math.atan2(h.hx-h.x,h.hz-h.z):h.yaw+(Math.random()-.5)*2}else{h.st='graze';h.t=5+Math.random()*8}}
    if(h.st==='walk'){v=1;ty=h.ty}
    h.sp+=(v-h.sp)*Math.min(1,dt*3);h.yaw+=angD(ty,h.yaw)*Math.min(1,dt*(h.st==='bolt'?4:1.2));const hs=scurry(h,h.hx,h.hz,dt);if(hs>=0){h.sp=Math.min(hs,B.v);h.st='walk';h.ty=h.yaw}else{h.x+=Math.sin(h.yaw)*h.sp*dt;h.z+=Math.cos(h.yaw)*h.sp*dt}
    const run=clamp((h.sp-1)/7,0,1),w=clamp(h.sp,0,1);h.gait+=dt*(h.sp/lerp(1.6,B.stride,run));
    h.eat+=((h.st==='graze'?1:0)-h.eat)*Math.min(1,dt*1.5);const e=h.eat*h.eat*(3-2*h.eat);if(h.kind==='horse'){const b=h.r.b;horseLegs(h,h.gait,lerp(.42*w,.85,run));
    b.neck.rotation.x=-HORSE.bones.neckA+e*1.45+run*.35+Math.sin(h.gait*TAU*2)*.06*w;b.neck.scale.z=1+.45*e;b.head.scale.z=1/(1+.45*e);b.head.rotation.x=-.45*e;b.tail.rotation.x=.08-run*.9;b.tail.rotation.z=Math.sin(t*1.3+h.ph)*.15}
    else{const cow=h.kind==='cow',q=h.r;quadLegs(h,h.gait,lerp(.42*w,.95,run));q.head.position.y=lerp(q.hy,q.hy*(cow?.5:.62),e);q.head.rotation.x=(cow?.75:.5)*e+Math.sin(t*2+h.ph)*.05*e;q.tail.rotation.x=cow?-run*.8:-.35+run*.4;q.tail.rotation[cow?'z':'y']=Math.sin(t*(cow?1.7:2.3)+h.ph)*.3}
    const y=A.height(h.x,h.z);h.g.position.set(h.x,y+Math.abs(Math.sin(h.gait*Math.PI*2))*.22*run,h.z);h.g.rotation.set(0,h.yaw,0);h.sh.position.set(h.x,y+.06,h.z)}}
function noiseHit(f0,f1,len,vol,q){const c=audio();if(!c)return;const n=c.createBuffer(1,c.sampleRate*len|0,c.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=n;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,c.currentTime);f.frequency.exponentialRampToValueAtTime(f1,c.currentTime+len);g.gain.value=vol;s.connect(f);f.connect(g);g.connect(c.destination);s.start()}
function neigh(v){const c=audio();if(!c)return;const t=c.currentTime,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),f=c.createBiquadFilter(),g=c.createGain();v=(v||.8)*.16;o.type='sawtooth';o.frequency.setValueAtTime(560,t);o.frequency.linearRampToValueAtTime(980,t+.16);o.frequency.exponentialRampToValueAtTime(330,t+1.1);
  l.frequency.value=13;lg.gain.value=70;l.connect(lg);lg.connect(o.frequency);f.type='bandpass';f.frequency.value=1500;f.Q.value=.9;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.07);g.gain.exponentialRampToValueAtTime(.001,t+1.15);o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);l.start(t);o.stop(t+1.2);l.stop(t+1.2)}

/* ---------- the wheat ---------- */
function inField(x,z,m){const[u,v]=gsUV(x,z),F=TUNE.field,e=(m||0)+1.6*noise(x*.12,z*.12);return u>F.u0-e&&u<F.u1+e&&v>F.v0-e&&v<F.v1+e}
function clearField(A){for(const k in A.veg)A.veg[k]=A.veg[k].filter(i=>!inField(i[0],i[2],1.5)&&!planted(i[0],i[2]))}
function makeWheat(){const F=TUNE.field,V=gsView(),step=COARSE?1.0:.85,r=mulberry32(1888),clump=(B,fat)=>{const pos=[],ah=[],ix=[];let n=0;
  const quad=(x,z,a,w0,w1,y0,y1,lean)=>{const c=Math.cos(a),s=Math.sin(a);[[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]].forEach(([w,y])=>{pos.push(x+c*w+lean[0]*y*y,y,z+s*w+lean[1]*y*y);ah.push(y)});ix.push(n,n+1,n+2,n,n+2,n+3);n+=4};
  for(let i=0;i<B;i++){const x=(r()-.5)*1.1,z=(r()-.5)*1.1,a=r()*TAU,H=.72+r()*.28,l=[(r()-.5)*.35,(r()-.5)*.35];quad(x,z,a,.022*fat,.016*fat,0,H*.8,l);if(fat>1)quad(x,z,a,.07*fat,.02*fat,H*.76,H*1.05,l);else{quad(x,z,a,.03,.07,H*.74,H*.86,l);quad(x,z,a,.07,.012,H*.86,H*1.06,l);quad(x,z,a+1.57,.05,.012,H*.76,H*1.04,l)}}
  return{at:[['position',new THREE.Float32BufferAttribute(pos,3)],['aH',new THREE.Float32BufferAttribute(ah,1)]],ix:new THREE.Uint16BufferAttribute(ix,1)}},near=clump(COARSE?9:13,1),far=clump(7,1.9);
  const L=[];for(let u=F.u0-3;u<F.u1+3;u+=step)for(let v=F.v0-3;v<F.v1+3;v+=step){const uu=u+(r()-.5)*step*.8,vv=v+(r()-.5)*step*.8,x=V.ox+V.fx*uu+V.rx*vv,z=V.oz+V.fz*uu+V.rz*vv;if(inField(x,z))L.push([x,(A.meshH?Math.min(A.height(x,z),A.meshH(x,z)):A.height(x,z))-.05,z,r()*TAU,r(),1])}L.sort((a,b)=>cellOf(a[0],a[2])-cellOf(b[0],b[2]));
  const P4=new Float32Array(L.length*3),D=new Float32Array(L.length*3);L.forEach((c,i)=>{P4.set(c.slice(0,3),i*3);D.set([c[3],c[4],1],i*3)});
  const mat=new THREE.ShaderMaterial({uniforms:Object.assign({},U),side:THREE.DoubleSide,
    vertexShader:`${GLSL_WARP}${GLSL_ROLL}${GLSL_WIND}attribute float aH;attribute vec3 iPos,iD;uniform float uTime;varying float vH,vS,vD,vC;
      void main(){float c=cos(iD.x),s=sin(iD.x),sc=1.75*(.85+.3*iD.y);vec3 p=position*vec3(1.,mix(.13,1.,iD.z),1.);p.xz=mat2(c,-s,s,c)*p.xz;p.y*=sc;
        float g=sin(uTime*1.3+iPos.x*.16+iPos.z*.11)*.6+sin(uTime*2.9+iPos.x*.6)*.2+.4;p.x+=g*.3*aH*aH*iD.z;p.z+=g*.12*aH*aH*iD.z;p.xz+=windAt(iPos.xz,uTime)*aH*aH*iD.z*1.1;
        vH=aH;vS=iD.y+.25*g;vC=iD.z;vec4 mv=viewMatrix*vec4(warpW(iPos+p),1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`precision highp float;uniform vec3 uSunDir,uSun,uShadow,uFogColor;uniform float uFogDensity;varying float vH,vS,vD,vC;
      void main(){vec3 c=mix(vec3(.60,.40,.13),vec3(.93,.70,.24),smoothstep(0.,.7,vH));c=mix(c,vec3(1.,.90,.52),smoothstep(.72,1.,vH)*vC);c*=.86+.22*vS;
        c*=mix(uShadow,uSun,smoothstep(-.05,.5,uSunDir.y))*1.06;float f=1.-exp(-uFogDensity*uFogDensity*vD*vD);gl_FragColor=vec4(mix(c,uFogColor,f),1.);}`}),da=tiled(near,far,L.length,(i,f)=>f?[L[i][0],L[i][2]]:L[i],P4,D,mat,3);
  /* one sheaf, tied in the middle, for sticking on the sphere */
  const parts=[],q=mulberry32(9),gold=hexRGB('#dca93c'),ear=hexRGB('#f7de86');for(let i=0;i<16;i++){const a=q()*TAU,rr=Math.sqrt(q())*.16,tx=Math.cos(a)*rr*2.2,tz=Math.sin(a)*rr*2.2;
    parts.push([cyl(.016,.016,1.3,4),gold,M4(Math.cos(a)*rr,.65,Math.sin(a)*rr,1,1,1,tz*.7,0,-tx*.7)]);parts.push([new THREE.ConeGeometry(.055,.42,5),ear,M4(Math.cos(a)*rr+tx*.5,1.42,Math.sin(a)*rr+tz*.5,1,1,1,tz*.9,0,-tx*.9)])}
  parts.push([cyl(.2,.2,.09,10),hexRGB('#9a6a2c'),M4(0,.55,0,1,1,1)]);
  WH={L,n:L.length,da,sheaf:mergeGeos(parts),mat:new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x5a4412,opacity:0}),each:Math.ceil(L.length/TUNE.sheaves),pend:0,snd:0}}
function reap(){if(!inField(S.x,S.z,6))return;let hit=0,c0=null;for(let i=0;i<WH.L.length;i++){const c=WH.L[i];if(!c[5])continue;const dx=c[0]-S.x,dz=c[2]-S.z;if(dx*dx+dz*dz<15){c[5]=0;WH.da.array[i*3+2]=0;hit++;c0=c;LK.cut++;WH.pend++;if(hit%3===1)chaff(c[0],c[1]+.9,c[2],2,'#f2d27a');
      if(WH.pend>=WH.each){WH.pend=0;const o=new THREE.Mesh(WH.sheaf,WH.mat);o.position.set(c[0],c[1],c[2]);stick('wheat',o,null);got('wheat')}}}
  if(hit){WH.da.needsUpdate=true;if(LK.t>WH.snd){WH.snd=LK.t+.13;noiseHit(5200,2300,.22,.10,.8)}}}

/* sheep that bolt still have to stay in the paddock */
function fenceIn(){for(const q of A.allSheep){if(q.taken)continue;const x=q.x-VW.cx,z=q.z-VW.cz,d=Math.hypot(x,z);if(d>150){q.x=VW.cx+x/d*150;q.z=VW.cz+z/d*150}}}
/* ---------- screens and buttons ---------- */
function card(h,p,p2,b,no){$('lkH').textContent=h;$('lkP').textContent=p;$('lkP2').textContent=p2;$('lkGo1').textContent=b;$('lkGo1').hidden=false;$('lkStart').hidden=true;$('lkGo2').hidden=!no;$('lkGo2').textContent=no||'';$('lkCard').hidden=false;$('lkMap').hidden=true;$('lkCtl').hidden=true;$('lkTop').hidden=true;hint('')}
/* from the title: straight into the afternoon. Moving starts it too, and keeps you moving */
function begin(go){const held=go?[...keys]:[];started=true;audio();loadSounds();loadVoice().then(()=>{if(LK.mode==='sphere'&&!LK.fin&&!LK.auto&&LK.t-LK.t0<4)say(pick(['crack','letsgo']))});musicTo('summer');resetGame();
  const[x,z]=VW.at(24,-9);placeSphere(x,z);P.yaw=VW.yaw+Math.PI;P.pitch=-.14;playOn(false);S.fy=P.yaw;S.ft=-.4;S.tv=0;S.smile=TUNE.smile[0];S.face.quaternion.setFromEuler(_eu.set(S.ft,S.fy,0));   /* starts face to face with you */
  for(const k of held)keys.add(k);if(go){S.faced=false;S.still=0}
  sphereCube(6)}
/* the day starts: either you have the controls, or it plays itself */
function playOn(auto){LK.auto=!!auto;LK.dawn=null;LK.over=false;LK.mode='sphere';keys.clear();$('lkCard').hidden=true;$('lkTop').hidden=$('lkMap').hidden=!!auto;$('lkCtl').hidden=!!auto||COARSE;$('lkAgain').hidden=!auto;
  paintMini();dayHour=LK.hour=16.4;lightAcc=1;LK.t0=catchT=LK.t;coachReset();gardenNear=false;gardenT=0;gardenSaid=-999;S.still=TUNE.idle+1;S.faced=true;S.leaving=null;AU.tgt=null;AU.rest=auto?1.5:0;AU.next=LK.t+20;AU.yaw=P.yaw;AU.dir=P.yaw+Math.PI;if(!auto&&VOX.crack)say('crack')}

/* ---------- night into day: the whole next morning goes past in a few seconds. Nothing jumps. Animals trot home, crops grow back, the sphere floats to the start and comes down ---------- */
function startDawn(auto){const busy=LK.stuck.length>0,h0=LK.fin?dayHour:LK.hour;const[x,z]=VW.at(24,-9);$('lkCard').hidden=$('lkTop').hidden=$('lkMap').hidden=$('lkCtl').hidden=true;$('lkAgain').hidden=!auto;hint('');
  while(LK.stuck.length)shed(LK.stuck.length-1);S.vx=S.vz=S.vy=0;
  LK.dawn={t:0,auto,dur:busy?10.5:8,go:busy?3:.4,h0,x0:S.x,z0:S.z,x1:auto?S.x:x,z1:auto?S.z:z,l0:(S.lift||0)+(S.hop||0),yaw:P.yaw,turn:auto?0:angD(VW.yaw+Math.PI,P.yaw),pit:P.pitch};S.hop=0;LK.fin=null;LK.over=true;LK.auto=!!auto;
  for(const q of A.allSheep)q._h=null;for(const h of LK.horses)h._h=null}
function dawnStep(dt){const D=LK.dawn;if(!D)return;D.t+=dt;const u=clamp(D.t/D.dur,0,1),e=smooth(.06,.86,u);
  dayHour=(D.h0+(29-D.h0)*smooth(0,.5,u)+11.4*smooth(.22,1,u))%24;lightAcc=1;
  const px=S.x,pz=S.z;S.x=lerp(D.x0,D.x1,e);S.z=lerp(D.z0,D.z1,e);S.lift=lerp(D.l0,9,smooth(0,.16,u))*(1-smooth(.8,.99,u));
  P.yaw=D.yaw+D.turn*e;P.pitch=lerp(D.pit,-.14,e);
  for(let i=0;i<A.allSheep.length;i++){const q=A.allSheep[i],h=LK.rest[i];if(scurry(q,h.x,h.z,dt,h.yaw)>=0){q.state='walk';q.timer=9;q.tx=q.x+Math.sin(q.yaw)*4;q.tz=q.z+Math.cos(q.yaw)*4;q.wph+=dt*15*(q.wamt||0)}}
  /* everything cut or squashed comes back up */
  const g=smooth(.24,.9,u);for(const C of CROPS){let any=false;C.L.forEach((c,i)=>{if(!c.on){C.da.array[i*3+2]=g;any=true}});if(any)C.da.needsUpdate=true}
  {let any=false;WH.L.forEach((c,i)=>{if(!c[5]){WH.da.array[i*3+2]=g;any=true}});if(any)WH.da.needsUpdate=true}
  for(const k of LK.flung){if(k.land!==2)continue;if(!k.q){if(!k.ds)k.ds=k.o.scale.clone();k.o.scale.copy(k.ds).multiplyScalar(Math.max(.001,1-smooth(.3,.75,u)))}
    else if(k.kind==='palm'){const q=k.q;if(u<.5)k.o.scale.setScalar(Math.max(.001,k.s0*(1-smooth(.3,.5,u))));else{k.o.position.set(q.x0,q.y,q.z0);k.o.rotation.set(0,q.ry,0);k.o.scale.setScalar(Math.max(.001,k.s0*smooth(.5,.9,u)))}}}
  if(u>=1){const a=D.auto,yaws=LK.horses.map(h=>h.yaw);resetGame();LK.horses.forEach((h,i)=>h.yaw=yaws[i]);playOn(a&&!LK.wantMe);LK.wantMe=false}}
/* one animal on its way home, arriving just before the day starts. Gives its speed, or -1 if it isn't going anywhere */
function scurry(q,hx,hz,dt,yaw){const D=LK.dawn;if(!D||q.taken||D.t<D.go)return -1;if(!q._h)q._h={x:q.x,z:q.z,t:D.t,l:Math.random()*.6};const H=q._h,d=Math.hypot(hx-H.x,hz-H.z),e1=D.dur-.5-H.l,e=smooth(H.t+H.l,Math.max(H.t+H.l+.5,e1),D.t),nx=lerp(H.x,hx,e),nz=lerp(H.z,hz,e),v=Math.hypot(nx-q.x,nz-q.z)/Math.max(dt,1e-3);
  if(d<.3)return -1;q.x=nx;q.z=nz;if(v>.4)q.yaw+=angD(Math.atan2(hx-H.x,hz-H.z),q.yaw)*Math.min(1,dt*7);else if(yaw!=null&&e>.9)q.yaw+=angD(yaw,q.yaw)*Math.min(1,dt*6);return v}

/* ---------- playing itself, after "No thanks": wanders from one thing to the next, and stops now and then to have a look at you ---------- */
const AU={tgt:null,t:0,rest:0,next:0,dir:0,yaw:0,hold:0};
function autoSteer(dt){if(Math.abs(angD(P.yaw,AU.yaw))>.002)AU.hold=LK.t+5;                        /* you can still drag to look */
  if(AU.rest>0){AU.rest-=dt;AU.yaw=P.yaw;return false}
  if(LK.t>AU.next){AU.next=LK.t+24+Math.random()*14;AU.rest=6;AU.yaw=P.yaw;return false}
  const T=AU.tgt,gone=!T||T.q&&T.q.taken||!T.q&&Math.hypot(T.x-S.x,T.z-S.z)<3||LK.t>AU.t;
  if(gone){let best=null,bd=1e9;const see=(q,k)=>{if(q.taken)return;const d=Math.hypot(q.x-S.x,q.z-S.z)*k*(.8+Math.random()*.5);if(d<bd){bd=d;best={q}}};for(const q of A.allSheep)see(q,1);for(const h of LK.horses)see(h,h.kind==='fox'?2.2:1.2);for(const q of LK.palms)see(q,1.6);
    if(!best||Math.random()<.34){const C=Math.random()<.35?WH.L.map(c=>({x:c[0],z:c[2],on:c[5]})):pick(CROPS).L,L=C.filter(c=>c.on);if(L.length){const c=pick(L);best={x:c.x,z:c.z}}}
    AU.tgt=best;AU.t=LK.t+14}
  const q=AU.tgt&&(AU.tgt.q||AU.tgt);if(q)AU.dir+=clamp(angD(Math.atan2(q.x-S.x,q.z-S.z),AU.dir),-1.7*dt,1.7*dt);
  if(LK.t>AU.hold){P.yaw+=angD(AU.dir+Math.PI+.7*Math.sin(LK.t*.13),P.yaw)*Math.min(1,dt*.55);P.pitch+=(-.16-P.pitch)*Math.min(1,dt*.5)}AU.yaw=P.yaw;return true}
function resetGame(){LK.over=false;LK.hour=16.4;LK.nSheep=LK.cut=LK.big=0;LK.got={};
  for(const k of LK.flung)if(!k.q)A.group.remove(k.o);else LK.stuck.push(k);LK.flung=[];LK.fin=null;clearFlies();S.lift=0;S.hop=S.vy=0;S.g.rotation.set(0,0,0);chatT=0;sheepCall=0;sayT=0;
  for(const k of LK.stuck){if(!k.q){S.roll.remove(k.o);continue}A.group.add(k.o);k.o.scale.setScalar(k.s0);k.o.rotation.set(0,0,0);if(k.kind==='sheep')paleLegs(k.q,false);else if(k.kind==='horse')k.q.r.mesh.material.emissiveIntensity=.34}LK.stuck=[];
  for(const h of LK.horses){h.taken=false;h.sh.visible=true;h.x=h.hx;h.z=h.hz;h.st='graze';h.t=3;h.sp=0}
  for(const q of LK.palms){q.taken=false;q.g.children[0].material=LEAFMAT;q.x=q.x0;q.z=q.z0;q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(0,q.ry,0)}
  for(const C of CROPS){C.pend=0;C.L.forEach((c,i)=>{c.on=1;C.da.array[i*3+2]=1});C.da.needsUpdate=true}
  WH.pend=0;WH.L.forEach((c,i)=>{c[5]=1;WH.da.array[i*3+2]=1});WH.da.needsUpdate=true;
  A.allSheep.forEach((q,i)=>{const h=LK.rest[i];q.taken=false;q.g.visible=true;q.sh.visible=true;q.x=h.x;q.z=h.z;q.tx=h.x;q.tz=h.z;q.yaw=h.yaw;q.state='graze';q.timer=Math.random()*5})}
const _put={};function put(id,t){if(_put[id]!==t){_put[id]=t;$(id).textContent=t}}
let hintT='';function hint(s){if(s!==hintT){hintT=s;$('lkHint').textContent=s}}
/* the song, played through the same sound system as the voice (a separate music player gets blocked by phones and Safari, without a word) */
function songPlayer(url){let buf=null,src=null,g=null,vol=0,want=false,busy=false,t0=0;
  const start=()=>{if(!want||src||!buf||!AC)return;g=AC.createGain();g.gain.value=vol;g.connect(AC.destination);src=AC.createBufferSource();src.buffer=buf;src.loop=true;
    /* skip the scrap of silence at each end, so it loops cleanly */
    const d=buf.getChannelData(0),n=d.length;let i=0,j=n-1;while(i<n&&Math.abs(d[i])<.002)i++;while(j>i&&Math.abs(d[j])<.002)j--;src.loopStart=i/buf.sampleRate;src.loopEnd=(j+1)/buf.sampleRate;src.connect(g);src.start(0,src.loopStart);t0=AC.currentTime};
  const load=()=>{if(buf||busy)return;busy=true;fetch(url).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;(COARSE&&C?new C(2,1,24000):AC).decodeAudioData(b,ok,no)})).then(b=>{buf=b;busy=false;start()}).catch(()=>{busy=false;setTimeout(()=>{if(want)load()},4000)})};
  return{get paused(){return!want},play(){want=true;audio();load();start();return Promise.resolve()},pause(){want=false;if(src){try{src.stop()}catch(e){}src=null}},get volume(){return vol},set volume(v){vol=v;if(g)g.gain.value=v},get playing(){return!!src&&!!AC&&AC.state==='running'},get currentTime(){return src?AC.currentTime-t0:0}}}
/* if the browser held the sound back at the start, the next key or tap lets it through */
for(const k of['keydown','pointerup','touchend','click'])addEventListener(k,()=>{if(started&&AC&&AC.state!=='running')AC.resume().catch(()=>{})},{capture:true,passive:true});
/* sound on and off: the button bottom right, or M */
{const b=$('lkMute');const set=v=>{window.MUTED=v;b.classList.toggle('on',v);b.setAttribute('aria-label',v?'Sound on':'Mute');b.title=v?'Sound on (M)':'Mute (M)';if(AC&&AC._master)AC._master.gain.value=v?0:1};
  let v=false;try{v=localStorage.getItem('silver-drover-mute')==='1'}catch(e){}set(v);
  window.flipMute=()=>{set(!window.MUTED);try{localStorage.setItem('silver-drover-mute',window.MUTED?'1':'0')}catch(e){}};b.onclick=()=>{b.blur();flipMute()}}
function lurkKey(k,e){if(k==='m'&&!(e&&e.repeat)&&!(e&&(e.ctrlKey||e.metaKey)))flipMute();if([' ','arrowup','arrowdown'].includes(k)&&LK.mode!=='title'&&!LK.over)e.preventDefault();return true}
/* full screen: the button hides itself where the browser won't allow it (iPhones, some embeds) */
{const b=$('lkFull'),d=document,el=d.documentElement,cur=()=>d.fullscreenElement||d.webkitFullscreenElement,go=el.requestFullscreen||el.webkitRequestFullscreen;
  b.hidden=!go||!(d.fullscreenEnabled||d.webkitFullscreenEnabled);window.goFull=()=>{if(!b.hidden&&!cur())flip()};
  const flip=()=>{try{const p=cur()?(d.exitFullscreen||d.webkitExitFullscreen).call(d):go.call(el);if(p&&p.catch)p.catch(()=>{b.hidden=true})}catch(e){b.hidden=true}};
  b.onclick=()=>{b.blur();flip()};addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!b.hidden)flip()});
  const sync=()=>{const on=!!cur();b.setAttribute('aria-label',on?'Leave full screen':'Full screen');b.title=on?'Leave full screen':'Full screen';b.classList.toggle('on',on)};d.addEventListener('fullscreenchange',sync);d.addEventListener('webkitfullscreenchange',sync);sync()}
$('lkGo1').onclick=e=>{e.currentTarget.blur();if(LK.mode!=='title'&&!LK.dawn)startDawn(false)};
/* on a phone, dragging a thumb anywhere on the title starts it, and that thumb is already steering */
{let full=false;const ends=()=>{if(full){full=false;goFull()}};addEventListener('pointerup',ends);
  canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(LK.mode!=='title'||!p||e.pointerType!=='touch'||Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<14)return;
    begin(true);full=true;p.joy=true;joy.hidden=false;joy.style.left=(p.sx-55)+'px';joy.style.top=(p.sy-55)+'px';joy.style.bottom='auto'})}
$('lkGo2').onclick=e=>{e.currentTarget.blur();if(!LK.dawn)startDawn(true)};
$('lkAgain').onclick=e=>{e.currentTarget.blur();if(LK.dawn){if(LK.dawn.auto){const D=LK.dawn,[x,z]=VW.at(24,-9),u=smooth(.06,.86,clamp(D.t/D.dur,0,1));if(u<.6){D.auto=false;D.x0=S.x-(x-S.x)*u/(1-u);D.z0=S.z-(z-S.z)*u/(1-u);D.x1=x;D.z1=z;const tn=angD(VW.yaw+Math.PI,P.yaw);D.turn=tn/(1-u);D.yaw=P.yaw-D.turn*u}else LK.wantMe=true;$('lkAgain').hidden=true}}else startDawn(false)};
/* the list of keys, bottom left, as in the other games: they light up while you hold them */
{const el=$('lkCtl'),K=[...el.querySelectorAll('.k')];addEventListener('blur',()=>K.forEach(b=>b.classList.remove('on')));
  window.ctlLights=()=>{if(el.hidden)return;for(const b of K){const on=keys.has(b.dataset.k);if(b.classList.contains('on')!==on)b.classList.toggle('on',on)}}}
function hud(force){if(LK.mode==='title'||LK.auto||LK.dawn||(LK.over&&!force))return;const T=LK.t-LK.t0,all=A.allSheep.length;
  const left=LK.over?0:Math.max(0,Math.ceil((20.1-LK.hour)*TUNE.day/3.7));put('lkTime',(left/60|0)+':'+String(left%60).padStart(2,'0'));
  put('lkScore',`${LK.nSheep} of ${all} sheep`);put('lkMore',`${speciesN()} of ${Object.keys(SPECIES).length} introduced species`);
  if(force||tick%5===0)drawMini();
  hint(T<7&&!LK.nSheep&&COARSE?'Left thumb to roll. Drag on the right to look.':T>3&&T<18&&!LK.nSheep&&!CO.goal&&LK.t>CO.until&&!POPS.some(p=>p.on)?'Roll over them.':LK.t<CO.until?CO.text:'')}

/* ---------- the map: you in the middle, up is the way you're looking, anything further off sits on the rim ---------- */
const MINI={px:3,half:215,range:78,bg:null};
function miniXY(x,z){return[(x-VW.cx+MINI.half)*MINI.px,(z-VW.cz+MINI.half)*MINI.px]}
function paintMini(){const n=MINI.half*2*MINI.px,c=MINI.bg||(MINI.bg=document.createElement('canvas'));c.width=c.height=n;const g=c.getContext('2d');g.clearRect(0,0,n,n);
  const dot=(x,z,w,col)=>{const[u,v]=miniXY(x,z);g.fillStyle=col;g.beginPath();g.arc(u,v,w,0,TAU);g.fill()};
  const col={maize:'#97a283',thistle:'#a396a6',burr:'#9a9580',capeweed:'#cdbf86',rose:'#b58d8a',hollyhock:'#b7949a',foxglove:'#a894aa',agapanthus:'#8f98ac',lavender:'#9d95ac',curse:'#8f86a0',box:'#8a9480'};
  WH.L.forEach((c,i)=>{if(i%11===0)dot(c[0],c[2],4.6,'#c6b07c')});
  for(const C of CROPS)if(col[C.kind])C.L.forEach((c,i)=>{if(i%(C.kind==='capeweed'?7:C.kind==='maize'?3:2)===0)dot(c.x,c.z,4.2,col[C.kind])});
  for(const k in A.veg){if(/grass|tussock|sticks|scrub/.test(k))continue;for(const v of A.veg[k])if(v[3]>4)dot(v[0],v[2],5.5,'#8e9682')}}
function drawMini(){const c=$('lkMapC'),d=Math.min(2,devicePixelRatio||1),w=c.clientWidth*d|0;if(!w||!MINI.bg)return;if(c.width!==w)c.width=c.height=w;
  const g=c.getContext('2d'),R=w/2,k=R/MINI.range,cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,w);g.save();g.beginPath();g.arc(R,R,R,0,TAU);g.clip();g.fillStyle='rgba(188,174,148,.86)';g.fillRect(0,0,w,w);
  const q=k/MINI.px,[u,v]=miniXY(S.x,S.z);g.setTransform(cs*q,sn*q,-sn*q,cs*q,R-(cs*u-sn*v)*q,R-(sn*u+cs*v)*q);g.drawImage(MINI.bg,0,0);g.setTransform(1,0,0,1,0,0);
  const mark=(x,z,rad,col)=>{const dx=x-S.x,dz=z-S.z;let a=(dx*cs-dz*sn)*k,b=(dx*sn+dz*cs)*k;const l=Math.hypot(a,b),m=R-7*d,far=l>m;if(far){a*=m/l;b*=m/l}g.beginPath();g.arc(R+a,R+b,(far?rad*.75:rad)*d,0,TAU);g.fillStyle=col;g.fill()};
  for(const h of LK.horses)if(!h.taken)mark(h.x,h.z,3.2,h.kind==='fox'?'#b8734c':h.kind==='cow'?'#8d5546':'#6f5d4e');for(const s of A.allSheep)if(!s.taken)mark(s.x,s.z,2.9,'#f7f2e6');
  if(CO.L)for(const q of CO.L)mark(q.x,q.z,4.2+2.6*Math.abs(Math.sin(LK.t*4.6)),'#f2a93b');
  g.fillStyle='#54606e';g.beginPath();g.arc(R,R,5.5*d,0,TAU);g.fill();g.restore()}

let hqMax=2,slowN=0,fastN=0,fps=60,quality=0,tick=0,RQ=1,settle=3,ups=0;
/* ---------- performance panel: press P ---------- */
const SET={res:0,bend:1,paint:1,mirror:2,shadow:1,grass:1},ROWS=[['res','Resolution',[[0,'Automatic'],[3.4,'Sharpest'],[2,'High'],[1.15,'Medium'],[.48,'Low']]],['mirror','Reflection',[[1,'Every frame'],[2,'Every 2nd frame'],[4,'Every 4th frame'],[0,'Frozen']]],['shadow','Shadows',[[1,'On'],[0,'Off']]],['bend','Distortion',[[1,'Normal'],[1.8,'Strong'],[.5,'Half'],[0,'Off']]],['grass','Grass',[[1,'Medium'],[0,'Thick'],[2,'Light'],[3,'Off']]],['paint','Painting',[[1,'On'],[0,'Off']]]],PKEY='silver-drover-perf-3';
try{const v=JSON.parse(localStorage.getItem(PKEY));if(v)for(const[k,,o]of ROWS)if(o.some(q=>q[0]===v[k]))SET[k]=v[k]}catch(e){}
/* the picture is painted at a set number of pixels whatever the screen, and stretched to fit: the brush strokes hide it */
const HQS=[1.15,2,3.4],STRONG=/NVIDIA|GeForce|RTX|GTX|Radeon (RX|Pro)|Apple M/i;let HQ=0;const rt3=new THREE.WebGLRenderTarget(2,2,{depthBuffer:false}),BASE=new THREE.Vector2(2,2);
function applyRes(){const area=Math.max(1,innerWidth*innerHeight),land=Math.min(DPR,Math.sqrt(Math.min(1.15,SET.res||1.15*RQ*RQ)*1e6/area)),fine=Math.max(land,Math.min(2,devicePixelRatio||1,Math.sqrt((SET.res||(RQ<1?1.15*RQ*RQ:HQS[HQ]))*1e6/area)));
  const mip=fine>land*1.25;for(const q of[rt,rtW]){q.texture.generateMipmaps=mip;q.texture.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;q.dispose()}
  renderer.setPixelRatio(fine);resize();BASE.set(Math.max(2,Math.floor(innerWidth*land)),Math.max(2,Math.floor(innerHeight*land)));rt2.setSize(BASE.x,BASE.y);rt3.setSize(BASE.x,BASE.y);passA.uniforms.uRes.value.copy(BASE);passB.uniforms.uRes.value.copy(BASE);passB.uniforms.uDpr.value=land;brush()}
function applySet(){shadowsOn=!!SET.shadow;if(!SET.shadow)U.uShadowOn.value=0;RQ=1;quality=0;ups=0;hqMax=2;HQ=STRONG.test(GT.chip)?2:0;applyRes();setGrass(SET.grass)}
addEventListener('resize',()=>{if(S)applyRes()});
/* how long each part really takes on this computer. One part is timed at a time, at random, and averaged */
const GT={ms:{},cpu:0,q:null,name:'',want:0,ok:false,chip:'',L:['shadows','mirror','scene','distortion','painting']};
try{const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');GT.gl=gl;GT.ext=gl.createQuery?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;let c=String(gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER));const m=c.match(/ANGLE \((.*)\)$/);if(m)c=m[1].split(/, /).slice(1,2)[0]||m[1];GT.chip=c.replace(/ANGLE Metal Renderer: /,'').replace(/ Direct3D.*| \(0x[0-9A-Fa-f]+\).*/,'').trim()}catch(e){}
function timed(name,fn){const g=GT.gl,x=GT.ext;if(!x||GT.q||GT.L[GT.want]!==name||Math.random()<.5)return fn();const q=g.createQuery();g.beginQuery(x.TIME_ELAPSED_EXT,q);try{fn()}finally{g.endQuery(x.TIME_ELAPSED_EXT)}GT.q=q;GT.name=name;GT.want=(GT.want+1)%GT.L.length}
function timedRead(){const g=GT.gl,x=GT.ext,q=GT.q;if(!q||!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE))return;if(!g.getParameter(x.GPU_DISJOINT_EXT)){const v=g.getQueryParameter(q,g.QUERY_RESULT)/1e6,n=GT.name;if(v<400){GT.ms[n]=GT.ms[n]==null?v:GT.ms[n]+(v-GT.ms[n])*.12;if(v>0)GT.ok=true}}g.deleteQuery(q);GT.q=null}
const gpuMs=()=>GT.L.reduce((n,k)=>n+(GT.ms[k]||0),0),heldBack=()=>GT.ok&&fps<50&&Math.max(gpuMs(),GT.cpu)<.55*1000/fps;
function perfText(){const v=renderer.getDrawingBufferSize(new THREE.Vector2()),L=[Math.round(fps)+' frames a second at '+v.x+' × '+v.y+(quality?', saving step '+quality:'')];if(GT.chip)L.push('Graphics: '+GT.chip);
  const n=q=>q<10?q.toFixed(1):Math.round(q);L.push('Each frame has '+n(1000/fps)+' ms. The game code uses '+n(GT.cpu)+(GT.ok?', drawing uses '+n(gpuMs())+':':' ms.'));if(GT.ok)L.push(GT.L.map(k=>k+' '+n(GT.ms[k]||0)).join(', '));
  if(heldBack())L.push('The browser is holding the speed down, not the game. Check battery or energy saver.');return L.join('\n')}
/* keep it smooth: resolution goes first, then grass and the mirror. Painting and shadows are left alone */
function speedStep(raw){fps+=(1/Math.max(raw,.004)-fps)*.04;timedRead();if(tick%20===0&&!$('lkPerf').hidden)put('lkFps',perfText());
  if((settle-=raw)>0||heldBack())return;slowN=fps<(HQ>0&&!SET.res?52:38)?slowN+raw:0;fastN=fps>56?fastN+raw:0;
  if(slowN>1.2){slowN=0;settle=1.6;if(!SET.res&&HQ>0){hqMax=--HQ;applyRes()}else if(!SET.res&&RQ>.64){RQ=Math.max(.62,RQ*.86);applyRes()}else if(fps<30&&quality<2){quality++;if(quality===1&&SET.grass<2)setGrass(2)}}
  if(fastN>7&&!SET.res&&RQ<1&&ups<3){fastN=0;ups++;settle=2;RQ=Math.min(1,RQ*1.1);applyRes()}
  if(fastN>4&&!SET.res&&RQ>=1&&HQ<hqMax){fastN=0;settle=2;HQ++;applyRes()}}
{const box=$('lkPerf'),rows=$('lkPerfR');for(const[k,name,opts]of ROWS){const b=document.createElement('button');b.type='button';const show=()=>{b.textContent=name+': '+(opts.find(o=>o[0]===SET[k])||opts[0])[1]};show();
    b.onclick=()=>{const i=opts.findIndex(o=>o[0]===SET[k]);SET[k]=opts[(i+1)%opts.length][0];show();applySet();settle=2;b.blur();try{localStorage.setItem(PKEY,JSON.stringify(SET))}catch(e){}};rows.appendChild(b)}
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)box.hidden=!box.hidden});}

/* ---------- the ground: grass lies down where it has rolled, blows back from it as it comes, and bits fly up ---------- */
const TR={n:320,size:430,d:null,tex:null,x0:0,z0:0,dirty:false,dk:0,lx:0,lz:0},BITS={maize:'#cfd27a',thistle:'#c48ac8',burr:'#c9a94a',capeweed:'#ffdf4a',rose:'#d86a78',hollyhock:'#e88aa4',foxglove:'#c98acb',agapanthus:'#8fa2ec',lavender:'#a892dc',curse:'#8f4fc4',box:'#5d7d48',picket:'#f4eede'};
function makeTrail(){TR.d=new Uint8Array(TR.n*TR.n*4);for(let i=0;i<TR.d.length;i+=4){TR.d[i+1]=TR.d[i+2]=128;TR.d[i+3]=255}TR.tex=new THREE.DataTexture(TR.d,TR.n,TR.n,THREE.RGBAFormat);TR.tex.minFilter=TR.tex.magFilter=THREE.LinearFilter;TR.tex.generateMipmaps=false;TR.tex.needsUpdate=true;
  TR.x0=VW.cx-TR.size/2;TR.z0=VW.cz-TR.size/2;U.uTrail.value=TR.tex;U.uTrB.value.set(TR.x0,TR.z0,TR.size,0)}
function stamp(x,z,R,dx,dz,a,burst){const k=TR.n/TR.size,cx=(x-TR.x0)*k-.5,cz=(z-TR.z0)*k-.5,r=R*k,d=TR.d;for(let j=Math.max(0,Math.floor(cz-r));j<=Math.min(TR.n-1,cz+r+1);j++)for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(TR.n-1,cx+r+1);i++){
    const ex=(i-cx)/k,ez=(j-cz)/k,l=Math.hypot(ex,ez);if(l>R)continue;const f=a*(1-smooth(R*.62,R,l)),q=(j*TR.n+i)*4;let ux=dx,uz=dz;if(burst&&l>.1){ux=ex/l;uz=ez/l}const m=Math.min(1,f*.5);d[q]=Math.max(d[q],f*255);d[q+1]=lerp(d[q+1],128+ux*126,m);d[q+2]=lerp(d[q+2],128+uz*126,m)}TR.dirty=true}
function thump(a){U.uShk.value.set(S.x,S.z,1,1.15*a);stamp(S.x,S.z,5.6,0,0,1,true);}
function groundStep(dt){const on=!LK.fin&&!LK.dawn&&LK.mode==='sphere',g=on&&(S.hop||0)<.5&&(S.lift||0)<.5,pw=on?smooth(1.5,TUNE.speed*1.5,S.sp)*(1-smooth(1,6,S.hop||0)):0,pu=U.uPush.value,sh=U.uShk.value;
  pu.set(S.x,S.z,pu.z+(pw*1.35-pu.z)*Math.min(1,dt*5),1-smooth(0,11,(S.hop||0)+(S.lift||0)));sh.z+=dt*19;sh.w*=Math.exp(-dt*2.6);if(sh.w<.01)sh.w=0;
  if(g&&S.sp>.6){const l=S.sp;stamp(S.x,S.z,3.7,S.vx/l,S.vz/l,1);}
  /* it springs back, slowly; quicker as the new day comes up */
  TR.dk+=dt;const per=LK.dawn?.06:.36;if(TR.dk>per){TR.dk=0;const d=TR.d,s=LK.dawn?4:1;let any=false;for(let i=0;i<d.length;i+=4)if(d[i]){d[i]=d[i]>s?d[i]-s:0;any=true}if(any)TR.dirty=true}
  if(TR.dirty&&tick%3===0){TR.dirty=false;TR.tex.needsUpdate=true}bitStep(dt)}
/* petals and chaff when it goes through a crop */
let BT=null;
function makeBits(){const n=COARSE?70:130,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3),a=new Float32Array(n*3);for(let i=0;i<n;i++)a[i*3+1]=Math.random();for(const[k,v]of[['position',p],['aC',c],['aB',a]])g.setAttribute(k,new THREE.BufferAttribute(v,3).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uPx:{value:1}}),transparent:true,depthWrite:false,
    vertexShader:`${GLSL_WARP}attribute vec3 aC,aB;uniform float uTime,uPx;varying vec3 vC,vB;varying float vR;void main(){vec4 mv=viewMatrix*vec4(warpW(position),1.);gl_Position=projectionMatrix*mv;vC=aC;vB=aB;vR=aB.y*6.3+uTime*(aB.y-.5)*14.;gl_PointSize=clamp(uPx*(aB.z>.5?.5+1.1*(1.-aB.x):.34+.26*aB.y)/max(.5,-mv.z),1.,140.);if(aB.x<.01)gl_Position=vec4(0.,0.,2.,1.);}`,
    fragmentShader:`precision highp float;uniform vec3 uSunDir,uSun,uShadow;varying vec3 vC,vB;varying float vR;void main(){vec2 q=gl_PointCoord-.5;float a;if(vB.z>.5)a=.34*smoothstep(.5,.05,length(q))*vB.x;else{float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;if(abs(q.x)>.46||abs(q.y)>.2)discard;a=min(1.,vB.x*2.5);}gl_FragColor=vec4(vC*mix(uShadow,uSun,smoothstep(-.05,.5,uSunDir.y))*1.06,a);}`}));
  m.frustumCulled=false;m.layers.set(4);A.group.add(m);BT={m,g,p,c,a,n,i:0,v:new Float32Array(n*3)}}
const _bc=new THREE.Color();
function bit(x,y,z,vx,vy,vz,col,dust){if(!BT)return;const i=BT.i=(BT.i+1)%BT.n,k=i*3;BT.p[k]=x;BT.p[k+1]=y;BT.p[k+2]=z;BT.v[k]=vx;BT.v[k+1]=vy;BT.v[k+2]=vz;_bc.set(col);BT.c[k]=_bc.r;BT.c[k+1]=_bc.g;BT.c[k+2]=_bc.b;BT.a[k]=1;BT.a[k+2]=dust?1:0}
function chaff(x,y,z,n,col){for(let i=0;i<n;i++){const a=Math.random()*TAU,o=1+Math.random()*3;bit(x,y,z,Math.sin(a)*o+S.vx*.3,2+Math.random()*3.5,Math.cos(a)*o+S.vz*.3,col,0)}}
function bitStep(dt){if(!BT)return;const h=renderer.getDrawingBufferSize(new THREE.Vector2()).y;BT.m.material.uniforms.uPx.value=h*.83;const{p,v,a,n}=BT;let live=false;for(let i=0;i<n;i++){const k=i*3;if(a[k]<=0)continue;live=true;const du=a[k+2]>.5,dr=Math.exp(-dt*(du?2.2:1.1));v[k]*=dr;v[k+1]=v[k+1]*dr-dt*(du?-.2:6.5);v[k+2]*=dr;p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;a[k]=Math.max(0,a[k]-dt*(du?.85:.62));
    if(!du&&v[k+1]<0){const y=A.height(p[k],p[k+2])+.08;if(p[k+1]<y){p[k+1]=y;v[k]=v[k+1]=v[k+2]=0}}}BT.m.visible=live;if(live)for(const q of['position','aC','aB'])BT.g.attributes[q].needsUpdate=true}

/* ---------- lens: the world around it bends too ---------- */
const passL=new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:null},uC:{value:new THREE.Vector2()},uR:{value:0},uA:{value:1},uK:{value:0},uW:{value:.7},uI:{value:0},uS:{value:0},uT:{value:0}},vertexShader:POST_VERT,depthTest:false,depthWrite:false,
  fragmentShader:`precision highp float;uniform sampler2D tDiffuse;uniform vec2 uC;uniform float uR,uA,uI,uK,uW,uS,uT;varying vec2 vUv;
  void main(){vec2 d=vUv-uC;d.x*=uA;float q=length(d)/max(uR,1e-4),e=q-1.-uI;vec2 uv=vUv;
    if(uR>0.&&e>0.&&e<uW){float k=1.-e/uW,kk=k*k;d*=1.+uK*kk*e*3.+uS*.05*kk*sin(e*9.-uT*2.2);
      float a=uS*kk*smoothstep(0.,.25,e)*(.8+.2*sin(uT*.7)),c=cos(a),n=sin(a);d=mat2(c,-n,n,c)*d;d.x/=uA;uv=uC+d;}
    vec2 b=min(vUv,1.-vUv);uv=mix(vUv,uv,smoothstep(0.,.26,b.x)*smoothstep(0.,.26,b.y));gl_FragColor=texture2D(tDiffuse,clamp(uv,.001,.999));}`});
/* last step: the painted land, with the animals laid back in from the sharp picture, in small dabs, under the same light and canvas */
const passC=new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:null},tFine:{value:null},tPlain:{value:null},uFine:{value:new THREE.Vector2(2,2)},uDab:{value:1},uBall:{value:new THREE.Vector4(0,0,0,0)},uStrokes:{value:1},uCargo:{value:0}},vertexShader:POST_VERT,depthTest:false,depthWrite:false,
  fragmentShader:`precision highp float;uniform sampler2D tDiffuse,tFine,tPlain;uniform vec2 uFine;uniform float uDab,uStrokes,uCargo;uniform vec4 uBall;varying vec2 vUv;
  float r1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r1(i),r1(i+vec2(1.,0.)),f.x),mix(r1(i+vec2(0.,1.)),r1(i+vec2(1.,1.)),f.x),f.y);}
  float mark(float a){return smoothstep(.3,.6,1.-a);}
  vec3 lit(vec2 u,vec3 land){return clamp(land/max(texture2D(tPlain,u).rgb,vec3(.04)),.55,1.5);}
  /* the picture as it stands at one spot: what a loaded brush picks up */
  vec4 pick(vec2 u){vec3 L=texture2D(tDiffuse,u).rgb;vec4 f=texture2D(tFine,u,-1.);float m=mark(f.a);return vec4(m<.01?L:mix(L,f.rgb*lit(u,L),m),f.a);}
  /* one coat of brush strokes, laid round the ball and fixed to it. p is in ball radii. gives the stroke's own centre, how solid it is here, and its bristles */
  vec4 coat(vec2 p,float cell,float seed,float wild){vec2 id0=floor(p/cell);float top=-1.;vec4 o=vec4(0.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=id0+vec2(float(i),float(j)),s=id+seed;float a=r1(s),b=r1(s+41.3),pr=r1(s+87.1);if(pr<top)continue;
      vec2 c=(id+.5+(vec2(a,b)-.5)*.7)*cell;float an=atan(c.y,c.x)+1.5708+(r1(s+13.7)-.5)*wild,ca=cos(an),sa=sin(an);vec2 d=p-c,q=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y)/cell;if(abs(q.x)>1.16||abs(q.y)>.52)continue;
      float rag=vn(vec2(q.x*3.,q.y*16.)+s*7.)-.5,e=max(abs(q.x)/.98+rag*.34,abs(q.y)/(.36+.1*a)+rag*.16);if(e<1.){top=pr;o=vec4(c,1.-smoothstep(.86,1.,e),(vn(vec2(q.x*1.6,q.y*21.)+s*5.)-.5)*.17+(b-.5)*.13+smoothstep(.5,.95,q.y/(.36+.1*a))*.07);}}
    return o;}
  void main(){vec3 land=texture2D(tDiffuse,vUv).rgb;vec4 f=texture2D(tFine,vUv,-1.);float m=mark(f.a);vec2 asp=vec2(uFine.x/uFine.y,1.),p=(vUv-uBall.xy)*asp/max(uBall.z,1e-4);float near=uStrokes*step(.001,uBall.z)*(1.-step(1.9,length(p)));
    if(m<.01&&near<.5){gl_FragColor=vec4(land,1.);return;}
    vec3 col=land;
    if(m>=.01){vec2 px=uDab*(1.+near*uCargo*step(f.a,.2)*.8)/uFine;vec3 best=f.rgb;float bv=1e9;for(int k=0;k<4;k++){vec2 d=vec2(k==0||k==3?-1.:1.,k<2?-1.:1.);vec3 a=vec3(0.),s=vec3(0.);float n=0.;
        for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec4 c=texture2D(tFine,vUv+vec2(float(i),float(j))*d*px,-1.);float w=step(c.a,.6);a+=c.rgb*w;s+=c.rgb*c.rgb*w;n+=w;}
        if(n>1.5){a/=n;vec3 v=abs(s/n-a*a);float q=v.r+v.g+v.b;if(q<bv){bv=q;best=a;}}}
      col=mix(land,best*lit(vUv,land),m);}
    /* whatever is stuck to the ball: a light coat of short dabs, just breaking its outline. the ball itself and its face are left alone */
    if(near>.5&&uCargo>.5&&(f.a<.15||f.a>.6)){vec2 back=uBall.z/asp;vec4 s=coat(p,max(.042,uBall.w*4.),19.,2.6);if(s.z>0.){vec4 c=pick(uBall.xy+s.xy*back);if(c.a<.15)col=mix(col,c.rgb*(1.+s.w*1.2),s.z*(f.a<.15?.8:.6));}}
    gl_FragColor=vec4(col,1.);}`});
/* the ball's exact outline as the camera sees it, for the land painter */
function ballOutline(){const u=passA.uniforms,d=S.g.position.distanceTo(camera.position),t=Math.tan(camera.fov*Math.PI/360),sn=TUNE.R/d;if(sn>.95){u.uBC.value.w=0;return}
  _pa.copy(S.g.position).applyMatrix4(camera.matrixWorldInverse).normalize();u.uBC.value.set(_pa.x,_pa.y,_pa.z,1-sn*sn);u.uTan.value.set(t*camera.aspect,t);u.uRim.value=.02+sn*.06}
/* where the ball is in the picture, for the strokes: centre, radius (in screen heights), one pixel in ball radii */
function ballOnScreen(){const b=passC.uniforms.uBall.value;if(!SET.paint){b.z=0;return}_pa.copy(S.g.position).project(camera);const d=S.g.position.distanceTo(camera.position),R=TUNE.R;if(_pa.z>1||d<R*1.05){b.z=0;return}
  const k=R/Math.sqrt(d*d-R*R)/(2*Math.tan(camera.fov*Math.PI/360));b.set(_pa.x*.5+.5,_pa.y*.5+.5,k,1/Math.max(1,k*passC.uniforms.uFine.value.y)*passB.uniforms.uDpr.value)}
/* the 3D bend, and how high it has pushed the ground up at a spot (so the camera stays above it) */
function bendStep(dt,t){const F=LK.fin;let want=F?(F.p<8.2?TUNE.bendUp:TUNE.bend[0]):LK.mode==='title'?TUNE.bend[0]:lerp(TUNE.bend[0],TUNE.bend[1],bulk());want=Math.min(.9,want*SET.bend);S.bend=S.bend==null?want:lerp(S.bend,want,Math.min(1,dt*(SET.bend?1.5:6)));const a=S.bend<.004?0:S.bend;
  U.uWC.value.copy(S.g.position);U.uWP.value.set(TUNE.R+1+LK.big*.95,a?lerp(7,42,a):0,1.1*a*a,6.5*a);U.uWT.value=t}
function heaveAt(d){const w=U.uWP.value,e=(d-w.x)/w.y;return e<=0||e>=1?0:w.w*1.85*(1-e)*(1-e)*smooth(0,.3,e)}
function camFloor(x,z){let h=-1e9;for(const[a,b]of[[0,0],[7,0],[-7,0],[0,7],[0,-7]])h=Math.max(h,A.height(x+a,z+b)+heaveAt(Math.hypot(x+a-S.x,A.height(x+a,z+b)-S.y,z+b-S.z)));return h}
/* how loaded the sphere is, 0 to 1: this drives the distortion */
function bulk(){return Math.min(1,LK.stuck.reduce((n,k)=>n+(k.kind==='sheep'||k.kind==='fox'?1:TUNE[k.kind].plant?.22:2),0)/A.allSheep.length)}
/* ---------- the loop ---------- */
const _gp={position:new THREE.Vector3()},camAt=new THREE.Vector3(),camTo=new THREE.Vector3();let camInit=false;
function lurkSetup(){const V=gsView(),at=(u,v)=>[V.ox+V.fx*u+V.rx*v,V.oz+V.fz*u+V.rz*v],c=at(55,-5);VW={x:V.ox,z:V.oz,yaw:Math.atan2(V.fx,V.fz),at,cx:c[0],cz:c[1]};
  S=makeSphere();const[x,z]=at(34,4);placeSphere(x,z);tidySheep();cullSheep();for(const q of A.allSheep)crisp(q.g);crisp(S.face,.3);tileGround();makeWheat();makePlants();setupHorses();setupQuads();makeFlies();makeTrail();makeBits();makeArrows();LK.rest=A.allSheep.map(q=>({x:q.x,z:q.z,yaw:q.yaw}));P.yaw=VW.yaw+Math.PI;P.pitch=-.04;dayFrozen=true;dayHour=16.4;applySet();
  applyLight(dayLight(dayHour));sphereCube(6);
  card('Let’s Roll!','You are a mirror ball. Collecting.','Get what you can before dark.','');$('lkGo1').hidden=true;$('lkStart').hidden=false;$('lkKeys').hidden=COARSE;$('lkThumb').hidden=!COARSE;$('lkSay').textContent=LINES.crack;sayT=1e9;
  $('lkLoad').style.opacity=0;setTimeout(()=>$('lkLoad').remove(),900)}
let simT=0;
function lurkFrame(fixed){const raw=fixed||clock.getDelta(),dt=Math.min(raw,.05),t=simT+=dt;U.uTime.value=t;tick++;LK.t=t;
  /* step the graphics down if this device struggles */
  if(!fixed&&raw<.5&&!document.hidden)speedStep(raw);
  let mx=joyVec.x,mz=-joyVec.y;if(keys.has('w')||keys.has('arrowup'))mz+=1;if(keys.has('s')||keys.has('arrowdown'))mz-=1;if(keys.has('a'))mx-=1;if(keys.has('d'))mx+=1;if(keys.has('arrowleft'))P.yaw+=1.7*dt;if(keys.has('arrowright'))P.yaw-=1.7*dt;
  const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}P.pitch=clamp(P.pitch,-1,.42);
  if(LK.mode==='title'&&LK.t>.6&&(ml>.05||keys.has('arrowleft')||keys.has('arrowright')||keys.has(' '))){window.goFull&&goFull();begin(true)}
  const moving=LK.mode==='sphere'&&!LK.over&&(LK.auto?autoSteer(dt):ml>.05);
  if(moving||LK.mode==='sphere'){const f=(S.faced?.6:1)*(!LK.auto&&keys.has('shift')?TUNE.sprint:1),vx=!moving?0:LK.auto?Math.sin(AU.dir)*TUNE.speed*f:(-Math.sin(P.yaw)*mz+Math.cos(P.yaw)*mx)*TUNE.speed*f,vz=!moving?0:LK.auto?Math.cos(AU.dir)*TUNE.speed*f:(-Math.cos(P.yaw)*mz-Math.sin(P.yaw)*mx)*TUNE.speed*f,k=Math.min(1,dt*(moving?2.2:3));S.vx+=(vx-S.vx)*k;S.vz+=(vz-S.vz)*k;if(!LK.over&&(S.hop||0)<3)runOver()}
  dawnStep(dt);sphereStep(dt,t,moving);horseStep(dt,t);finaleStep(dt,t);groundStep(dt);ctlLights();stuckStep(dt,t);flungStep(dt);flyStep(dt,t);fenceIn();bendStep(dt,t);chatter();
  /* camera */
  const port=camera.aspect<.9,fov=62,ti=LK.mode==='title',li=S.lift||0,D=(ti?(port?25:17):port?31:20)+li*(port?.7:.5),ty=S.y+li+(S.hop||0)*.45+(ti?(port?-7:-1.5):port?3:3.4),cp=Math.cos(P.pitch),dx=-Math.sin(P.yaw)*cp,dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*cp;
  camAt.set(S.x-dx*D,ty-dy*D,S.z-dz*D);camAt.y=Math.max(camAt.y,camFloor(camAt.x,camAt.z)+1.4);camTo.set(S.x,ty,S.z);
  if(!camInit){camera.position.copy(camAt);camInit=true}else camera.position.lerp(camAt,Math.min(1,dt*12));camera.lookAt(camTo);
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();sky.position.copy(camera.position);camPos.copy(camera.position);
  P.x=camera.position.x;P.z=camera.position.z;P.y=camera.position.y;
  for(const f of A.anims)guard(()=>f(t,camPos,dt),'animation');
  if(LK.mode==='sphere'){if(!LK.fin&&!LK.dawn){const all=!freeSheep().length;LK.hour=Math.min(20.1,LK.hour+dt*3.7/TUNE.day*(all?14:1));if(LK.hour>=20.1)startFinale()}if(!LK.dawn)dayHour=LK.hour}lightAcc+=dt;if(lightAcc>.12){lightAcc=0;applyLight(dayLight(dayHour))}
  if(fixed&&!DBG.draw){coach(dt);return}
  guard(()=>ambStep(dt),'ambience');guard(()=>musicStep(dt),'music');guard(()=>timed('shadows',shadowPass),'shadows');guard(()=>{_gp.position.set(S.x,A.height(S.x,S.z),S.z);meadowUpdate(A,_gp)},'meadow');
  timed('mirror',()=>{if(SET.mirror&&tick%(quality>1?4:SET.mirror)===0)sphereCube(1)});
  tileStep();coach(dt);noteStep();hud();sayPlace();
  timed('scene',()=>{renderer.setRenderTarget(rt);renderer.render(scene,camera)});
  const v=_v3.set(S.g.position.x,S.g.position.y,S.g.position.z),dd=v.distanceTo(camera.position);v.project(camera);const lu=passL.uniforms;let src=rt.texture;
  if((S.bend||0)>.004&&v.z<1&&dd>TUNE.R*1.5){lu.uC.value.set(v.x*.5+.5,v.y*.5+.5);lu.uR.value=TUNE.R/Math.sqrt(dd*dd-25)/Math.tan(camera.fov*Math.PI/360)*.5;lu.uA.value=camera.aspect;{const a=S.bend||0;lu.uW.value=lerp(.4,2.2,a);lu.uK.value=.6*a;lu.uS.value=.5*a;lu.uT.value=t;S.legs=lerp(S.legs||0,LK.stuck.length?1:0,Math.min(1,dt*3));lu.uI.value=(.08+.2*LK.big)*S.legs}timed('distortion',()=>runPass(passL,rt.texture,rtW));src=rtW.texture}else if(GT.L[GT.want]==='distortion'){GT.ms.distortion=0;GT.want=(GT.want+1)%GT.L.length}
  if(tick%30===1)brush();
  timed('painting',()=>{const plain=SET.paint?rt2.texture:src,c=passC.uniforms;if(SET.paint){ballOutline();runPass(passA,src,rt2)}runPass(passB,plain,rt3);renderer.getDrawingBufferSize(c.uFine.value);c.uDab.value=Math.max(.8,c.uFine.value.y/820);c.tFine.value=src;c.tPlain.value=plain;ballOnScreen();c.uCargo.value=LK.stuck.length?1:0;runPass(passC,rt3.texture,null)})}
function frameLoop(){if(!(window.DBG&&DBG.pause))try{const a=performance.now();lurkFrame();GT.cpu+=(performance.now()-a-GT.cpu)*.06}catch(e){reportErr(e,'main loop')}requestAnimationFrame(frameLoop)}
updatePaint();
/* brush size follows the size of the picture, so a big laptop screen isn't painted with a tiny brush */
function brush(){const v=BASE;passA.uniforms.uRad.value=1.6*clamp(Math.sqrt(v.x*v.y)/720,1,1.9)}
brush();
setTimeout(()=>{try{enterArea(AREAS[0]);lurkSetup();requestAnimationFrame(frameLoop)}catch(e){reportErr(e,'start');$('lkLoad').textContent='The paddock would not load: '+e.message}},80);
if(/[?&]debug/.test(location.search))window.DBG={GT,passC,get spoke(){return spoke},snd:()=>[AC&&AC._master.gain.value,tracks.summer,AC&&AC.state,AC],CO,GOALS,POPS,showGot,applyRes,BASE,get HQ(){return HQ},set HQ(v){HQ=v},thump,speedStep,get RQ(){return RQ},startDawn,AU,U,TILES,TR,LK,SET,applySet,renderer,scene,shadowPass,sphereCube,passes:{passA,passB,passL},runPass,rt,rt2,rtW,A,get insts(){return[CROPS,WH]},pause:false,draw:false,sim(n,f){for(let i=0;i<n;i++){f&&f(i);lurkFrame(1/30)}},shot(){S.legs=LK.stuck.length?1:0;S.bend=LK.fin?S.bend:lerp(TUNE.bend[0],TUNE.bend[1],bulk());sphereCube(6);DBG.draw=true;brush();tick=3;lurkFrame(1/60);tick=4;lurkFrame(1/60);DBG.draw=false},keys,camera,TUNE,P,get S(){return S},get WH(){return WH},startFinale,get CROPS(){return CROPS},uvAt,get A(){return A},get VW(){return VW},begin,placeSphere,get fps(){return fps},get q(){return quality}};
})();
</script>
