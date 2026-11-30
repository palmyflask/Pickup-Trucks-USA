var BRANDS = [
  {name:"Ford", tag:"American · Est. 1903", meta:"Dearborn, Michigan — Ford Motor Company", models:"Maverick · Ranger · F-150 · F-150 Lightning · Super Duty", note:"The F-Series has been America's best-selling truck line for nearly five decades."},
  {name:"Chevrolet", tag:"American · Est. 1911", meta:"Detroit, Michigan — General Motors", models:"Colorado · Silverado 1500 · Silverado HD · Silverado EV", note:"Chevy built some of the first factory pickups and still fields a truck in every class."},
  {name:"GMC", tag:"American · Est. 1911", meta:"Detroit, Michigan — General Motors", models:"Canyon · Sierra 1500 · Sierra HD · Sierra EV · Hummer EV", note:"GM's premium truck brand — Denali luxury up top, and the electric Hummer flagship."},
  {name:"Ram", tag:"American · Est. 2010*", meta:"Auburn Hills, Michigan — Stellantis", models:"Ram 1500 · Ram 2500 · Ram 3500", note:"Split from Dodge in 2010 to focus purely on trucks. Famous for Cummins diesel torque. *Ram trucks date to the Dodge era, decades earlier."},
  {name:"Toyota", tag:"Japanese · US-built", meta:"US HQ Plano, Texas — Tundra built in San Antonio, TX", models:"Tacoma · Tundra", note:"The Tacoma owns the midsize class, and both Toyota trucks are assembled in Texas."},
  {name:"Nissan", tag:"Japanese · US-built", meta:"US HQ Franklin, Tennessee — Frontier built in Canton, MS", models:"Frontier · Titan (through 2024)", note:"The Frontier carries Nissan's truck line forward with a standard V6 and honest, simple spec."},
  {name:"Honda", tag:"Japanese · US-built", meta:"Ridgeline built in Lincoln, Alabama", models:"Ridgeline", note:"One truck, done Honda's way: unibody comfort, a dual-action tailgate, and an in-bed trunk."},
  {name:"Hyundai", tag:"Korean · US-built", meta:"Santa Cruz built in Montgomery, Alabama", models:"Santa Cruz", note:"Hyundai's 'Sport Adventure Vehicle' — a Tucson-based unibody pickup with a lockable in-bed trunk."},
  {name:"Jeep", tag:"American · Est. 1941", meta:"Toledo, Ohio — Stellantis", models:"Gladiator", note:"A Wrangler with a bed: removable top and doors, solid axles, and serious trail hardware."},
  {name:"Rivian", tag:"American EV · Est. 2009", meta:"Irvine, California — built in Normal, Illinois", models:"R1T", note:"The first modern electric adventure truck, with a gear tunnel and camp kitchen roots."},
  {name:"Tesla", tag:"American EV · Est. 2003", meta:"Austin, Texas — Cybertruck built at Giga Texas", models:"Cybertruck", note:"Stainless steel, steer-by-wire, and the most polarizing shape ever put on a pickup."}
];

