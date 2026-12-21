(function(){
"use strict";
// ---- Ajustes del dueño ----
var WHATSAPP="59173103033";           // número con código de país, sin + ni espacios
var STORE="https://www.novamodas.com";
var EXTRA_OFF=0.20;                   // descuento por cada prenda adicional (0.20 = 20%)
var NO_PROMO=["Zapatillas"];          // categorías que no entran en la promoción
// ---------------------------
var $=function(id){return document.getElementById(id)};
var P=[],byId={};
var st={q:"",gender:"Todos",cat:"Todas",brand:"Todas",size:"Todas",max:0,stock:false,sort:"rec"};
var cart=load("nm-cart",[]);
var sel={size:"",color:""},cur=null,curImg=0;
var SIZE_ORDER=["XS","S","M","L","XL"];

function load(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function bs(n){return "Bs "+Number(n).toLocaleString("es-BO")}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function img(f,w,h){return "https://static.wixstatic.com/media/"+f+"/v1/fit/w_"+w+",h_"+h+",q_85/file.jpg"}
function orig(f){return "https://static.wixstatic.com/media/"+f}
function fallback(el,f){el.onerror=function(){el.onerror=null;el.src=orig(f)}}
function toast(t){var e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){e.hidden=true},2200)}

function sizeSort(a,b){var i=SIZE_ORDER.indexOf(a),j=SIZE_ORDER.indexOf(b);if(i>-1&&j>-1)return i-j;if(i>-1)return -1;if(j>-1)return 1;return a.localeCompare(b,"es",{numeric:true})}
function hasSize(p,s){return p.variants.some(function(v){return v.size===s&&v.stock})}

fetch("products.json").then(function(r){return r.json()}).then(function(d){
  P=d;P.forEach(function(p){byId[p.id]=p});init();
}).catch(function(){$("grid").innerHTML='<p class="nores">No se pudo cargar el catálogo. Recarga la página.</p>'});

function init(){
  var maxP=Math.max.apply(null,P.map(function(p){return p.price}));
  var minP=Math.min.apply(null,P.map(function(p){return p.price}));
  $("max").min=Math.floor(minP/10)*10;$("max").max=Math.ceil(maxP/10)*10;$("max").value=$("max").max;st.max=+$("max").max;
  var brands=["Todas"].concat(uniq(P.map(function(p){return p.brand})).sort());
  $("brand").innerHTML=brands.map(function(b){return '<option value="'+esc(b)+'">'+(b==="Todas"?"Todas":esc(b))+'</option>'}).join("");
  var sizes=uniq([].concat.apply([],P.map(function(p){return p.sizes}))).sort(sizeSort);
  $("size").innerHTML=['<option value="Todas">Todas</option>'].concat(sizes.map(function(s){return '<option value="'+esc(s)+'">'+esc(s)+'</option>'})).join("");
  $("promo").innerHTML="<b>"+Math.round(EXTRA_OFF*100)+"% de descuento en cada prenda adicional.</b> Lleva 2 o más: la de mayor precio va a precio normal. No aplica a zapatillas.";
  drawGenders();drawCats();render();drawCart();route();
  $("q").addEventListener("input",function(e){st.q=e.target.value;render()});
  $("brand").addEventListener("change",function(e){st.brand=e.target.value;render()});
  $("size").addEventListener("change",function(e){st.size=e.target.value;render()});
  $("sort").addEventListener("change",function(e){st.sort=e.target.value;render()});
  $("max").addEventListener("input",function(e){st.max=+e.target.value;render()});
  $("stock").addEventListener("change",function(e){st.stock=e.target.checked;render()});
  $("reset").addEventListener("click",reset);
  $("genders").addEventListener("click",function(e){var b=e.target.closest("[data-g]");if(!b)return;st.gender=b.dataset.g;drawGenders();drawCats();render()});
  $("cats").addEventListener("click",function(e){var b=e.target.closest("[data-c]");if(!b)return;st.cat=b.dataset.c;drawCats();render()});
  $("grid").addEventListener("click",function(e){var c=e.target.closest("[data-id]");if(c)openP(+c.dataset.id)});
  $("grid").addEventListener("keydown",function(e){if(e.key==="Enter"){var c=e.target.closest("[data-id]");if(c)openP(+c.dataset.id)}});
  $("mclose").addEventListener("click",closeP);
  $("modal").addEventListener("click",function(e){if(e.target===$("modal"))closeP()});
  $("cartbtn").addEventListener("click",function(){$("drawer").hidden=false;drawCart()});
  $("dclose").addEventListener("click",function(){$("drawer").hidden=true});
  $("drawer").addEventListener("click",function(e){if(e.target===$("drawer"))$("drawer").hidden=true});
  $("dclear").addEventListener("click",function(){cart=[];save("nm-cart",cart);drawCart()});
  $("dlist").addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b)return;var it=cart[+b.dataset.k];if(!it)return;it.qty+=b.dataset.d==="+"?1:-1;if(it.qty<1)cart.splice(+b.dataset.k,1);save("nm-cart",cart);drawCart()});
  $("madd").addEventListener("click",addCur);
  $("mshare").addEventListener("click",function(){var u=location.href;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){toast("Enlace copiado")},function(){toast("Copia el enlace de la barra del navegador")})});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(!$("modal").hidden)closeP();else $("drawer").hidden=true}});
  addEventListener("hashchange",route);
}
function uniq(a){return a.filter(function(x,i){return x&&a.indexOf(x)===i})}
function reset(){st={q:"",gender:"Todos",cat:"Todas",brand:"Todas",size:"Todas",max:+$("max").max,stock:false,sort:"rec"};
  $("q").value="";$("brand").value="Todas";$("size").value="Todas";$("sort").value="rec";$("max").value=$("max").max;$("stock").checked=false;drawGenders();drawCats();render()}

