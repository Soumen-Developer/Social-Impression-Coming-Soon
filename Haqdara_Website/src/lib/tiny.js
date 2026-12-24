// Quiz links. Names and answers are packed tightly, so a whole quiz fits in a short WhatsApp link.
// Common letters take few bits and rare ones more, with one big number doing the arithmetic (an "ANS" coder).
const ABC='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const TINY=["abcdefghijklmnopqrstuvwxyz ',.?!0123456789-&\u0001\u0002\u0003\u0004"," ,.?!।\u0001\u0003\u0004चुपहोजातूँम्रीआव़गनसेैकइंबयिलझभखशथदधडईएछटऊऋऐऑऔघङञठढणफऱळषृॉौःॅ०१२३४५६७८९",'141a170s07010j2a0j0m1y0j140d0414010v1y17010407010v0101010101010101010101010101010101010104060907','2g040j0v0d040g0y1d0a0s1j17441a0g073d0y2j0j0a04040m0a7701010104010101010101010101010101013v060307','c704010g51070d4a5d010m0a0a1a3s07010j0p11270104010j045a010101010101010101010101010101010121060307','4p0101010101270405040y0j1s0p0m3p1a0g0m0y0y1g1g04070d0j1a1a0y0d14040m0m0m0p0m07040j040a0a040704040707010101010101010101010101010101010101010101010101010101010101'];
const TT=TINY.slice(2).map(s=>{const f=s.match(/../g).map(v=>parseInt(v,36)),c=[0];f.forEach((v,i)=>c.push(c[i]+v));return{f,c,n:c[f.length]}});
const T_END='\x01',T_UP='\x02',T_SW='\x03',T_RAW='\x04',tKind=c=>c===' '||c===T_END?0:'aeiou'.includes(c)?1:2;
function tSpell(s){const o=[],up=/^[A-Z]/.test(s);let d=false,p=T_END;o.push([2,+up]);if(up)s=s[0].toLowerCase()+s.slice(1);
  const put=c=>{o.push(d?[TT[3],TINY[1].indexOf(c)]:[TT[tKind(p)],TINY[0].indexOf(c)]);p=c};
  for(const c of s.normalize('NFC')){const low=c.toLowerCase(),up=low!==c&&low.length===1&&low>='a'&&low<='z';
    if(TINY[+d].includes(c)&&c>T_RAW)put(c);else if(TINY[+!d].includes(c)&&c>T_RAW){put(T_SW);d=!d;p=T_END;put(c)}
    else if(up){if(d){put(T_SW);d=false;p=T_END}put(T_UP);put(low)}else{put(T_RAW);o.push([1114112,c.codePointAt(0)]);p=T_END}}
  put(T_END);return o}
const tRun=ops=>{let x=1n;for(const[t,v]of ops.reverse()){if(typeof t==='number')x=x*BigInt(t)+BigInt(v);else{const f=BigInt(t.f[v]);x=x/f*BigInt(t.n)+BigInt(t.c[v])+x%f}}return x};
function tRead(x){const num=n=>{const v=x%BigInt(n);x/=BigInt(n);return Number(v)},sym=(t,a)=>{const r=Number(x%BigInt(t.n));let i=0;while(t.c[i+1]<=r)i++;x=x/BigInt(t.n)*BigInt(t.f[i])+BigInt(r-t.c[i]);return a[i]};
  const str=()=>{const up=num(2);let d=false,p=T_END,o='',big=false;for(let k=0;k<200;k++){const c=d?sym(TT[3],TINY[1]):sym(TT[tKind(p)],TINY[0]);p=c;if(c===T_END)return up?o.charAt(0).toUpperCase()+o.slice(1):o;
    if(c===T_UP)big=true;else if(c===T_SW){d=!d;p=T_END}else if(c===T_RAW){o+=String.fromCodePoint(num(1114112));p=T_END}else{o+=big?c.toUpperCase():c;big=false}}throw 0};return{num,str,end:()=>x===1n}}
const five=[0,1,2,3,4];
// quiz: {from,to,ans} - result: the same with {got,ok}
export function packQuiz(q){const r=q.ok?.length===5;let n=tRun([[2,+r],...(r?[[32,q.ok.reduce((m,v,i)=>m+(v?1<<i:0),0)]]:[]),...[q.from,q.to,...q.ans,...(r?q.got:[])].flatMap(tSpell)]),s='';while(n){s=ABC[Number(n%62n)]+s;n/=62n}return s}
export function openQuiz(s){try{
  let n=0n;for(const c of s)n=n*62n+BigInt(ABC.indexOf(c));const r=tRead(n),res=r.num(2),marks=res?r.num(32):0,from=r.str().slice(0,16),to=r.str().slice(0,16),ans=five.map(()=>r.str().slice(0,40)),got=res?five.map(()=>r.str().slice(0,40)):[];
  if(!r.end()||[from,to,...ans,...got].some(v=>!v.trim()))return null;return{from,to,ans,got,ok:res?five.map(i=>!!(marks>>i&1)):[],done:!!res}}catch{return null}}
