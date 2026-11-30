// Pickup Trucks USA — compare page picker (Phase 4).
// Lets the visitor pick up to 3 trucks and shows them side by side using
// ptuCompareTable() from js/pages.js. No server needed.
(function () {
  var picked = [];
  var listEl = document.getElementById("pickList");
  var countEl = document.getElementById("pickCount");
  var outEl = document.getElementById("compareOut");
  var showBtn = document.getElementById("showCompare");
  var clearBtn = document.getElementById("clearPick");

  function renderList() {
    listEl.innerHTML = TRUCKS.map(function (t) {
      var on = picked.indexOf(t.name) !== -1;
      return '<button type="button" class="pick" data-name="' + ptuEsc(t.name) + '" aria-pressed="' + on + '">'
        + '<input type="checkbox" tabindex="-1" ' + (on ? "checked" : "") + ' aria-hidden="true" />'
        + '<span><span class="pname">' + ptuEsc(t.name) + '</span><br />'
        + '<span class="pmeta">' + ptuEsc(t.brand) + ' · ' + ptuEsc(t.cls) + ' · up to ' + ptuFmt(t.tow) + ' lb towing</span></span>'
        + '</button>';
    }).join("");
    Array.prototype.forEach.call(listEl.querySelectorAll(".pick"), function (el) {
      el.addEventListener("click", function () { toggle(el.getAttribute("data-name")); });
    });
    countEl.textContent = picked.length === 0
      ? "Pick any 2 or 3 trucks to compare."
      : picked.length + (picked.length === 1 ? " truck picked — pick at least one more." : " trucks picked.");
    showBtn.disabled = picked.length < 2;
  }

  function toggle(name) {
    var i = picked.indexOf(name);
    if (i !== -1) picked.splice(i, 1);
    else {
      if (picked.length >= 3) picked.shift();
      picked.push(name);
    }
    renderList();
  }

  showBtn.addEventListener("click", function () {
    outEl.innerHTML = ptuCompareTable(picked)
      + '<p class="spec-note">Towing and payload are maximum factory ratings for recent model years and change with cab, bed, engine, and axle — always confirm the exact configuration with the manufacturer before you tow.</p>';
    outEl.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  clearBtn.addEventListener("click", function () {
    picked = [];
    outEl.innerHTML = "";
    renderList();
  });

  renderList();
})();
