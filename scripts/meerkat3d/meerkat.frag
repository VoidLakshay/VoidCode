#version 300 es
// Keen the meerkat as a real 3D shape: a signed distance field posed by a small skeleton,
// with ray-marched fur. Rendered offline by render.mjs into transparent images.
precision highp float;
out vec4 outColor;
uniform vec2 uRes, uJit, uTile;
uniform vec3 uJ[26];
uniform mat3 uHead;      // head local -> world
uniform vec3 uFrontA, uFrontB; // belly direction at the pelvis and at the chest
uniform float uBlink;    // 0 open, 1 closed
uniform vec4 uView;      // centre x, centre y, height, seed
uniform float uDetail;   // fur frequency multiplier

const float FUR_MAX = .11;

float hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){
  vec3 ba=b-a; float h=clamp(dot(p-a,ba)/dot(ba,ba),0.,1.);
  return length(p-a-ba*h)-mix(r1,r2,h);
}
vec3 mir(vec3 p){ return vec3(abs(p.x),p.yz); }

const vec3 EYE=vec3(.108,.036,.186);
const float ER=.047;

float headD(vec3 h){
  vec3 m=mir(h);
  float d=ell(h-vec3(0,.02,-.01),vec3(.222,.19,.235));
  d=smin(d,ell(m-vec3(.085,-.065,.03),vec3(.125,.115,.165)),.09);
  d=smin(d,cone(h,vec3(0,-.04,.13),vec3(0,-.088,.375),.112,.047),.1);
  d=smin(d,length(m-vec3(.095,.098,.135))-.062,.06);
  d=smin(d,cone(h,vec3(0,-.12,.12),vec3(0,-.13,.315),.07,.032),.045);
  d=smax(d,-(length(m-EYE-vec3(.012,0,.03))-.046),.03);
  return d;
}
float earD(vec3 h){ vec3 m=mir(h); return ell(m-vec3(.243,.012,-.03),vec3(.036,.082,.064)); }

// distances per region: torso, head, arms, legs, tail
struct Parts{ float torso,head,arms,legs,tail; };
Parts parts(vec3 p){
  Parts o;
  float d=cone(p,uJ[0],uJ[1],.24,.235);
  d=smin(d,cone(p,uJ[1],uJ[2],.235,.165),.16);
  d=smin(d,cone(p,uJ[2],uJ[3],.165,.098),.12);
  d=smin(d,cone(p,uJ[3],uJ[4]-uHead*vec3(0,.03,.05),.098,.11),.07);
  o.torso=d;
  vec3 h=transpose(uHead)*(p-uJ[4]);
  o.head=headD(h);
  float a=1e3,l=1e3;
  for(int s=0;s<2;s++){
    int k=5+4*s;
    a=min(a,smin(smin(cone(p,uJ[k],uJ[k+1],.088,.06),cone(p,uJ[k+1],uJ[k+2],.058,.036),.04),cone(p,uJ[k+2],uJ[k+3],.036,.04),.03));
    k=13+4*s;
    l=min(l,smin(smin(cone(p,uJ[k],uJ[k+1],.145,.09),cone(p,uJ[k+1],uJ[k+2],.085,.05),.08),cone(p,uJ[k+2],uJ[k+3],.052,.05),.05));
  }
  o.arms=a; o.legs=l;
  float t=cone(p,uJ[21],uJ[22],.085,.06);
  t=smin(t,cone(p,uJ[22],uJ[23],.06,.046),.05);
  t=smin(t,cone(p,uJ[23],uJ[24],.046,.036),.05);
  t=smin(t,cone(p,uJ[24],uJ[25],.036,.02),.04);
  o.tail=t;
  return o;
}
float comb(Parts o){
  float d=smin(o.torso,o.head,.09);
  d=smin(d,o.arms,.05); d=smin(d,o.legs,.09); d=smin(d,o.tail,.06);
  return d;
}
float body(vec3 p){ return comb(parts(p)); }
vec3 grad(vec3 p,float e){
  vec2 k=vec2(1,-1);
  return normalize(k.xyy*body(p+k.xyy*e)+k.yyx*body(p+k.yyx*e)+k.yxy*body(p+k.yxy*e)+k.xxx*body(p+k.xxx*e));
}

