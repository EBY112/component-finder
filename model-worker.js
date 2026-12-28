/* YOLO modelini arka planda çalıştırır, sayfa donmaz. */
importScripts('ort/ort.wasm.min.js');
let S=null,idx=-1,imgsz=640,c=null,g=null;
const ready=(async()=>{
  const[m,j,w]=await Promise.all(['models/model.bin','models/classes.json','ort/ort-wasm.bin'].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return u.endsWith('json')?r.json():r.arrayBuffer()})));
  const cl=Array.isArray(j)?j:j.classes;imgsz=j.imgsz||640;
  const r=cl.find(x=>/^resistor(_tht)?$/i.test(x.name));if(!r)throw new Error('sinif');idx=r.id;
  ort.env.wasm.wasmBinary=w;ort.env.wasm.wasmPaths={mjs:new URL('ort/ort-wasm.js',self.location.href).href};ort.env.wasm.numThreads=1;
  S=await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm']});
  c=new OffscreenCanvas(imgsz,imgsz);g=c.getContext('2d',{willReadFrequently:true});
  postMessage({hazir:true});
})().catch(e=>postMessage({hata:String(e.message||e)}));
onmessage=async e=>{
  await ready;const{id,bmp,r}=e.data;if(!S){bmp.close();postMessage({id,kutu:[]});return}
  const k=Math.min(imgsz/bmp.width,imgsz/bmp.height),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k),px=(imgsz-w)>>1,py=(imgsz-h)>>1;
  g.fillStyle='rgb(114,114,114)';g.fillRect(0,0,imgsz,imgsz);g.drawImage(bmp,px,py,w,h);
  const z=r[2]/bmp.width;bmp.close();
  const D=g.getImageData(0,0,imgsz,imgsz).data,A=imgsz*imgsz,f=new Float32Array(3*A);
  for(let i=0,j=0;i<A;i++,j+=4){f[i]=D[j]/255;f[A+i]=D[j+1]/255;f[2*A+i]=D[j+2]/255}
  let kutu=[];
  try{const o=(await S.run({[S.inputNames[0]]:new ort.Tensor('float32',f,[1,3,imgsz,imgsz])}))[S.outputNames[0]],N=o.dims[2],a=o.data;
    for(let i=0;i<N;i++){const s=a[(4+idx)*N+i];if(s>.4)kutu.push({s,x:r[0]+(a[i]-px)/k*z,y:r[1]+(a[N+i]-py)/k*z,w:a[2*N+i]/k*z,h:a[3*N+i]/k*z})}
  }catch(x){}
  kutu.sort((p,q)=>q.s-p.s);const out=[];for(const b of kutu)if(!out.some(q=>Math.hypot(q.x-b.x,q.y-b.y)<Math.max(q.w,q.h)*.5))out.push(b);
  postMessage({id,kutu:out.slice(0,12)});
};
