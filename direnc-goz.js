/* Direnç bulma ve bant okuma çekirdeği. Saf hesap: DOM kullanmaz. */
(function(root){
const REFS={black:[38,38,38],brown:[105,62,35],red:[185,38,38],orange:[228,112,32],yellow:[228,198,48],green:[40,132,66],blue:[38,78,172],violet:[122,62,142],grey:[126,126,126],white:[232,232,226],gold:[178,142,62],silver:[176,176,180]};
const LIN=new Float32Array(256);for(let i=0;i<256;i++){const c=i/255;LIN[i]=c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
const CB=new Float32Array(1025);for(let i=0;i<=1024;i++){const t=i/1024;CB[i]=t>.008856?Math.cbrt(t):7.787*t+16/116}
const cb=t=>CB[Math.max(0,Math.min(1024,t*1024+.5|0))];
function lab(r,g,b){
  const c=v=>LIN[v<0?0:v>255?255:v+.5|0],R=c(r),G=c(g),B=c(b);
  const x=cb((R*.4124+G*.3576+B*.1805)/.95047),y=cb(R*.2126+G*.7152+B*.0722),z=cb((R*.0193+G*.1192+B*.9505)/1.08883);
  return[116*y-16,500*(x-y),200*(y-z)];
}
/* gerçek fotoğraflarda aynı bandın farklı ışıktaki halleri */
const EK={black:[[58,52,50]],brown:[[82,50,36],[130,78,48]],red:[[160,50,45]],orange:[[200,112,70],[204,136,100]],yellow:[[205,185,80]],green:[[10,112,66]],blue:[[34,58,130]],violet:[[78,62,172],[84,76,196],[100,70,150]],grey:[[104,104,106]],gold:[[150,124,74],[122,106,82],[118,110,96]],silver:[[142,142,146]]};
const RX=Object.keys(REFS).map(k=>({k,l:[REFS[k],...(EK[k]||[])].map(q=>lab(...q))}));
/* bandın her renge uzaklığı, yakından uzağa */
function olasi(L){return RX.map(r=>({k:r.k,d:Math.min(...r.l.map((m,i)=>Math.hypot((L[0]-m[0])*((r.k==='brown'||r.k==='black')&&L[0]>m[0]?1:.6),L[1]-m[1],L[2]-m[2])+(i?2:0)))})).sort((a,b)=>a.d-b.d)}
const RL=Object.keys(REFS).map(k=>({k,l:lab(...REFS[k])}));
const dE=(a,b)=>Math.hypot((a[0]-b[0])*.62,a[1]-b[1],a[2]-b[2]);
const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]};
function classify(L){let b='',bd=1e9;for(const r of RL){const d=Math.hypot((L[0]-r.l[0])*.7,L[1]-r.l[1],L[2]-r.l[2]);if(d<bd){bd=d;b=r.k}}return b}

/* kare çekirdekli genişletme/daraltma, O(N) */
function box(src,W,H,r,dil){
  const t=new Uint8Array(W*H),o=new Uint8Array(W*H),n=2*r+1;
  const pass=(a,b,len,cnt,step,next)=>{for(let k=0;k<cnt;k++){const s=k*next;let c=0;
    for(let i=-r;i<len+r;i++){const p=i+r;c+=p<len?a[s+p*step]:0;const q=i-r-1;if(q>=0)c-=a[s+q*step];
      if(i>=0&&i<len){const lo=Math.max(0,i-r),hi=Math.min(len-1,i+r);b[s+i*step]=dil?(c>0?1:0):(c===hi-lo+1?1:0)}}}};
  pass(src,t,W,H,1,W);pass(t,o,H,W,W,1);return o;
}

/* RGBA görüntüde direnç gövdesi adayları. gevsek: dokunulan yer için daha hoşgörülü */
function find(P,W,H,gevsek){
  const N=W*H,L=new Float32Array(N),A=new Float32Array(N),B=new Float32Array(N);
  for(let i=0,j=0;i<N;i++,j+=4){const l=lab(P[j],P[j+1],P[j+2]);L[i]=l[0];A[i]=l[1];B[i]=l[2]}
  /* yerel zemin: blok ortancalarının geniş pencere ortancası */
  const S=16,gw=Math.ceil(W/S),gh=Math.ceil(H/S),bm=[L,A,B].map(X=>{const m=[];for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){const v=[];for(let y=gy*S;y<Math.min(H,gy*S+S);y+=3)for(let x=gx*S;x<Math.min(W,gx*S+S);x+=3)v.push(X[y*W+x]);m.push(med(v))}return m});
  const R=Math.max(4,Math.round(gw*.32)),bg=bm.map(m=>m.map((_,q)=>{const gx=q%gw,gy=q/gw|0,v=[];for(let y=Math.max(0,gy-R);y<=Math.min(gh-1,gy+R);y++)for(let x=Math.max(0,gx-R);x<=Math.min(gw-1,gx+R);x++)v.push(m[y*gw+x]);return med(v)}));
  const D=[new Float32Array(N),new Float32Array(N)];
  for(let y=0;y<H;y++){const fy=Math.max(0,Math.min(gh-1,(y+.5)/S-.5)),y0=fy|0,y1=Math.min(gh-1,y0+1),ty=fy-y0;
    for(let x=0;x<W;x++){const fx=Math.max(0,Math.min(gw-1,(x+.5)/S-.5)),x0=fx|0,x1=Math.min(gw-1,x0+1),tx=fx-x0,i=y*W+x;
      const g=m=>(m[y0*gw+x0]*(1-tx)+m[y0*gw+x1]*tx)*(1-ty)+(m[y1*gw+x0]*(1-tx)+m[y1*gw+x1]*tx)*ty;
      const dl=L[i]-g(bg[0]),c=Math.hypot(A[i]-g(bg[1]),B[i]-g(bg[2]));D[0][i]=Math.hypot(c,dl*.12);D[1][i]=Math.hypot(c,dl)}}
  const out=[];
  D.forEach((d,mi)=>{
    const sm=[];for(let i=0;i<N;i+=37)sm.push(d[i]);const m0=med(sm);
    (mi?[Math.max(15,m0*3+7)]:[Math.max(9,m0*3+4),Math.max(17,m0*4+9)]).forEach(T=>{
      let M=new Uint8Array(N);for(let i=0;i<N;i++)M[i]=d[i]>T?1:0;
      const rc=Math.max(3,Math.round(W/75));
      M=box(M,W,H,1,false);M=box(M,W,H,1,true);          // kumlanma, ince çizgi
      M=box(M,W,H,rc,true);M=box(M,W,H,rc,false);        // bantların böldüğü gövdeyi birleştir
      M=box(M,W,H,2,false);M=box(M,W,H,2,true);          // bacak teli
      const lb=new Uint8Array(N),st=new Int32Array(N);
      for(let s0=0;s0<N;s0++){if(!M[s0]||lb[s0])continue;let sp=0,mx=0,my=0,edge=0;const pts=[];st[sp++]=s0;lb[s0]=1;
        while(sp){const p=st[--sp],x=p%W,y=p/W|0;pts.push(p);mx+=x;my+=y;if(x<2||y<2||x>W-3||y>H-3)edge++;
          if(x>0&&M[p-1]&&!lb[p-1]){lb[p-1]=1;st[sp++]=p-1}if(x<W-1&&M[p+1]&&!lb[p+1]){lb[p+1]=1;st[sp++]=p+1}
          if(y>0&&M[p-W]&&!lb[p-W]){lb[p-W]=1;st[sp++]=p-W}if(y<H-1&&M[p+W]&&!lb[p+W]){lb[p+W]=1;st[sp++]=p+W}}
        const n=pts.length;if(n<60||n>N*.3||edge>3)continue;
        mx/=n;my/=n;let a=0,b=0,c=0;for(const p of pts){const dx=p%W-mx,dy=(p/W|0)-my;a+=dx*dx;b+=dx*dy;c+=dy*dy}
        const th=.5*Math.atan2(2*b,a-c),ux=Math.cos(th),uy=Math.sin(th);
        const ts=pts.map(p=>(p%W-mx)*ux+((p/W|0)-my)*uy),ss=pts.map(p=>-(p%W-mx)*uy+((p/W|0)-my)*ux);
        let lo=1e9,hi=-1e9;for(const t of ts){if(t<lo)lo=t;if(t>hi)hi=t}
        const nb=Math.ceil(hi-lo)+1,cn=new Float32Array(nb);for(const t of ts)cn[(t-lo)|0]++;
        const cs=Array.from(cn,(v,i)=>(cn[Math.max(0,i-1)]+v+cn[Math.min(nb-1,i+1)])/3),mc=Math.max(...cs);
        let bs=0,be=0,q=-1;for(let i=0;i<=nb;i++){if(i<nb&&cs[i]>=mc*.55){if(q<0)q=i}else if(q>=0){if(i-q>be-bs){bs=q;be=i}q=-1}}
        const len=be-bs,t0=lo+bs,t1=lo+be,sv=[];let inb=0;for(let i=0;i<n;i++)if(ts[i]>=t0&&ts[i]<=t1){sv.push(ss[i]);inb++}
        const wid=inb/Math.max(1,len),ar=len/wid;
        if(wid<5||ar<(gevsek?1.3:1.7)||ar>7||inb<n*.45)continue;
        sv.sort((p,q)=>p-q);const s5=sv[sv.length*.04|0],s95=sv[sv.length*.96|0];if(inb/((s95-s5+1)*len)<.62)continue;
        const so=(s5+s95)/2,tm=(t0+t1)/2,gx=Math.min(gw-1,mx/S|0),gy=Math.min(gh-1,my/S|0);
        out.push({cx:mx+ux*tm-uy*so,cy:my+uy*tm+ux*so,ux,uy,len,wid,bg:bg.map(m=>m[gy*gw+gx])});
      }});
  });
  return out;
}