// hard things. id: 1 eye, 2 lid, 3 nose, 4 claw, 5 ear
vec2 hard(vec3 p){
  vec3 h=transpose(uHead)*(p-uJ[4]);
  vec2 r=vec2(1e3,0.);
  float bh=length(h)-.5;
  if(bh<.1){
    vec3 m=mir(h);
    float e=length(m-EYE)-ER;
    r=vec2(e,1.);
    // eyelids: a slightly larger shell, open slit between two planes
    vec3 q=m-EYE; q.y+=q.x*.22; // almond tilt
    float open=mix(.037,-.004,uBlink), low=mix(-.032,-.004-.002,uBlink);
    float shell=length(m-EYE)-(ER+.0055);
    float slit=min(open-q.y,q.y-low);
    float lid=smax(shell,slit,.008);
    if(lid<r.x) r=vec2(lid,2.);
    float n=ell(h-vec3(0,-.074,.42),vec3(.042,.034,.03));
    n=smin(n,ell(m-vec3(.018,-.084,.426),vec3(.022,.02,.02)),.012);
    n=smax(n,-(length((m-vec3(.021,-.085,.450))*vec3(1.,1.5,1.))-.0095),.006);
    if(n<r.x) r=vec2(n,3.);
  }
  for(int s=0;s<4;s++){
    int k=s<2?7+4*s:15+4*(s-2);
    vec3 w=uJ[k],e=uJ[k+1];
    if(length(p-e)<.25){
      vec3 dir=normalize(e-w), up=abs(dir.y)>.8?uFrontB:vec3(0,1,0);
      vec3 side=normalize(cross(dir,up)); vec3 nn=cross(side,dir);
      for(int i=0;i<4;i++){
        float o=(float(i)-1.5)*.024;
        vec3 a=e+side*o+dir*.036+nn*.004;
        vec3 b=a+dir*(s<2?.062:.045)+nn*(s<2?-.012:-.022)+side*o*.25;
        float c=cone(p,a,b,.0105,.0035);
        if(c<r.x) r=vec2(c,4.);
      }
    }
  }
  return r;
}

struct Fur{ float len; vec3 dir; vec3 h; float wh; float wt; float wl; float wa; };
Fur furAt(vec3 p,Parts o){
  Fur f;
  vec3 h=transpose(uHead)*(p-uJ[4]); f.h=h;
  float k=22.;
  float m=min(min(min(o.torso,o.head),min(o.arms,o.legs)),o.tail);
  float wT=exp(-(o.torso-m)*k),wH=exp(-(o.head-m)*k),wA=exp(-(o.arms-m)*k*1.6),wL=exp(-(o.legs-m)*k),wR=exp(-(o.tail-m)*k);
  float s=wT+wH+wA+wL+wR; wT/=s;wH/=s;wA/=s;wL/=s;wR/=s;
  f.wh=wH;f.wt=wR;f.wl=wL;f.wa=wA;
  // head fur: short on the snout, almost none round the eyes, longer on the cheeks
  vec3 mh=mir(h);
  float eye=length((mh-EYE)*vec3(1.,1.1,.8));
  float lh=mix(.02,.05,smoothstep(.12,-.1,h.z));
  lh=mix(lh,.009,smoothstep(.18,.34,h.z));
  lh*=smoothstep(.045,.1,eye)*.92+.08; lh*=mix(.25,1.,smoothstep(.07,.15,length(mh-vec3(.23,.01,-.03))));
  // paws are short haired
  float paw=1e3; for(int i=0;i<2;i++) paw=min(paw,min(length(p-uJ[8+4*i]),length(p-uJ[16+4*i])));
  float lp=smoothstep(.05,.3,paw);
  f.len=wT*.088+wH*lh+wA*mix(.01,.05,lp)+wL*mix(.012,.075,lp)+wR*.04;
  // which way the hair lies
  vec3 dT=normalize(mix(uJ[0]-uJ[2],uJ[2]-uJ[3],smoothstep(.45,.0,length(p-uJ[3]))));
  vec3 dH=uHead*normalize(vec3(h.x*1.6,h.y*.9+.05,-.55)-vec3(0,0,.0));
  vec3 dA=vec3(0),dL=vec3(0);
  { int a=p.x*0.+length(p-uJ[6])<length(p-uJ[10])?5:9; dA=normalize(length(p-uJ[a+1])<length(p-uJ[a])?uJ[a+2]-uJ[a+1]:uJ[a+1]-uJ[a]);
    int l=length(p-uJ[14])<length(p-uJ[18])?13:17; dL=normalize(uJ[l+2]-uJ[l]); }
  vec3 dR=normalize(uJ[25]-uJ[22]);
  f.dir=normalize(wT*dT+wH*dH+wA*dA+wL*dL+wR*dR+vec3(0,-.12,0));
  return f;
}

