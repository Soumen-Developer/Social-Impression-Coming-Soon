// The record player: the M1 instrumental and its 80s version run in step, and scrolling blends them
import { useSyncExternalStore } from 'react'
import original from '../assets/haqdara-m1.mp3'
import eighties from '../assets/haqdara-80s.mp3'

const SLOW=.85; // 1 is the song's own speed; lower is slower and deeper
const LOOP=23.978390022675736,PAD=0.4;
let ac=null,out=null,crk=null,ears=null,tape=null,src=null,desk=null,era=0,eraSet=-1,at=0,since=0,playing=false,failed=false;
const wave=new Uint8Array(256),fans=new Set(),tell=()=>fans.forEach(f=>f());
async function open(){
  ac=new AudioContext();const n=ac.sampleRate*7,buf=ac.createBuffer(2,n,ac.sampleRate);
  for(let k=0;k<2;k++){const d=buf.getChannelData(k);let lo=0;for(let i=0;i<n;i++){lo+=(Math.random()*2-1-lo)*.05;d[i]=lo*.05}
    for(let j=0;j<130;j++){let p=Math.floor(Math.random()*(n-500)),v=Math.random()**3*.5+.03,len=20+Math.random()*120;for(let i=0;i<len;i++)d[p+i]+=(Math.random()*2-1)*v*(1-i/len)}}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=buf;s.loop=true;f.type='lowpass';f.frequency.value=5200;crk=ac.createGain();crk.gain.value=0;s.connect(f).connect(crk).connect(ac.destination);s.start();
  out=ac.createGain();out.gain.value=0;ears=ac.createAnalyser();ears.fftSize=512;out.connect(ears).connect(ac.destination);
  // two versions run side by side: the original, and an 80s synth one that scrolling brings in
  const strip=(type,hz)=>{const g=ac.createGain(),f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=.6;f.connect(g).connect(out);return{f,g}};desk=[strip('highpass',20),strip('lowpass',180)];desk[1].g.gain.value=0;eraSet=-1;
  tape=await Promise.all([original,eighties].map(async n=>{const r=await fetch(n);if(!r.ok)throw Error('song '+r.status);return ac.decodeAudioData(await r.arrayBuffer())}));
}
function needle(){const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.12);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.25)}
// how far the page is scrolled decides the decade. The bass comes up first, then the filter opens on the drums and synths
function tuneTo(){if(!desk||Math.abs(era-eraSet)<.004)return;eraSet=era;const t=ac.currentTime,e=era*Math.PI/2,go=(p,v)=>p.setTargetAtTime(v,t,.12);
  go(desk[0].g.gain,Math.cos(e));go(desk[0].f.frequency,20+240*era);go(desk[1].g.gain,.82*Math.sin(e));go(desk[1].f.frequency,180*Math.pow(100,era));if(playing)go(crk.gain,.5-.38*era)}
async function toggle(){
  if(playing){playing=false;tell();const t=ac.currentTime,s=src;at=(at+Math.max(0,t-since)*SLOW)%LOOP;
    for(const v of s||[]){v.playbackRate.cancelScheduledValues(t);v.playbackRate.setValueAtTime(SLOW,t);v.playbackRate.exponentialRampToValueAtTime(.3,t+.95);v.stop(t+1)}
    out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(out.gain.value,t);out.gain.linearRampToValueAtTime(0,t+.95);crk.gain.setTargetAtTime(0,t+.4,.3);return}
  playing=true;failed=false;tell();
  try{if(!ac)await open();else await ac.resume();if(!tape)throw Error('no song')}
  catch(e){console.error(e);playing=false;tell();ac=null;failed=true;tell();return}
  if(!playing){ac?.suspend?.().catch(()=>{});return}
  const t=ac.currentTime;needle();crk.gain.cancelScheduledValues(t);crk.gain.setTargetAtTime(.5,t+.05,.12);
  src=tape.map((b,i)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=PAD;s.loopEnd=PAD+LOOP;s.connect(desk[i].f);s.playbackRate.setValueAtTime(.45,t+.35);s.playbackRate.exponentialRampToValueAtTime(SLOW,t+1.6);return s});eraSet=-1;tuneTo();
  out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(0,t);out.gain.setValueAtTime(.001,t+.35);out.gain.linearRampToValueAtTime(.85,t+1.5);
  for(const s of src)s.start(t+.35,PAD+at);since=t+.65;
}
function stop(){
  const wasPlaying=playing;playing=false;failed=false;tell();
  if(!ac)return;
  const t=ac.currentTime;
  if(src&&wasPlaying)at=(at+Math.max(0,t-since)*SLOW)%LOOP;
  if(src){for(const v of src){try{v.playbackRate.cancelScheduledValues(t);v.stop(t)}catch{}}src=null}
  if(out){out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(0,t)}
  if(crk){crk.gain.cancelScheduledValues(t);crk.gain.setValueAtTime(0,t)}
  ac.suspend?.().catch(()=>{});
}

document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():playing&&ac.resume()});

export const player={
  toggle,
  stop,
  get playing(){return playing},
  tune(e){era=e;tuneTo()},
  // how loud it is right now, 0 to 1, for the lamp behind the couple
  level(){if(!playing||!ears)return null;ears.getByteTimeDomainData(wave);let e=0;for(const v of wave)e+=(v-128)**2;return Math.min(1,Math.sqrt(e/256)/42)},
};
const listen=f=>{fans.add(f);return()=>fans.delete(f)},state=()=>failed?'failed':playing?'on':'off';
export const usePlayer=()=>useSyncExternalStore(listen,state);