var TRUCKS = [
  {name:"Ford Maverick", brand:"Ford", cls:"Compact", fuel:"Hybrid / Gas", tow:4000, payload:1500, img:"images/image-02.jpg", alt:"Light blue Ford Maverick compact pickup truck driving on a road", best:"The affordable, 40-mpg-hybrid city truck with a bed for weekend projects."},
  {name:"Hyundai Santa Cruz", brand:"Hyundai", cls:"Compact", fuel:"Gas / Turbo Gas", tow:5000, payload:1410, img:"images/image-03.jpg", alt:"Gray-green Hyundai Santa Cruz compact pickup truck in a desert landscape at sunset", best:"The Maverick's only direct rival — SUV comfort, a lockable bed cover, and up to 5,000 lb towing with the turbo engine."},
  {name:"Honda Ridgeline", brand:"Honda", cls:"Midsize", fuel:"Gas V6", tow:5000, payload:1583, best:"The smoothest-riding truck on sale — unibody, with an in-bed trunk and dual-action tailgate."},
  {name:"Nissan Frontier", brand:"Nissan", cls:"Midsize", fuel:"Gas V6", tow:7150, payload:1620, best:"A back-to-basics midsize with a standard 310-hp V6 and a PRO-4X off-road trim."},
  {name:"Toyota Tacoma", brand:"Toyota", cls:"Midsize", fuel:"Turbo / Hybrid", tow:6500, payload:1705, img:"images/image-04.jpg", alt:"Silver Toyota Tacoma pickup truck on a dirt road with mountains behind it", best:"The midsize sales king — legendary resale and the TRD Pro / Trailhunter off-road trims."},
  {name:"Ford Ranger", brand:"Ford", cls:"Midsize", fuel:"Turbo Gas", tow:7500, payload:1805, best:"Global-proven midsize; the Ranger Raptor brings Baja-ready suspension to the class."},
  {name:"Chevrolet Colorado", brand:"Chevrolet", cls:"Midsize", fuel:"Turbo Gas", tow:7700, payload:1684, best:"One strong turbo engine across the range, plus the rock-crawling ZR2 Bison."},
  {name:"GMC Canyon", brand:"GMC", cls:"Midsize", fuel:"Turbo Gas", tow:7700, payload:1640, best:"The Colorado's upscale twin, with the AT4X for trails and Denali for the highway."},
  {name:"Jeep Gladiator", brand:"Jeep", cls:"Midsize", fuel:"Gas V6", tow:7700, payload:1725, img:"images/image-05.jpg", alt:"Red Jeep Gladiator pickup truck driving on a dusty desert trail", best:"The only convertible pickup — roof and doors come off, solid axles stay on."},
  {name:"Nissan Titan", brand:"Nissan", cls:"Full-size", fuel:"Gas V8", tow:9660, payload:1710, note:"Final model year: 2024", best:"A traditional V8 full-sizer, sold through 2024 — a used-market favorite for value."},
  {name:"Rivian R1T", brand:"Rivian", cls:"Electric", fuel:"Electric", tow:11000, payload:1764, img:"images/image-06.jpg", alt:"Silver Rivian R1T electric pickup truck in a desert landscape", best:"Quad- and dual-motor adventure truck with a gear tunnel and up to ~420 miles of range."},
  {name:"Tesla Cybertruck", brand:"Tesla", cls:"Electric", fuel:"Electric", tow:11000, payload:2500, img:"images/image-07.jpg", alt:"Tesla Cybertruck electric pickup in dramatic studio lighting", best:"Stainless-steel wedge with steer-by-wire, a powered tonneau, and supercar-quick Cyberbeast trim."},
  {name:"Ram 1500", brand:"Ram", cls:"Full-size", fuel:"Turbo Gas / Hybrid", tow:11550, payload:2300, img:"images/image-08.jpg", alt:"Silver Ram 1500 pickup truck on gravel at sunset", best:"The luxury ride of the class — coil springs, Hurricane turbo power, and the supercharged TRX legacy."},
  {name:"Toyota Tundra", brand:"Toyota", cls:"Full-size", fuel:"Twin-Turbo / Hybrid", tow:12000, payload:1940, best:"Twin-turbo V6 or i-FORCE MAX hybrid power, built in San Antonio, Texas."},
  {name:"Chevrolet Silverado EV", brand:"Chevrolet", cls:"Electric", fuel:"Electric", tow:12500, payload:1800, best:"GM's Ultium electric truck with a Multi-Flex Midgate and up to ~478 miles of range."},
  {name:"GMC Sierra 1500", brand:"GMC", cls:"Full-size", fuel:"Gas / Diesel", tow:13200, payload:2230, img:"images/image-09.jpg", alt:"Dark green GMC Sierra Denali pickup truck with mountains in the background", best:"Silverado mechanicals with Denali luxury, a carbon-fiber bed option, and Duramax diesel economy."},
  {name:"Chevrolet Silverado 1500", brand:"Chevrolet", cls:"Full-size", fuel:"Gas / Diesel", tow:13300, payload:2280, img:"images/image-10.jpg", alt:"Dark blue Chevrolet Silverado pickup truck driving on a road with hills behind it", best:"America's #2 truck — four engines including a diesel, and the off-road ZR2."},
  {name:"Ford F-150", brand:"Ford", cls:"Full-size", fuel:"Gas / Hybrid / Diesel*", tow:13500, payload:2445, img:"images/image-11.jpg", alt:"Gray Ford F-150 pickup truck parked in a grassy field", best:"The best-selling vehicle in America. Hybrid Pro Power Onboard can run your house; Raptor R runs the desert. *Diesel in earlier years."},
  {name:"Ford F-150 Lightning", brand:"Ford", cls:"Electric", fuel:"Electric", tow:10000, payload:2235, best:"The F-150, electrified — huge frunk, home backup power, and familiar truck manners."},
  {name:"GMC Hummer EV Pickup", brand:"GMC", cls:"Electric", fuel:"Electric", tow:8500, payload:1300, best:"1,000-hp electric supertruck with CrabWalk four-wheel steering and removable roof panels."},
  {name:"GMC Sierra EV", brand:"GMC", cls:"Electric", fuel:"Electric", tow:12500, payload:1800, best:"Denali-grade electric flagship sharing the Silverado EV's Ultium platform and Midgate."},
  {name:"Ram 2500", brand:"Ram", cls:"Heavy Duty", fuel:"Gas / Cummins Diesel", tow:20000, payload:4050, best:"Cummins diesel with 1,075 lb-ft and the plushest heavy-duty interior in the business."},
  {name:"Ford Super Duty", brand:"Ford", cls:"Heavy Duty", fuel:"Gas / Power Stroke Diesel", tow:40000, payload:8000, best:"F-250 through F-450 — the heavy-duty benchmark, up to 40,000 lb gooseneck towing on the F-450."},
  {name:"Chevrolet Silverado HD", brand:"Chevrolet", cls:"Heavy Duty", fuel:"Gas / Duramax Diesel", tow:36000, payload:7226, best:"2500HD and 3500HD with Duramax diesel and Allison-branded 10-speed automatic."},
  {name:"GMC Sierra HD", brand:"GMC", cls:"Heavy Duty", fuel:"Gas / Duramax Diesel", tow:36000, payload:7226, best:"The Denali Ultimate of heavy duty — same 36,000-lb max tow as its Chevy twin, plus luxury."},
  {name:"Ram 3500", brand:"Ram", cls:"Heavy Duty", fuel:"Gas / Cummins Diesel", tow:36610, payload:7590, best:"The towing king of the Ram line — high-output Cummins and dually stability for fifth-wheels."}
];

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
      var d = document.getElementById("imgDialog");
      document.getElementById("bigImg").src = el.getAttribute("data-img");
      document.getElementById("bigImg").alt = el.getAttribute("data-cap");
      document.getElementById("imgCap").textContent = el.getAttribute("data-cap");
      d.showModal();
    });
  });
  renderTray();
}

