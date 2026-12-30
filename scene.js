// Model 3D MAJT MART. Geometri dan cahaya (siang + malam) sudah dihitung sebelumnya dan disimpan di model/majt.bin.
// Satuan meter. x: kiri ke kanan muka toko, y: ke atas, z: positif = halaman depan.
import * as THREE from 'three';
import {OrbitControls} from './orbit.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const VIEWS={ // posisi, titik pandang, lebar pandang (derajat), potong atap
 depan:[[12.9,2.3,11],[6.6,2.35,.6],84],
 teras:[[.2,1.75,8.2],[7.2,1.45,1.0],72],
 etalase:[[8.9,1.6,2.95],[7.9,1.45,-.4],88],
 dalam:[[10.15,1.68,-.5],[9.5,1.2,-4.2],88],
 atas:[[11.2,13.5,9.5],[7.2,.2,-1.6],62,1],
 menara:[[-.8,2.6,25],[4.2,11.5,0],68]};

async function load(url,on){
 const r=await fetch(url);if(!r.ok)throw Error(r.status);
 const total=+r.headers.get('content-length')||0,rd=r.body.getReader(),parts=[];let n=0;
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;on?.(n,total)}
 let b=new Uint8Array(await new Blob(parts).arrayBuffer());
 if(b[0]==31&&b[1]==139)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const l=new DataView(b.buffer).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+l)));
 return{h,b:b.subarray(4+l)}}
const u8=(b,[o],n,c)=>{const a=new Uint8Array(n*4).fill(255);for(let k=0;k<c;k++)for(let i=0,s=0,q=o+k*n;i<n;i++)a[i*4+k]=s=(s+b[q+i])&255;return a};
const u16=(b,[o],n,c)=>{const a=new Uint16Array(n*(c==3?4:2)),st=c==3?4:2;for(let k=0;k<c;k++)for(let i=0,s=0,q=o+k*n,h=q+n*c;i<n;i++)a[i*st+k]=s=(s+b[q+i]+(b[h+i]<<8))&65535;return a};

