// Palm shared site config + status + local usage.
// Primary: Palm's own Cloudflare Worker. Fallback: APIv2 directly.
window.PALM = {
  worker: "https://palm-claude.areturns13.workers.dev",
  apiv2: "https://apiv2.areturns13.workers.dev",
  repo: "https://github.com/Rowdy-AI-HQ/Palm-Claude",
};
(function () {
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
  // Highlight current nav link.
  var here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav nav a").forEach(function (a) {
    if (a.getAttribute("href") === here) a.classList.add("active");
  });
  // Live health dots: <span data-health="palm|apiv2">checking...</span>
  document.querySelectorAll("[data-health]").forEach(function (el) {
    var base = el.getAttribute("data-health") === "apiv2" ? window.PALM.apiv2 : window.PALM.worker;
    fetch(base + "/health").then(function (r) { return r.json(); }).then(function (d) {
      el.innerHTML = '<span class="dot ok"></span> ' + (d.service || base) + " v" + (d.version || "?") + " - healthy";
    }).catch(function () {
      el.innerHTML = '<span class="dot bad"></span> ' + base + " - not reachable yet";
    });
  });
  // Usage page: server counters from Palm Worker /usage + this browser's stats.
  var serverBox = document.querySelector("[data-server-usage]");
  if (serverBox) {
    fetch(window.PALM.worker + "/usage").then(function (r) { return r.json(); }).then(function (d) {
      var u = d.usage || {};
      serverBox.innerHTML =
        stat(u.chats, "chats served") + stat(u.requests, "requests") +
        stat(u.estimatedTotalTokens, "est. tokens") + stat(u.fallbacks, "fallbacks") +
        '<p class="muted">' + (u.note || "") + " Since " + (u.startedAt || "-") + ".</p>";
    }).catch(function () {
      serverBox.innerHTML = '<p class="muted">Palm Worker /usage is not reachable yet (deploy pending). Chat still works via the APIv2 fallback, and your browser usage below is live.</p>';
    });
  }
  function stat(n, label) {
    return '<div class="card"><div class="stat">' + (n == null ? "-" : n) + '</div><div class="muted">' + label + "</div></div>";
  }
  var localBox = document.querySelector("[data-local-usage]");
  if (localBox) {
    var s = {};
    try { s = JSON.parse(localStorage.getItem("palm-usage") || "{}"); } catch (e) {}
    localBox.innerHTML =
      stat(s.chats || 0, "messages you sent") + stat(s.replies || 0, "replies received") +
      stat(Math.ceil(((s.inputChars || 0) + (s.outputChars || 0)) / 4), "est. tokens (you)") +
      stat(s.lastAt ? new Date(s.lastAt).toLocaleDateString() : "-", "last chat");
  }
  var reset = document.querySelector("[data-reset-usage]");
  if (reset) reset.addEventListener("click", function () {
    localStorage.removeItem("palm-usage"); location.reload();
  });
})();