/* zemin nötrse aydınlatmayı ona göre dengele */
function gains(rgb){const l=lab(...rgb),c=Math.hypot(l[1],l[2]);if(l[0]<18||c>9)return[1,1,1];const m=(rgb[0]+rgb[1]+rgb[2])/3;return rgb.map(v=>Math.max(.7,Math.min(1.4,m/Math.max(1,v))))}

/* yatay düzeltilmiş gövde şeridinden bantlar */
function strip(P,W,H,G,hz){
  const rows=(f0,f1)=>{const o=[];for(let x=0;x<W;x++){const v=[];for(let y=Math.floor(H*f0);y<Math.ceil(H*f1);y++){const j=(y*W+x)*4;v.push([P[j]*G[0],P[j+1]*G[1],P[j+2]*G[2]])}
    v.sort((p,q)=>p[0]+p[1]*2+p[2]-q[0]-q[1]*2-q[2]);const a=v.length*.2|0,b=Math.max(a+1,v.length*.68|0),s=[0,0,0];for(let i=a;i<b;i++)for(let c=0;c<3;c++)s[c]+=v[i][c];o.push(s.map(z=>z/(b-a)))}return o};
  /* gölgeyi ele: renkli gövdede doygunluğu düşük satırlar gövde değildir */
  let r0=0,r1=H;{const rc=[];for(let y=0;y<H;y++){const v=[];for(let x=W*.06|0;x<W*.94;x+=6){const j=(y*W+x)*4,l=lab(P[j]*G[0],P[j+1]*G[1],P[j+2]*G[2]);v.push(Math.hypot(l[1],l[2]))}v.sort((p,q)=>p-q);rc.push(v[v.length*.6|0])}
    const sm=rc.map((_,y)=>(rc[Math.max(0,y-1)]+rc[y]+rc[Math.min(H-1,y+1)])/3),mx=Math.max(...sm);
    if(mx>14){let bs=0,be=0,q=-1,gap=0;for(let y=0;y<=H;y++){const on=y<H&&sm[y]>mx*.5;if(on){if(q<0)q=y;gap=0}else if(q>=0&&(++gap>H*.12||y===H)){const e=y-gap+1;if(e-q>be-bs){bs=q;be=e}q=-1;gap=0}}if(be-bs>H*.3){r0=bs;r1=be}}}
  const fr=f=>(r0+(r1-r0)*f)/H;
  /* parlamayı dışarıda bırak, daha iyi aydınlanan yarıyı oku */
  const lum=q=>{const v=q.map(c=>c[0]+c[1]*2+c[2]).sort((m,n)=>m-n);return v[v.length>>1]};
  const ust=rows(fr(.08),fr(.5)),alt=rows(fr(.5),fr(.92)),all=lum(ust)>=lum(alt)?ust:alt;
  /* pozlama: gövde rengi bilinen aralığa gelene kadar parlaklığı ölçekle */
  {const l0=all.map(c=>lab(...c));let bi=W>>1,bc=-1;for(let i=W*.05|0;i<W*.95;i+=4){let c=0;for(let j=W*.05|0;j<W*.95;j+=3)if(dE(l0[i],l0[j])<10)c++;if(c>bc){bc=c;bi=i}}
    const v=all.filter((_,i)=>dE(l0[i],l0[bi])<10),m=[0,1,2].map(c=>med(v.map(q=>q[c]))),l=lab(...m),ch=Math.hypot(l[1],l[2]),hedef=hz||(l[2]<-6?(l[1]<l[2]*.45?70:ch/Math.max(8,l[0])>.6?41:68):78);
    let lo=.4,hi=5;for(let i=0;i<14;i++){const f=(lo+hi)/2;lab(...m.map(q=>q*f))[0]<hedef?lo=f:hi=f}
    [ust,alt].forEach(q=>q.forEach(c=>{c[0]*=lo;c[1]*=lo;c[2]*=lo}))}
  const labs=all.map(c=>lab(...c)),top=ust.map(c=>lab(...c)),bot=alt.map(c=>lab(...c));
  const dist=(a,b)=>Math.hypot((a[0]-b[0])*.62,a[1]-b[1],a[2]-b[2]);
  const e0=Math.round(W*.05),e1=W-e0;let body=labs[W>>1],bc=-1;
  for(let i=e0;i<e1;i+=4){let c=0;for(let j=e0;j<e1;j+=2)if(dist(labs[i],labs[j])<11)c++;if(c>bc){bc=c;body=labs[i]}}
  const near=labs.slice(e0,e1).filter(l=>dist(l,body)<11);body=[0,1,2].map(c=>near.reduce((s,l)=>s+l[c],0)/near.length);
  const cont=near.length/(e1-e0);
  const zz=[];for(let i=e0;i<e1;i++)if(dist(labs[i],body)<11)zz.push(bot[i]);const bodyA=[0,1,2].map(c=>med(top.filter((_,i)=>i>=e0&&i<e1&&dist(labs[i],body)<11).map(l=>l[c]))),bodyB=[0,1,2].map(c=>med(zz.map(l=>l[c])));
  const d=labs.map(l=>dist(l,body)),T=12.5,runs=[];let s=-1;
  for(let i=0;i<=W;i++){if(i<W&&d[i]>T){if(s<0)s=i}else if(s>=0){runs.push([s,i-1]);s=-1}}
  let bands=[];
  for(const[a,b]of runs){const w=b-a+1;if(w<W*.018||w>W*.2)continue;if((a<e0*.6||b>W-e0*.6))continue;
    const a1=a+Math.floor(w*.25),b1=Math.max(a1+1,b-Math.floor(w*.25)+1),m=X=>[0,1,2].map(c=>med(X.slice(a1,b1).map(l=>l[c])));
    if(dist(m(top),bodyA)<T*.4||dist(m(bot),bodyB)<T*.4)continue;
    /* aynı koşuda bitişik iki renk var mı */
    bands.push({a,b,l:m(labs),k:classify(m(labs))})}
  /* omuz gölgesi gibi ince izler bant değildir */
  if(bands.length>4||bands.length===4){const w=bands.map(b=>b.b-b.a+1).sort((p,q)=>p-q),o=w[Math.ceil(w.length/2)];const k=bands.filter(b=>b.b-b.a+1>=o*.5);if(k.length>=3)bands=k}
  return{bands,body,cont};
}
/* Bantları birlikte çöz: renk benzerliği + üretilen değer serisi + tolerans + bant aralığı */
const E24=new Set([10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91]);
const E96=new Set(Array.from({length:96},(_,i)=>Math.round(100*10**(i/96))));E24.forEach(v=>E96.add(v*10));
const T4={gold:0,silver:-1.2,brown:-2,red:-2.5},T5={brown:0,red:-1,gold:-2.5,green:-3,blue:-3,violet:-3};
function coz(bands,ev){
  const n=bands.length;if(n<4||n>5)return null;
  const O=bands.map(b=>olasi(b.l).slice(0,n===4?6:5).map(o=>({k:o.k,p:-(Math.min(o.d,60)**2)/(2*15*15)})));
  const mid=b=>(b.a+b.b)/2,g0=mid(bands[1])-mid(bands[0]),g1=mid(bands[n-1])-mid(bands[n-2]),oran=Math.log(Math.max(.2,Math.min(5,g1/Math.max(1,g0))));
  const kenar=Math.log(Math.max(.25,Math.min(4,(360-bands[n-1].b)/Math.max(8,bands[0].a))));
  const best=new Map();
  for(const rev of[false,true]){
    const Q=rev?[...O].reverse():O,yon=Math.max(-3,Math.min(3,(rev?-oran:oran)*(n===5?4.5:1)))+(rev?-kenar:kenar)*(n===5?1:2.2),nd=n-2;
    const gez=(i,p,ks)=>{
      if(i===n){const e=ev(ks);if(!e)return;const d=+e.ds;if(d<10**(nd-1))return;
        let q=p+yon+((n===4?E24:E96).has(d)?0:-7)+((n===4?T4:T5)[ks[n-1]]??-6);
        if(e.v<.47||e.v>22e6)q-=5;else if(e.v<1||e.v>1e7)q-=1.5;
        if(ks[n-2]==='gold')q-=2.5;else if(ks[n-2]==='silver')q-=4;   // 10 Ω altı seyrek
        const id=e.v.toPrecision(4),z=best.get(id);if(!z||q>z.q)best.set(id,{q,ks,rev,e});return}
      for(const o of Q[i])gez(i+1,p+o.p,[...ks,o.k])};
    gez(0,0,[]);
  }
  const L=[...best.values()].sort((a,b)=>b.q-a.q);if(!L.length)return null;
  return{...L[0],pay:L[1]?L[0].q-L[1].q:9,alt:L[1]?L[1].e.v:null};
}
function orient(bands,ev){
  const c=coz(bands,ev);if(c)return{ks:c.ks,rev:c.rev,e:c.q>-13?c.e:null,pay:c.pay,alt:c.pay<2.2?c.alt:null,q:c.q};
  return{ks:bands.map(b=>b.k),rev:false,e:null,pay:0,alt:null,q:-30};
}
function rgbOf(L){const fy=(L[0]+16)/116,v=t=>t>.2069?t**3:(t-16/116)/7.787,X=.95047*v(fy+L[1]/500),Y=v(fy),Z=1.08883*v(fy-L[2]/200);
  return[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(u=>255*(u<=.0031308?12.92*Math.max(0,u):1.055*u**(1/2.4)-.055))}
/* kaynağın bir bölgesini tara. im: çizilebilir kaynak, r: [x,y,w,h] kaynak pikseli. Sonuç kaynak pikselindedir. */
let c1=null,c2=null;
/* iki aday aynı direnç mi (yan yana duranlar değil) */
function ayni(p,f){const q=p.len>=f.len?p:f,dx=f.x-p.x,dy=f.y-p.y;return Math.abs(dx*q.ux+dy*q.uy)<q.len*.6&&Math.abs(dy*q.ux-dx*q.uy)<Math.max(p.wid,f.wid)*.8}
const ctx=(c,w,h)=>{c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g};
function scan(im,r,ev,o={}){
  c1=c1||document.createElement('canvas');c2=c2||document.createElement('canvas');
  const W=r[2]<=r[3]?(o.w||345):Math.round((o.w||345)*r[2]/r[3]),H=Math.round(W*r[3]/r[2]),k=r[2]/W,g=ctx(c1,W,H);
  g.drawImage(im,r[0],r[1],r[2],r[3],0,0,W,H);
  const T0=performance.now();let ham=find(g.getImageData(0,0,W,H).data,W,H,o.gevsek);const T1=performance.now();
  ham=ham.filter((f,i)=>!ham.slice(0,i).some(g=>Math.hypot(g.cx-f.cx,g.cy-f.cy)<f.wid*.12&&Math.abs(g.len-f.len)<f.len*.06&&Math.abs(g.wid-f.wid)<f.wid*.12));
  const list=ham.map(f=>{
    const h=Math.round(Math.max(44,Math.min(220,360*f.wid/f.len))),q=ctx(c2,360,h),z=360/(f.len*k),X=r[0]+f.cx*k,Y=r[1]+f.cy*k;
    q.translate(180,h/2);q.scale(z,z);q.rotate(-Math.atan2(f.uy,f.ux));
    const e=Math.hypot(f.len,f.wid)*k*.75;q.drawImage(im,Math.max(0,X-e),Math.max(0,Y-e),2*e,2*e,Math.max(0,X-e)-X,Math.max(0,Y-e)-Y,2*e,2*e);
    const Dt=q.getImageData(0,0,360,h).data,G=gains(rgbOf(f.bg));let s=strip(Dt,360,h,G),d=orient(s.bands,ev);const px=f.len*k;
    if(s.bands.length>=2&&d.q<-6)for(const hz of(s.body[2]<-6?(s.body[1]<s.body[2]*.45?[60,80]:[41,55,70]):[68,84])){const s2=strip(Dt,360,h,G,hz),d2=orient(s2.bands,ev);if(d2.q>d.q+(d.e?6:3)){s=s2;d=d2}}
    return{x:X,y:Y,ux:f.ux,uy:f.uy,len:px,wid:f.wid*k,n:s.bands.length,ks:d.ks,rev:d.rev,ok:!!d.e,v:d.e?d.e.v:null,alt:d.alt,pay:d.pay,q:d.q,cont:s.cont,
      s:(d.e?6+Math.max(-6,d.q)*.5:0)+Math.min(5,s.bands.length)*2+s.cont*3+(s.bands.length>5?-6:0)};
  });
  scan.t=[T1-T0,performance.now()-T1];
  list.sort((p,q)=>q.s-p.s);const out=[];
  for(const f of list){if(f.n<(o.min??2)||f.cont<.35)continue;if(out.some(p=>ayni(p,f)))continue;
    /* aynı direncin farklı kırpımları oy verir */
    const g=list.filter(p=>p.ok&&p.n>=2&&ayni(p,f)),oy={};g.forEach(p=>{const i=p.v.toPrecision(4);oy[i]=(oy[i]||0)+Math.exp(p.q/3)});
    const iyi=Object.entries(oy).sort((a,b)=>b[1]-a[1]);
    if(iyi.length){const h=g.filter(p=>p.v.toPrecision(4)===iyi[0][0]).sort((a,b)=>b.q-a.q)[0];h.alt=iyi[1]&&iyi[1][1]>iyi[0][1]*.45?+iyi[1][0]:h.alt;out.push(h)}else out.push(f)}
  return out;
}
root.Goz={find,strip,gains,orient,coz,lab,classify,scan,ayni};
})(typeof window!=='undefined'?window:globalThis);
