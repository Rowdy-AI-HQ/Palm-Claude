// Palm shared site config + status + usage + app launch countdown.
// Primary: Palm's own Cloudflare Worker. Fallback: APIv2 directly.
window.PALM = {
  worker: "https://palm-claude.areturns13.workers.dev",
  apiv2: "https://apiv2.areturns13.workers.dev",
  repo: "https://github.com/Rowdy-AI-HQ/Palm-Claude",
  // Christmas Day, Dec 25 2026, 00:00 America/Chicago (CST = UTC-6).
  appLaunchUtc: "2026-12-25T06:00:00Z",
  appLaunchLabel: "Christmas Day, December 25, 2026 at midnight America/Chicago",
};
(function () {
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
  var here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav nav a").forEach(function (a) {
    if (a.getAttribute("href") === here) a.classList.add("active");
  });
  // Live countdown to app launch: <div data-countdown></div>
  document.querySelectorAll("[data-countdown]").forEach(function (el) {
    var target = new Date(window.PALM.appLaunchUtc).getTime();
    function pad(n) { return String(n).padStart(2, "0"); }
    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        el.innerHTML = '<div class="count-done">🎉 The Palm app is out now! Merry Christmas from Rowdy AI.</div>';
        return;
      }
      var s = Math.floor(diff / 1000);
      var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600);
      var m = Math.floor((s % 3600) / 60), sec = s % 60;
      el.innerHTML =
        unit(d, "days") + unit(pad(h), "hours") + unit(pad(m), "minutes") + unit(pad(sec), "seconds");
      el.setAttribute("aria-label", d + " days, " + h + " hours, " + m + " minutes, " + sec + " seconds until Palm app launch");
    }
    function unit(n, label) {
      return '<div class="count-unit"><div class="count-num">' + n + '</div><div class="count-label">' + label + "</div></div>";
    }
    tick();
    setInterval(tick, 1000);
  });
  // Installable app (PWA): register service worker when available.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  var installBtn = document.querySelector("[data-install]");
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) installBtn.addEventListener("click", function () {
    if (deferred) { deferred.prompt(); deferred = null; installBtn.hidden = true; }
  });
  // Live health dots.
  document.querySelectorAll("[data-health]").forEach(function (el) {
    var base = el.getAttribute("data-health") === "apiv2" ? window.PALM.apiv2 : window.PALM.worker;
    fetch(base + "/health").then(function (r) { return r.json(); }).then(function (d) {
      el.innerHTML = '<span class="dot ok"></span> ' + (d.service || base) + " v" + (d.version || "?") + " - healthy";
    }).catch(function () {
      el.innerHTML = '<span class="dot bad"></span> ' + base + " - not reachable yet";
    });
  });
  function stat(n, label) {
    return '<div class="card"><div class="stat">' + (n == null ? "-" : n) + '</div><div class="muted">' + label + "</div></div>";
  }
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
