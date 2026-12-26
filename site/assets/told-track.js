/* Told site tracking (added 5 Dec 2026 for the Facebook test).
   DORMANT until PIXEL_ID below is filled in: with it empty, no Meta code loads and nothing leaves the site.
   Always on: remembers which ad brought a visitor (utm_* tags, fbclid) for 30 days and adds them to every
   form sent to Make, so each sign-up row says which ad it came from. */
(function () {
  var PIXEL_ID = ""; // Paste the TOLD Meta Pixel ID here at launch (Tim's go), then re-upload the site.

  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var DAY = 864e5, src = {};
  try { src = JSON.parse(localStorage.getItem("told_src") || "{}") || {}; } catch (e) { src = {}; }
  if (src.t && Date.now() - src.t > 30 * DAY) src = {};
  var q = new URLSearchParams(location.search), fresh = {}, got = false;
  KEYS.forEach(function (k) { var v = q.get(k); if (v) { fresh[k] = v.slice(0, 200); got = true; } });
  if (got) { fresh.t = Date.now(); src = fresh; try { localStorage.setItem("told_src", JSON.stringify(src)); } catch (e) {} }

  function cookie(n) { var m = document.cookie.match("(?:^|; )" + n + "=([^;]*)"); return m ? decodeURIComponent(m[1]) : ""; }
  function newId() { return "ev-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
  function setField(f, name, val) {
    if (!val) return;
    var i = f.querySelector('input[type=hidden][name="' + name + '"]');
    if (!i) { i = document.createElement("input"); i.type = "hidden"; i.name = name; f.appendChild(i); }
    i.value = val;
  }

  var on = /^\d{6,20}$/.test(PIXEL_ID);
  if (on) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq("init", PIXEL_ID);
    fbq("track", "PageView");
    if (/sample-chapter/.test(location.pathname)) fbq("track", "ViewContent", { content_name: "sample_chapter" });
    if (/free-chapter/.test(location.pathname)) fbq("track", "ViewContent", { content_name: "free_chapter_page" });
  }
  function track(ev, data, id) { if (on && window.fbq) fbq("track", ev, data || {}, id ? { eventID: id } : undefined); }

  // Runs in the capture phase, so the fields are in place before the page's own form script reads the form.
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.matches || !f.matches("form[data-ajax],#kate-signup")) return;
    KEYS.forEach(function (k) { setField(f, k, src[k]); });
    var fbc = cookie("_fbc") || (src.fbclid ? "fb.1." + src.t + "." + src.fbclid : "");
    setField(f, "fbc", fbc);
    setField(f, "fbp", cookie("_fbp"));
    var id = newId();
    setField(f, "event_id", id); // same id goes to Meta from the browser and (later) from Make, so it counts once
    f.setAttribute("data-event-id", id);
  }, true);

  // Fire Meta events only once the form really went through (the page adds class "sent").
  var LEAD = { "free-chapter-request": "free_chapter", "order-request": "order_request" };
  document.querySelectorAll("form[data-ajax]").forEach(function (f) {
    new MutationObserver(function () {
      if (!f.classList.contains("sent") || f.getAttribute("data-tracked")) return;
      var hp = f.querySelector("input[name=website]");
      if (hp && hp.value) return; // bot trap
      f.setAttribute("data-tracked", "1");
      var kind = f.getAttribute("data-track") || "";
      track("Lead", { content_name: LEAD[kind] || kind || "form" }, f.getAttribute("data-event-id"));
    }).observe(f, { attributes: true, attributeFilter: ["class"] });
  });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('[data-track="chapter-continue"]');
    if (a) track("InitiateCheckout", { content_name: "continue_my_book" });
  }, true);
})();
