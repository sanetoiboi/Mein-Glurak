(()=>{"use strict";function init(){const $=id=>document.getElementById(id),start=$("startCameraBtn"),photo=$("scannerPhotoInput"),status=$("scannerStatus"),video=$("scannerVideo");if(!start||!photo||!status||!video)return;let stream=null,ocrPromise=null;const say=t=>status.textContent=t;function openPhoto(){say("iPhone-Kamera wird geöffnet …");photo.click()}async function startCamera(){say("Kamerazugriff wird angefragt …");if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){openPhoto();return}try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"environment"}});video.srcObject=stream;await video.play();video.style.display="block";$("scannerPlaceholder").style.display="none";$("captureCardBtn").disabled=false;$("stopCameraBtn").disabled=false;start.disabled=true;say("Kamera aktiv. Richte sie auf die Karte.")}catch(e){say("Live-Kamera nicht verfügbar ("+(e.name||"Fehler")+"). Öffne die iPhone-Kamera …");openPhoto()}}function stop(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.style.display="none";$("scannerPlaceholder").style.display="grid";$("captureCardBtn").disabled=true;$("stopCameraBtn").disabled=true;start.disabled=false}function loadOCR(){if(window.Tesseract)return Promise.resolve();if(!ocrPromise)ocrPromise=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";s.onload=()=>window.Tesseract?resolve():reject(Error("Texterkennung nicht verfügbar"));s.onerror=()=>reject(Error("Texterkennung konnte nicht geladen werden"));document.head.appendChild(s)});return ocrPromise}async function recognize(c){
 say("Ich suche den Pokémon-Namen im oberen Kartenbereich …");
 try{
  await loadOCR();
  const result=await window.Tesseract.recognize(c,"eng",{logger:m=>{if(m.status==="recognizing text")say("Kartenname wird gelesen: "+Math.round((m.progress||0)*100)+" %")}});
  const words=(result.data.words||[]).filter(w=>w.text&&w.confidence>35&&w.bbox&&((w.bbox.y0+w.bbox.y1)/2)<c.height*.52);
  const groups=new Map();
  for(const w of words){
   const key=[w.block_num,w.par_num,w.line_num].join("-");
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(w);
  }
  const lines=[...groups.values()].map(ws=>{
   ws.sort((a,b)=>a.bbox.x0-b.bbox.x0);
   const text=ws.map(w=>w.text).join(" ").replace(/[^\p{L}\p{N} -]/gu," ").trim();
   const height=ws.reduce((n,w)=>n+(w.bbox.y1-w.bbox.y0),0)/ws.length;
   const letters=(text.match(/[\p{L}]/gu)||[]).length;
   return {text,height,letters};
  }).filter(x=>x.letters>=3&&!/^(BASIS|KP|HP|V|VMAX|EX|GX)$/i.test(x.text));
  lines.sort((a,b)=>(b.height+(b.letters*1.4))-(a.height+(a.letters*1.4)));
  const name=lines[0]?.text;
  if(!name)throw Error("Kein Pokémon-Name im oberen Kartenbereich erkannt. Bitte Karte näher und gerade zeigen.");
  $("scannerQuery").value=name;
  say("Vermuteter Pokémon-Name: "+name+" – suche passende deutsche Karten …");
  search(name);
 }catch(e){say("Erkennung nicht eindeutig: "+e.message+" Du kannst den Namen unten eingeben.")}
}function search(q){q=String(q||"").trim();if(!q){say("Bitte Kartennamen eingeben.");return}say("Suche bei TCGdex …");fetch("https://api.tcgdex.net/v2/de/cards?name="+encodeURIComponent(q)).then(r=>{if(!r.ok)throw Error("TCGdex nicht erreichbar");return r.json()}).then(rows=>{const out=$("scannerResults");if(!rows.length){say("Keine Treffer. Versuche nur den Pokémon-Namen.");out.innerHTML="";return}out.innerHTML=rows.slice(0,12).map(c=>'<article class="catalog-item">'+(c.image?'<img loading="lazy" src="'+c.image+'/low.webp" alt="">':'')+'<div class="item-main"><strong>'+String(c.name||"").replace(/[&<>"]/g,"")+'</strong><small>Set '+String(c.id||"").split("-")[0]+' · Nr. '+String(c.localId||"")+'</small></div></article>').join("");say(Math.min(rows.length,12)+" mögliche Treffer. Bitte Karte vergleichen.")}).catch(e=>say("Suche fehlgeschlagen: "+e.message))}start.addEventListener("click",startCamera);$("stopCameraBtn").addEventListener("click",stop);$("captureCardBtn").addEventListener("click",()=>{if(!video.videoWidth){say("Kamera ist noch nicht aktiv.");return}const c=$("scannerCanvas"),ctx=c.getContext("2d");c.width=video.videoWidth;c.height=video.videoHeight;ctx.drawImage(video,0,0,c.width,c.height);recognize(c)});photo.addEventListener("change",()=>{const f=photo.files&&photo.files[0];if(!f)return;const img=new Image();img.onload=()=>{const c=$("scannerCanvas"),ctx=c.getContext("2d");c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.drawImage(img,0,0);URL.revokeObjectURL(img.src);recognize(c)};img.onerror=()=>say("Foto konnte nicht geöffnet werden.");img.src=URL.createObjectURL(f);photo.value=""});$("searchScannerBtn").addEventListener("click",()=>search($("scannerQuery").value));$("scannerQuery").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search(e.currentTarget.value)}})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init()})();