function renderTray(){
  var slots = document.getElementById("slots");
  var html = "";
  for (var i=0;i<3;i++){
    html += state.compare[i] ? '<span class="slot">'+state.compare[i]+'</span>' : '<span class="slot none">Empty slot</span>';
  }
  slots.innerHTML = html;
  var count = document.getElementById("trayCount");
  if (count) count.textContent = state.compare.length + (state.compare.length === 1 ? " truck selected" : " trucks selected");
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
