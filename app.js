/* নূর দোয়া — অ্যাপের লজিক (কোনো বিল্ড ধাপ বা সার্ভার লাগে না) */
(function () {
  "use strict";

  // ── সেটিংস ─────────────────────────────────────────
  var CONFIG = {
    repo: "Tasuuuuuuuuuu/nurdua",   // "ভুল রিপোর্ট" এই রিপোর হিসেবে GitHub Issue খুলবে
    siteName: "নূর দোয়া",
    tesseractSrc: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"
  };

  var DUAS = window.DUAS, CATS = window.CATS;
  // বাংলা উচ্চারণ: আরবি হরকত থেকে নিয়ম মেনে তৈরি (হাতে লেখা tlx থাকলে সেটি)
  DUAS.forEach(function (d) { d.tl0 = d.tl; d.tl = d.tlx || window.NDTranslit(d.ar); });
  var BYID = {}; DUAS.forEach(function (d) { BYID[d.id] = d; });
  var INDEX = window.NDSearch.buildIndex(DUAS);
  var main = document.getElementById("main");

  // ── ছোট সহায়ক ───────────────────────────────────────
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function bn(n) { return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); }
  function store(key, val) {
    try { if (val === undefined) { var v = localStorage.getItem(key); return v == null ? null : JSON.parse(v); } localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; }
  }
  var toastTimer;
  function toast(msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }
  var ICON = {
    mic: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    mark: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',
    share: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
    flag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h12l-2 4 2 4H5"/></svg>',
    copy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>'
  };

  // ── সংরক্ষিত দোয়া ───────────────────────────────────
  function savedList() { return store("nd-saved") || []; }
  function isSaved(id) { return savedList().indexOf(id) !== -1; }
  function toggleSaved(id) {
    var l = savedList(), i = l.indexOf(id);
    if (i === -1) l.push(id); else l.splice(i, 1);
    store("nd-saved", l);
    return i === -1;
  }

  // ── থিম ──────────────────────────────────────────────
  document.getElementById("themeBtn").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur);
    store("nd-theme", cur);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", cur === "dark" ? "#15251B" : "#2F6B3F");
  });

  // ── অডিও (ব্রাউজারের আরবি ভয়েস) ─────────────────────
  function speak(text) {
    if (!("speechSynthesis" in window)) { toast("এই ব্রাউজারে শোনার সুবিধা নেই। Chrome বা Edge ব্যবহার করে দেখুন।"); return; }
    var synth = window.speechSynthesis;
    function go() {
      var voices = synth.getVoices();
      var v = voices.filter(function (x) { return /^ar/i.test(x.lang); })[0];
      if (!v) { toast("আপনার ডিভাইসে আরবি ভয়েস ইনস্টল নেই। সেটিংস থেকে আরবি ভয়েস যোগ করুন।"); return; }
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text.replace(/۝/g, " "));
      u.voice = v; u.lang = v.lang; u.rate = 0.8;
      synth.speak(u);
      toast("মেশিনের কণ্ঠ, আনুমানিক উচ্চারণ। সঠিক তিলাওয়াত আলেম/কারীর কাছ থেকে শিখুন।");
    }
    if (synth.getVoices().length) go(); else { synth.onvoiceschanged = function () { synth.onvoiceschanged = null; go(); }; setTimeout(go, 600); }
  }

  // ── কার্ড ────────────────────────────────────────────
  function catName(id) { var c = CATS.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ""; }

  var TAGTXT = { sahih: "সহীহ হাদিসে প্রমাণিত", both: "সহীহ হাদিসে প্রমাণিত", hanafi: "হানাফিরা বেশি অনুসরণ করে" };
  function tagBadges(d) {
    if (!d.tag) return "";
    var h = "";
    if (d.tag === "quran") h += '<span class="tag sh">কুরআনের আয়াত</span><span class="tag sf">সব মাজহাবে প্রচলিত</span>';
    if (d.tag === "sahih" || d.tag === "both" || d.tag === "all") h += '<span class="tag sh">সহীহ হাদিস ভিত্তিক</span>';
    if (d.tag === "all") h += '<span class="tag sf">সব মাজহাবে প্রচলিত</span>';
    if (d.tag === "hanafi" || d.tag === "both") h += '<span class="tag hn">হানাফিরা বেশি অনুসরণ করে</span>';
    if (d.tag === "sahih") h += '<span class="tag sf">সালাফিরা বেশি অনুসরণ করে</span>';
    return h;
  }
  function cardHTML(d) {
    var words = wordGrid(d);
    var saved = isSaved(d.id);
    return '' +
      '<article class="card" data-id="' + esc(d.id) + '">' +
      '<div class="card-h"><h2>' + esc(d.title) + '</h2><div class="tags">' +
      '<span class="tag ok">উদ্দেশ্য: ' + esc(d.purpose) + '</span>' +
      '<span class="tag">' + esc(catName(d.cat)) + '</span>' +
      (d.grade ? '<span class="tag">' + esc(d.grade) + '</span>' : '') +
      tagBadges(d) +
      '</div></div>' +
      '<div class="card-b">' +
      '<p class="ar-full" dir="rtl" lang="ar">' + esc(d.ar) + '</p>' +
      '<p class="pl">শব্দে শব্দে অর্থ</p>' +
      '<div class="words" dir="rtl" lang="ar">' + words + '</div>' +
      '<div class="tr"><p class="pl">পূর্ণ অনুবাদ</p><p class="t">' + esc(d.tr) + '</p></div>' +
      '<div class="tl"><p class="pl">বাংলা উচ্চারণ (সহায়ক)</p><p>' + esc(d.tl) + '</p></div>' +
      (d.note ? '<div class="note"><p class="k">মাজহাব ও সূত্রের নোট</p><p>' + esc(d.note) + '</p></div>' : '') +
      '<div class="meta"><div><p class="k">কখন পড়বেন</p><p class="v">' + esc(d.when) + '</p></div>' +
      '<div><p class="k">উৎস</p><p class="v">' + esc(d.src) + '</p></div></div>' +
      '<div class="acts">' +
      '<button class="act p" type="button" data-act="speak">' + ICON.play + 'শুনুন</button>' +
      '<button class="act" type="button" data-act="save" aria-pressed="' + saved + '">' + ICON.mark + '<span>' + (saved ? 'সংরক্ষিত' : 'সংরক্ষণ') + '</span></button>' +
      '<button class="act" type="button" data-act="copy">' + ICON.copy + 'কপি</button>' +
      '<button class="act" type="button" data-act="share">' + ICON.share + 'শেয়ার</button>' +
      '<a class="act" data-act="tasbih" href="#/tasbih/' + esc(d.id) + '">তাসবিহ গুনুন</a>' +
      '<button class="act" type="button" data-act="report">' + ICON.flag + 'ভুল রিপোর্ট করুন</button>' +
      '</div></div></article>';
  }

  function miniHTML(d, extra) {
    return '<a class="oc" href="#/d/' + esc(d.id) + '"><p class="ao" dir="rtl" lang="ar">' + esc(d.ar.length > 90 ? d.ar.slice(0, 90) + "…" : d.ar) + '</p><p class="n">' + esc(d.title) + '</p><p class="s">' + esc(d.purpose) + (extra ? " · " + extra : "") + '</p></a>';
  }

  function fullText(d) {
    return d.title + "\n\n" + d.ar + "\n\nঅর্থ: " + d.tr + "\n\nকখন: " + d.when + "\nউৎস: " + d.src + "\n\n" + CONFIG.siteName;
  }

  function bindCard(root) {
    root.querySelectorAll(".card").forEach(function (card) {
      var d = BYID[card.getAttribute("data-id")];
      card.addEventListener("click", function (e) {
        var b = e.target.closest("[data-act]"); if (!b) return;
        var act = b.getAttribute("data-act");
        if (act === "speak") speak(d.ar);
        else if (act === "save") {
          var now = toggleSaved(d.id);
          b.setAttribute("aria-pressed", now); b.querySelector("span").textContent = now ? "সংরক্ষিত" : "সংরক্ষণ";
          toast(now ? "সংরক্ষিত হয়েছে" : "সংরক্ষণ থেকে সরানো হয়েছে");
        } else if (act === "copy") {
          if (navigator.clipboard) navigator.clipboard.writeText(fullText(d)).then(function () { toast("কপি হয়েছে"); }, function () { toast("কপি করা যায়নি"); });
          else toast("এই ব্রাউজারে কপি সুবিধা নেই");
        } else if (act === "share") {
          var url = location.origin + location.pathname + "#/d/" + d.id;
          if (navigator.share) navigator.share({ title: d.title, text: fullText(d), url: url }).catch(function () {});
          else if (navigator.clipboard) navigator.clipboard.writeText(fullText(d) + "\n" + url).then(function () { toast("শেয়ারের লেখা কপি হয়েছে"); });
        } else if (act === "report") {
          var title = "ভুল রিপোর্ট: " + d.title + " (" + d.id + ")";
          var body = "দোয়া: " + d.title + "\nআইডি: " + d.id + "\n\nকী ভুল দেখেছেন (আরবি / অনুবাদ / উৎস / অন্য কিছু):\n\nসঠিক কী হবে এবং কোন সূত্র থেকে:\n";
          window.open("https://github.com/" + CONFIG.repo + "/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body), "_blank", "noopener");
        }
      });
    });
  }

  // ── সার্চ ফর্ম (ভয়েস ও ছবি সহ) ─────────────────────
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function searchFormHTML(q) {
    return '' +
      '<form class="search" role="search" id="sform">' +
      '<label for="q" style="position:absolute;left:-9999px">দোয়া খুঁজুন</label>' +
      '<input id="q" type="text" value="' + esc(q || "") + '" placeholder="আরবি, বাংলা/ইংরেজি উচ্চারণ বা বর্ণনা লিখুন" autocomplete="off" enterkeyhint="search">' +
      '<button class="ib" type="button" id="micBtn" aria-pressed="false" aria-label="ভয়েসে বলুন">' + ICON.mic + '</button>' +
      '<button class="ib" type="button" id="camBtn" aria-label="ছবি থেকে পড়ুন">' + ICON.cam + '</button>' +
      '<button class="go" type="submit">খুঁজুন</button>' +
      '</form>' +
      '<input type="file" id="camInput" accept="image/*" hidden>' +
      '<p class="status" id="status" role="status" aria-live="polite"></p>' +
      '<fieldset class="langsw"><legend>ভয়েসের ভাষা</legend>' +
      [["bn-BD", "বাংলা"], ["ar-SA", "আরবি"], ["en-US", "English"]].map(function (l) {
        return '<label><input type="radio" name="vlang" value="' + l[0] + '"' + (voiceLang() === l[0] ? " checked" : "") + '> ' + l[1] + '</label>';
      }).join("") + '</fieldset>' +
      '<p class="hint">মাইক না চললে ফোনের কীবোর্ডের মাইক বোতাম চেপে বলুন, লেখা এই বক্সেই উঠবে।</p>';
  }

  function voiceLang() { return store("nd-vlang") || "bn-BD"; }

  function setStatus(msg) { var s = document.getElementById("status"); if (s) s.textContent = msg || ""; }

  function bindSearchForm() {
    var form = document.getElementById("sform"); if (!form) return;
    var input = document.getElementById("q");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); OCR = null;
      var v = input.value.trim(); if (!v) { setStatus("কিছু লিখুন, বলুন বা ছবি দিন।"); input.focus(); return; }
      location.hash = "#/s/" + encodeURIComponent(v);
    });

    document.querySelectorAll('input[name="vlang"]').forEach(function (r) {
      r.addEventListener("change", function () { store("nd-vlang", r.value); });
    });

    // ── ভয়েস টাইপিং: যা বলবেন তা সাথে সাথে লেখা উঠবে (ডিফল্ট বাংলা) ──
    var micWatch, mic = document.getElementById("micBtn"), rec = null, listening = false, finalText = "", gotAny = false;
    mic.addEventListener("click", function () {
      if (!SR) { setStatus("এই ব্রাউজারে ভয়েস টাইপিং নেই। Chrome (ফোন বা কম্পিউটার) বা Edge ব্যবহার করুন, অথবা লিখে খুঁজুন।"); return; }
      if (listening && rec) { rec.stop(); return; }
      var lang = (document.querySelector('input[name="vlang"]:checked') || {}).value || "bn-BD";
      rec = new SR();
      rec.lang = lang; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
      finalText = ""; gotAny = false; input.value = "";
      var started = false;
      clearTimeout(micWatch);
      micWatch = setTimeout(function () {
        if (started) return;
        try { rec.abort(); } catch (e) {}
        listening = false; mic.setAttribute("aria-pressed", "false");
        setStatus("ভয়েস টাইপিং চালু হয়নি। এই ব্রাউজার (যেমন Brave, Firefox বা অ্যাপের ভেতরের ব্রাউজার) এটি সমর্থন নাও করতে পারে, অথবা মাইক্রোফোনের অনুমতি বন্ধ আছে। সাইটটি Google Chrome-এ খুলুন, অথবা কীবোর্ডের মাইক বোতাম চেপে বললেও এই বক্সে লেখা উঠবে।");
      }, 4500);
      rec.onaudiostart = function () { started = true; };
      rec.onspeechstart = function () { started = true; setStatus("আপনার কথা শুনতে পাচ্ছি…"); };
      rec.onstart = function () {
        started = true; form.classList.add("listening"); listening = true; mic.setAttribute("aria-pressed", "true"); mic.setAttribute("aria-label", "বন্ধ করুন"); setStatus("শুনছি… এখন বলুন (" + (lang === "bn-BD" ? "বাংলা" : lang === "ar-SA" ? "আরবি" : "English") + ")। শেষ হলে মাইক আবার চাপুন।"); };
      rec.onresult = function (ev) {
        var fin = "", interim = "";
        for (var i = 0; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) fin += ev.results[i][0].transcript; else interim += ev.results[i][0].transcript;
        }
        finalText = fin; gotAny = true;
        input.value = (fin + " " + interim).trim();
      };
      rec.onerror = function (ev) {
        started = true; clearTimeout(micWatch); form.classList.remove("listening");
        var m = {
          "not-allowed": "মাইক্রোফোনের অনুমতি দিন (ব্রাউজারের ঠিকানার পাশের তালা চিহ্ন থেকে)।",
          "service-not-allowed": "এই ব্রাউজারে ভয়েস টাইপিং চালু নেই। Chrome ব্যবহার করুন।",
          "no-speech": "কিছু শোনা যায়নি, আবার চেষ্টা করুন।",
          "audio-capture": "মাইক্রোফোন পাওয়া যায়নি।",
          "network": "ভয়েস চিনতে ইন্টারনেট লাগে, সংযোগ দেখুন।",
          "language-not-supported": "এই ভাষা এই ডিভাইসে সমর্থিত নয়, অন্য ভাষা বেছে নিন।",
          "aborted": ""
        }[ev.error];
        setStatus(m === undefined ? "ভয়েস চিনতে সমস্যা হয়েছে (" + ev.error + ")। লিখে খুঁজুন।" : m);
      };
      rec.onend = function () {
        started = true; clearTimeout(micWatch); form.classList.remove("listening");
        listening = false; mic.setAttribute("aria-pressed", "false"); mic.setAttribute("aria-label", "ভয়েসে বলুন");
        var t = input.value.trim();
        if (t) { setStatus("শোনা গেছে: " + t); location.hash = "#/s/" + encodeURIComponent(t); }
        else if (!gotAny) setStatus("কিছু শোনা যায়নি। মাইক চাপার পর একটু থেমে স্পষ্ট করে বলুন।");
      };
      try { rec.start(); } catch (e) { setStatus("ভয়েস শুরু করা যায়নি, আবার চাপুন।"); }
    });

    // ── ছবি থেকে পড়া ──
    var cam = document.getElementById("camBtn"), file = document.getElementById("camInput");
    cam.addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      readImage(f, input);
      file.value = "";
    });
  }

  // ছবিকে OCR-এর জন্য তৈরি করা: বড় করা, ধূসর, কনট্রাস্ট, (দরকারে) উল্টানো
  function prepVariants(bitmap) {
    var scale = Math.min(3, Math.max(1, 1800 / Math.max(bitmap.width, 1)));
    if (bitmap.width * scale > 2600) scale = 2600 / bitmap.width;
    var w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, g = new Uint8ClampedArray(n), hist = new Array(256).fill(0), i, sum = 0;
    for (i = 0; i < n; i++) { var v = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0; g[i] = v; hist[v]++; sum += v; }
    // ২% ও ৯৮% পার্সেন্টাইলে কনট্রাস্ট টানা
    var lo = 0, hi = 255, acc = 0;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.02) { lo = i; break; } }
    acc = 0; for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.02) { hi = i; break; } }
    if (hi - lo < 30) { lo = 0; hi = 255; }
    var invert = (sum / n) < 110; // গাঢ় পটভূমি, হালকা লেখা
    for (i = 0; i < n; i++) { var x = (g[i] - lo) * 255 / (hi - lo); x = x < 0 ? 0 : x > 255 ? 255 : x; g[i] = invert ? 255 - x : x; }
    // ওটসু থ্রেশহোল্ড
    var h2 = new Array(256).fill(0); for (i = 0; i < n; i++) h2[g[i] | 0]++;
    var sumAll = 0; for (i = 0; i < 256; i++) sumAll += i * h2[i];
    var sumB = 0, wB = 0, best = 0, thr = 128;
    for (i = 0; i < 256; i++) { wB += h2[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sumB += i * h2[i]; var mB = sumB / wB, mF = (sumAll - sumB) / wF, bt = wB * wF * (mB - mF) * (mB - mF); if (bt > best) { best = bt; thr = i; } }
    function toCanvas(fn, pad) {
      var out = document.createElement("canvas"); out.width = w + pad * 2; out.height = h + pad * 2;
      var o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
      var im = o.createImageData(w, h);
      for (var k = 0; k < n; k++) { var val = fn(g[k]); im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = val; im.data[k * 4 + 3] = 255; }
      var tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h; tmp.getContext("2d").putImageData(im, 0, 0);
      o.drawImage(tmp, pad, pad);
      return out;
    }
    return [
      { c: toCanvas(function (v) { return v; }, 0), psm: "6" },
      { c: toCanvas(function (v) { return v; }, 40), psm: "6" },
      { c: toCanvas(function (v) { return v; }, 0), psm: "4" },
      { c: toCanvas(function (v) { return v > thr ? 255 : 0; }, 40), psm: "6" },
      { c: (function () { var b = toCanvas(function (v) { return v; }, 40), o = document.createElement("canvas"); o.width = b.width; o.height = b.height; var x = o.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, o.width, o.height); if ("filter" in x) x.filter = "blur(2px)"; x.drawImage(b, 0, 0); return o; })(), psm: "6" }
    ];
  }

  var OCR = null; // সর্বশেষ ছবির ফল: { q: লেখা, ranked: [{d, score}] }

  function readImage(f, input) {
    setStatus("ছবি প্রস্তুত করা হচ্ছে…");
    var stage = "image";
    var bmpP = (window.createImageBitmap ? createImageBitmap(f) : Promise.reject(new Error("nobitmap")));
    var worker = null, passes, results = [];
    bmpP.catch(function () {});
    Promise.all([bmpP, (stage = "script", loadOCR())]).then(function (arr) {
      stage = "lang";
      passes = prepVariants(arr[0]);
      setStatus("ছবি থেকে আরবি পড়া হচ্ছে… (প্রথমবার ভাষার ফাইল নামাতে ১–২ মিনিট লাগতে পারে, ইন্টারনেট লাগবে)");
      var T = arr[1];
      return T.createWorker("ara", 1, { langPath: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/ara/4.0.0_best_int" })
        .catch(function () { return T.createWorker("ara"); });
    }).then(function (w) {
      worker = w; stage = "read";
      var chain = Promise.resolve();
      passes.forEach(function (p, i) {
        chain = chain.then(function () {
          setStatus("পড়া হচ্ছে… ধাপ " + bn(i + 1) + "/" + bn(passes.length));
          return worker.setParameters({ tessedit_pageseg_mode: p.psm }).then(function () { return worker.recognize(p.c); }).then(function (r) {
            var t = (r && r.data && r.data.text || "").replace(/\s+/g, " ").trim();
            if (t) results.push(t);
          });
        });
      });
      return chain;
    }).then(function () {
      if (worker) worker.terminate();
      if (!results.length) { setStatus("ছবিতে পড়ার মতো আরবি লেখা পাওয়া যায়নি। কাছ থেকে, সোজা করে, ভালো আলোয় তোলা ছবি দিন, অথবা লিখে খুঁজুন।"); return; }
      // সব ধাপের ফল মিলিয়ে সবচেয়ে সম্ভাব্য দোয়া বাছা
      var sum = {}, best = {}, bestText = results[0], bestScore = -1;
      results.forEach(function (t) {
        window.NDSearch.search(INDEX, t, 6, { lenient: true }).forEach(function (r) {
          sum[r.d.id] = (sum[r.d.id] || 0) + r.score;
          if (!best[r.d.id] || r.score > best[r.d.id]) best[r.d.id] = r.score;
          if (r.score > bestScore) { bestScore = r.score; bestText = t; }
        });
      });
      var ranked = Object.keys(sum).map(function (id) { return { d: BYID[id], score: best[id], sum: sum[id] }; }).sort(function (a, b) { return b.sum - a.sum; });
      var shown = bestText.length > 160 ? bestText.slice(0, 160) + "…" : bestText;
      if (!ranked.length || ranked[0].score < 0.28) {
        setStatus("ছবি থেকে আরবি পড়া গেছে, কিন্তু নিশ্চিত কোনো দোয়ার সাথে মেলেনি। ছবিটি আরও স্পষ্ট করে (শুধু আরবি অংশ কেটে, সোজা করে) তুলে আবার দিন, অথবা দোয়ার প্রথম কয়েকটি শব্দ লিখে বা বলে খুঁজুন।");
        return;
      }
      OCR = { q: "ছবি থেকে পড়া", text: shown, ranked: ranked };
      location.hash = "#/s/" + encodeURIComponent(OCR.q);
    }).catch(function (e) {
      if (worker) { try { worker.terminate(); } catch (x) {} }
      var why = { image: "ছবিটি খোলা যায়নি (সাধারণ JPG/PNG ছবি দিন)।", script: "ছবি পড়ার টুল নামানো যায়নি, ইন্টারনেট সংযোগ দেখুন।", lang: "আরবি ভাষার ফাইল নামানো যায়নি, ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", read: "ছবি পড়তে গিয়ে সমস্যা হয়েছে, আবার চেষ্টা করুন।" }[stage];
      setStatus((why || "ছবি থেকে পড়া যায়নি।") + " ততক্ষণ আয়াত/দোয়া লিখে বা বলে খুঁজতে পারেন।");
    });
  }

  var ocrPromise;
  function loadOCR() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (!ocrPromise) ocrPromise = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = CONFIG.tesseractSrc; s.onload = function () { res(window.Tesseract); }; s.onerror = function () { ocrPromise = null; rej(new Error("ocr")); };
      document.head.appendChild(s);
    });
    return ocrPromise;
  }

  // ── পাতা ─────────────────────────────────────────────
  var CHIPS = [["ঘুমের দোয়া", "ঘুমের দোয়া"], ["রুকুর তাসবিহ", "রুকুর তাসবিহ"], ["সানা", "সানা"], ["সূরা ইখলাস", "সূরা ইখলাস"], ["খাওয়ার দোয়া", "খাওয়ার দোয়া"], ["দুশ্চিন্তার দোয়া", "দুশ্চিন্তা"]];

  // ── শব্দে শব্দে অর্থ ─────────────────────────────────
  function wordGrid(d) {
    var toks = d.ar.split(/\s+/).map(function (t) { return t.replace(/[،.؛؟]/g, ""); }).filter(function (t) { return t && !/^[۝۞]+$/.test(t); });
    var ok = toks.every(function (t) { return window.WORDS.find(t); });
    if (!ok) {
      return d.parts.map(function (p) {
        return '<div class="w"><span class="a" lang="ar">' + esc(p[0]) + '</span><span class="b" lang="bn">' + esc(p[1]) + "</span></div>";
      }).join("");
    }
    return toks.map(function (t) {
      var e = window.WORDS.find(t);
      return '<a class="w" href="#/w/' + encodeURIComponent(e.key) + '" title="মূল ধাতু ও এই শব্দ আছে এমন দোয়া দেখুন"><span class="a" lang="ar">' + esc(t) + '</span><span class="b" lang="bn">' + esc(e.bn) + "</span></a>";
    }).join("");
  }

  function hasWord(d, e) {
    return d.ar.split(/\s+/).some(function (t) { var f = window.WORDS.find(t.replace(/[،.؛؟]/g, "")); return f && f.key === e.key; });
  }
  function hasRoot(d, root) {
    return d.ar.split(/\s+/).some(function (t) { var f = window.WORDS.find(t.replace(/[،.؛؟]/g, "")); return f && f.root === root; });
  }
  function wordLine(d, e) {
    var ar = d.ar.split(/\s+/).map(function (t) {
      var f = window.WORDS.find(t.replace(/[،.؛؟]/g, ""));
      return f && f.key === e.key ? '<mark class="hl">' + esc(t) + "</mark>" : esc(t);
    }).join(" ");
    return '<a class="oc wd" href="#/d/' + esc(d.id) + '"><p class="ao" dir="rtl" lang="ar">' + ar + '</p><p class="n">' + esc(d.title) + '</p><p class="s">' + esc(d.tr.length > 140 ? d.tr.slice(0, 140) + "…" : d.tr) + '</p></a>';
  }
  function wordBlock(e, full) {
    var inW = DUAS.filter(function (d) { return hasWord(d, e); });
    var rel = window.WORDS.sameRoot(e);
    var other = e.root ? DUAS.filter(function (d) { return !inW.some(function (x) { return x.id === d.id; }) && hasRoot(d, e.root); }) : [];
    var h = '<article class="wcard"><div class="wtop"><p class="wa" dir="rtl" lang="ar">' + esc(e.ar) + '</p><div><p class="wb">' + esc(e.bn) + '</p><p class="we" lang="en">' + esc(e.en) + '</p></div></div>';
    if (e.root) h += '<p class="wr"><b>মূল ধাতু:</b> <span dir="rtl" lang="ar">' + esc(e.root) + '</span> <span class="small">(' + esc(e.rb) + ')</span></p>';
    if (rel.length) h += '<p class="wr"><b>একই ধাতুর অন্য শব্দ:</b> ' + rel.map(function (x) { return '<a class="rl" href="#/w/' + encodeURIComponent(x.key) + '"><span dir="rtl" lang="ar">' + esc(x.ar) + '</span> · ' + esc(x.bn) + '</a>'; }).join("") + '</p>';
    h += '<h3 class="wh">এই শব্দ আছে যেসব দোয়ায় (' + bn(inW.length) + 'টি)</h3><div class="og">' + (inW.length ? inW.map(function (d) { return wordLine(d, e); }).join("") : '<p class="small">এখনও কোনো দোয়ায় নেই।</p>') + '</div>';
    if (other.length && full) h += '<h3 class="wh">একই ধাতুর অন্য রূপে আছে (' + bn(other.length) + 'টি)</h3><div class="og">' + other.map(function (d) { return miniHTML(d); }).join("") + '</div>';
    return h + '</article>';
  }
  function viewWord(key) {
    key = decodeURIComponent(key);
    var e = window.WORDS.map[key];
    if (!e) { main.innerHTML = '<div class="wrap page"><div class="empty"><b>শব্দটি পাওয়া যায়নি</b><a href="#/">হোমে ফিরুন</a></div></div>'; return; }
    main.innerHTML = '<div class="wrap page"><p><a href="javascript:history.back()">← ফিরে যান</a></p>' + wordBlock(e, true) + '</div>';
  }

  function viewHome(q) {
    var html = '<section class="hero"><div class="wrap">' +
      '<p class="kicker">কুরআন · হাদিস · দোয়া ও তাসবিহ</p>' +
      '<h1>যেকোনো দোয়ার অর্থ জানুন সহজে</h1>' +
      '<p class="lead">আরবিতে বা উচ্চারণ করে লিখুন, মুখে বলুন বা ছবি তুলুন। ভুল হলেও সমস্যা নেই, আমরা সবচেয়ে কাছের দোয়াটি খুঁজে দেব।</p>' +
      searchFormHTML(OCR && OCR.q === q ? "" : q) +
      '<div class="chips"><span>যেমন:</span>' + CHIPS.map(function (c) { return '<a class="chip" href="#/s/' + encodeURIComponent(c[1]) + '">' + esc(c[0]) + "</a>"; }).join("") + '</div>' +
      '</div></section><section class="result" id="res"><div class="wrap" id="resin"></div></section>';
    main.innerHTML = html;
    bindSearchForm();
    var box = document.getElementById("resin");
    if (q) {
      var ocrMode = !!(OCR && OCR.q === q);
      var wordHits = ocrMode ? [] : window.WORDS.search(q);
      var wordHTML = wordHits.length ? '<div class="wsec"><h2 class="ask">শব্দের অর্থ</h2>' + wordHits.slice(0, 3).map(function (e) { return wordBlock(e, false); }).join("") + (wordHits.length > 3 ? '<div class="others"><h3>এই ধরনের আরও শব্দ</h3><div class="og">' + wordHits.slice(3).map(function (e) { return '<a class="oc" href="#/w/' + encodeURIComponent(e.key) + '"><p class="ao" dir="rtl" lang="ar">' + esc(e.ar) + '</p><p class="n">' + esc(e.bn) + '</p></a>'; }).join("") + '</div></div>' : "") + '</div>' : "";
      var r = ocrMode ? OCR.ranked.slice(0, 4) : window.NDSearch.search(INDEX, q, 8);
      // প্রায় সমান মিল হলে সহীহ হাদিসের দোয়া আগে, হানাফি-অনুসৃত পরে
      var TR = { sahih: 0, quran: 0, both: 1, all: 1, hanafi: 2 };
      r = r.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
        var ba = Math.round(a.x.score / 0.05), bb = Math.round(b.x.score / 0.05);
        if (ba !== bb) return bb - ba;
        var ta = TR[a.x.d.tag] === undefined ? 1 : TR[a.x.d.tag], tb = TR[b.x.d.tag] === undefined ? 1 : TR[b.x.d.tag];
        return ta - tb || a.i - b.i;
      }).map(function (o) { return o.x; }).slice(0, 4);
      var top = r[0];
      if (wordHits.length && (!top || top.score < 0.5)) {
        box.innerHTML = wordHTML;
      } else if (!top || top.score < (ocrMode ? 0.28 : 0.5)) {
        var near = r.filter(function (x) { return x.score >= 0.35; });
        box.innerHTML = '<div class="empty"><b>মিলের মতো কোনো দোয়া পাওয়া যায়নি</b>লেখাটি আরবিতে, বাংলা উচ্চারণে বা সহজ বর্ণনায় (যেমন "ঘুমের দোয়া") আবার লিখে দেখুন। অথবা <a href="#/browse">সব দোয়ার তালিকা</a> দেখুন। আমরা অনুমানে কোনো উত্তর দিই না।</div>' +
          (near.length ? '<div class="others"><h3>দূরের সম্ভাব্য কিছু, তবে নিশ্চিত নয়</h3><div class="og">' + near.map(function (x) { return miniHTML(x.d, "মিল " + bn(Math.round(x.score * 100)) + "%"); }).join("") + '</div></div>' : "");
      } else {
        var pct = Math.round(top.score * 100);
        var label = top.score >= 0.85 ? "খুব ভালো মিল" : "সম্ভাব্য মিল";
        box.innerHTML = '<div class="you"><p>' + (ocrMode ? "ছবির আরবি লেখা থেকে খোঁজা হয়েছে" : 'আপনি লিখেছেন: <b>' + esc(q.length > 120 ? q.slice(0, 120) + "…" : q) + '</b>') + '</p><span class="match">' + label + (ocrMode ? "" : " · " + bn(pct) + "%") + '</span></div>' +
          (ocrMode ? '<p class="status">ছবির আরবি পুরোপুরি নির্ভুল পড়া যায় না (বিশেষ করে হরকত), তাই সবচেয়ে কাছের দোয়াটি দেখানো হচ্ছে। মূল ছবির সাথে মিলিয়ে নিন।</p><details class="raw"><summary>ছবি থেকে যা পড়া গেছে দেখুন</summary><p dir="auto" class="ar">' + esc(OCR.text) + '</p></details>' : "") +
          wordHTML + '<h2 class="ask">আপনি কি এই দোয়াটির কথাই বলছেন?</h2>' + cardHTML(top.d) +
          (function () {
            var more = r.slice(1, 4).filter(function (x) { return x.score >= (ocrMode ? 0.28 : 0.4); });
            return more.length ? '<div class="others"><h3>এটা না হলে, এগুলো দেখুন</h3><div class="og">' + more.map(function (x) { return miniHTML(x.d, ocrMode ? "" : "মিল " + bn(Math.round(x.score * 100)) + "%"); }).join("") + '</div></div>' : "";
          })();
        bindCard(box);
      }
      setTimeout(function () { var el = document.getElementById("res"); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 30);
    } else {
      var pops = ["sleep", "wake", "ruku", "kursi", "sayyid", "hasana"].map(function (id) { return BYID[id]; });
      box.innerHTML = '<div class="others" style="margin-top:0"><h3>জনপ্রিয় দোয়া</h3><div class="og">' + pops.map(function (d) { return miniHTML(d); }).join("") + '</div></div>';
    }
  }

  function viewDetail(id) {
    var d = BYID[id];
    if (!d) { main.innerHTML = '<div class="wrap page"><div class="empty"><b>দোয়াটি পাওয়া যায়নি</b><a href="#/browse">সব দোয়ার তালিকা দেখুন</a></div></div>'; return; }
    main.innerHTML = '<div class="wrap page"><p><a href="#/browse">← সব দোয়া</a></p>' + cardHTML(d) + '</div>';
    bindCard(main);
  }

  var GRP_ORDER = ["তাকবীর", "সানা (শুরুর দোয়া)", "তাআউয ও বিসমিল্লাহ", "কিরাত (সূরা)", "রুকু ও সিজদার দোয়া", "রুকু থেকে ওঠার পর", "দুই সিজদার মাঝের দোয়া", "তাশাহহুদ ও দরূদ", "সালামের আগের দোয়া", "সালাম", "সালামের পর", "বিতর ও কুনূত", "বিশেষ নামাজের দোয়া", "আযান ও জামাত", "জানাযা ও কবর", "বিপদ ও কষ্ট", "বৃষ্টি", "রমযান ও হজ্জ", "সকাল-সন্ধ্যার যিকর", "ঘুম ও জাগরণ", "পবিত্রতা ও খাওয়া", "মসজিদ", "সফর", "অসুস্থতা ও দুশ্চিন্তা", "দৈনন্দিন অন্যান্য", "কুরআনের দোয়া"];
  var FILTERS = [["all", "সব"], ["sahih", "সহীহ হাদিস"], ["hanafi", "হানাফি"]];
  function passFilter(d, f) {
    if (f === "sahih") return d.tag === "sahih" || d.tag === "both" || d.tag === "all" || d.tag === "quran";
    if (f === "hanafi") return d.tag === "hanafi" || d.tag === "both" || d.tag === "all" || d.tag === "quran";
    return true;
  }
  function sortList(list) {
    // সহীহ হাদিসের দোয়া আগে, হানাফি-অনুসৃত (শুধু) পরে; গ্রুপের ক্রম বজায় রেখে
    return list.map(function (d, i) { return { d: d, i: i }; }).sort(function (a, b) {
      var ga = GRP_ORDER.indexOf(a.d.grp), gb = GRP_ORDER.indexOf(b.d.grp);
      ga = ga < 0 ? 99 : ga; gb = gb < 0 ? 99 : gb;
      if (ga !== gb) return ga - gb;
      var ra = a.d.tag === "hanafi" ? 1 : 0, rb = b.d.tag === "hanafi" ? 1 : 0;
      return ra - rb || a.i - b.i;
    }).map(function (x) { return x.d; });
  }
  function miniTag(d) { return d.tag === "hanafi" ? "হানাফিরা বেশি অনুসরণ করে" : d.tag === "quran" ? "কুরআনের আয়াত" : d.tag === "all" ? "সহীহ · সব মাজহাবে" : d.tag === "both" ? "সহীহ · সব মাজহাবে" : d.tag === "sahih" ? "সহীহ হাদিস" : ""; }
  function viewBrowse(f) {
    f = f || "all";
    var bar = '<div class="langsw filt" role="group" aria-label="ফিল্টার">' + FILTERS.map(function (x) {
      return '<a class="chip' + (x[0] === f ? ' on' : '') + '" href="#/browse' + (x[0] === "all" ? "" : "/" + x[0]) + '"' + (x[0] === f ? ' aria-current="true"' : '') + '>' + x[1] + '</a>';
    }).join(" ") + '</div>';
    main.innerHTML = '<div class="wrap page"><h1>সব দোয়া</h1>' + bar + CATS.map(function (c) {
      var list = sortList(DUAS.filter(function (d) { return d.cat === c.id && passFilter(d, f); }));
      if (!list.length) return "";
      var out = '<section class="cat"><h2>' + esc(c.name) + ' <span class="small">(' + bn(list.length) + 'টি)</span></h2>', last = null;
      list.forEach(function (d) {
        if (d.grp && d.grp !== last) { out += (last !== null ? '</div>' : '') + '<h3 class="grp">' + esc(d.grp) + '</h3><div class="og">'; last = d.grp; }
        else if (!d.grp && last !== "") { out += (last !== null ? '</div>' : '') + '<div class="og">'; last = ""; }
        out += miniHTML(d, miniTag(d));
      });
      return out + '</div></section>';
    }).join("") + '</div>';
  }

  var NAMAZ = [
    ["takbir", "নামাজ শুরুর তাকবীর"], ["sana", "সানা"], ["taawwuz", "তাআউয"], ["bismillah", "বিসমিল্লাহ"], ["fatiha", "সূরা ফাতিহা"],
    ["ikhlas", "সূরা মিলানো (উদাহরণ: ইখলাস)"], ["ruku", "রুকু"], ["sami", "রুকু থেকে ওঠা"], ["tahmid", "সোজা হয়ে দাঁড়িয়ে"], ["sajda", "সিজদা"],
    ["tashahhud", "বৈঠক: আত্তাহিয়্যাতু"], ["durood", "শেষ বৈঠক: দরূদ"], ["masura", "শেষ বৈঠক: দোয়া মাসূরা"], ["salam", "সালাম ফেরানো"], ["afterprayer", "নামাজের পরের তাসবিহ"], ["kursi", "আয়াতুল কুরসি"]
  ];
  function viewNamaz() {
    main.innerHTML = '<div class="wrap page"><h1>নামাজ মোড</h1><p class="lead" style="margin-left:0">নামাজের ধাপে ধাপে কোথায় কোন দোয়া ও তাসবিহ পড়া হয়, অর্থসহ। বিস্তারিত দেখতে দোয়ার নামে চাপুন। রাকাত ও ওয়াক্তভেদে ধাপ বদলায়, তাই এটি সাধারণ কাঠামো।</p><ol class="steps">' +
      NAMAZ.map(function (s) {
        var d = BYID[s[0]];
        var ar = d.ar.length > 140 ? d.ar.slice(0, 140) + "…" : d.ar;
        return '<li class="step"><h3>' + esc(s[1]) + '</h3><p class="ar-line" dir="rtl" lang="ar">' + esc(ar) + '</p><p class="tr-line">' + esc(d.tr.length > 220 ? d.tr.slice(0, 220) + "…" : d.tr) + ' <a class="more" href="#/d/' + esc(d.id) + '">বিস্তারিত দেখুন</a></p></li>';
      }).join("") + '</ol></div>';
  }

  function viewNames() {
    var TLN = window.NAMES_TL || {};
    var items = window.NAMES.map(function (n, i) {
      var tl = TLN[i] || window.NDTranslit(n[0]);
      return { i: i, ar: n[0], bn: n[1], tl: tl, pair: n[2] };
    });
    function card(x) {
      return '<li class="ncard"><span class="nn">' + (x.i + 1) + '</span><div class="nb"><div class="na" dir="rtl" lang="ar">' + esc(x.ar) + '</div><div class="nt">' + esc(x.tl) + '</div><div class="nm">' + esc(x.bn) + '</div>' + (x.pair ? '<span class="tag">জোড়া নাম — নিচের নোট দেখুন</span>' : '') + '</div></li>';
    }
    main.innerHTML = '<div class="wrap page"><h1>আল্লাহর সুন্দর নামসমূহ (আসমাউল হুসনা)</h1>' +
      '<p class="na allah" dir="rtl" lang="ar">اللّٰهُ</p><p class="lead" style="margin-left:0">"আল্লাহ" — সর্বোচ্চ ও সব গুণের অধিকারী সত্তার নাম। নিচে প্রচলিত ৯৯টি নাম অর্থসহ। বাংলা, আরবি বা অর্থ লিখে খুঁজুন।</p>' +
      '<input id="nsearch" class="nsearch" type="search" placeholder="নাম বা অর্থ খুঁজুন (যেমন: ক্ষমা, রাহমান)" aria-label="নাম খুঁজুন"><ul class="nlist" id="nlist"></ul>' +
      '<div class="note"><b>জরুরি নোট:</b> সহীহ বুখারী (৭৩৯২) ও সহীহ মুসলিম (২৬৭৭)-এ আছে, আল্লাহর ৯৯টি নাম আছে; যে তা সংরক্ষণ/আয়ত্ত করবে সে জান্নাতে যাবে। কিন্তু ৯৯টি নামের নির্দিষ্ট তালিকা সহীহ হাদিসে নেই। প্রচলিত তালিকাটি তিরমিযী (৩৫০৭)-এর বর্ণনা ও আলেমদের সংকলনভিত্তিক, আর ওই বর্ণনার তালিকাংশ দুর্বল বলে পরিচিত; তালিকায় আলেমদের মধ্যে কিছু নামে মতভেদ আছে। আল্লাহর নাম ৯৯টিতেই সীমিত নয়। "জোড়া নাম" (যেমন কাবিদ-বাসিত, খাফিদ-রাফি, মুইয্য-মুযিল, মুকাদ্দিম-মুআখখির, মানি, দার্র-নাফি) সম্পর্কে অনেক আলেমের মত হলো, এগুলো একসাথে জোড়ায় বলা উচিত, এককভাবে নাম ধরে ডাকা নয়। এই তালিকা ও অর্থ কোনো আলেম দিয়ে যাচাই করে নিন।</div></div>';
    var list = document.getElementById("nlist"), box = document.getElementById("nsearch");
    function render(q) {
      q = (q || "").trim();
      var qa = window.NDSearch ? window.NDSearch.stripMarks(q) : q;
      var rs = !q ? items : items.filter(function (x) {
        return x.bn.indexOf(q) >= 0 || x.tl.indexOf(q) >= 0 || (qa && window.NDSearch.stripMarks(x.ar).indexOf(qa) >= 0) ||
          (window.NDSearch && window.NDSearch.skeleton(q).length > 1 && window.NDSearch.skeleton(x.tl).indexOf(window.NDSearch.skeleton(q)) >= 0);
      });
      list.innerHTML = rs.length ? rs.map(card).join("") : '<li class="empty">কিছু পাওয়া যায়নি।</li>';
    }
    render("");
    box.addEventListener("input", function () { render(box.value); });
  }

  function viewSaved() {
    var ids = savedList().filter(function (i) { return BYID[i]; });
    main.innerHTML = '<div class="wrap page"><h1>সংরক্ষিত দোয়া</h1>' + (ids.length
      ? '<div class="og">' + ids.map(function (i) { return miniHTML(BYID[i]); }).join("") + '</div>'
      : '<div class="empty"><b>এখনও কিছু সংরক্ষণ করেননি</b>যেকোনো দোয়ার কার্ডে "সংরক্ষণ" চাপলে এখানে জমা হবে। এটি শুধু আপনার ডিভাইসে থাকে।</div>') + '</div>';
  }

  // তাসবিহ
  function viewTasbih(id) {
    var list = DUAS.filter(function (d) { return d.count; });
    var cur = BYID[id] && BYID[id].count ? BYID[id] : (BYID[id] ? BYID[id] : BYID[store("nd-tz-cur") || "subhanallah"]) || BYID.subhanallah;
    if (!cur) cur = BYID.subhanallah;
    var counts = store("nd-counts") || {};
    var target = (store("nd-targets") || {})[cur.id] || cur.count || 33;
    var n = counts[cur.id] || 0;
    var targets = [3, 7, 11, 33, 34, 99, 100, 313, 1000];
    if (targets.indexOf(target) === -1) targets.push(target);
    targets.sort(function (a, b) { return a - b; });
    main.innerHTML = '<div class="wrap page"><h1>তাসবিহ কাউন্টার</h1><div class="tasbih"><div class="counter">' +
      '<p class="ar-full ar" dir="rtl" lang="ar">' + esc(cur.ar.length > 60 ? cur.title : cur.ar) + '</p><p class="mean">' + esc(cur.tr.length > 90 ? cur.title : cur.tr) + '</p>' +
      '<button class="bigbtn" id="tap" type="button" aria-label="গুনুন"><span class="n" id="cnt">' + bn(n) + '</span><span class="of">লক্ষ্য <span id="tgt">' + bn(target) + '</span></span></button>' +
      '<div class="bar-prog" aria-hidden="true"><i id="prog"></i></div>' +
      '<div class="row"><label for="tsel" class="small" style="align-self:center">লক্ষ্য:</label><select id="tsel" style="font:inherit;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);padding:0 10px">' + targets.map(function (t) { return '<option value="' + t + '"' + (t === target ? " selected" : "") + ">" + bn(t) + "</option>"; }).join("") + '</select>' +
      '<button class="act" id="undo" type="button">−১</button><button class="act" id="reset" type="button">রিসেট</button></div>' +
      '<p class="small" style="margin-top:14px"><a href="#/d/' + esc(cur.id) + '">এই দোয়ার পূর্ণ অর্থ দেখুন</a></p></div>' +
      '<div><h2 style="margin-top:0">কোনটি গুনবেন?</h2><div class="zlist">' + list.map(function (d) {
        return '<button class="zbtn" type="button" data-id="' + esc(d.id) + '" aria-pressed="' + (d.id === cur.id) + '"><span>' + esc(d.title) + '</span><span class="ar" dir="rtl" lang="ar">' + esc(d.ar.length > 40 ? "" : d.ar) + '</span></button>';
      }).join("") + '</div></div></div></div>';

    store("nd-tz-cur", cur.id);
    function paint() {
      var c = (store("nd-counts") || {})[cur.id] || 0;
      document.getElementById("cnt").textContent = bn(c);
      document.getElementById("tgt").textContent = bn(target);
      document.getElementById("prog").style.width = Math.min(100, (c % target === 0 && c > 0 ? 100 : (c % target) / target * 100)) + "%";
    }
    paint();
    document.getElementById("tap").addEventListener("click", function () {
      var all = store("nd-counts") || {}; all[cur.id] = (all[cur.id] || 0) + 1; store("nd-counts", all);
      paint();
      if (all[cur.id] % target === 0) { if (navigator.vibrate) navigator.vibrate([120, 80, 120]); toast("মাশাআল্লাহ, " + bn(target) + " পূর্ণ হয়েছে (মোট " + bn(all[cur.id]) + ")"); }
      else if (navigator.vibrate) navigator.vibrate(15);
    });
    document.getElementById("undo").addEventListener("click", function () { var all = store("nd-counts") || {}; all[cur.id] = Math.max(0, (all[cur.id] || 0) - 1); store("nd-counts", all); paint(); });
    document.getElementById("reset").addEventListener("click", function () { var all = store("nd-counts") || {}; all[cur.id] = 0; store("nd-counts", all); paint(); });
    document.getElementById("tsel").addEventListener("change", function (e) { var t = store("nd-targets") || {}; t[cur.id] = +e.target.value; store("nd-targets", t); target = +e.target.value; paint(); });
    main.querySelectorAll(".zbtn").forEach(function (b) { b.addEventListener("click", function () { location.hash = "#/tasbih/" + b.getAttribute("data-id"); }); });
  }

  // ── রাউটার ───────────────────────────────────────────
  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/"), name = parts[0] || "home", arg = parts.slice(1).join("/");
    var cur = name;
    if (name === "s") { cur = "home"; viewHome(decodeURIComponent(arg)); }
    else if (name === "d") { cur = "browse"; viewDetail(arg); }
    else if (name === "w") { cur = "home"; viewWord(arg); }
    else if (name === "browse") viewBrowse(arg);
    else if (name === "namaz") viewNamaz();
    else if (name === "names") viewNames();
    else if (name === "saved") viewSaved();
    else if (name === "tasbih") viewTasbih(arg);
    else { cur = "home"; viewHome(""); }
    document.querySelectorAll("#nav a").forEach(function (a) {
      if (a.getAttribute("data-route") === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = (name === "d" && BYID[arg] ? BYID[arg].title + " — " : "") + "নূর দোয়া";
    if (name !== "s") window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();

  // ── অফলাইন (সার্ভিস ওয়ার্কার) ───────────────────────
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
})();
