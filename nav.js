// site nav: the hamburger on phones and the page you are on.
(function () {
  var nav = document.querySelector(".site-nav");
  if (!nav) return;

  var toggle = nav.querySelector(".nav-toggle");
  var links = nav.querySelector("#nav-links");
  var here = location.pathname.split("/").pop() || "index.html";

  // mark the page you are on
  links.querySelectorAll("a").forEach(function (a) {
    if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  });

  // phones: open and close the link list
  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

})();
