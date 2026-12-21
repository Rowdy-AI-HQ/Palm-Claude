// Palm chat client: Palm Worker first, APIv2 direct fallback.
// APIv2 contract: POST /chat { message, history }. Palm Worker: { messages }.
// Conversations + usage are kept in this browser (localStorage) only.
(function () {
  var box = document.querySelector("[data-messages]");
  if (!box) return;
  var form = document.querySelector("[data-composer]");
  var input = document.querySelector("[data-input]");
  var sendBtn = document.querySelector("[data-send]");
  var history = [];
  try { history = JSON.parse(localStorage.getItem("palm-history") || "[]"); } catch (e) {}
  function save() { localStorage.setItem("palm-history", JSON.stringify(history.slice(-40))); }
  function usage(patch) {
    var s = {};
    try { s = JSON.parse(localStorage.getItem("palm-usage") || "{}"); } catch (e) {}
    Object.keys(patch).forEach(function (k) { s[k] = (s[k] || 0) + patch[k]; });
    s.lastAt = new Date().toISOString();
    localStorage.setItem("palm-usage", JSON.stringify(s));
  }
  function render(role, text, meta) {
    var wrap = document.createElement("div");
    wrap.className = "msg " + role;
    var who = document.createElement("div"); who.className = "who";
    who.textContent = role === "user" ? "You" : "🌴 Palm";
    var bubble = document.createElement("div"); bubble.className = "bubble";
    bubble.textContent = text;
    wrap.appendChild(who); wrap.appendChild(bubble);
    if (meta) { var m = document.createElement("div"); m.className = "meta"; m.textContent = meta; wrap.appendChild(m); }
    box.appendChild(wrap); box.scrollTop = box.scrollHeight;
    return bubble;
  }
  if (!history.length) {
    render("assistant", "Hello, I'm Palm — Rowdy AI's original Claude-style assistant. Ask me to explain, write, plan, or code something. My app launches Christmas Day, December 25, 2026!");
  } else {
    history.forEach(function (m) { render(m.role, m.content); });
  }
  function post(base, messages) {
    var payload;
    if (base === window.PALM.apiv2) {
      var last = messages[messages.length - 1];
      payload = {
        message: "You are Palm, Rowdy AI's original Claude-style assistant (CEO Ji, Boss Wally, Manager Coding Bot). The Palm app launches Christmas Day, December 25, 2026 (America/Chicago).\n\nUser: " + (last ? last.content : ""),
        history: messages.slice(0, -1).slice(-8),
      };
    } else {
      payload = { messages: messages };
    }
    return fetch(base + "/chat", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok || !(d.reply || d.message)) throw new Error("bad reply");
        return { reply: d.reply || d.message, source: d.source || base };
      });
    });
  }
  function ask(text) {
    history.push({ role: "user", content: text }); save();
    render("user", text);
    usage({ chats: 1, inputChars: text.length });
    sendBtn.disabled = true;
    var bubble = render("assistant", "Thinking", "");
    bubble.classList.add("typing");
    var started = Date.now();
    post(window.PALM.worker, history.slice(-16))
      .catch(function () { return post(window.PALM.apiv2, history.slice(-16)); })
      .then(function (d) {
        bubble.classList.remove("typing");
        bubble.textContent = d.reply;
        var secs = ((Date.now() - started) / 1000).toFixed(1);
        var meta = document.createElement("div"); meta.className = "meta";
        meta.textContent = "via " + d.source + " · " + secs + "s";
        bubble.parentNode.appendChild(meta);
        history.push({ role: "assistant", content: d.reply }); save();
        usage({ replies: 1, outputChars: d.reply.length });
      })
      .catch(function () {
        bubble.classList.remove("typing");
        bubble.textContent = "I couldn't reach the Palm Worker or APIv2 just now. Please check your connection and try again.";
      })
      .finally(function () { sendBtn.disabled = false; input.focus(); box.scrollTop = box.scrollHeight; });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = ""; input.style.height = "auto";
    ask(text);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 160) + "px";
  });
  document.querySelectorAll("[data-suggest]").forEach(function (b) {
    b.addEventListener("click", function () { ask(b.getAttribute("data-suggest")); });
  });
  var clear = document.querySelector("[data-clear]");
  if (clear) clear.addEventListener("click", function () {
    history = []; save(); box.innerHTML = "";
    render("assistant", "New conversation. What shall we work on?");
  });
  var copy = document.querySelector("[data-copy]");
  if (copy) copy.addEventListener("click", function () {
    var text = history.map(function (m) { return (m.role === "user" ? "You: " : "Palm: ") + m.content; }).join("\n\n");
    if (navigator.clipboard) navigator.clipboard.writeText(text);
    copy.textContent = "Copied ✓";
    setTimeout(function () { copy.textContent = "Copy conversation"; }, 1600);
  });
})();
