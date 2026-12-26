/* Kate's voice clips. Each [data-listen] holds a .listen-play button and an <audio>.
   Clips are fetched whole and played from memory, because Safari won't stream audio
   from a host that ignores byte-range requests. */
(function () {
  var all = [].slice.call(document.querySelectorAll("[data-listen]"));
  if (!all.length) return;
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
  function mm(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }

  var clips = {}, current = null;
  function get(src) { // one shared fetch per clip; a failed one is forgotten, so a retry refetches
    if (!clips[src]) {
      clips[src] = fetch(src).then(function (r) { if (!r.ok) throw new Error("clip"); return r.blob(); })
        .then(function (b) { return URL.createObjectURL(b); });
      clips[src].catch(function () { delete clips[src]; });
    }
    return clips[src];
  }

  all.forEach(function (w) {
    var a = w.querySelector("audio"), b = w.querySelector(".listen-play"), src = a.getAttribute("src"),
        fill = w.querySelector(".listen-fill"), time = w.querySelector(".listen-time"),
        label = b.getAttribute("aria-label"), msg = document.createElement("span"), ready = false, want = false;
    msg.className = "listen-msg"; msg.setAttribute("role", "status");
    (w.querySelector(".listen-body") || w).appendChild(msg);
    a.removeAttribute("src");
    function paint() {
      var d = ready && isFinite(a.duration) && a.duration || Number(w.dataset.len) || 0, t = ready ? a.currentTime : 0;
      if (fill) fill.style.width = (d ? Math.min(100, t / d * 100) : 0) + "%";
      if (time) time.textContent = mm(t) + " / " + mm(d);
    }
    function state(on) { w.classList.toggle("playing", on); b.setAttribute("aria-label", on ? label.replace(/^Hear/, "Pause") : label); }
    function stop() { want = false; a.pause(); state(false); }
    function fail() { stop(); ready = false; msg.textContent = "Didn’t load. Tap again."; }
    function play() { var p = a.play(); if (p) p.catch(function (e) { if (e.name !== "AbortError" && want) fail(); }); }
    w._stop = stop;
    w._warm = function () { get(src).then(function (u) { if (!ready && !want) { a.src = u; ready = true; } }, function () {}); };
    b.addEventListener("click", function () {
      if (want) { stop(); return; }
      if (current && current !== w) current._stop();
      current = w; want = true; msg.textContent = ""; state(true);
      if (ready) { play(); return; }
      a.src = SILENT; var p = a.play(); if (p) p.catch(function () {}); // unlocks this element inside the tap (iOS)
      get(src).then(function (u) { a.src = u; ready = true; if (want) play(); }, function () { if (want) fail(); });
    });
    a.addEventListener("pause", function () { if (ready && a.paused && !a.ended) { want = false; state(false); } });
    a.addEventListener("ended", function () {
      if (!ready || !a.ended) return;
      want = false; state(false); a.currentTime = 0; paint();
      if (w.dataset.next) { var l = document.createElement("a"); l.href = "free-chapter.html"; l.textContent = w.dataset.next; msg.textContent = ""; msg.appendChild(l); }
    });
    w.addEventListener("click", function (e) { if (!e.target.closest("button,a")) b.click(); }); // the words beside the button play it too
    a.addEventListener("error", function () { if (ready && want) fail(); });
    a.addEventListener("timeupdate", paint);
    a.addEventListener("loadedmetadata", paint);
  });

  function warm() { all.forEach(function (w) { w._warm(); }); }
  if (document.readyState === "complete") warm(); else window.addEventListener("load", warm);
})();
