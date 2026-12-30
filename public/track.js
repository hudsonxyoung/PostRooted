/* PostRooted conversion tracking, for a shop's own website.
   Nothing is stored or sent until the site calls PostRooted.allow(). */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var key = script.getAttribute("data-key") || "";
  var endpoint = new URL("/api/conversions", script.src).toString();
  var ALLOWED = "postrooted_allowed";
  var CLICK = "postrooted_click";
  var MONTH = 30 * 24 * 60 * 60 * 1000;
  var query = new URLSearchParams(location.search);
  var arrived = query.get("pr_click") || query.get("sprout_click");
  var memory = {};

  // Some browsers block storage. Tracking then still works within one page.
  function read(name) {
    try { return localStorage.getItem(name); } catch { return memory[name] || null; }
  }
  function write(name, value) {
    try { localStorage.setItem(name, value); } catch { memory[name] = value; }
  }
  function clear(name) {
    delete memory[name];
    try { localStorage.removeItem(name); } catch { /* nothing stored */ }
  }
  function allowed() {
    return read(ALLOWED) === "1";
  }
  function remember() {
    if (arrived) write(CLICK, JSON.stringify({ id: arrived, at: Date.now() }));
  }
  function clickId() {
    if (!allowed()) return null;
    try {
      var saved = JSON.parse(read(CLICK) || "null");
      if (saved && Date.now() - saved.at < MONTH) return saved.id;
    } catch { /* unreadable, so treat it as missing */ }
    clear(CLICK);
    return null;
  }

  if (allowed()) remember();

  window.PostRooted = {
    /** Call when the visitor accepts tracking. */
    allow: function () {
      write(ALLOWED, "1");
      remember();
    },
    /** Call when the visitor says no or changes their mind. */
    deny: function () {
      clear(ALLOWED);
      clear(CLICK);
    },
    clickId: clickId,
    /** track("purchase", { value: 14.5, orderId: "1001" }) */
    track: function (goal, details) {
      if (!allowed()) return Promise.resolve(false);
      var info = details || {};
      return fetch(endpoint, {
        method: "POST",
        keepalive: true,
        credentials: "omit",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: key,
          goal: goal,
          clickId: clickId(),
          valueCents: Math.round(Number(info.value || 0) * 100),
          orderId: info.orderId == null ? null : String(info.orderId),
          consent: true
        })
      }).then(function (response) { return response.ok; }, function () { return false; });
    }
  };
})();
