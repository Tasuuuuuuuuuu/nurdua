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

  function cardHTML(d) {
    var words = d.parts.map(function (p) {
      return '<div class="w"><span class="a" lang="ar">' + esc(p[0]) + '</span><span class="b" lang="bn">' + esc(p[1]) + "</span></div>";
    }).join("");
    var saved = isSaved(d.id);
    return '' +
      '<article class="card" data-id="' + esc(d.id) + '">' +
      '<div class="card-h"><h2>' + esc(d.title) + '</h2><div class="tags">' +
      '<span class="tag ok">উদ্দেশ্য: ' + esc(d.purpose) + '</span>' +
      '<span class="tag">' + esc(catName(d.cat)) + '</span>' +
      (d.grade ? '<span class="tag">' + esc(d.grade) + '</span>' : '') +
      '</div></div>' +
      '<div class="card-b">' +
      '<p class="ar-full" dir="rtl" lang="ar">' + esc(d.ar) + '</p>' +
      '<p class="pl">শব্দে শব্দে অর্থ</p>' +
      '<div class="words" dir="rtl" lang="ar">' + words + '</div>' +
      '<div class="tr"><p class="pl">পূর্ণ অনুবাদ</p><p class="t">' + esc(d.tr) + '</p></div>' +
      '<div class="tl"><p class="pl">বাংলা উচ্চারণ (সহায়ক)</p><p>' + esc(d.tl) + '</p></div>' +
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
      '<div class="langsw"><label for="vlang">ভয়েসের ভাষা:</label><select id="vlang"><option value="ar-SA">আরবি (তিলাওয়াত/দোয়া)</option><option value="bn-BD">বাংলা (বর্ণনা)</option><option value="en-US">English</option></select></div>';
  }

  function setStatus(msg) { var s = document.getElementById("status"); if (s) s.textContent = msg || ""; }

  function bindSearchForm() {
    var form = document.getElementById("sform"); if (!form) return;
    var input = document.getElementById("q");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim(); if (!v) { setStatus("কিছু লিখুন, বলুন বা ছবি দিন।"); input.focus(); return; }
      location.hash = "#/s/" + encodeURIComponent(v);
    });

    var mic = document.getElementById("micBtn"), rec = null, listening = false;
    mic.addEventListener("click", function () {
      if (!SR) { setStatus("এই ব্রাউজারে ভয়েস সার্চ নেই। Chrome বা Edge ব্যবহার করুন, অথবা লিখে খুঁজুন।"); return; }
      if (listening && rec) { rec.stop(); return; }
      rec = new SR();
      rec.lang = document.getElementById("vlang").value; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
      rec.onstart = function () { listening = true; mic.setAttribute("aria-pressed", "true"); setStatus("শুনছি… দোয়াটি পড়ুন বা বলুন।"); };
      rec.onresult = function (ev) {
        var t = ""; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
        input.value = t;
        if (ev.results[ev.results.length - 1].isFinal) { setStatus("শোনা গেছে: " + t); }
      };
      rec.onerror = function (ev) {
        var m = ev.error === "not-allowed" ? "মাইক্রোফোনের অনুমতি দিন।" : ev.error === "no-speech" ? "কিছু শোনা যায়নি, আবার চেষ্টা করুন।" : "ভয়েস চিনতে সমস্যা হয়েছে (" + ev.error + ")। লিখে খুঁজুন।";
        setStatus(m);
      };
      rec.onend = function () {
        listening = false; mic.setAttribute("aria-pressed", "false");
        if (input.value.trim()) location.hash = "#/s/" + encodeURIComponent(input.value.trim());
      };
      try { rec.start(); } catch (e) { setStatus("ভয়েস শুরু করা যায়নি।"); }
    });

    var cam = document.getElementById("camBtn"), file = document.getElementById("camInput");
    cam.addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      setStatus("ছবি থেকে লেখা পড়া হচ্ছে… (প্রথমবার একটু সময় লাগতে পারে, ইন্টারনেট লাগবে)");
      loadOCR().then(function (T) {
        return T.recognize(f, "ara", {});
      }).then(function (r) {
        var text = (r && r.data && r.data.text || "").replace(/\s+/g, " ").trim();
        if (!text) { setStatus("ছবিতে পড়ার মতো লেখা পাওয়া যায়নি। পরিষ্কার ও কাছ থেকে তোলা ছবি দিন।"); return; }
        input.value = text; setStatus("ছবি থেকে পাওয়া লেখা: " + text);
        location.hash = "#/s/" + encodeURIComponent(text);
      }).catch(function () {
        setStatus("ছবি থেকে পড়া যায়নি। ইন্টারনেট সংযোগ দেখুন বা লিখে খুঁজুন।");
      });
      file.value = "";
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

  function viewHome(q) {
    var html = '<section class="hero"><div class="wrap">' +
      '<p class="kicker">কুরআন · হাদিস · দোয়া ও তাসবিহ</p>' +
      '<h1>যেকোনো দোয়ার অর্থ জানুন সহজে</h1>' +
      '<p class="lead">আরবিতে বা উচ্চারণ করে লিখুন, মুখে বলুন বা ছবি তুলুন। ভুল হলেও সমস্যা নেই, আমরা সবচেয়ে কাছের দোয়াটি খুঁজে দেব।</p>' +
      searchFormHTML(q) +
      '<div class="chips"><span>যেমন:</span>' + CHIPS.map(function (c) { return '<a class="chip" href="#/s/' + encodeURIComponent(c[1]) + '">' + esc(c[0]) + "</a>"; }).join("") + '</div>' +
      '</div></section><section class="result" id="res"><div class="wrap" id="resin"></div></section>';
    main.innerHTML = html;
    bindSearchForm();
    var box = document.getElementById("resin");
    if (q) {
      var r = window.NDSearch.search(INDEX, q, 4);
      var top = r[0];
      if (!top || top.score < 0.5) {
        var near = r.filter(function (x) { return x.score >= 0.35; });
        box.innerHTML = '<div class="empty"><b>মিলের মতো কোনো দোয়া পাওয়া যায়নি</b>লেখাটি আরবিতে, বাংলা উচ্চারণে বা সহজ বর্ণনায় (যেমন "ঘুমের দোয়া") আবার লিখে দেখুন। অথবা <a href="#/browse">সব দোয়ার তালিকা</a> দেখুন। আমরা অনুমানে কোনো উত্তর দিই না।</div>' +
          (near.length ? '<div class="others"><h3>দূরের সম্ভাব্য কিছু, তবে নিশ্চিত নয়</h3><div class="og">' + near.map(function (x) { return miniHTML(x.d, "মিল " + bn(Math.round(x.score * 100)) + "%"); }).join("") + '</div></div>' : "");
      } else {
        var pct = Math.round(top.score * 100);
        var label = top.score >= 0.85 ? "খুব ভালো মিল" : "সম্ভাব্য মিল";
        box.innerHTML = '<div class="you"><p>আপনি লিখেছেন: <b>' + esc(q.length > 120 ? q.slice(0, 120) + "…" : q) + '</b></p><span class="match">' + label + " · " + bn(pct) + '%</span></div>' +
          '<h2 class="ask">আপনি কি এই দোয়াটির কথাই বলছেন?</h2>' + cardHTML(top.d) +
          (function () {
            var more = r.slice(1, 4).filter(function (x) { return x.score >= 0.4; });
            return more.length ? '<div class="others"><h3>এটা না হলে, এগুলো দেখুন</h3><div class="og">' + more.map(function (x) { return miniHTML(x.d, "মিল " + bn(Math.round(x.score * 100)) + "%"); }).join("") + '</div></div>' : "";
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

  function viewBrowse() {
    main.innerHTML = '<div class="wrap page"><h1>সব দোয়া</h1>' + CATS.map(function (c) {
      var list = DUAS.filter(function (d) { return d.cat === c.id; });
      return '<section class="cat"><h2>' + esc(c.name) + ' <span class="small">(' + bn(list.length) + 'টি)</span></h2><div class="og">' + list.map(function (d) { return miniHTML(d); }).join("") + '</div></section>';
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
    else if (name === "browse") viewBrowse();
    else if (name === "namaz") viewNamaz();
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
