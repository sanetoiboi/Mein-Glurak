(()=>{"use strict";function init(){const $=id=>document.getElementById(id),start=$("startCameraBtn"),photo=$("scannerPhotoInput"),status=$("scannerStatus"),video=$("scannerVideo");if(!start||!photo||!status||!video)return;let stream=null,ocrPromise=null;const say=t=>status.textContent=t;function openPhoto(){say("iPhone-Kamera wird geöffnet …");photo.click()}async function startCamera(){say("Kamerazugriff wird angefragt …");if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){openPhoto();return}try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"environment"}});video.srcObject=stream;await video.play();video.style.display="block";$("scannerPlaceholder").style.display="none";$("captureCardBtn").disabled=false;$("stopCameraBtn").disabled=false;start.disabled=true;say("Kamera aktiv. Richte sie auf die Karte.")}catch(e){say("Live-Kamera nicht verfügbar ("+(e.name||"Fehler")+"). Öffne die iPhone-Kamera …");openPhoto()}}function stop(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.style.display="none";$("scannerPlaceholder").style.display="grid";$("captureCardBtn").disabled=true;$("stopCameraBtn").disabled=true;start.disabled=false}function loadOCR(){if(window.Tesseract)return Promise.resolve();if(!ocrPromise)ocrPromise=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";s.onload=()=>window.Tesseract?resolve():reject(Error("Texterkennung nicht verfügbar"));s.onerror=()=>reject(Error("Texterkennung konnte nicht geladen werden"));document.head.appendChild(s)});return ocrPromise}async function recognize(c){
 say("Lese Kartentitel oben und Kartennummer unten …");
 try{
  await loadOCR();
  const result=await window.Tesseract.recognize(c,"eng",{logger:m=>{if(m.status==="recognizing text")say("Karte wird gelesen: "+Math.round((m.progress||0)*100)+" %")}});
  const words=(result.data.words||[]).filter(w=>w.text&&w.confidence>25&&w.bbox);
  if(!words.length)throw Error("Kein Text erkannt. Bitte Karte näher und gerade zeigen.");
  const minY=Math.min(...words.map(w=>w.bbox.y0)),maxY=Math.max(...words.map(w=>w.bbox.y1)),span=Math.max(1,maxY-minY);
  const groups=new Map();
  for(const w of words){const k=[w.block_num,w.par_num,w.line_num].join("-");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(w);}
  const lines=[...groups.values()].map(ws=>{
   ws.sort((a,b)=>a.bbox.x0-b.bbox.x0);
   const text=ws.map(w=>w.text).join(" ").trim();
   const y=ws.reduce((n,w)=>n+(w.bbox.y0+w.bbox.y1)/2,0)/ws.length;
   const height=ws.reduce((n,w)=>n+(w.bbox.y1-w.bbox.y0),0)/ws.length;
   const x=ws[0].bbox.x0;
   return {text,y,height,x};
  });
  const titleLines=lines.filter(l=>(l.y-minY)/span<.34&&l.text.replace(/[^\p{L}]/gu,"").length>=3&&!/^(BASIS|KP|HP|V|VMAX|EX|GX)$/i.test(l.text.trim()));
  titleLines.sort((a,b)=>(b.height+b.text.length*.7)-(a.height+a.text.length*.7));
  const title=titleLines[0]?.text||"";
  const numberLines=lines.filter(l=>(l.y-minY)/span>.72);
  const numberMatch=numberLines.map(l=>l.text).join(" ").match(/\b(\d{1,4})\s*[\/|\\-]\s*(\d{1,4})\b/)||numberLines.map(l=>l.text).join(" ").match(/\b(\d{1,4})\s*[\/|\\-]?\s*(\d{1,4})\b/);
  const name=title.replace(/[^\p{L}\p{N} -]/gu," ").replace(/\s+/g," ").trim();
  const number=numberMatch?numberMatch[1]:"";
  if(!name)throw Error("Pokémon-Name oben nicht lesbar. Bitte Karte gerade und näher fotografieren.");
  $("scannerQuery").value=name;
  say("Name oben: "+name+" · Nummer unten: "+(numberMatch?numberMatch[0].replace(/\s/g,""):"nicht sicher erkannt")+". Suche passende Karte …");
  search(name,number);
 }catch(e){say("Erkennung nicht eindeutig: "+e.message+" Du kannst den Namen unten prüfen.")}
}function search(q,cardNumber){q=String(q||"").trim();if(!q){say("Bitte Kartennamen eingeben.");return}say("Suche bei TCGdex …");fetch("https://api.tcgdex.net/v2/de/cards?name="+encodeURIComponent(q)).then(r=>{if(!r.ok)throw Error("TCGdex nicht erreichbar");return r.json()}).then(rows=>{const out=$("scannerResults");if(!rows.length){say("Keine Treffer. Versuche nur den Pokémon-Namen.");out.innerHTML="";return}let matches=rows;
   if(cardNumber){
    const target=String(cardNumber).replace(/^0+(?=\\d)/,"");
    const exact=rows.filter(c=>String(c.localId||"").replace(/^0+(?=\\d)/,"")===target);
    if(exact.length)matches=exact;
    else say("Name gefunden, aber Nummer "+cardNumber+" passt zu keinem Treffer. Zeige Namens-Treffer zur Kontrolle.");
   }
   out.innerHTML=matches.slice(0,12).map(c=>'<article class="catalog-item">'+(c.image?'<img loading="lazy" src="'+c.image+'/low.webp" alt="">':'')+'<div class="item-main"><strong>'+String(c.name||"").replace(/[&<>"]/g,"")+'</strong><small>Set '+String(c.id||"").split("-")[0]+' · Nr. '+String(c.localId||"")+'</small></div></article>').join("");say(Math.min(rows.length,12)+" mögliche Treffer. Bitte Karte vergleichen.")}).catch(e=>say("Suche fehlgeschlagen: "+e.message))}start.addEventListener("click",startCamera);$("stopCameraBtn").addEventListener("click",stop);$("captureCardBtn").addEventListener("click",()=>{if(!video.videoWidth){say("Kamera ist noch nicht aktiv.");return}const c=$("scannerCanvas"),ctx=c.getContext("2d");c.width=video.videoWidth;c.height=video.videoHeight;ctx.drawImage(video,0,0,c.width,c.height);recognize(c)});photo.addEventListener("change",()=>{const f=photo.files&&photo.files[0];if(!f)return;const img=new Image();img.onload=()=>{const c=$("scannerCanvas"),ctx=c.getContext("2d");c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.drawImage(img,0,0);URL.revokeObjectURL(img.src);recognize(c)};img.onerror=()=>say("Foto konnte nicht geöffnet werden.");img.src=URL.createObjectURL(f);photo.value=""});$("searchScannerBtn").addEventListener("click",()=>search($("scannerQuery").value));$("scannerQuery").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search(e.currentTarget.value)}})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init()})();