function openLightbox(src, cap){
  var d = document.getElementById("imgDialog");
  document.getElementById("bigImg").src = src;
  document.getElementById("bigImg").alt = cap;
  document.getElementById("imgCap").textContent = cap;
  d.showModal();
}

document.getElementById("closeImg").addEventListener("click", function(){ document.getElementById("imgDialog").close(); });
