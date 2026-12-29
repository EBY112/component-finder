/* Arka kamerayı otomatik netlemeli lensle açar. Netleme, yakınlaştırma ve ışığı yönetir. */
const Kamera=(()=>{
  const base={width:{ideal:3840},height:{ideal:2160}};
  const caps=t=>{try{return t.getCapabilities?.()||{}}catch(e){return{}}};
  const af=t=>(caps(t).focusMode||[]).includes('continuous');
  const stop=s=>s&&s.getTracks().forEach(t=>t.stop());
  const open=v=>navigator.mediaDevices.getUserMedia({video:{...base,...v}});
  const set=async(t,c)=>{try{await t.applyConstraints({advanced:[c]});return true}catch(e){return false}};
  const mem={get(){try{return localStorage.getItem('kamera-lens')}catch(e){return null}},put(v){try{localStorage.setItem('kamera-lens',v)}catch(e){}}};
  async function lensler(){
    const d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput'&&!/front|ön|user/i.test(x.label));
    /* Android'de "camera2 0, facing back" ana lenstir */
    return d.sort((a,b)=>{const n=x=>+(x.label.match(/camera2? (\d+)/i)||[0,50])[1];return n(a)-n(b)});
  }
  async function ac(id){
    let s=null;const kayit=id||mem.get();
    if(kayit){try{s=await open({deviceId:{exact:kayit}})}catch(e){s=null}}
    if(!s){
      s=await open({facingMode:{ideal:'environment'}});
      /* tarayıcı bazen sabit odaklı geniş açı lensi seçer: netleyebilen lensi ara */
      if(!af(s.getVideoTracks()[0])){
        const ilk=s.getVideoTracks()[0].getSettings().deviceId;
        for(const d of await lensler()){if(d.deviceId===ilk)continue;stop(s);
          try{s=await open({deviceId:{exact:d.deviceId}})}catch(e){s=null;continue}
          if(af(s.getVideoTracks()[0]))break}
        if(!s||!af(s.getVideoTracks()[0])){stop(s);s=await open({facingMode:{ideal:'environment'}})}
      }
    }
    const t=s.getVideoTracks()[0],c=caps(t);
    if(id)mem.put(id);
    if(af(t))await set(t,{focusMode:'continuous'});
    if(c.zoom&&c.zoom.max>=2)await set(t,{zoom:Math.max(c.zoom.min,2)});
    return{stream:s,track:t,caps:c,af:af(t)};
  }
  let tm=0;
  /* x,y: 0-1 arası görüntü konumu */
  async function netle(k,x,y){
    const m=k.caps.focusMode||[],o={};if(!m.length)return false;
    if('pointsOfInterest'in k.caps)o.pointsOfInterest=[{x,y}];
    o.focusMode=m.includes('single-shot')?'single-shot':'continuous';
    const r=await set(k.track,o);clearTimeout(tm);
    if(m.includes('continuous'))tm=setTimeout(()=>k.track.readyState==='live'&&set(k.track,{focusMode:'continuous'}),3000);
    return r;
  }
  /* Tam çözünürlüklü tek kare; telefon desteklemezse videodan alır. */
  async function foto(k,v){
    const kare=()=>createImageBitmap(v);
    if(!k||typeof ImageCapture==='undefined')return kare();
    try{
      const b=await Promise.race([new ImageCapture(k.track).takePhoto(),new Promise((_,r)=>setTimeout(r,5000,new Error('süre')))]),im=await createImageBitmap(b);
      if((im.width>im.height)===(v.videoWidth>v.videoHeight)&&im.width*im.height>=v.videoWidth*v.videoHeight)return im;im.close();
    }catch(e){}
    return kare();
  }
  return{ac,netle,lensler,set,stop,foto};
})();