// colours in linear space
vec3 furColor(vec3 p,Fur f,vec3 n,float t,float rnd,float clump){
  // position along the spine, for the back bands
  vec3 ax=uJ[2]-uJ[0]; float s=dot(p-uJ[0],ax)/dot(ax,ax);
  vec3 fr=normalize(mix(uFrontA,uFrontB,clamp(s,0.,1.)));
  float front=dot(n,fr);
  vec3 cream=vec3(.64,.53,.385), tan_=vec3(.36,.245,.145), dark=vec3(.115,.066,.034), grey=vec3(.60,.53,.43);
  float bk=smoothstep(.80,-.05,front+(clump-.5)*.4);
  vec3 c=mix(cream,tan_,bk);
  // grizzled hairs: pale and dark tips
  c=mix(c,mix(dark*1.9,cream*1.12,step(.5,rnd)),(.15+.3*bk)*smoothstep(.35,.9,t));
  float band=smoothstep(.15,.75,sin(s*36.+clump*1.6))*smoothstep(1.02,.7,s)*smoothstep(.45,-.15,front);
  c=mix(c,dark*1.5,band*.72);
  // thinner, greyer chest
  c=mix(c,grey,smoothstep(.55,1.1,s)*(1.-bk)*.6);
  // limbs
  vec3 limb=mix(vec3(.47,.345,.215),cream,.15+.3*rnd);
  c=mix(c,limb,clamp(f.wa+f.wl*.7*(1.-bk*.6),0.,1.)*.75);
  // tail: tan with a black tip
  float tp=smoothstep(.34,.12,length(p-uJ[25]));
  c=mix(c,mix(vec3(.40,.275,.165),dark*.45,tp),f.wt);
  // head
  vec3 h=f.h,m=mir(h);
  vec3 hc=mix(vec3(.72,.64,.52),vec3(.37,.275,.175),smoothstep(.02,.17,h.y+(clump-.5)*.06));   // pale face, brown crown
  hc=mix(hc,vec3(.34,.25,.16),smoothstep(.0,-.2,h.z)*.7);
  hc=mix(hc,vec3(.80,.74,.64),smoothstep(-.0,-.09,h.y)*smoothstep(-.05,.1,h.z)*.8);          // white cheeks
  hc=mix(hc,vec3(.33,.225,.14),smoothstep(.05,.0,m.x)*smoothstep(.12,.3,h.z)*smoothstep(-.085,-.03,h.y)*.65); // bridge of the nose
  vec3 q=m-EYE; float ca=.82,sa=.57; vec2 e=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);
  float patch_=length(vec2(e.x/.098,e.y/.074)+vec2(-.04,.14));
  hc=mix(hc,vec3(.030,.020,.015),smoothstep(1.22,.78,patch_+(clump-.5)*.3)*smoothstep(.02,.1,h.z+.02));
  float mouth=smoothstep(.013,.0,abs(h.y+.131-m.x*.22+m.x*m.x*1.4))*smoothstep(.23,.3,h.z+m.x*.35)*smoothstep(.095,.07,m.x);
  hc=mix(hc,vec3(.05,.03,.025),mouth*.85);
  hc=mix(hc,vec3(.10,.07,.055),smoothstep(.075,.03,length(h-vec3(0,-.076,.42)))*.85);
  c=mix(c,hc,smoothstep(.25,.75,f.wh));
  return c*mix(.82,1.16,rnd);
}

