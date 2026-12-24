// The painting comes alive here: depth, hair, spinning record, lamp, dust and the light on the thread
export const VS='attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
export const FS=`precision highp float;varying vec2 q;uniform sampler2D pic,map,lab,lid,snap;uniform vec4 cam;uniform vec2 ptr,dk,px;uniform vec3 spark[7];uniform float t,lit,fade,move,spin,beat,ttl,dev;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float dust(vec2 p,float s,float v){p*=s;p+=vec2(t*v*.35,t*v);vec2 i=floor(p),f=fract(p)-.5;float r=h(i);vec2 o=vec2(r-.5,h(i+7.)-.5)*.7;
 return step(.72,r)*(1.-smoothstep(0.,.07*r+.02,length(f-o)))*(.45+.55*sin(t*(1.+r*2.)+r*40.));}
void main(){
 vec2 p=cam.xy+(q-.5)*cam.zw;
 vec3 m=texture2D(map,p).rgb;
 vec2 ed=smoothstep(vec2(0.),vec2(.07),p)*(1.-smoothstep(vec2(.93),vec2(1.),p));
 vec2 u=p+ptr*(m.r-.45)*.034*ed;
 m=texture2D(map,u).rgb;
 float g=m.g*move;
 vec2 im=u*vec2(1600.,1620.);
 if(u.x>.17&&g>.004){
  // wind through their hair: waves run from the scalp out to the tips, with slow gusts
  float gust=.72+.28*sin(t*.55)+.16*sin(t*1.27+1.);
  if(u.x>.5){float al=dot(im-vec2(895.,628.),vec2(.62,.78)),ac=dot(im-vec2(895.,628.),vec2(.78,-.62));
   float wv=sin(al*.050-t*2.9+ac*.018)+.42*sin(al*.105-t*4.7+ac*.05);
   im+=(vec2(.78,-.62)*wv*8.5+vec2(-.62,-.78)*(3.+3.*sin(t*1.6+ac*.03)))*g*gust;}
  else im+=(vec2(.9,.25)*sin(im.x*.16+im.y*.1-t*3.1)+vec2(.2,-.8)*(.5+.5*sin(t*2.2+im.x*.09)))*3.*g*gust;
  u=im/vec2(1600.,1620.);g=0.;}
 u.x+=(sin(t*1.1+u.y*9.)+.5*sin(t*2.3+u.x*22.))*.0042*g;u.y+=sin(t*1.4+u.x*14.)*.0016*g;
 u=clamp(u,.001,.999);
 vec3 c=texture2D(pic,u).rgb;
 if(ttl>0.){vec2 k=(u*vec2(1600.,1620.)-vec2(440.,340.))/vec2(750.,276.);if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.)c=mix(c,texture2D(lid,k).rgb,smoothstep(0.,.3,ttl*1.3-k.x));}
 if(dev>0.){vec2 k=(u*vec2(1600.,1620.)-vec2(1190.,240.))/vec2(220.,230.); // their photo, developing inside the painted polaroid
  if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){vec4 s=texture2D(snap,k);vec3 e=mix(vec3(.80,.72,.62),s.rgb,smoothstep(.15,1.,dev));c=mix(c,e,s.a*smoothstep(0.,.15,dev));}}
 float l=dot(c,vec3(.3,.59,.11));
 // the record turns. Its circles are seen in perspective, so their centre slides back as they get smaller
 im=u*vec2(1600.,1620.);
 if(m.b>.01){
  float d=.5;vec2 r;for(int i=0;i<5;i++){r=(im-mix(vec2(799.,1015.),vec2(827.,1061.),d*d))/vec2(489.,117.);d=length(r);}
  float a=atan(r.y,r.x)-spin;                       // clockwise, like a real one
  vec3 v=c;
  if(d<.368){                                        // printed label, inked over the painted light
   vec2 k=vec2(cos(a),sin(a))*d/.368*.5+.5;
   float ink=texture2D(lab,k).r;v=mix(c,c*vec3(.20,.20,.30),ink*.92);
  }else{
   float n=floor(d*34.),o=h(vec2(n,3.)),w1=fract(a/6.2832+o);
   float arc=smoothstep(0.,.03,w1)*(1.-smoothstep(.05+.16*h(vec2(n,9.)),.09+.2*h(vec2(n,9.)),w1))*step(.45,h(vec2(n,5.)))*smoothstep(.0,.35,fract(d*34.))*(1.-smoothstep(.45,.9,fract(d*34.)));
   float sheen=.5+.5*sin(a*2.+sin(d*9.)*.5);
   v=c*(.80+.42*pow(sheen,2.))+(vec3(1.,.72,.42)*(.05+l*.42))*arc;
   v+=vec3(1.,.66,.32)*pow(.5+.5*sin(a*3.+d*4.),9.)*.085*(1.-smoothstep(.93,1.,d));
  }
  c=mix(c,v,m.b*move);
 }
 // lamp behind the couple breathes, window flickers softly
 float asp=px.x/px.y;
 c+=c*vec3(1.,.72,.4)*exp(-9.*dot(u-vec2(.51,.45),u-vec2(.51,.45)))*(.10+(.07*sin(t*.9)*(1.-min(beat*2.,1.))+beat*.42)*move);
 c+=c*smoothstep(.55,.95,l)*.10*sin(t*1.7+u.y*5.)*move*step(.7,u.x);
 // a warm light follows the pointer
 vec2 e=(q-.5-ptr*.5)*vec2(asp,1.);c+=c*vec3(1.,.7,.42)*.34*exp(-7.*dot(e,e))*move;
 // spark running along the golden thread, with a short tail that bends with it
 for(int i=0;i<7;i++){vec2 s=(u-spark[i].xy)*vec2(1600.,1620.);float sd=dot(s,s),b=spark[i].z;
  c+=vec3(1.,.86,.55)*(i==0?exp(-sd*.028)*1.2+exp(-sd*.0034)*.26:exp(-sd*.06)*.7)*b*move;}
 vec2 w=(q-.5)*vec2(asp,1.);
 float du=dust(w+cam.xy*.9,9.,-.05)+dust(w+cam.xy*1.7+3.,5.,-.09)*.9;
 c+=vec3(1.,.82,.5)*du*.75*move;
 // room for the words
 float dl=length(dk);float sh=dl>.01?smoothstep(-.12,.5,dot(q-.5,dk/dl))*min(dl,1.12):0.;
 c=mix(c,vec3(.055,.085,.125),sh*.86);
 // lights come on
 float far=length((u-vec2(.5,.5))*vec2(1.,1.));float L=1.-smoothstep(lit-.42,lit,far);
 c=mix(vec3(.03,.045,.07)+c*.05,c,L)+vec3(1.,.6,.25)*.35*L*(1.-L)*step(.01,1.6-lit);
 vec2 vg=q-.5;c*=1.-dot(vg,vg)*.55;
 c+=(h(q*px+fract(t)*move)-.5)*.028;
 c=mix(c,vec3(.078,.118,.165),fade);
 gl_FragColor=vec4(c,1.);}`;
