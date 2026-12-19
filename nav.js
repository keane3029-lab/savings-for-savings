// site nav: the hamburger on phones, the page you are on, and the search box.
(function () {
  var nav = document.querySelector(".site-nav");
  if (!nav) return;

  var toggle = nav.querySelector(".nav-toggle");
  var links = nav.querySelector("#nav-links");
  var form = nav.querySelector(".nav-search");
  var input = form.querySelector("input");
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

  // search: go to the first nav page whose name contains the text
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim().toLowerCase();
    if (!q) return;
    var match = Array.prototype.find.call(links.querySelectorAll("a"), function (a) {
      return a.textContent.toLowerCase().indexOf(q) !== -1;
    });
    if (match) {
      location.href = match.getAttribute("href");
    } else {
      input.value = "";
      input.placeholder = "no page called that";
    }
  });
})();