function drawGenders(){
  $("genders").innerHTML=["Todos","Mujer","Hombre","Unisex"].map(function(g){return '<button class="seg" type="button" data-g="'+g+'" aria-pressed="'+(st.gender===g)+'">'+g+'</button>'}).join("");
}
function drawCats(){
  var base=P.filter(function(p){return st.gender==="Todos"||p.gender===st.gender});
  var cats=uniq(base.map(function(p){return p.cat})).sort(function(a,b){return base.filter(function(p){return p.cat===b}).length-base.filter(function(p){return p.cat===a}).length});
  if(st.cat!=="Todas"&&cats.indexOf(st.cat)<0)st.cat="Todas";
  $("cats").innerHTML=[["Todas",base.length]].concat(cats.map(function(c){return [c,base.filter(function(p){return p.cat===c}).length]})).map(function(x){
    return '<button class="chip" type="button" data-c="'+esc(x[0])+'" aria-pressed="'+(st.cat===x[0])+'">'+esc(x[0])+'<small>'+x[1]+'</small></button>'}).join("");
}
function filtered(){
  var q=norm(st.q.trim());
  var L=P.filter(function(p){
    if(st.gender!=="Todos"&&p.gender!==st.gender)return false;
    if(st.cat!=="Todas"&&p.cat!==st.cat)return false;
    if(st.brand!=="Todas"&&p.brand!==st.brand)return false;
    if(st.size!=="Todas"&&!hasSize(p,st.size))return false;
    if(p.price>st.max)return false;
    if(st.stock&&!p.inStock)return false;
    if(q&&norm(p.name+" "+p.brand+" "+p.cat+" "+p.colors.join(" ")).indexOf(q)<0)return false;
    return true});
  var s=st.sort;
  if(s==="asc")L.sort(function(a,b){return a.price-b.price});
  else if(s==="desc")L.sort(function(a,b){return b.price-a.price});
  else if(s==="disc")L.sort(function(a,b){return b.pct-a.pct||a.price-b.price});
  else if(s==="az")L.sort(function(a,b){return a.name.localeCompare(b.name,"es")});
  return L;
}
function render(){
  var L=filtered();
  $("count").textContent=L.length+" de "+P.length+" productos";
  $("maxv").textContent=bs(st.max);
  $("grid").innerHTML=L.length?L.map(card).join(""):'<p class="nores">No hay productos con esos filtros. Prueba quitar alguno.</p>';
  Array.prototype.forEach.call($("grid").querySelectorAll("img[data-f]"),function(i){fallback(i,i.dataset.f)});
}
function card(p){
  var sz=p.sizes.length?'<p class="sz">Tallas: '+esc(uniq(p.variants.filter(function(v){return v.stock}).map(function(v){return v.size})).sort(sizeSort).slice(0,6).join(" · ")||"consultar")+'</p>':"";
  var im=p.images,a=im[0],b=im[1];
  return '<article class="card'+(p.inStock?"":" sold")+'" data-id="'+p.id+'" tabindex="0" role="button" aria-label="'+esc(p.name)+', '+bs(p.price)+'">'+
    '<div class="photo"><img src="'+img(a,500,625)+'" data-f="'+a+'" alt="'+esc(p.name)+'" loading="lazy">'+
    (b?'<img class="b" src="'+img(b,500,625)+'" data-f="'+b+'" alt="" loading="lazy">':"")+
    (p.pct?'<span class="badge">-'+p.pct+'%</span>':"")+(p.ribbon?'<span class="rib">'+esc(p.ribbon)+'</span>':"")+'</div>'+
    '<div class="body"><p class="brand">'+esc(p.brand)+'</p><h3>'+esc(p.name)+'</h3>'+sz+
    '<p class="prices"><strong>'+bs(p.price)+'</strong>'+(p.was?'<s>'+bs(p.was)+'</s>':"")+'</p>'+
    (promoOn(p)?'<p class="extra">Prenda adicional: <b>'+bs(extraPrice(p))+'</b></p>':"")+'</div></article>';
}

