var state = { q:"", cls:"all", brand:null, sort:"name", compare:[] };
function fmt(n){ return n.toLocaleString("en-US"); }
function renderBrands(){
  document.getElementById("brandGrid").innerHTML = BRANDS.map(function(b){
    return '<button class="brand" data-brand="'+b.name+'" aria-pressed="'+(state.brand===b.name)+'">'
      + '<span class="tag">'+b.tag+'</span>'
      + '<span class="bname">'+b.name+' <span class="go">→</span></span>'
      + '<span class="meta" style="display:block">'+b.meta+'</span>'
      + '<span class="models" style="display:block"><strong>Trucks:</strong> '+b.models+'</span>'
      + '<span style="display:block;color:var(--muted);margin-top:8px">'+b.note+'</span>'
      + '</button>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".brand"), function(el){
    el.addEventListener("click", function(){
      var b = el.getAttribute("data-brand");
      state.brand = (state.brand === b) ? null : b;
      renderBrands(); renderTrucks();
      document.getElementById("lineup").scrollIntoView({behavior:"smooth"});
    });
  });
}
function filtered(){
  var list = TRUCKS.filter(function(t){
    if (state.brand && t.brand !== state.brand) return false;
    if (state.cls !== "all" && t.cls !== state.cls) return false;
    if (state.q){
      var hay = (t.name+" "+t.brand+" "+t.cls+" "+t.fuel+" "+t.best).toLowerCase();
      if (hay.indexOf(state.q) === -1) return false;
    }
    return true;
  });
  if (state.sort === "tow") list.sort(function(a,b){return b.tow-a.tow;});
  else if (state.sort === "payload") list.sort(function(a,b){return b.payload-a.payload;});
  else list.sort(function(a,b){return a.name.localeCompare(b.name);});
  return list;
}
function renderTrucks(){
  var list = filtered();
  document.getElementById("count").textContent = list.length + " of " + TRUCKS.length + " trucks" + (state.brand ? " · " + state.brand + " only (tap the brand again to clear)" : "");
  document.getElementById("emptyState").hidden = list.length > 0;
  document.getElementById("truckGrid").innerHTML = list.map(function(t){
    var inCmp = state.compare.indexOf(t.name) !== -1;
    var media = t.img
      ? '<button class="photo" data-img="'+t.img+'" data-cap="'+t.name+' — photo" aria-label="Enlarge photo of '+t.name+'"><img src="'+t.img+'" alt="'+t.alt+'" loading="lazy" /></button>'
      : '<div class="noimg"><span class="ns">'+t.brand+' · '+t.cls+'</span><span class="nm">'+t.name.replace(t.brand+" ","")+'</span></div>';
    return '<article class="card">' + media
      + '<div class="body">'
      + '<div><div class="brandline">'+t.brand+'</div><h3>'+t.name+'</h3></div>'
      + '<div class="badges"><span class="badge">'+t.cls+'</span><span class="badge'+(t.cls==="Electric"?' ev':'')+'">'+t.fuel+'</span>'
      + (t.note ? '<span class="badge">'+t.note+'</span>' : '') + '</div>'
      + '<div class="specs"><div class="spec"><b>'+fmt(t.tow)+' lb</b><span>Max towing</span></div>'
      + '<div class="spec"><b>'+fmt(t.payload)+' lb</b><span>Max payload</span></div></div>'
      + '<p class="best">'+t.best+'</p>'
      + '<div class="foot"><button class="cmp-btn" data-cmp="'+t.name+'" aria-pressed="'+inCmp+'">'+(inCmp ? '✓ In compare list' : '+ Add to compare')+'</button></div>'
      + '</div></article>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-cmp]"), function(el){
    el.addEventListener("click", function(){ toggleCompare(el.getAttribute("data-cmp")); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-img]"), function(el){
    el.addEventListener("click", function(){
      openLightbox(el.getAttribute("data-img"), el.getAttribute("data-cap"));
    });
  });
  renderTray();
}
document.getElementById("q").addEventListener("input", function(e){ state.q = e.target.value.trim().toLowerCase(); renderTrucks(); });
document.getElementById("sort").addEventListener("change", function(e){ state.sort = e.target.value; renderTrucks(); });
Array.prototype.forEach.call(document.querySelectorAll("#classPills .pill"), function(el){
  el.addEventListener("click", function(){
    state.cls = el.getAttribute("data-class");
    Array.prototype.forEach.call(document.querySelectorAll("#classPills .pill"), function(p){ p.setAttribute("aria-pressed", p===el ? "true" : "false"); });
    renderTrucks();
  });
});
