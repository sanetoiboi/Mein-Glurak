const DBKEY="mein-glurak-v1",CATALOGKEY="mein-glurak-catalog-de-v1";
const state=JSON.parse(localStorage.getItem(DBKEY)||'{"cards":[],"products":[],"prices":[]}');
const $=id=>document.getElementById(id),save=()=>localStorage.setItem(DBKEY,JSON.stringify(state));
const money=v=>Number(v||0).toLocaleString("de-AT",{style:"currency",currency:"EUR"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let catalog=JSON.parse(localStorage.getItem(CATALOGKEY)||"[]");
function render(){
 $("totalCards").textContent=state.cards.length;$("ownedCards").textContent=state.cards.filter(x=>x.owned).length;
 const q=$("cardSearch").value.toLowerCase(),cards=state.cards.filter(x=>[x.name,x.set,x.variant,x.number].join(" ").toLowerCase().includes(q));
 $("cardList").className="list"+(cards.length?"":" empty");
 $("cardList").innerHTML=cards.length?cards.map(x=>`<article class="item"><div class="flame">🔥</div><div class="item-main"><strong>${esc(x.name)} · ${esc(x.variant)}</strong><small>${esc(x.set)} · Nr. ${esc(x.number)}</small>${x.owned?'<small class="owned">✓ In deinem Besitz</small>':''}</div><button class="danger" data-toggle="${state.cards.indexOf(x)}">${x.owned?"Besitz entfernen":"Besitz markieren"}</button></article>`).join(""):"Noch keine passenden Karten erfasst.";
 $("productList").className="list"+(state.products.length?"":" empty");
 $("productList").innerHTML=state.products.length?state.products.map(x=>`<article class="item"><div class="flame">📦</div><div class="item-main"><strong>${esc(x.name)}</strong><small>${esc(x.set)} · ${esc(x.status)} · Menge ${esc(x.quantity)}</small><small>Kaufpreis: ${money(x.price)}</small></div></article>`).join(""):"Noch keine Produkte erfasst.";
 $("priceList").className="list"+(state.prices.length?"":" empty");
 $("priceList").innerHTML=state.prices.length?[...state.prices].reverse().map(x=>`<article class="item"><div class="item-main"><strong>${esc(x.label)}</strong><small>${new Date(x.date).toLocaleString("de-AT")} · ${esc(x.condition)} · ${esc(x.country)}</small><small>Karte: ${money(x.cardPrice)} · Versand: ${money(x.shipping)}</small></div></article>`).join(""):"Noch keine Preisstände gespeichert.";
 renderCatalog();
}
function renderCatalog(){
 $("catalogList").innerHTML=catalog.map(c=>{const added=state.cards.some(x=>x.catalogId===c.id),img=c.image?c.image+"/high.webp":"";return `<article class="catalog-item">${img?'<img loading="lazy" src="'+esc(img)+'" alt="">':'<div class="flame">🔥</div>'}<div class="item-main"><strong>${esc(c.name)}</strong><small>${esc(c.setName||c.setId)} · Nr. ${esc(c.localId)}</small><small>TCGdex · Deutsch</small></div><button class="primary" data-import="${esc(c.id)}" ${added?"disabled":""}>${added?"Erfasst":"+ Hinzufügen"}</button></article>`}).join("");
}
async function refreshCatalog(){
 const status=$("catalogStatus"),btn=$("refreshCatalogBtn");status.textContent="Suche deutsche Glurak-Karten bei TCGdex …";btn.disabled=true;
 try{
  const r=await fetch("https://api.tcgdex.net/v2/de/cards?name=Glurak",{cache:"no-store"});if(!r.ok)throw Error("TCGdex-Fehler "+r.status);
  const rows=await r.json(),base=rows.filter(x=>/glurak/i.test(x.name));
  const detail=await Promise.all(base.map(async x=>{const item={id:x.id,name:x.name,localId:x.localId,setId:x.id.split("-")[0],setName:x.id.split("-")[0],image:x.image||""};try{const d=await fetch("https://api.tcgdex.net/v2/de/cards/"+encodeURIComponent(x.id));if(d.ok){const v=await d.json();item.setName=v.set?.name||item.setName;item.image=v.image||item.image;}}catch{}return item;}));
  catalog=detail.sort((x,y)=>x.setName.localeCompare(y.setName,"de")||x.localId.localeCompare(y.localId,"de",{numeric:true}));
  localStorage.setItem(CATALOGKEY,JSON.stringify(catalog));renderCatalog();
  status.textContent="Aktualisiert: "+new Date().toLocaleString("de-AT")+" · "+catalog.length+" deutsche Glurak-Karten. Druck- und Holo-Varianten bitte vor dem Eintragen einzeln prüfen.";
 }catch(e){status.textContent=catalog.length?"Offline: gespeicherter Katalog wird angezeigt. Aktualisierung nicht möglich.":"Katalog konnte nicht geladen werden: "+e.message;renderCatalog();}
 finally{btn.disabled=false;}
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")}));
$("cardSearch").addEventListener("input",render);$("addCardBtn").onclick=()=>$("cardDialog").showModal();$("addProductBtn").onclick=()=>$("productDialog").showModal();$("addPriceBtn").onclick=()=>$("priceDialog").showModal();$("refreshCatalogBtn").onclick=refreshCatalog;
$("catalogList").addEventListener("click",e=>{const b=e.target.closest("[data-import]");if(!b)return;const c=catalog.find(x=>x.id===b.dataset.import);if(!c||state.cards.some(x=>x.catalogId===c.id))return;state.cards.push({catalogId:c.id,name:c.name,set:c.setName,number:c.localId,variant:"Variante prüfen",url:"",owned:false,tcgdexImage:c.image});save();render();});
$("cardForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget),x={name:f.get("name").trim(),set:f.get("set").trim(),number:f.get("number").trim(),variant:f.get("variant"),url:f.get("url"),owned:f.has("owned")};if(state.cards.some(c=>c.name===x.name&&c.set===x.set&&c.number===x.number&&c.variant===x.variant)){alert("Diese identische Kartenvariante ist bereits erfasst.");return}state.cards.push(x);save();e.currentTarget.reset();$("cardDialog").close();render();});
$("productForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget);state.products.push({name:f.get("name").trim(),set:f.get("set").trim(),status:f.get("status"),quantity:Math.max(1,Number(f.get("quantity")||1)),price:String(f.get("price")||"0").replace(",","." )});save();e.currentTarget.reset();$("productDialog").close();render();});
$("priceForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget);state.prices.push({label:f.get("label").trim(),cardPrice:String(f.get("cardPrice")).replace(",","."),shipping:String(f.get("shipping")).replace(",","."),condition:f.get("condition"),country:f.get("country"),date:new Date().toISOString()});save();e.currentTarget.reset();$("priceDialog").close();render();});
$("cardList").addEventListener("click",e=>{const b=e.target.closest("[data-toggle]");if(!b)return;const x=state.cards[Number(b.dataset.toggle)];x.owned=!x.owned;save();render();});

$("exportBackupBtn").addEventListener("click",async()=>{
 const button=$("exportBackupBtn"),status=$("backupStatus");
 try{
  button.disabled=true;status.textContent="Sicherung wird erstellt …";
  const backup={format:"mein-glurak-backup",version:1,createdAt:new Date().toISOString(),state,catalog};
  const json=JSON.stringify(backup,null,2);
  const file=new File([json],"mein-glurak-sicherung-"+new Date().toISOString().slice(0,10)+".json",{type:"application/json"});
  if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
   await navigator.share({files:[file],title:"Mein Glurak – Datensicherung",text:"Sicherung deiner Sammlung"});
   status.textContent="Teilen geöffnet. Wähle „In Dateien sichern“, um die Sicherung abzulegen.";
  }else{
   const url=URL.createObjectURL(new Blob([json],{type:"application/json"}));
   const link=document.createElement("a");link.href=url;link.download=file.name;link.textContent="JSON-Sicherung öffnen";
   link.style.display="inline-block";link.style.marginTop="8px";status.textContent="Browser-Teilen nicht verfügbar. ";
   status.appendChild(link);
   const opened=window.open(url,"_blank");
   if(!opened)status.textContent+="Tippe auf „JSON-Sicherung öffnen“ und verwende Teilen → In Dateien sichern.";
   setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
 }catch(err){
  if(err.name==="AbortError")status.textContent="Teilen abgebrochen. Deine Daten wurden nicht verändert.";
  else status.textContent="Export fehlgeschlagen: "+err.message;
 }finally{button.disabled=false;}
});
$("importBackupBtn").onclick=()=>$("backupFile").click();
$("backupFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  const backup=JSON.parse(await file.text()),data=backup.state;
  if(backup.format!=="mein-glurak-backup"||!data||!Array.isArray(data.cards)||!Array.isArray(data.products)||!Array.isArray(data.prices))throw Error("Ungültige Sicherungsdatei.");
  if(!confirm("Die aktuellen Einträge werden durch die Sicherung ersetzt. Fortfahren?"))return;
  state.cards=data.cards;state.products=data.products;state.prices=data.prices;save();
  if(Array.isArray(backup.catalog)){catalog=backup.catalog;localStorage.setItem(CATALOGKEY,JSON.stringify(catalog));}
  render();$("backupStatus").textContent="Sicherung erfolgreich importiert.";
 }catch(err){$("backupStatus").textContent="Import fehlgeschlagen: "+err.message;}
 finally{e.target.value="";}
});


let scannerStream=null;
async function startScannerCamera(){
 const status=$("scannerStatus");
 try{
  if(!navigator.mediaDevices?.getUserMedia){$("scannerStatus").textContent="Live-Kamera nicht verfügbar. Öffne stattdessen die iPhone-Kamera …";$("scannerPhotoInput").click();return;}
  scannerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:1600},},audio:false});
  $("scannerVideo").srcObject=scannerStream;await $("scannerVideo").play();
  $("scannerVideo").style.display="block";$("scannerPlaceholder").style.display="none";
  $("captureCardBtn").disabled=false;$("stopCameraBtn").disabled=false;$("startCameraBtn").disabled=true;
  status.textContent="Kamera aktiv. Halte die ganze Karte ruhig und möglichst gerade ins Bild.";
 }catch(err){status.textContent="Kamera konnte nicht gestartet werden: "+err.message+" Bitte Kamerazugriff in Safari erlauben.";}
}
function stopScannerCamera(){
 if(scannerStream){scannerStream.getTracks().forEach(t=>t.stop());scannerStream=null;}
 $("scannerVideo").srcObject=null;$("scannerVideo").style.display="none";$("scannerPlaceholder").style.display="grid";
 $("captureCardBtn").disabled=true;$("stopCameraBtn").disabled=true;$("startCameraBtn").disabled=false;
}
let scannerOCRPromise=null;
function loadScannerOCR(){
 if(window.Tesseract)return Promise.resolve();
 if(!scannerOCRPromise)scannerOCRPromise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  script.onload=()=>window.Tesseract?resolve():reject(Error("Texterkennung nicht verfügbar."));
  script.onerror=()=>reject(Error("Texterkennung konnte nicht geladen werden. Bitte Internetverbindung prüfen."));
  document.head.appendChild(script);
 });
 return scannerOCRPromise;
}
async function scanPhotoFile(file){
 if(!file)return;
 const status=$("scannerStatus"),canvas=$("scannerCanvas");
 status.textContent="Foto wird vorbereitet …";
 try{
  const bitmap=await createImageBitmap(file),ctx=canvas.getContext("2d");
  canvas.width=bitmap.width;canvas.height=bitmap.height;ctx.drawImage(bitmap,0,0);bitmap.close();
  status.textContent="Karte wird gelesen …";
  await loadScannerOCR();
  const result=await window.Tesseract.recognize(canvas,"eng",{logger:m=>{if(m.status==="recognizing text")status.textContent="Texterkennung: "+Math.round((m.progress||0)*100)+" %";}});
  const lines=(result.data.text||"").split(/\\n/).map(x=>x.trim()).filter(x=>x.length>2);
  if(!lines.length)throw Error("Kein Text erkannt. Gib den Kartennamen bitte unten ein.");
  $("scannerQuery").value=lines[0].replace(/[^\\p{L}\\p{N} -]/gu," ").trim();
  status.textContent="Erkannter Text: "+lines.slice(0,3).join(" · ");
  await searchScannerCards($("scannerQuery").value);
 }catch(err){status.textContent="Foto-Erkennung: "+err.message+" Du kannst den Namen auch manuell eingeben.";}
}
async function scanCapturedCard(){
 const video=$("scannerVideo"),canvas=$("scannerCanvas"),status=$("scannerStatus");
 if(!video.videoWidth){status.textContent="Bitte zuerst die Kamera starten.";return;}
 const ctx=canvas.getContext("2d");canvas.width=video.videoWidth;canvas.height=video.videoHeight;ctx.drawImage(video,0,0,canvas.width,canvas.height);
 status.textContent="Karte wird gelesen … Beim ersten Start wird die Texterkennung geladen.";
 try{
  await loadScannerOCR();
  const result=await window.Tesseract.recognize(canvas,"eng",{logger:m=>{if(m.status==="recognizing text")status.textContent="Texterkennung: "+Math.round((m.progress||0)*100)+" %";}});
  const textFound=result.data.text||"";
  const lines=textFound.split(/\n/).map(x=>x.trim()).filter(x=>x.length>2);
  const candidates=[...lines.slice(0,5),...lines].map(x=>x.replace(/[^\p{L}\p{N} -]/gu," ").trim()).filter(Boolean);
  $("scannerQuery").value=candidates[0]||"";
  if(!candidates.length)throw Error("Kein lesbarer Kartenname erkannt. Bitte näher herangehen oder den Namen eingeben.");
  status.textContent="Erkannter Text: "+lines.slice(0,3).join(" · ")+" — suche passende Karten …";
  await searchScannerCards(candidates[0]);
 }catch(err){status.textContent="Erkennung nicht erfolgreich: "+err.message;}
}
async function searchScannerCards(query){
 const status=$("scannerStatus"),out=$("scannerResults");query=String(query||"").trim();
 if(!query){status.textContent="Bitte einen Kartennamen eingeben.";return;}
 status.textContent="Suche „"+query+"“ bei TCGdex …";out.innerHTML="";
 try{
  const r=await fetch("https://api.tcgdex.net/v2/de/cards?name="+encodeURIComponent(query),{cache:"no-store"});
  if(!r.ok)throw Error("TCGdex-Fehler "+r.status);
  const rows=await r.json();
  if(!Array.isArray(rows)||!rows.length){status.textContent="Keine passende deutsche Karte gefunden. Versuche nur den Pokémon-Namen.";return;}
  const matches=rows.slice(0,12);
  out.innerHTML=matches.map(c=>{const img=c.image?c.image+"/low.webp":"";const glurak=/glurak/i.test(c.name||"");return `<article class="catalog-item">${img?'<img loading="lazy" src="'+esc(img)+'" alt="">':'<div class="flame">🃏</div>'}<div class="item-main"><strong>${esc(c.name)}</strong><small>Set-ID: ${esc(c.id.split("-")[0])} · Nr. ${esc(c.localId)}</small><small>${glurak?"Glurak – für deine Sammlung geeignet":"Pokémon-Karte erkannt"}</small></div>${glurak?'<button class="primary" data-scan-import="'+esc(c.id)+'">Zu Sammlung</button>':''}</article>`}).join("");
  status.textContent=matches.length+" mögliche Treffer für „"+query+"“. Bitte Bild, Set und Nummer vergleichen.";
 }catch(err){status.textContent="Suche fehlgeschlagen: "+err.message;}
}
$("startCameraBtn").addEventListener("click",startScannerCamera);\n$("scannerPhotoInput").addEventListener("change",e=>{scanPhotoFile(e.target.files?.[0]);e.target.value="";});
$("stopCameraBtn").addEventListener("click",stopScannerCamera);
$("captureCardBtn").addEventListener("click",scanCapturedCard);
$("searchScannerBtn").addEventListener("click",()=>searchScannerCards($("scannerQuery").value));
$("scannerQuery").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchScannerCards(e.currentTarget.value);}});
$("scannerResults").addEventListener("click",async e=>{
 const b=e.target.closest("[data-scan-import]");if(!b)return;
 const id=b.dataset.scanImport;if(state.cards.some(x=>x.catalogId===id)){b.disabled=true;b.textContent="Erfasst";return;}
 try{
  const r=await fetch("https://api.tcgdex.net/v2/de/cards/"+encodeURIComponent(id));if(!r.ok)throw Error("Kartendetails nicht verfügbar.");
  const c=await r.json();state.cards.push({catalogId:c.id,name:c.name,set:c.set?.name||c.id.split("-")[0],number:c.localId,variant:"Variante prüfen",url:"",owned:false,tcgdexImage:c.image||""});save();render();b.disabled=true;b.textContent="Erfasst";$("scannerStatus").textContent="Glurak wurde in deine Sammlung übernommen. Druckvariante bitte prüfen.";
 }catch(err){$("scannerStatus").textContent=err.message;}
});

if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();refreshCatalog();