const NOISE=`uniform float N;uniform sampler2D awan,pohon;
vec3 sky(vec3 d,float blur){float y=max(d.y,0.);vec2 p=d.xz/(y+.22)*.16;
 float c=texture2D(awan,p,blur).r*.8+texture2D(awan,p*3.3+.4,blur).r*.32;c=smoothstep(.22,.85,c)*smoothstep(-.02,.12,d.y);
 vec3 day=mix(vec3(.62,.76,.93),vec3(.10,.27,.66),pow(y,.55));day=mix(day,vec3(.93,.95,.98)*(1.-.22*c),min(1.,c*1.15+.12));
 vec3 nt=mix(vec3(.24,.20,.27),vec3(.020,.045,.13),pow(min(1.,y*1.6),.5));nt+=vec3(.05,.06,.085)*c;
 return mix(day,nt,N);}
vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b));float s=m>.6?.6+.4*(1.-exp(-(m-.6)/.55)):m;return c*(s/max(m,1e-5));}
vec4 outc(vec3 c,float a){c=tone(c);return vec4(mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c)),a);}
`;
const VS=`attribute vec4 siang,malam;varying vec3 vD,vM,vW,vN;varying vec2 vU;uniform vec2 ul,ur;uniform float mx;
void main(){vD=siang.rgb*siang.rgb*mx;vM=malam.rgb*malam.rgb*mx;vU=ul+uv*ur;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=NOISE+`varying vec3 vD,vM,vW,vN;varying vec2 vU;uniform sampler2D map;uniform float potong,gain;
void main(){if(vW.y>potong)discard;vec3 V=normalize(vW-cameraPosition);
#ifdef KACA
 vec3 n=normalize(vN);float f=.04+.96*pow(1.-abs(dot(n,V)),5.);vec3 r=reflect(V,n);
 gl_FragColor=outc(sky(r,3.)*mix(1.,.55,N),min(1.,f*1.15+.02));return;
#endif
 vec3 L=mix(vD*vec3(1.25,1.18,1.06),vM*1.55,N),c;
#ifdef NYALA
 c=vD*mix(1.25,2.6,N);
#else
 vec4 t=vec4(1.);
 #ifdef TEX
 t=texture2D(map,vU);
 #ifdef LUBANG
 if(t.a<.45)discard;
 #endif
 #ifdef TILE
 // campur dua skala supaya pola tidak terlihat berulang
 vec3 t2=texture2D(map,vU*.23+.37).rgb;t.rgb*=mix(vec3(1.),t2/max(dot(t2,vec3(.333)),.02)*dot(t2,vec3(3.2)),.3);
 #endif
 #endif
 c=t.rgb*L*gain;
 #ifdef LOGAM
 vec3 n=normalize(vN);n=dot(n,V)>0.?-n:n;vec3 r=reflect(V,n);float k=dot(c,vec3(.4));c+=sky(r,5.)*c*mix(1.1,.9,N);
 #endif
#endif
 float d0=length(vW.xz-vec2(6.,0.));float f0=smoothstep(26.,62.,d0)*.75*step(vW.y,3.);
 c=mix(c,mix(vec3(.30,.38,.33),vec3(.030,.034,.05),N),f0);gl_FragColor=outc(c,1.);}`;

export async function makeScene(host,{pixelRatio=Math.min(devicePixelRatio,2),progress}={}){
const {h,b}=await load('./model/majt.bin',progress);
const ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(pixelRatio);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.08,300);
let dirty=1;const tl=new THREE.TextureLoader(),wait=[];
const tex=(f,w=THREE.RepeatWrapping,srgb=1)=>{let t;wait.push(new Promise(ok=>{t=tl.load('./model/'+f,()=>{dirty=1;ok()},undefined,ok)}));t.wrapS=t.wrapT=w;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const G={N:{value:0},potong:{value:1e4},awan:{value:tex('awan.jpg',THREE.RepeatWrapping,0)},pohon:{value:tex('pohon.png')},mx:{value:h.mx}};
G.pohon.value.wrapT=THREE.ClampToEdgeWrapping;
const root=new THREE.Group();sc.add(root);const all=[];
for(const m of h.m){const g=new THREE.BufferGeometry(),n=m.nv;
 g.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(u16(b,m.p,n,3),4),3,0,true));
 if(m.u)g.setAttribute('uv',new THREE.BufferAttribute(u16(b,m.u,n,2),2,true));
 if(m.n){const a=u8(b,m.n,n,3),q=new Int8Array(n*4);for(let i=0;i<a.length;i++)q[i]=a[i]-128;g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(q,4),3,0,true))}
 for(const [k,s] of [['d','siang'],['m','malam']])if(m[k])g.setAttribute(s,new THREE.BufferAttribute(u8(b,m[k],n,3),4,true));
 const ix=new Uint32Array(m.ni);{const o=m.i[0],c=m.ni;for(let i=0,s=0;i<c;i++){const z=b[o+i]|b[o+c+i]<<8|b[o+2*c+i]<<16;s+=(z>>>1)^-(z&1);ix[i]=s}}
 g.setIndex(new THREE.BufferAttribute(ix,1));
 const D={};if(m.t){D.TEX=1;if(m.t.endsWith('.png'))D.LUBANG=1}if(m.k=='tanah')D.TILE=1;if(m.k=='logam')D.LOGAM=1;if(m.k=='kaca')D.KACA=1;if(m.k=='nyala')D.NYALA=1;
 const t=m.t&&tex(m.t);if(t&&['batu','panel','tanah','paving'].includes(m.k))t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;
 const mat=new THREE.ShaderMaterial({defines:D,vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,transparent:m.k=='kaca',depthWrite:m.k!='kaca',
  uniforms:{...G,map:{value:t||null},ul:{value:new THREE.Vector2(...(m.ul||[0,0]))},ur:{value:new THREE.Vector2(...(m.ur||[1,1]))},gain:{value:{fasad:1.35,batu:1.35,panel:1.3,tanah:.95,org:1.15,paving:1.0,kayu:1}[m.k]||1}}});
 const o=new THREE.Mesh(g,mat);o.position.set(...m.pl);o.scale.set(...m.pr);o.frustumCulled=false;o.renderOrder=m.k=='kaca'?2:0;root.add(o);all.push(o)}
// langit dan deret pohon di kejauhan
const dome=new THREE.Mesh(new THREE.SphereGeometry(200,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:G,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
 fragmentShader:NOISE+`varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=sky(v,0.);float a=atan(v.z,v.x)/6.2831853;float e=(v.y+.026)/.056;
 if(e<1.){vec4 t=texture2D(pohon,vec2(a*3.,clamp(e,.01,.99)),-1.);t.r=mix(.32,t.r,smoothstep(.12,.4,e));vec3 g=mix(mix(vec3(.05,.085,.035),vec3(.20,.27,.13),t.r),vec3(.012,.015,.024)*(.6+t.r),N);c=mix(c,mix(g,mix(vec3(.55,.66,.72),vec3(.05,.05,.08),N),.22),t.a);}
 gl_FragColor=outc(c,1.);}`}));dome.renderOrder=-1;dome.frustumCulled=false;sc.add(dome);
// pendar lampu saat malam
const gc=document.createElement('canvas');gc.width=gc.height=64;{const g=gc.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,214,150,.9)');r.addColorStop(.25,'rgba(255,180,95,.32)');r.addColorStop(1,'rgba(255,160,70,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const gm=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),glow=new THREE.Group();
for(const [x,y,z,s] of h.glow){const q=new THREE.Sprite(gm);q.position.set(x,y,z);q.scale.setScalar(s);glow.add(q)}glow.visible=false;sc.add(glow);

ren.domElement.style.touchAction='pan-y';host.append(ren.domElement);
const ctl=new OrbitControls(cam,ren.domElement);ctl.enableDamping=true;ctl.dampingFactor=.09;ctl.enableZoom=false;ctl.enablePan=false;ctl.maxPolarAngle=1.62;ctl.rotateSpeed=.6;ren.domElement.style.touchAction='pan-y';
let hf=70,view='depan',fly=null;
const fit=()=>{const w=host.clientWidth,q=host.clientHeight;if(!w||!q)return;ren.setSize(w,q);cam.aspect=w/q;const v=2*Math.atan(Math.tan(hf*Math.PI/360)/cam.aspect)*180/Math.PI;cam.fov=Math.min(68,Math.max(34,v));cam.updateProjectionMatrix();dirty=1};
const setNight=n=>{G.N.value=+n;glow.visible=!!n;dirty=1};
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const setView=(n,jump)=>{const [p,t,f,c]=VIEWS[n],inn=n=='dalam'||view=='dalam'||n=='atas'||view=='atas';view=n;hf=f;const k=cam.aspect<.95&&n!='dalam'?1.18:1;
 const P=V(...p).sub(V(...t)).multiplyScalar(k).add(V(...t));G.potong.value=c?2.984:1e4;ctl.minDistance=n=='dalam'?1:2;ctl.maxDistance=n=='dalam'?4.9:46;ctl.minPolarAngle=n=='dalam'?1.2:.15;fit();
 if(jump||still||inn){fly=null;cam.position.copy(P);ctl.target.set(...t);ctl.update()}else fly={a:cam.position.clone(),b:P,c:ctl.target.clone(),d:V(...t),s:performance.now()};dirty=1};
const zoom=k=>{fly=null;const d=cam.position.clone().sub(ctl.target);d.setLength(Math.min(ctl.maxDistance,Math.max(ctl.minDistance,d.length()*k)));cam.position.copy(ctl.target).add(d);ctl.update();dirty=1};
ctl.addEventListener('change',()=>dirty=1);ctl.addEventListener('start',()=>fly=null);
const ro=new ResizeObserver(fit);ro.observe(host);let on=true;const io=new IntersectionObserver(e=>on=e[0].isIntersecting);io.observe(host);
const draw=()=>{if(cam.position.y<.35)cam.position.y=.35;ren.render(sc,cam)};
ren.setAnimationLoop(()=>{if(!on)return;
 if(fly){const t=Math.min(1,(performance.now()-fly.s)/1100),e=t*t*(3-2*t);cam.position.lerpVectors(fly.a,fly.b,e);ctl.target.lerpVectors(fly.c,fly.d,e);if(t==1)fly=null;dirty=1}
 ctl.update();if(dirty){dirty=0;draw()}});
await Promise.all(wait);setView('depan',1);
return{setNight,setView,zoom,shot:draw,cam,ctl,ren,info:ren.info}}