// ---- ficha de producto ----
function openP(id){if(location.hash!=="#producto-"+id)location.hash="producto-"+id;else route()}
function route(){
  var m=/^#producto-(\d+)$/.exec(location.hash);
  if(m&&byId[+m[1]])showP(byId[+m[1]]);else if(!$("modal").hidden)hideP();
}
function closeP(){if(/^#producto-/.test(location.hash)){history.pushState("",document.title,location.pathname+location.search);}hideP()}
function hideP(){$("modal").hidden=true;document.body.style.overflow="";cur=null}
function showP(p){
  cur=p;sel={size:"",color:""};curImg=0;
  $("mbrand").textContent=p.brand;$("mtitle").textContent=p.name;
  $("mprices").innerHTML='<strong>'+bs(p.price)+'</strong>'+(p.was?' <s>'+bs(p.was)+'</s> <span class="badge" style="position:static;margin-left:6px">-'+p.pct+'%</span>':"");
  $("mstore").href=p.url||STORE;
  $("mpromo").textContent=promoOn(p)?"Si la llevas como prenda adicional: "+bs(extraPrice(p))+" ("+Math.round(EXTRA_OFF*100)+"% menos).":"";
  drawGallery();drawOpts();
  $("modal").hidden=false;document.body.style.overflow="hidden";
  document.title=p.name+" · Catálogo Novamodas";
}
function drawGallery(){
  var f=cur.images[curImg];var big=$("mbig");big.src=img(f,800,1000);fallback(big,f);big.alt=cur.name;
  $("mthumbs").innerHTML=cur.images.length>1?cur.images.map(function(x,i){return '<button type="button" data-i="'+i+'" aria-label="Foto '+(i+1)+'" aria-current="'+(i===curImg)+'"><img src="'+img(x,120,150)+'" alt="" loading="lazy" data-f="'+x+'"></button>'}).join(""):"";
  Array.prototype.forEach.call($("mthumbs").querySelectorAll("img"),function(i){fallback(i,i.dataset.f)});
  Array.prototype.forEach.call($("mthumbs").querySelectorAll("button"),function(b){b.onclick=function(){curImg=+b.dataset.i;drawGallery()}});
}
function drawOpts(){
  var p=cur,h="";
  function group(name,list,key){
    h+='<fieldset class="opt"><legend>'+name+'</legend><div class="opts">'+list.map(function(v){
      var ok=p.variants.some(function(x){return x.stock&&x[key]===v&&(key==="size"?(!sel.color||x.color===sel.color):(!sel.size||x.size===sel.size))});
      return '<button type="button" class="o" data-k="'+key+'" data-v="'+esc(v)+'" aria-pressed="'+(sel[key]===v)+'"'+(ok?"":" disabled")+'>'+esc(v)+'</button>'}).join("")+'</div></fieldset>'}
  if(p.sizes.length)group("Talla",p.sizes.slice().sort(sizeSort),"size");
  if(p.colors.length)group("Color",p.colors,"color");
  if(!p.inStock)h+='<p class="err">Agotado por ahora. Escríbenos y te avisamos cuando vuelva.</p>';
  $("mopts").innerHTML=h;$("merr").hidden=true;
  Array.prototype.forEach.call($("mopts").querySelectorAll(".o"),function(b){b.onclick=function(){var k=b.dataset.k;sel[k]=sel[k]===b.dataset.v?"":b.dataset.v;drawOpts()}});
  $("madd").disabled=!p.inStock;
  $("mwa").href=wa("Hola Novamodas, me interesa: "+p.name+(p.brand?" ("+p.brand+")":"")+" — "+bs(p.price)+(sel.size?", talla "+sel.size:"")+(sel.color?", color "+sel.color:"")+".\n"+(p.url||STORE));
}
function need(){
  var p=cur;if(p.sizes.length&&!sel.size)return "Elige una talla.";if(p.colors.length&&!sel.color)return "Elige un color.";
  if(p.variants.length&&!p.variants.some(function(v){return v.stock&&(!sel.size||v.size===sel.size)&&(!sel.color||v.color===sel.color)}))return "Esa combinación está agotada.";
  return "";
}
function addCur(){
  var e=need();if(e){$("merr").textContent=e;$("merr").hidden=false;return}
  var key=cur.id+"|"+sel.size+"|"+sel.color;
  var it=cart.filter(function(x){return x.key===key})[0];
  if(it)it.qty++;else cart.push({key:key,id:cur.id,size:sel.size,color:sel.color,qty:1});
  save("nm-cart",cart);drawCart();toast("Agregado a tu pedido");
}
// ---- pedido ----
function wa(text){return "https://wa.me/"+WHATSAPP+"?text="+encodeURIComponent(text)}
function promoOn(p){return NO_PROMO.indexOf(p.cat)<0}
function extraPrice(p){return p.price-Math.round(p.price*EXTRA_OFF)}
function pricing(){
  var units=[],res=cart.map(function(){return {full:0,paid:0,extra:0}});
  cart.forEach(function(it,k){var p=byId[it.id];for(var i=0;i<it.qty;i++){units.push({k:k,p:p.price,e:promoOn(p)});res[k].full+=p.price;res[k].paid+=p.price}});
  units.filter(function(u){return u.e}).sort(function(a,b){return b.p-a.p}).slice(1).forEach(function(u){
    res[u.k].paid-=Math.round(u.p*EXTRA_OFF);res[u.k].extra++});
  return res;
}
function drawCart(){
  cart=cart.filter(function(i){return byId[i.id]});
  var n=cart.reduce(function(a,i){return a+i.qty},0);
  $("cartn").textContent=n;
  var pr=pricing(),total=0,full=0,lines=[],elig=0;
  $("dlist").innerHTML=cart.map(function(it,k){
    var p=byId[it.id],r=pr[k];total+=r.paid;full+=r.full;if(promoOn(p))elig+=it.qty;
    var v=[it.size&&"Talla "+it.size,it.color].filter(Boolean).join(" · ");
    var cost=r.extra?'<s>'+bs(r.full)+'</s> <b>'+bs(r.paid)+'</b>':bs(r.paid);
    lines.push("• "+it.qty+" × "+p.name+(v?" ("+v+")":"")+" — "+bs(r.paid)+(r.extra?" (incluye "+r.extra+" prenda adicional con "+Math.round(EXTRA_OFF*100)+"% menos)":""));
    return '<li><img src="'+img(p.images[0],120,150)+'" alt=""><div><div class="n">'+esc(p.name)+'</div><div class="v">'+esc(v)+(v?' · ':'')+cost+'</div></div>'+
      '<div class="qty"><button type="button" data-k="'+k+'" data-d="-" aria-label="Quitar uno">−</button><span>'+it.qty+'</span><button type="button" data-k="'+k+'" data-d="+" aria-label="Agregar uno">+</button></div></li>'}).join("");
  $("dempty").hidden=cart.length>0;$("dtotal").textContent=bs(total);
  var saved=full-total,sv=$("dsave");
  if(saved>0){sv.textContent="Ahorras "+bs(saved)+" por llevar más de una prenda.";sv.hidden=false}
  else if(elig===1){sv.textContent="Agrega otra prenda y paga "+Math.round(EXTRA_OFF*100)+"% menos en cada prenda adicional.";sv.hidden=false}
  else sv.hidden=true;
  var s=$("dsend");s.style.pointerEvents=cart.length?"":"none";s.style.opacity=cart.length?"":".5";
  s.href=cart.length?wa("Hola Novamodas, quiero hacer este pedido:\n"+lines.join("\n")+"\n\nTotal: "+bs(total)+(saved>0?" (ahorro de "+bs(saved)+" por prendas adicionales)":"")+"\n¿Me confirman disponibilidad y envío? Gracias."):"#";
}
})();
