// Pickup Trucks USA — shared helpers for the Phase 4 sub-pages.
// Plain vanilla JS, no dependencies. Loaded after js/data.js.
// (js/auth.js is NOT loaded on these pages: it rewrites the header auth
// link with root-relative "pages/..." paths, which are wrong from pages/.
// initAuthLink() below does the same job with paths correct for this page.)
function ptuFmt(n){ return n.toLocaleString("en-US"); }
function ptuEsc(s){
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
// Build the same side-by-side comparison table the homepage dialog uses.
function ptuCompareTable(names){
  var sel = names.map(function(n){ return TRUCKS.find(function(t){ return t.name === n; }); })
    .filter(function(t){ return !!t; });
  if (sel.length < 2) return "";
  var rows = [["Size class","cls"],["Power","fuel"],["Max towing","tow"],["Max payload","payload"]];
  var html = '<table class="cmp-table"><thead><tr><th></th>' + sel.map(function(t){ return "<th>" + ptuEsc(t.name) + "</th>"; }).join("") + "</tr></thead><tbody>";
  rows.forEach(function(r){
    html += "<tr><td>" + r[0] + "</td>" + sel.map(function(t){
      var v = t[r[1]];
      return "<td>" + (typeof v === "number" ? ptuFmt(v) + " lb" : ptuEsc(v)) + "</td>";
    }).join("") + "</tr>";
  });
  html += '<tr><td>Known for</td>' + sel.map(function(t){ return "<td>" + ptuEsc(t.best) + "</td>"; }).join("") + "</tr>";
  html += "</tbody></table>";
  return html;
}
// Keep the header "Log in / My Account" link honest on sub-pages.
// loginPath/accountPath are relative to THIS page (e.g. "login.html" from
// pages/, "../login.html" from pages/manufacturers/).
function ptuInitAuthLink(loginPath, accountPath){
  var link = document.getElementById("authLink");
  if (!link) return;
  var session = null;
  try { session = JSON.parse(localStorage.getItem("ptu-session") || "null"); } catch (e) { session = null; }
  if (session && session.access_token) {
    link.textContent = "My Account";
    link.href = accountPath;
  } else {
    link.textContent = "Log in";
    link.href = loginPath;
  }
}
function ptuQuery(name){
  var m = new RegExp("[?&]" + name + "=([^&#]*)").exec(window.location.search);
  return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : null;
}