function renderTray(){
  var slots = document.getElementById("slots");
  var html = "";
  for (var i=0;i<3;i++){
    html += state.compare[i] ? '<span class="slot">'+state.compare[i]+'</span>' : '<span class="slot none">Empty slot</span>';
  }
  slots.innerHTML = html;
  document.getElementById("openCmp").disabled = state.compare.length < 2;
}

function toggleCompare(name){
  var i = state.compare.indexOf(name);
  if (i !== -1) state.compare.splice(i,1);
  else {
    if (state.compare.length >= 3) state.compare.shift();
    state.compare.push(name);
  }
  renderTrucks();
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
document.getElementById("clearCmp").addEventListener("click", function(){ state.compare = []; renderTrucks(); });
document.getElementById("openCmp").addEventListener("click", function(){
  var rows = [["Size class","cls"],["Power","fuel"],["Max towing","tow"],["Max payload","payload"]];
  var sel = state.compare.map(function(n){ return TRUCKS.find(function(t){return t.name===n;}); });
  var html = '<table class="cmp-table"><thead><tr><th></th>' + sel.map(function(t){return "<th>"+t.name+"</th>";}).join("") + "</tr></thead><tbody>";
  rows.forEach(function(r){
    html += "<tr><td>"+r[0]+"</td>" + sel.map(function(t){
      var v = t[r[1]];
      return "<td>" + (typeof v === "number" ? fmt(v)+" lb" : v) + "</td>";
    }).join("") + "</tr>";
  });
  html += '<tr><td>Known for</td>' + sel.map(function(t){return "<td>"+t.best+"</td>";}).join("") + "</tr>";
  html += "</tbody></table>";
  document.getElementById("cmpBody").innerHTML = html;
  document.getElementById("cmpDialog").showModal();
});
document.getElementById("closeCmp").addEventListener("click", function(){ document.getElementById("cmpDialog").close(); });
document.getElementById("closeImg").addEventListener("click", function(){ document.getElementById("imgDialog").close(); });

renderBrands();
renderTrucks();
