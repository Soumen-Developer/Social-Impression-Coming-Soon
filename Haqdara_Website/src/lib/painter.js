// Every picture the page draws: story card, Haqnama, quiz card and the record's label
import { dateText } from './util.js'

export function fill(x,p,a,b,w,h){const k=Math.max(w/p.width,h/p.height),sw=w/k,sh=h/k;x.drawImage(p,(p.width-sw)/2,(p.height-sh)*.38,sw,sh,a,b,w,h)}

// a signature: strokes are kept as small whole numbers on a 1000 x 400 grid
export function ink(x,lines,ox,oy,k,w){x.strokeStyle=x.fillStyle='#172230';x.lineWidth=w;x.lineCap=x.lineJoin='round';
  for(const l of lines){if(!l.length)continue;x.beginPath();if(l.length===1){x.arc(ox+l[0][0]*k,oy+l[0][1]*k,w*.7,0,7);x.fill();continue}
    x.moveTo(ox+l[0][0]*k,oy+l[0][1]*k);for(let i=1;i<l.length-1;i++)x.quadraticCurveTo(ox+l[i][0]*k,oy+l[i][1]*k,ox+(l[i][0]+l[i+1][0])/2*k,oy+(l[i][1]+l[i+1][1])/2*k);
    const z=l[l.length-1];x.lineTo(ox+z[0]*k,oy+z[1]*k);x.stroke()}}