// Fur is tied to the nearest joint, so it moves with the body instead of shimmering.
vec3 anchor(vec3 p,Fur f){
  if(f.wa>.5||f.wl>.5){
    int a=f.wa>.5?5:13, best=a; float m=1e3;
    for(int i=0;i<8;i++){ float d=length(p-uJ[a+i]); if(d<m){ m=d; best=a+i; } }
    return uJ[best];
  }
  if(f.wt>.5) return length(p-uJ[22])<length(p-uJ[24])?uJ[22]:uJ[24];
  return length(p-uJ[0])<length(p-uJ[2])?uJ[0]:uJ[2];
}
float shadow(vec3 p,vec3 l){
  float r=1.,t=.12;
  for(int i=0;i<28;i++){ float d=body(p+l*t)-.02; r=min(r,9.*d/t+.35); t+=clamp(d,.03,.2); if(r<.02||t>2.5) break; }
  return clamp(r,0.,1.);
}
float ao(vec3 p,vec3 n){
  float o=0.,w=1.;
  for(int i=1;i<=5;i++){ float h=.09*float(i); o+=(h-(body(p+n*h)))*w; w*=.62; }
  return clamp(1.-1.05*o,0.,1.);
}
const vec3 KEY=vec3(-.52,.62,.60), RIM=vec3(.62,.42,-.66), RIM2=vec3(-.75,.25,-.62);
const vec3 KC=vec3(1.,.90,.76)*1.75, RC=vec3(.80,1.,.92)*1.5;

vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }

