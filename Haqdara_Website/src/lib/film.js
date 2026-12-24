// Scrolling moves a camera through the cover painting (WebGL). React mounts it once and only hands over the photo.
import { VS, FS } from './shader.js'
import { fill, label } from './painter.js'
import { player } from './player.js'
import { clamp, ease, mix, still } from './util.js'
import thread from '../assets/thread.json'
import mapsUrl from '../assets/maps.jpg'
import lidUrl from '../assets/lid.jpg'

// each stop: focus x, focus y, zoom, which side goes dark for the words, and how far the painted title has faded
const WIDE=[[800,690,1,-.5,.75,0],[815,835,1.6,0,0,1],[1290,530,1.5,-.55,.85,1],[1090,1400,1.6,-1,0,1],[430,1400,1.7,1,0,1]];
const TALL=[[803,810,1,0,1,0],[815,760,1.5,0,0,1],[1275,680,1.42,0,1,1],[1120,1200,1.5,0,-1,1],[460,1300,1.9,0,-1,1]];
const IW=1600,IH=1620,LINE=thread.xy,SPARK=new Float32Array(21);
export const STOPS=WIDE.length,END=.83;

export function startFilm({ film, stage, host, art, prog: progress, onReady, onPlace }) {
  let camNow=null,seen=0,gl=null,U={},born=0,prog=0,cw=1,ch=1,photo=null,dead=false,raf=0,turn=.85,spinR=0,beat=0,place='';
  const mouse={x:0,y:0,tx:0,ty:0};
  function camera(p){
    const S=cw/ch>1?WIDE:TALL,f=clamp(p/END)*(S.length-1),i=Math.min(S.length-2,Math.floor(f)),t=ease(clamp((f-i-.24)/.52));
    return S[i].map((v,k)=>mix(v,S[i+1][k],still?Math.round(t):t));
  }
  // the light runs along the thread as src/assets/thread.json traced it, once round the heart
  function sparkAt(){const n=LINE.length/2-1,k=performance.now()/12000%1;
    for(let j=0;j<7;j++){const p=k-j*.0045,f=clamp(p)*n,i=Math.min(n-1,Math.floor(f)),x=mix(LINE[i*2],LINE[i*2+2],f-i)/10,y=mix(LINE[i*2+1],LINE[i*2+3],f-i)/10;
      const behind=(a,b)=>y>880?clamp(Math.min(x-a,b-x)/7+.5):0;                      // the thread runs behind their legs, so the light does too
      SPARK[j*3]=(x+.5)/IW;SPARK[j*3+1]=(y+.5)/IH;SPARK[j*3+2]=p<0?0:clamp(p/.02)*clamp((1-p)/.02)*(1-Math.max(behind(682,747),behind(884,925)))*(j?1-j/7:1)}
    return SPARK}
  // their photo, bent into the painted polaroid. It never leaves the device
  const snapC=document.createElement('canvas');snapC.width=770;snapC.height=805;let dev=0;
  function mount(){const x=snapC.getContext('2d'),K=3.5,q=(a,b)=>[(a-1190)*K,(b-240)*K];x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,770,805);if(!photo)return;
    const flat=document.createElement('canvas');flat.width=620;flat.height=730;fill(flat.getContext('2d'),photo,0,0,620,730);
    x.save();x.beginPath();[[1280,253],[1400,249],[1372.5,462],[1197,454],[1222,272],[1256,282]].forEach((p,i)=>x[i?'lineTo':'moveTo'](...q(...p)));x.closePath();x.clip();   // the tape keeps its corner
    const A=q(1224,250),B=q(1403,246),C1=q(1375,465),D=q(1194,457),N=124,at=(p,r,t)=>[mix(p[0],r[0],t),mix(p[1],r[1],t)];
    for(let i=0;i<N;i++){const t=i/N,a=at(A,B,t),b=at(A,B,(i+1.6)/N),d=at(D,C1,t);x.setTransform((b[0]-a[0])/8,(b[1]-a[1])/8,(d[0]-a[0])/730,(d[1]-a[1])/730,a[0],a[1]);x.drawImage(flat,i*5,0,8,730,0,0,8,730)}
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='multiply';x.fillStyle='#ffe2bd';x.fillRect(0,0,770,805);
    const g=x.createRadialGradient(385,400,220,385,400,560);g.addColorStop(0,'#fff');g.addColorStop(1,'#8a6a55');x.fillStyle=g;x.fillRect(0,0,770,805);x.restore();
    if(gl){gl.activeTexture(gl.TEXTURE4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,snapC)}}
  function build(img){
    const c=document.createElement('canvas');c.setAttribute('role','img');c.setAttribute('aria-label',img.alt);
    const g=c.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!g)return;
    const maps=new Image(),lid=new Image();lid.src=lidUrl;maps.onload=async()=>{try{await lid.decode();await document.fonts.load('80px "Caveat Brush"')}catch{}
      if(dead)return;
      const sh=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o};
      try{
        const P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,VS));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(P);g.useProgram(P);
        g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
        const a=g.getAttribLocation(P,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
        [img,maps,label(),lid,snapC].forEach((im,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());
          for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);
          g.texImage2D(g.TEXTURE_2D,0,i==4?g.RGBA:g.RGB,i==4?g.RGBA:g.RGB,g.UNSIGNED_BYTE,im)});
        for(const n of['pic','map','lab','lid','snap','spin','beat','ttl','dev','cam','ptr','dk','spark','px','t','lit','fade','move'])U[n]=g.getUniformLocation(P,n);
        g.uniform1i(U.pic,0);g.uniform1i(U.map,1);g.uniform1i(U.lab,2);g.uniform1i(U.lid,3);g.uniform1i(U.snap,4);
      }catch(e){console.error(e);return}
      c.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;onReady(false);c.remove()});
      host.append(c);gl=g;born=performance.now();fitFilm();render();onReady(true);
    };maps.src=mapsUrl;
  }
  function fitFilm(){const s=stage;cw=s.clientWidth||1;ch=s.clientHeight||1;if(!gl)return;
    const k=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2.4e6/(cw*ch))),c=gl.canvas;c.width=Math.round(cw*k);c.height=Math.round(ch*k);gl.viewport(0,0,c.width,c.height)}
  function render(){
    const C2=camera(prog),A=cw/ch,I=IW/IH,z=C2[2]*1.035;
    let vw=A>I?1:A/I,vh=A>I?I/A:1;vw/=z;vh/=z;
    const cx=clamp(C2[0]/IW,vw/2,1-vw/2),cy=clamp(C2[1]/IH,vh/2,1-vh/2),T=performance.now()/1000,age=(performance.now()-born)/2600;
    const drift=still?0:1,sp=sparkAt();
    camNow=[cx,cy,vw,vh];const dt=Math.min(.1,T-seen);seen=T;turn+=((player.playing?1.15:.5)-turn)*Math.min(1,dt*2.2);spinR=(spinR+turn*dt)%(Math.PI*2);
    const e=player.level();beat=e==null?beat*.94:beat+(e-beat)*(e>beat?.5:.09);
    gl.uniform1f(U.spin,spinR);gl.uniform1f(U.beat,beat);gl.uniform1f(U.ttl,clamp(C2[5]*4));
    if(photo&&dev<1)dev=still?1:Math.min(1,dev+dt/2.8);gl.uniform1f(U.dev,photo?dev:0);
    gl.uniform4f(U.cam,cx,cy,vw,vh);
    gl.uniform2f(U.ptr,(mouse.x+Math.sin(T*.35)*.22)*drift,(mouse.y+Math.cos(T*.28)*.16)*drift);
    gl.uniform2f(U.dk,C2[3],C2[4]);gl.uniform3fv(U.spark,sp);gl.uniform2f(U.px,gl.canvas.width,gl.canvas.height);
    gl.uniform1f(U.t,still?0:T%600);gl.uniform1f(U.lit,still?1.7:mix(.12,1.7,ease(clamp(age))));
    gl.uniform1f(U.fade,clamp((prog-.93)/.07));gl.uniform1f(U.move,drift);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function frame(){
    const r=film.getBoundingClientRect(),goal=clamp(-r.top/Math.max(1,r.height-ch));
    prog=still||Math.abs(goal-prog)<.0002?goal:prog+(goal-prog)*.11;progress.set(prog);
    player.tune(ease(clamp((goal-.05)/.72)));
    const now=(r.bottom<ch*1.2?'past ':'')+(goal<.05?'start':'');if(now!==place){place=now;onPlace(now)}
    if(r.bottom>0){mouse.x+=(mouse.tx-mouse.x)*.06;mouse.y+=(mouse.ty-mouse.y)*.06;if(gl)render()}
    raf=requestAnimationFrame(frame);
  }
  const onRecord=e=>{if(!gl||!camNow||e.target.closest('a,button,.tape'))return false;const b=stage.getBoundingClientRect(),x=(camNow[0]+((e.clientX-b.left)/b.width-.5)*camNow[2])*IW,y=(camNow[1]+((e.clientY-b.top)/b.height-.5)*camNow[3])*IH;return((x-827)/489)**2+((y-1061)/117)**2<1};
  const resize=()=>{fitFilm();if(gl)render()},move=e=>{mouse.tx=clamp(e.clientX/innerWidth*2-1,-1,1);mouse.ty=clamp(e.clientY/innerHeight*2-1,-1,1)};
  const tap=e=>{if(onRecord(e))player.toggle()},hover=e=>{stage.style.cursor=onRecord(e)?'pointer':''};
  addEventListener('resize',resize);addEventListener('pointermove',move,{passive:true});stage.addEventListener('click',tap);stage.addEventListener('pointermove',hover);
  build(art);fitFilm();frame();
  return {
    setPhoto(p){photo=p;dev=0;mount()},
    stop(){dead=true;cancelAnimationFrame(raf);removeEventListener('resize',resize);removeEventListener('pointermove',move);stage.removeEventListener('click',tap);stage.removeEventListener('pointermove',hover);
      if(gl){const c=gl.canvas;gl.getExtension('WEBGL_lose_context')?.loseContext();gl=null;c.remove()}},
  };
}