// 1080 x 1920, text kept clear of Instagram's top and bottom bars
export async function drawStoryCard(c,{me,them,photo,art,title,settings:C}){
  const x=c.getContext('2d'),W=1080;
  try{await document.fonts.load('80px "Caveat Brush"')}catch{}
  const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#141e2a');g.addColorStop(.55,'#4a2720');g.addColorStop(1,'#7c3d22');x.fillStyle=g;x.fillRect(0,0,W,1920);
  const fit=(t,y,size,col,max=880)=>{x.fillStyle=col;x.textAlign='center';do{x.font=size+'px "Caveat Brush", cursive';size-=4}while(x.measureText(t).width>max&&size>26);x.fillText(t,W/2,y)};
  if(photo){
    if(art&&art.naturalWidth){x.save();x.beginPath();x.roundRect(160,255,760,760,20);x.clip();x.filter='blur(5px)';x.drawImage(art,150,245,780,780);x.filter='none';x.fillStyle='#141e2a80';x.fillRect(160,255,760,760);x.restore()}
    x.save();x.translate(540,630);x.rotate(-.055);x.shadowColor='#0009';x.shadowBlur=50;x.shadowOffsetY=22;x.fillStyle='#f6dcb4';x.fillRect(-300,-345,600,700);x.shadowColor='transparent';
    fill(x,photo,-264,-309,528,528);x.strokeStyle='#172230';x.lineWidth=4;x.strokeRect(-264,-309,528,528);x.fillStyle='#172230';x.textAlign='center';x.font='52px "Caveat Brush", cursive';x.fillText('Har achhi yaad mein tum',0,298);
    x.fillStyle='#c9ada0d9';x.rotate(-.5);x.fillRect(-150,-440,180,62);x.restore()}
  else if(art&&art.complete&&art.naturalWidth){const s=760;x.save();x.beginPath();x.roundRect(160,255,s,s,20);x.clip();const k=Math.min(art.naturalWidth,art.naturalHeight);x.drawImage(art,(art.naturalWidth-k)/2,(art.naturalHeight-k)/2,k,k,160,255,s,s);x.restore()}
  else{const d=(r,f)=>{x.beginPath();x.arc(540,635,r,0,7);x.fillStyle=f;x.fill()};d(370,'#1a1412');x.strokeStyle='#ffffff18';x.lineWidth=2;for(let r=150;r<365;r+=14){x.beginPath();x.arc(540,635,r,0,7);x.stroke()}d(130,'#e8944a');d(12,'#172230')}
  x.fillStyle='#f0c288';x.beginPath();x.roundRect(110,1045,860,370,16);x.fill();x.fillStyle='#d9685a';x.fillRect(110,1383,860,18);
  const t=title;
  if(t.complete&&t.naturalWidth){const k=document.createElement('canvas');k.width=t.naturalWidth;k.height=t.naturalHeight;const q=k.getContext('2d');q.drawImage(t,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#172230';q.fillRect(0,0,k.width,k.height);const h=126,w=h*k.width/k.height;x.drawImage(k,(W-w)/2,1057,w,h)}
  else fit('Haqdara',1155,108,'#172230',780);
  fit([me,them].filter(Boolean).join(' & ')||'A song for you',1257,76,'#172230',780);
  fit(C.release>Date.now()?dateText(C.release):C.release?'Out now':'Coming soon',1339,50,'#8c2f1e',780);
  fit('Love From Yogiraj Pore',1505,60,'#ffd58c');
}

// the Haqnama. seal: 0 none, 1 pressed, above 1 still coming down
export async function drawDeed(c,d,seal,title){
  try{await document.fonts.load('80px "Caveat Brush"')}catch{}
  const t=title;if(!t.complete)await t.decode().catch(()=>{});
  const x=c.getContext('2d'),B='"Caveat Brush", cursive';
  const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#141e2a');g.addColorStop(.6,'#4a2430');g.addColorStop(1,'#7c3d22');x.fillStyle=g;x.fillRect(0,0,1080,1920);
  x.fillStyle='#f3cc92';x.beginPath();x.roundRect(80,250,920,1335,14);x.fill();
  x.strokeStyle='#172230';x.lineWidth=5;x.strokeRect(108,278,864,1279);x.lineWidth=2;x.strokeRect(120,290,840,1255);
  for(const[a,b]of[[120,290],[960,290],[120,1545],[960,1545]]){x.fillStyle='#d9685a';x.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4;x.ellipse(a+Math.cos(q)*17,b+Math.sin(q)*17,15,8,q,0,7)}x.fill();x.fillStyle='#172230';x.beginPath();x.arc(a,b,9,0,7);x.fill()}
  if(t.naturalWidth){const k=document.createElement('canvas');k.width=t.naturalWidth;k.height=t.naturalHeight;const q=k.getContext('2d');q.drawImage(t,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#172230';q.fillRect(0,0,k.width,k.height);x.drawImage(k,540-338/2,318,338,338*k.height/k.width)}
  const mid=(s,y,z,col,max=780)=>{x.fillStyle=col;x.textAlign='center';do{x.font=z+'px '+B;z-=2}while(x.measureText(s).width>max&&z>20);x.fillText(s,540,y)};
  mid('Haqnama',560,124,'#a8321f');
  const text=`I, ${d.from||'your name'}, give ${d.to||'their name'} full haq over ${d.over||'my heart'}.`;
  let z=74,rows;do{x.font=z+'px '+B;rows=[''];for(let w of text.split(/\s+/)){while(x.measureText(w).width>760&&w.length>2)w=w.slice(0,-1);const v=rows[rows.length-1];if(v&&x.measureText(v+' '+w).width>760)rows.push(w);else rows[rows.length-1]=v?v+' '+w:w}z-=4}while(rows.length*(z+4)*1.18>330&&z>30);
  z+=4;const top=810-rows.length*z*1.18/2+z*.72;x.fillStyle='#172230';x.textAlign='center';rows.forEach((v,i)=>x.fillText(v,540,top+i*z*1.18));
  mid('For as long as this song plays',1040,46,'#8c2f1e');
  x.fillStyle='#172230';x.fillRect(150,1272,350,4);x.fillRect(580,1272,350,4);
  ink(x,d.sig||[],150,1132,.35,6);ink(x,d.sig2||[],580,1132,.35,6);
  const nameAt=(s,cx)=>{let q=42;do{x.font=q+'px '+B;q-=2}while(x.measureText(s).width>340&&q>18);x.fillStyle='#172230';x.fillText(s,cx,1322)};nameAt(d.from||'Your name',325);nameAt(d.to||'Their name',755);
  if(seal){x.save();x.translate(540,1432);x.scale(seal,seal);x.rotate(-.12);x.globalAlpha=Math.min(1,2.4-seal);x.fillStyle='#9c2d1e';x.beginPath();for(let i=0;i<=60;i++){const q=i/60*Math.PI*2,m=88+5*Math.sin(q*5)+4*Math.cos(q*3);x.lineTo(Math.cos(q)*m,Math.sin(q)*m)}x.fill();x.fillStyle='#c4432f';x.beginPath();x.arc(0,0,68,0,7);x.fill();x.strokeStyle='#e8836a';x.lineWidth=4;x.beginPath();x.arc(0,0,57,3.4,5);x.stroke();x.fillStyle='#ffd9b0';x.textAlign='center';x.font='84px '+B;x.fillText('H',0,28);x.restore()}
  c.setAttribute('aria-label','Haqnama: '+text+(d.sig2&&d.sig2.length?' Signed by both.':''));
}

export async function drawQuizCard(c,{from,to,n,verdict,title}){const x=c.getContext('2d'),B='"Caveat Brush", cursive';try{await document.fonts.load('80px "Caveat Brush"')}catch{}
  const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#141e2a');g.addColorStop(.55,'#4a2720');g.addColorStop(1,'#7c3d22');x.fillStyle=g;x.fillRect(0,0,1080,1920);
  const mid=(s,y,z,col,max=860)=>{x.fillStyle=col;x.textAlign='center';do{x.font=z+'px '+B;z-=3}while(x.measureText(s).width>max&&z>24);x.fillText(s,540,y)};
  const glow=x.createRadialGradient(540,860,80,540,860,620);glow.addColorStop(0,'#ffb55a66');glow.addColorStop(1,'#ffb55a00');x.fillStyle=glow;x.fillRect(0,200,1080,1320);
  mid('Kitna haq hai?',350,96,'#ffd58c');
  x.save();x.translate(540,845);x.fillStyle='#120d0c';x.beginPath();x.arc(0,0,390,0,7);x.fill();x.lineWidth=2;for(let r=190;r<350;r+=9){x.strokeStyle=r%27<9?'#ffffff1f':'#ffffff10';x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
  for(const a of[-.9,2.24]){const s=x.createConicGradient(a-.35,0,0);s.addColorStop(0,'#ffcf8a00');s.addColorStop(.055,'#ffcf8a4a');s.addColorStop(.11,'#ffcf8a00');x.fillStyle=s;x.beginPath();x.arc(0,0,350,0,7);x.fill()}
  x.lineWidth=26;x.lineCap='round';x.strokeStyle='#ffeccd22';x.beginPath();x.arc(0,0,368,0,7);x.stroke();if(n){x.strokeStyle='#e8944a';x.beginPath();x.arc(0,0,368,-Math.PI/2,-Math.PI/2+Math.PI*2*n/100);x.stroke()}
  x.fillStyle='#e8944a';x.beginPath();x.arc(0,0,178,0,7);x.fill();x.restore();mid(n+'%',895,150,'#172230',310);
  x.fillStyle='#f0c288';x.beginPath();x.roundRect(110,1290,860,250,16);x.fill();x.fillStyle='#d9685a';x.fillRect(110,1508,860,18);
  mid(`${to} ka ${from} par haq`,1386,72,'#172230',800);mid(verdict,1466,46,'#8c2f1e',800);
  const t=title;if(t.naturalWidth){const h=112,w=h*t.naturalWidth/t.naturalHeight;x.drawImage(t,540-w/2,1572,w,h)}else mid('Haqdara',1650,80,'#ffd58c');mid('Love From Yogiraj Pore',1725,40,'#ffeccd');
  c.setAttribute('aria-label',`Card: ${to} ka ${from} par ${n}% haq hai. ${verdict}`)}

// printed on the record
export function label(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,512,512);x.fillStyle=x.strokeStyle='#fff';x.translate(256,256);
  x.lineWidth=4;for(const r of[238,96]){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
  x.textAlign='center';x.textBaseline='middle';const ring=(s,at,r,z,step)=>{x.font=z+'px "Caveat Brush",cursive';[...s].forEach((ch,i)=>{x.save();x.rotate(at+(i-(s.length-1)/2)*step);x.translate(0,-r);x.fillText(ch,0,0);x.restore()})};
  ring('Haqdara',0,166,104,.36);ring('Yogiraj Pore',Math.PI,166,64,.2);
  for(const s of[-1,1]){x.save();x.rotate(s*1.62);x.translate(0,-166);x.scale(1.5,1.5);x.beginPath();x.moveTo(0,12);x.bezierCurveTo(-22,-6,-11,-20,0,-8);x.bezierCurveTo(11,-20,22,-6,0,12);x.fill();x.restore()}
  return c}
