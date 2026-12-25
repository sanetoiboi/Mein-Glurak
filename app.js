const DBKEY="mein-glurak-v1",CATALOGKEY="mein-glurak-catalog-de-v1";
const state=JSON.parse(localStorage.getItem(DBKEY)||'{"cards":[],"products":[],"prices":[]}');
const $=id=>document.getElementById(id),save=()=>localStorage.setItem(DBKEY,JSON.stringify(state));
const money=v=>Number(v||0).toLocaleString("de-AT",{style:"currency",currency:"EUR"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let catalog=JSON.parse(localStorage.getItem(CATALOGKEY)||"[]");
const imageSrc=image=>{if(!image)return "";return /\.(avif|webp|png|jpe?g)(\?.*)?$/i.test(image)?image:image.replace(/\/$/,"")+"/high.webp";};
function render(){
 $("totalCards").textContent=state.cards.length;$("ownedCards").textContent=state.cards.filter(x=>x.owned).length;
 const q=$("cardSearch").value.toLowerCase(),cards=state.cards.filter(x=>[x.name,x.set,x.variant,x.number].join(" ").toLowerCase().includes(q));
 $("cardList").className="list"+(cards.length?"":" empty");
 $("cardList").innerHTML=cards.length?cards.map(x=>`<article class="item">${x.tcgdexImage?'<img class="card-thumb" loading="lazy" src="'+esc(imageSrc(x.tcgdexImage))+'" alt="'+esc(x.name)+'">':'<div class="flame">🔥</div>'}<div class="item-main"><strong>${esc(x.name)} · ${esc(x.variant)}</strong><small>${esc(x.set)} · Nr. ${esc(x.number)}</small>${x.owned?'<small class="owned">✓ In deinem Besitz</small>':''}</div><button class="danger" data-toggle="${state.cards.indexOf(x)}">${x.owned?"Besitz entfernen":"Besitz markieren"}</button></article>`).join(""):"Noch keine passenden Karten erfasst.";
 $("productList").className="list"+(state.products.length?"":" empty");
 $("productList").innerHTML=state.products.length?state.products.map(x=>`<article class="item"><div class="flame">📦</div><div class="item-main"><strong>${esc(x.name)}</strong><small>${esc(x.set)} · ${esc(x.status)} · Menge ${esc(x.quantity)}</small><small>Kaufpreis: ${money(x.price)}</small></div></article>`).join(""):"Noch keine Produkte erfasst.";
 $("priceList").className="list"+(state.prices.length?"":" empty");
 $("priceList").innerHTML=state.prices.length?[...state.prices].reverse().map(x=>`<article class="item"><div class="item-main"><strong>${esc(x.label)}</strong><small>${new Date(x.date).toLocaleString("de-AT")} · ${esc(x.condition)} · ${esc(x.country)}</small><small>Karte: ${money(x.cardPrice)} · Versand: ${money(x.shipping)}</small></div></article>`).join(""):"Noch keine Preisstände gespeichert.";
 renderCatalog();
 renderVariants();
}
function renderCatalog(){
 const imageOwners=new Map();
 $("catalogList").innerHTML=catalog.map(c=>{
  const added=state.cards.some(x=>x.catalogId===c.id),rawImage=c.imageUrl||c.image,imageKey=rawImage?String(rawImage).replace("/high.webp","").replace("/low.webp",""):"",ownerKey=String(c.setId||c.setName)+"|"+imageKey;
  let img=imageSrc(rawImage);
  if(imageKey&&imageOwners.has(ownerKey)&&imageOwners.get(ownerKey)!==String(c.localId))img="";
  else if(imageKey)imageOwners.set(ownerKey,String(c.localId));
  const refs=(variantReference||[]).filter(v=>v.Id===c.id),variants=[...new Set(refs.map(v=>v.Variant).filter(Boolean))];
  const apiVariants=Object.entries(c.variants||{}).filter(([,yes])=>yes).map(([name])=>({normal:"Normal",reverse:"Reverse Holo",holo:"Holo",firstEdition:"1. Edition",wPromo:"Promo"}[name]||name));
  const shown=[...new Set([...apiVariants,...variants])];
  const refLine=shown.length?'<small>Bekannte Drucke: '+esc(shown.join(", "))+'</small>':"";
  return `<article class="catalog-item">${img?'<img loading="lazy" src="'+esc(img)+'" onerror="if(!this.dataset.retry){this.dataset.retry=1;this.src=this.src.replace(\'/high.webp\',\'/low.webp\')}else{this.style.display=\'none\'}" alt="">':'<div class="flame">🔥</div>'}<div class="item-main"><strong>${esc(c.name)}</strong><small>${esc(c.setName||c.setId)} · Nr. ${esc(c.localId)}</small><small>${esc(c.source||"TCGdex")} · Deutsch</small>${c.rarity?'<small>'+esc(c.rarity)+'</small>':""}${refLine}</div><button class="primary" data-import="${esc(c.id)}" ${added?"disabled":""}>${added?"Erfasst":"+ Hinzufügen"}</button></article>`;
 }).join("");
}
async function refreshCatalog(){
 const status=$("catalogStatus"),btn=$("refreshCatalogBtn");status.textContent="Suche deutsche Glurak-Karten bei TCGdex …";btn.disabled=true;
 try{
  const r=await fetch("https://api.tcgdex.net/v2/de/cards?name=Glurak",{cache:"no-store"});if(!r.ok)throw Error("TCGdex-Fehler "+r.status);
  const rows=await r.json(),base=rows.filter(x=>/glurak/i.test(x.name||""));if(!base.length){if(catalog.length){status.textContent="Die Datenquelle lieferte keine Karten. Dein gespeicherter Katalog bleibt erhalten.";renderCatalog();return;}throw Error("Die Datenquelle lieferte keine Glurak-Karten.");}
  const detail=await Promise.all(base.map(async x=>{const item={id:x.id,name:x.name,localId:x.localId,setId:x.id.split("-")[0],setName:x.id.split("-")[0],image:x.image||"",variants:{}};try{const d=await fetch("https://api.tcgdex.net/v2/de/cards/"+encodeURIComponent(x.id));if(d.ok){const v=await d.json();item.setName=v.set?.name||item.setName;item.image=v.image||item.image;item.variants=v.variants||{};item.variantsDetailed=v.variants_detailed||[];item.rarity=v.rarity||"";}}catch{}return item;}));
  catalog=detail.sort((x,y)=>x.setName.localeCompare(y.setName,"de")||x.localId.localeCompare(y.localId,"de",{numeric:true}));
  try{
   const cc=await fetch("https://pokemon.cardcorpus.com/v1/pokemon-cards/german/6.json",{cache:"no-store"});
   if(cc.ok){
    const data=await cc.json(),extra=(data.cards||[]).filter(x=>x.language==="de"&&x.species?.some(s=>Number(s.id)===6)).map(x=>({
     id:"cc:"+x.set+":"+x.id,name:x.name,setId:x.set,setName:x.set.split("/").pop().replace(/-/g," ").replace(/\b\w/g,m=>m.toUpperCase()),
     localId:x.number?.printed||x.id,imageUrl:x.picture?.front?.image?"https://img.cardcorpus.com/s1/480/"+x.picture.front.image+".avif":"",
     source:"CardCorpus",variant:"Standard"
    }));
    const byId=new Map(catalog.map(x=>[x.id,x]));
    // Sprach-Dubletten zwischen Quellen zusammenführen: gleicher Kartenname + gleiche Sammlernummer.
    // Der TCGdex-Eintrag bleibt bevorzugt, damit der deutsche Setname angezeigt wird.
    const cardKey=x=>[String(x.name||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,""),String(x.localId||"").toLowerCase().replace(/\\s/g,"")].join("|");
    const knownCards=new Set([...byId.values()].map(cardKey));
    for(const x of extra){
     if(byId.has(x.id)||knownCards.has(cardKey(x)))continue;
     byId.set(x.id,x);knownCards.add(cardKey(x));
    }
    catalog=[...byId.values()].sort((a,b)=>a.setName.localeCompare(b.setName,"de")||a.localId.localeCompare(b.localId,"de",{numeric:true}));
    status.textContent="Aktualisiert: TCGdex + CardCorpus · "+catalog.length+" Katalogeinträge (CardCorpus ergänzt "+extra.length+" deutsche Glurak-Karten).";
   }else status.textContent="TCGdex aktualisiert; CardCorpus derzeit nicht erreichbar.";
  }catch{status.textContent="TCGdex aktualisiert; CardCorpus-Abgleich derzeit nicht möglich.";}
  localStorage.setItem(CATALOGKEY,JSON.stringify(catalog));renderCatalog();
  if(!status.textContent.startsWith("Aktualisiert: TCGdex"))status.textContent="Aktualisiert: "+new Date().toLocaleString("de-AT")+" · "+catalog.length+" deutsche Glurak-Karten. Zusätzlicher Abgleich nicht vollständig.";
 }catch(e){status.textContent=catalog.length?"Offline: gespeicherter Katalog wird angezeigt. Aktualisierung nicht möglich.":"Katalog konnte nicht geladen werden: "+e.message;renderCatalog();}
 finally{btn.disabled=false;}
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")}));
$("cardSearch").addEventListener("input",render);$("addCardBtn").onclick=()=>$("cardDialog").showModal();$("addProductBtn").onclick=()=>$("productDialog").showModal();$("addPriceBtn").onclick=()=>$("priceDialog").showModal();$("refreshCatalogBtn").onclick=refreshCatalog;
$("catalogList").addEventListener("click",e=>{const b=e.target.closest("[data-import]");if(!b)return;const c=catalog.find(x=>x.id===b.dataset.import);if(!c||state.cards.some(x=>x.catalogId===c.id))return;state.cards.push({catalogId:c.id,name:c.name,set:c.setName,number:c.localId,variant:"Variante prüfen",url:"",owned:false,tcgdexImage:c.imageUrl||c.image});save();render();});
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


if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});

const VARIANTKEY="mein-glurak-international-variants-v1";
let variantReference=JSON.parse(localStorage.getItem(VARIANTKEY)||"[]");
function renderVariants(){
 const q=($("variantsSearch")?.value||"").toLowerCase();
 const rows=variantReference.filter(x=>[x.Series,x.Set,x.Id,x.Number,x.Name,x.Variant,x.Rarity].join(" ").toLowerCase().includes(q));
 $("variantsList").innerHTML=rows.slice(0,100).map(x=>'<article class="catalog-item"><div class="item-main"><strong>'+esc(x.Name)+' · '+esc(x.Variant)+'</strong><small>'+esc(x.Series)+' · '+esc(x.Set)+' · Nr. '+esc(x.Number)+'</small><small>'+esc(x.Rarity)+' · '+esc(x.Locale)+'</small></div></article>').join("")+(rows.length>100?'<p class="muted">Weitere '+(rows.length-100)+' Treffer. Suche eingrenzen.</p>':"");
}
function parseCSV(source){
 const lines=source.replace(/^\\uFEFF/,"").split(/\\r?\\n/).filter(line=>line.trim());
 if(!lines.length)return [];
 const headers=lines.shift().split(";").map(h=>h.trim().replace(/^"|"$/g,""));
 return lines.map(line=>{
  const values=line.split(";").map(v=>v.trim().replace(/^"|"$/g,""));
  const item=Object.fromEntries(headers.map((h,i)=>[h,values[i]||""]));
  return item;
 }).filter(x=>x.Id&&x.Name).map(x=>({Locale:x.Locale,Series:x.Series,Set:x.Set,Id:x.Id,Number:x.Number,Name:x.Name,Variant:x.Variant,Rarity:x.Rarity,Illustrator:x.Illustrator}));
}
$("importVariantsBtn").addEventListener("click",e=>{e.preventDefault();$("variantsStatus").textContent="Bitte tippe unten auf „Datei auswählen“."; $("variantsFile").focus();});
$("variantsFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
  const text=bytes[0]===255&&bytes[1]===254?new TextDecoder("utf-16le").decode(buffer):bytes[0]===254&&bytes[1]===255?new TextDecoder("utf-16be").decode(buffer):new TextDecoder("utf-8").decode(buffer);
  const rows=parseCSV(text);if(!rows.length)throw Error("Keine Kartenvarianten gefunden.");
  variantReference=rows;localStorage.setItem(VARIANTKEY,JSON.stringify(rows));
  $("variantsStatus").textContent=rows.length+" Varianten geladen. Persönliche Mengen, Preise und Notizen wurden ignoriert.";
  renderVariants();
 }catch(err){$("variantsStatus").textContent="CSV konnte nicht gelesen werden: "+err.message;}
 finally{e.target.value="";}
});
$("variantsSearch").addEventListener("input",renderVariants);

render();refreshCatalog();