vec4 render(vec2 fc){
  float px=uView.z/uRes.y;
  vec2 uv=(fc-.5*uRes)*px;
  // long lens, slightly above eye line
  vec3 tgt=vec3(uView.x,uView.y,0.); vec3 ro=tgt+vec3(0,.55,9.);
  vec3 fw=normalize(tgt-ro), rt=normalize(cross(fw,vec3(0,1,0))), up=cross(rt,fw);
  vec3 rd=normalize(fw*9.017+rt*uv.x+up*uv.y);
  vec3 K=normalize(KEY),R=normalize(RIM),R2=normalize(RIM2);
  vec3 col=vec3(0); float A=0.; float t=7.2; float depth=1e3;
  float jit=hash(vec3(fc,uView.w));
  for(int i=0;i<150&&t<11.&&A<.985;i++){
    vec3 p=ro+rd*t;
    Parts o=parts(p); float d=comb(o); vec2 hd=hard(p);
    // ears are furry but dark and thin: treat as hard with soft shading
    vec3 hl=transpose(uHead)*(p-uJ[4]); float ear=earD(hl);
    if(ear<hd.x) hd=vec2(ear,5.);
    if(hd.x<.0012){
      vec3 n; { vec2 k=vec2(1,-1); float e=.0015;
        #define HH(q) min(hard(q).x,earD(transpose(uHead)*((q)-uJ[4])))
        n=normalize(k.xyy*HH(p+k.xyy*e)+k.yyx*HH(p+k.yyx*e)+k.yxy*HH(p+k.yxy*e)+k.xxx*HH(p+k.xxx*e)); }
      vec3 c; float sh=shadow(p+n*.02,K); vec3 rf=reflect(rd,n);
      float fres=pow(1.-max(dot(n,-rd),0.),4.);
      if(hd.y==1.){
        // dark brown eye with a softbox reflection
        vec3 hn=transpose(uHead)*n; hn.x*=sign(hl.x);
        float a=length(hn.xy-vec2(.22,.0));
        vec3 iris=mix(vec3(.050,.022,.010),vec3(.014,.006,.003),smoothstep(.45,.85,a));
        c=mix(vec3(.002),iris,smoothstep(.46,.56,a))*(.35+1.3*max(dot(n,K),0.));
        c+=vec3(1.05,1.08,1.1)*smoothstep(.955,.975,dot(rf,normalize(vec3(-.42,.62,.66))))*1.5;
        c+=vec3(.30,.42,.40)*smoothstep(.86,1.,dot(rf,normalize(vec3(.55,-.35,.75))))*.14;
        c+=fres*vec3(.25,.3,.3)*.6;
      } else if(hd.y==2.){
        c=vec3(.016,.011,.009)*(.5+2.*max(dot(n,K),0.)*sh)+pow(max(dot(rf,K),0.),10.)*.035;
        vec3 q=mir(hl)-EYE; q.y+=q.x*.22;
        c*=mix(1.,.15,uBlink*smoothstep(.0045,.001,abs(q.y+.0045)));
      } else if(hd.y==3.){
        float bump=vnoise(hl*210.);
        vec3 b=mix(vec3(.022,.016,.015),vec3(.26,.105,.07),smoothstep(-.088,-.1,hl.y));
        c=b*(.4+2.*max(dot(n,K),0.))+pow(max(dot(normalize(rf+(bump-.5)*.35),K),0.),14.)*.5+fres*.12;
      } else if(hd.y==4.){
        c=vec3(.035,.024,.018)*(.5+2.2*max(dot(n,K),0.)*sh)+pow(max(dot(rf,K),0.),24.)*.45;
      } else {
        float g=vnoise(hl*vec3(150.,60.,150.));
        c=mix(vec3(.012,.008,.006),vec3(.045,.03,.022),g*g)*(.45+2.*max(dot(n,K),0.)*sh)+pow(1.-abs(dot(n,rd)),2.)*vec3(.07,.055,.045);
      }
      if(depth>1e2) depth=t;
      col+=(1.-A)*c; A=1.; break;
    }
    Fur f=furAt(p,o);
    if(d<f.len){
      // inside the coat: walk through it in small steps
      vec3 n=grad(p,.004);
      vec3 b0=p;
      float occ=ao(p,n), sK=shadow(p+n*.03,K);
      vec3 T0=f.dir-n*dot(f.dir,n); T0/=max(length(T0),.05);
      float ds=max(f.len/15.,.0016); t+=ds*jit*.9;
      if(depth>1e2) depth=t;
      for(int j=0;j<46;j++){
        p=ro+rd*t; o=parts(p); d=comb(o);
        if(d>f.len*1.02){ break; }
        if(j%6==5){ n=grad(p,.004); f=furAt(p,o); T0=f.dir-n*dot(f.dir,n); T0/=max(length(T0),.05); }
        if(hard(p).x<.001||earD(transpose(uHead)*(p-uJ[4]))<.001) break;
        float h=clamp(d/max(f.len,1e-4),0.,1.);
        // root of the hair passing through p: down to the skin and back against the lie
        vec3 root=p-n*d-T0*f.len*(1.15*h*h+.75*h);
        vec3 rh=f.wh>.5?transpose(uHead)*(root-uJ[4])+7.:root-anchor(root,f);
        float fq=mix(118.,170.,smoothstep(.4,.8,f.wh))*uDetail;
        float fine=vnoise(rh*fq), clump=vnoise(rh*fq*.24+3.1), big=vnoise(rh*9.);
        float strand=fine*.62+clump*.38+(big-.5)*.10;
        float a=smoothstep(0.,.10,strand-mix(.12,.72,h));
        if(d<=.0005) a=1.;
        if(a>.01){
          float rnd=hash(floor(rh*fq*.8)+.5);
          vec3 base=furColor(p-n*d,f,n,h,rnd,clump);
          vec3 T=normalize(n*mix(.75,.3,h)+T0+(vec3(fine,clump,rnd)-.5)*.35);
          float tl=dot(T,K), kd=sqrt(max(0.,1.-tl*tl)), wrap=clamp((dot(n,K)+.28)/1.28,0.,1.);
          float dep=mix(.20,1.,smoothstep(0.,.85,h));
          base=pow(base,vec3(1.22))*.86; vec3 li=KC*kd*wrap*mix(.22,1.,sK)*dep;
          li+=(vec3(.30,.36,.42)*(.55+.45*n.y)+vec3(.15,.11,.07)*(.5-.5*n.y))*occ*mix(.45,1.,h)*.9;
          vec3 c=base*li;
          vec3 H=normalize(K-rd); float th=dot(T,H);
          c+=pow(sqrt(max(0.,1.-th*th)),46.)*.11*wrap*sK*h*mix(vec3(1),base*2.,.5);
          // back light catching the hair tips
          float ed=pow(1.-max(dot(n,-rd),0.),2.2);
          c+=(base*.7+.10)*RC*(max(dot(n,R),0.)*1.+max(dot(n,R2),0.)*.55)*ed*mix(.2,1.,h)*occ*.9;
          a*=mix(1.,.62,smoothstep(.6,1.,h));
          col+=(1.-A)*a*c; A+=(1.-A)*a;
          if(A>.985) break;
        }
        if(d<=.0005) break;
        t+=ds;
      }
      t+=.004;
      continue;
    }
    t+=max(min((d-f.len)*.75,hd.x*.9),.0015);
  }
  // whiskers: curved hairs drawn as thin lines in front of or behind the head
  vec3 w=vec3(0); 
  for(int s=0;s<2;s++) for(int i=0;i<6;i++){
    float sg=s==0?-1.:1., k=float(i);
    vec3 a=vec3(.045*sg,-.088-.011*mod(k,3.),.33-.018*mod(k*2.,3.));
    vec3 b=vec3((.33+.045*sin(k*2.3+float(s)))*sg,-.02-.055*k+.03*sin(k*4.),.20+.03*cos(k*3.));
    vec3 c=mix(a,b,.5)+vec3(0,.03,.05);
    vec3 pr=uJ[4]+uHead*a;
    for(int j=1;j<=8;j++){
      float u=float(j)/8.; vec3 q=uJ[4]+uHead*mix(mix(a,c,u),mix(c,b,u),u);
      vec2 P=vec2(dot(pr-ro,rt),dot(pr-ro,up))/dot(pr-ro,fw)*9.017, Q=vec2(dot(q-ro,rt),dot(q-ro,up))/dot(q-ro,fw)*9.017;
      vec2 pa=uv-P,ba=Q-P; float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float dd=length(pa-ba*hh);
      float wd=mix(.0021,.0008,u); float al=smoothstep(wd+px*.5,wd-px*.5,dd)*min(1.,wd/px*2.)*mix(.6,.3,u);
      if(dot(mix(pr,q,hh)-ro,rd)<depth+.05){ vec3 wc=vec3(.34,.30,.24); col=mix(col,wc,al); A=A+(1.-A)*al; }
      pr=q;
    }
  }
  vec3 cc=A>0.?col/A:vec3(0);
  cc=pow(aces(cc*1.02),vec3(1./2.2));
  return vec4(cc*A,A);
}
void main(){ outColor=render(gl_FragCoord.xy+uTile+uJit); }
