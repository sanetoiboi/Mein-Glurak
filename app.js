const DBKEY="mein-glurak-v1";
const state=JSON.parse(localStorage.getItem(DBKEY)||'{"cards":[],"products":[],"prices":[]}');
const save=()=>localStorage.setItem(DBKEY,JSON.stringify(state));
const $=id=>document.getElementById(id);
const money=v=>Number(v||0).toLocaleString("de-AT",{style:"currency",currency:"EUR"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function render(){
 $("totalCards").textContent=state.cards.length;
 $("ownedCards").textContent=state.cards.filter(x=>x.owned).length;
 const q=$("cardSearch").value.toLowerCase();
 const cards=state.cards.filter(x=>[x.name,x.set,x.variant,x.number].join(" ").toLowerCase().includes(q));
 $("cardList").className="list"+(cards.length?"":" empty");
 $("cardList").innerHTML=cards.length?cards.map((x,i)=>`<article class="item"><div class="flame">🔥</div><div class="item-main"><strong>${esc(x.name)} · ${esc(x.variant)}</strong><small>${esc(x.set)} · Nr. ${esc(x.number)}</small>${x.owned?'<small class="owned">✓ In deinem Besitz</small>':''}</div><button class="danger" data-toggle="${state.cards.indexOf(x)}">${x.owned?"Besitz entfernen":"Besitz markieren"}</button></article>`).join(""):"Noch keine passenden Karten erfasst.";
 $("productList").className="list"+(state.products.length?"":" empty");
 $("productList").innerHTML=state.products.length?state.products.map(x=>`<article class="item"><div class="flame">📦</div><div class="item-main"><strong>${esc(x.name)}</strong><small>${esc(x.set)} · ${esc(x.status)} · Menge ${esc(x.quantity)}</small><small>Kaufpreis: ${money(x.price)}</small></div></article>`).join(""):"Noch keine Produkte erfasst.";
 $("priceList").className="list"+(state.prices.length?"":" empty");
 $("priceList").innerHTML=state.prices.length?[...state.prices].reverse().map(x=>`<article class="item"><div class="item-main"><strong>${esc(x.label)}</strong><small>${new Date(x.date).toLocaleString("de-AT")} · ${esc(x.condition)} · ${esc(x.country)}</small><small>Karte: ${money(x.cardPrice)} · Versand: ${money(x.shipping)}</small></div></article>`).join(""):"Noch keine Preisstände gespeichert.";
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")}));
$("cardSearch").addEventListener("input",render);
$("addCardBtn").onclick=()=>$("cardDialog").showModal();
$("addProductBtn").onclick=()=>$("productDialog").showModal();
$("addPriceBtn").onclick=()=>$("priceDialog").showModal();
$("cardForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget);const x={name:f.get("name").trim(),set:f.get("set").trim(),number:f.get("number").trim(),variant:f.get("variant"),url:f.get("url"),owned:f.has("owned")};const duplicate=state.cards.some(c=>c.name===x.name&&c.set===x.set&&c.number===x.number&&c.variant===x.variant);if(duplicate){alert("Diese identische Kartenvariante ist bereits erfasst.");return}state.cards.push(x);save();e.currentTarget.reset();$("cardDialog").close();render()});
$("productForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget);state.products.push({name:f.get("name").trim(),set:f.get("set").trim(),status:f.get("status"),quantity:Math.max(1,Number(f.get("quantity")||1)),price:String(f.get("price")||"0").replace(",","." )});save();e.currentTarget.reset();$("productDialog").close();render()});
$("priceForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.currentTarget);state.prices.push({label:f.get("label").trim(),cardPrice:String(f.get("cardPrice")).replace(",","."),shipping:String(f.get("shipping")).replace(",","."),condition:f.get("condition"),country:f.get("country"),date:new Date().toISOString()});save();e.currentTarget.reset();$("priceDialog").close();render()});
$("cardList").addEventListener("click",e=>{const b=e.target.closest("[data-toggle]");if(!b)return;const x=state.cards[Number(b.dataset.toggle)];x.owned=!x.owned;save();render()});
if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("./sw.js").catch(()=>{});}
render();