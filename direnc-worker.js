/* Dirence özel YOLO (eğik kutu) + bant okuma. Ana sayfayı dondurmaz. */
importScripts('ort/ort.wasm.min.js');
let S=null,O=null,sc=null,sg=null,N=416,c=null,g=null,kare=null,kg=null;
const hazir=(async()=>{
  const al=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()});
  const[b,w,...p]=await Promise.all(['models/bant.bin','ort/ort-wasm.bin','models/direnc-1.bin','models/direnc-2.bin','models/direnc-3.bin'].map(al)),m=await new Blob(p).arrayBuffer();
  ort.env.wasm.wasmBinary=w;ort.env.wasm.wasmPaths={mjs:new URL('ort/ort-wasm.js',self.location.href).href};ort.env.wasm.numThreads=1;
  S=await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm']});
  O=await ort.InferenceSession.create(new Uint8Array(b),{executionProviders:['wasm']});
  sc=new OffscreenCanvas(SW,SH);sg=sc.getContext('2d',{willReadFrequently:true});sg.imageSmoothingQuality='high';
  c=new OffscreenCanvas(N,N);g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  postMessage({hazir:true});
})().catch(e=>postMessage({hata:String(e.message||e)}));
async function bolge(r,esik){
  const k=Math.min(N/r[2],N/r[3]),w=Math.round(r[2]*k),h=Math.round(r[3]*k),px=(N-w)>>1,py=(N-h)>>1;
  g.fillStyle='rgb(114,114,114)';g.fillRect(0,0,N,N);g.drawImage(kare,r[0],r[1],r[2],r[3],px,py,w,h);
  const D=g.getImageData(0,0,N,N).data,A=N*N,f=new Float32Array(3*A);
  for(let i=0,j=0;i<A;i++,j+=4){f[i]=D[j]/255;f[A+i]=D[j+1]/255;f[2*A+i]=D[j+2]/255}
  const o=(await S.run({[S.inputNames[0]]:new ort.Tensor('float32',f,[1,3,N,N])}))[S.outputNames[0]],n=o.dims[2],a=o.data,L=[];
  for(let i=0;i<n;i++){const s=a[4*n+i];if(s<esik)continue;let bw=a[2*n+i]/k,bh=a[3*n+i]/k,ac=a[5*n+i];if(bw<bh){[bw,bh]=[bh,bw];ac+=Math.PI/2}
    const x=(a[i]-px)/k+r[0],y=(a[n+i]-py)/k+r[1];
    if(bw<20)continue;   // bant okunamayacak kadar küçük
    /* döşeme kenarında yarım kalanları alma */
    const ex=Math.abs(Math.cos(ac))*bw/2,ey=Math.abs(Math.sin(ac))*bw/2,m=3/k,W=kare.width,H=kare.height;
    if((x-ex<r[0]+m&&r[0]>1)||(y-ey<r[1]+m&&r[1]>1)||(x+ex>r[0]+r[2]-m&&r[0]+r[2]<W-1)||(y+ey>r[1]+r[3]-m&&r[1]+r[3]<H-1))continue;
    L.push({s,x,y,len:bw,wid:bh,ac})}
  return L;
}
/* ---- bant okuyucu: düzeltilmiş şeride bakıp renkleri okuma sırasıyla verir ---- */
const SW=192,SH=48,REN=['black','brown','red','orange','yellow','green','blue','violet','grey','white','gold','silver'],YOK=12;
const E24=new Set([10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91]),E96=new Set(Array.from({length:96},(_,i)=>Math.round(100*10**(i/96))));E24.forEach(v=>E96.add(v*10));
/* piyasada en sık görülen değerler */
const SIK=new Set([12,18,22,27,10,15,33,39,47,56,68,82]);[10,12,15,18,20,22,24,27,30,33,39,47,51,56,68,75,82].forEach(v=>SIK.add(v*10));
const KIRP=[[1.1,1,0],[1.2,1,0],[1.15,.85,0],[1.15,1.1,.05],[1.15,1.1,-.05]];
function serit(b,fx,fh,da,f,o){
  const fw=b.len*fx,H=b.wid*fh,r=Math.hypot(fw,H)*.55+2,X=Math.max(0,b.x-r),Y=Math.max(0,b.y-r),W=Math.min(kare.width,b.x+r)-X,Q=Math.min(kare.height,b.y+r)-Y;
  sg.setTransform(1,0,0,1,0,0);sg.fillStyle='#808080';sg.fillRect(0,0,SW,SH);sg.translate(SW/2,SH/2);sg.scale(SW/fw,SH/H);sg.rotate(-(b.ac+da));sg.drawImage(kare,X,Y,W,Q,X-b.x,Y-b.y,W,Q);
  const D=sg.getImageData(0,0,SW,SH).data,A=SW*SH;for(let i=0,j=0;i<A;i++,j+=4){f[o+i]=D[j]/255;f[o+A+i]=D[j+1]/255;f[o+2*A+i]=D[j+2]/255}
}
async function bantOku(b){
  const n=KIRP.length*2,A=3*SW*SH,f=new Float32Array(n*A);KIRP.forEach(([x,h,d],i)=>{serit(b,x,h,d,f,2*i*A);serit(b,x,h,d+Math.PI,f,(2*i+1)*A)});
  const o=await O.run({[O.inputNames[0]]:new ort.Tensor('float32',f,[n,3,SH,SW])}),y=o[O.outputNames[0]].data,yd=o[O.outputNames[1]].data,P=Array.from({length:5},()=>new Float64Array(13));let yon=0;
  /* ağ renkleri soldan sağa verir; 180° çevrilmiş kırpıkların sırası ters çevrilip toplanır */
  for(let i=0;i<n;i++){const t=i%2,g=1/(1+Math.exp(-yd[i]));yon+=(t?1-g:g)/n;
    for(let k=0;k<5;k++){const q=(i*5+k)*13;let m=-1e9,z=0;for(let c=0;c<13;c++)m=Math.max(m,y[q+c]);for(let c=0;c<13;c++)z+=Math.exp(y[q+c]-m);for(let c=0;c<13;c++)P[t?4-k:k][c]+=Math.exp(y[q+c]-m)/z/n}}
  return coz(P.map(p=>Array.from(p,v=>Math.log(v+1e-4))),yon);
}
/* iki okuma yönünü, 4 ve 5 bandı ve standart serileri birlikte dener */
const T4={10:0,11:-1.2,1:-1.6,2:-1.6,5:-5,6:-6,7:-6},T5={1:0,2:-.8,10:-1.5,11:-2.5,5:-2.5,6:-3.5,7:-3.5};
function coz(LL,yon){
  const V=new Map();let sum=0;
  for(const[d,L]of[[yon,LL],[1-yon,LL.slice().reverse()]]){
    const ly=Math.log(Math.max(d,.02)),T=L.map(l=>l.map((v,i)=>[v,i]).sort((p,q)=>q[0]-p[0]).slice(0,6).map(v=>v[1]));
    for(const bes of[0,1]){const TT=bes?T5:T4;for(const a of T[0])for(const e of T[1])for(const m of T[3])for(const t of T[4]){
      if(a>9||a===0||e>9||m>11||!(t in TT))continue;
      for(const u of bes?T[2].filter(k=>k<10):[YOK]){
        const h=bes?a*100+e*10+u:a*10+e,v=h*(m<10?10**m:m===10?.1:.01),e24=bes?h%10===0&&E24.has(h/10):E24.has(h);
        const q=L[0][a]+L[1][e]+L[2][u]+L[3][m]+L[4][t]+ly+(e24?0:bes&&E96.has(h)?-2.2:-5)+TT[t]*.6+(SIK.has(h)?0:-.6)+(v>12e6||v<.47?-3:0)+(v>1.1e6||v<1?-.8:0);
        const p=Math.exp(q);sum+=p;const id=Math.log(v).toFixed(2),z=V.get(id);if(z)z.p+=p;if(!z||q>z.q)V.set(id,{q,p:z?z.p:p,v,ks:[a,e,u,m,t].filter(k=>k<12).map(k=>REN[k])})}}}
  }
  const R=[...V.values()].sort((p,q)=>q.p-p.p);if(!R.length)return{ks:null,part:[],rev:false,guven:0,alt:null};
  const g=R[0].p/sum*Math.min(1,Math.exp((R[0].q+4)/2)),top=R[0];
  return{ks:g>=ESIK?top.ks:null,part:top.ks,rev:false,guven:g,v:top.v,alt:g<.65&&R[1]?R[1].v:null};
}
const ESIK=.5;
/* Bant (şerit) hâlindeki dirençler: yan yana, paralel, aynı boyda en az 6 tane. Hepsi aynı değerdedir, okumaları birleştirilir. */
function seritler(L){
  const n=L.length,par=L.map((_,i)=>i),kok=i=>par[i]===i?i:(par[i]=kok(par[i]));
  const kom=(p,q)=>{const u=Math.cos(p.ac),v=Math.sin(p.ac),dx=q.x-p.x,dy=q.y-p.y,l=(p.len+q.len)/2,da=Math.abs(Math.sin(p.ac-q.ac));
    return da<.3&&Math.abs(p.len-q.len)<l*.35&&Math.abs(dx*u+dy*v)<l*.4&&Math.abs(dy*u-dx*v)<l*1.3};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(kom(L[i],L[j])&&kom(L[j],L[i]))par[kok(i)]=kok(j);
  const G=new Map();L.forEach((b,i)=>{const k=kok(i);(G.get(k)||G.set(k,[]).get(k)).push(b)});
  let iyi=0,kotu=0;
  for(const g of G.values()){if(g.length<6)continue;
    const oy=new Map();let top=0;for(const b of g){if(!b.v)continue;top+=b.guven;const k=b.v.toPrecision(3),o=oy.get(k)||oy.set(k,{w:0,n:0,b}).get(k);o.w+=b.guven;o.n++;if(b.guven>o.b.guven)o.b=b}
    const[r,r2]=[...oy.values()].sort((p,q)=>q.w-p.w),tamam=r&&r.n>=6&&r.w>top*.33&&r.w>(r2?r2.w:0)*1.5;
    self.LOG&&console.log(JSON.stringify({n:g.length,v:r&&r.b.v,oy:r&&r.n,pay:r&&+(r.w/top).toFixed(2),iki:r2&&[r2.b.v,+(r2.w/top).toFixed(2)],tamam}));
    tamam?iyi++:kotu++;
    const ks=tamam?r.b.part:null,v=tamam?r.b.v:null;
    for(const b of g){
      if(tamam){b.ks=ks;b.part=ks;b.v=v;b.alt=null;b.grup={n:g.length,oy:r.n}}
      else if(b.guven<.75)b.ks=null;   // komşular birbirini tutmuyor: tek tek okumalara güvenilmez
    }
  }
  if(kotu&&!iyi)for(const b of L)if(b.guven<.75)b.ks=null;   // kare genel olarak bulanık
}
/* eğik kutularda örtüşme: büyük kutunun eksenlerinde ölç */
function ayni(p,q){const u=Math.cos(p.ac),v=Math.sin(p.ac),dx=q.x-p.x,dy=q.y-p.y,l=Math.min(p.len,q.len),w=Math.min(p.wid,q.wid);return Math.abs(dx*u+dy*v)<l*.5&&Math.abs(dy*u-dx*v)<w*.55}
onmessage=async e=>{
  await hazir;const{id,bmp,adimlar,esik,oku}=e.data;
  if(!S){bmp.close();postMessage({id,liste:[]});return}
  try{
    if(!kare||kare.width!==bmp.width||kare.height!==bmp.height){kare=new OffscreenCanvas(bmp.width,bmp.height);kg=kare.getContext('2d',{willReadFrequently:true})}
    kg.drawImage(bmp,0,0);bmp.close();
    let L=[],i=0;for(const r of adimlar){L=L.concat(await bolge(r,esik));postMessage({id,ilerle:++i/adimlar.length})}
    L.sort((p,q)=>q.s-p.s);const out=[];for(const b of L)if(!out.some(p=>ayni(p,b)))out.push(b);
    /* çok direnç varken ötekilerin 2 katından büyük kutu direnç değildir */
    if(out.length>7){const u=out.map(b=>b.len).sort((p,q)=>p-q)[out.length>>1];for(let k=out.length;k--;)if(out[k].len>u*2.2)out.splice(k,1)}
    i=0;for(const b of out){Object.assign(b,await bantOku(b));if(++i%5===0)postMessage({id,ilerle:1})}
    seritler(out);postMessage({id,liste:out});
  }catch(x){postMessage({id,liste:[],hata:String(x.message||x)})}
};
