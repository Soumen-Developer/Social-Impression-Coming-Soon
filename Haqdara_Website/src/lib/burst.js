// petals fly from the wax seal and the score record
import { still } from './util.js'

export function burst(c,at=.746){if(still)return;const b=c.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height*at,col=['#f0a040','#d9685a','#ffd58c','#c4432f'];
  for(let i=0;i<34;i++){const p=document.createElement('i'),a=Math.random()*Math.PI*2,d=70+Math.random()*190,s=.6+Math.random()*.9;p.className='bit';p.style.background=col[i%4];document.body.append(p);
    p.animate([{transform:`translate(${x}px,${y}px) scale(${s*.5}) rotate(0deg)`,opacity:1},{transform:`translate(${x+Math.cos(a)*d}px,${y+Math.sin(a)*d*.8-50}px) scale(${s}) rotate(${a*120}deg)`,opacity:1,offset:.35},{transform:`translate(${x+Math.cos(a)*d*1.25+30}px,${y+Math.sin(a)*d+230}px) scale(${s}) rotate(${a*300}deg)`,opacity:0}],
      {duration:1700+Math.random()*900,easing:'cubic-bezier(.23,1,.32,1)'}).onfinish=()=>p.remove()}}
