// Pickup Trucks USA — mobile/tablet hamburger menu (vanilla JS).
// Toggles the site nav dropdown (visible at max-width:1023px, see
// css/responsive.css). Closes when a nav link is tapped, on Escape, or
// when the window is resized back to desktop width.
(function () {
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("siteNav");
  if (!btn || !nav) return;

  function setOpen(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("open", open);
  }

  btn.addEventListener("click", function () {
    setOpen(btn.getAttribute("aria-expanded") !== "true");
  });

  Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
    a.addEventListener("click", function () { setOpen(false); });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 1024) setOpen(false);
  });
})();
