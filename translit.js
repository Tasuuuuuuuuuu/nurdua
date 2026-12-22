/* নূর দোয়া — আরবি (হরকতসহ) থেকে বাংলা উচ্চারণ।
   নিয়ম: হ্রস্ব ও দীর্ঘ স্বর দুটোই আ-কার/ই-কার/উ-কার, দীর্ঘ ঈ ও ঊ আলাদা (ী, ূ);
   শাদ্দা = দ্বিত্ব (রাব্বানা); আল-এর সূর্য-অক্ষরে মিশে যায় (আর রাহমান);
   থামার জায়গায় (কমা, দাঁড়ি, শেষ) শেষের হ্রস্ব স্বর বাদ যায়। */
(function (root) {
  var CONS = { "ب": "ব", "ت": "ত", "ث": "স", "ج": "জ", "ح": "হ", "خ": "খ", "د": "দ", "ذ": "য", "ر": "র", "ز": "য", "س": "স", "ش": "শ", "ص": "স", "ض": "দ", "ط": "ত", "ظ": "য", "غ": "গ", "ف": "ফ", "ق": "ক", "ك": "ক", "ل": "ল", "م": "ম", "ن": "ন", "ه": "হ", "ة": "ত" };
  var HAMZA = { "ء": 1, "أ": 1, "إ": 1, "ؤ": 1, "ئ": 1 };
  var IND = { a: "আ", i: "ই", u: "উ" };
  var SIGN = { a: "া", i: "ি", u: "ু" };
  var FATHA = "\u064E", DAMMA = "\u064F", KASRA = "\u0650", SHADDA = "\u0651", SUKUN = "\u0652", DAGGER = "\u0670", FT = "\u064B", DT = "\u064C", KT = "\u064D";
  var ART = "\u0001";

  function parse(tok) {
    var L = [], cur = null;
    for (var i = 0; i < tok.length; i++) {
      var ch = tok.charAt(i), code = ch.charCodeAt(0);
      var isMark = (code >= 0x064B && code <= 0x0652) || code === 0x0670 || code === 0x0653;
      var isLetter = (code >= 0x0621 && code <= 0x064A) || code === 0x0671;
      if (isLetter) { cur = { c: ch === "ٱ" ? "ا" : ch, a: 0, i: 0, u: 0, sh: 0, sk: 0, dg: 0, ft: 0, kt: 0, dt: 0, wasl: ch === "ٱ" }; L.push(cur); }
      else if (isMark && cur) {
        if (ch === FATHA) cur.a = 1; else if (ch === KASRA) cur.i = 1; else if (ch === DAMMA) cur.u = 1;
        else if (ch === SHADDA) cur.sh = 1; else if (ch === SUKUN) cur.sk = 1; else if (ch === DAGGER) cur.dg = 1;
        else if (ch === FT) cur.ft = 1; else if (ch === KT) cur.kt = 1; else if (ch === DT) cur.dt = 1;
      }
    }
    return L;
  }
  function hasVowel(l) { return l.a || l.i || l.u || l.ft || l.kt || l.dt || l.dg; }
  function vkey(l) { return l.a ? "a" : l.i ? "i" : l.u ? "u" : null; }

  // এক শব্দ। opts.pause = থামার জায়গা কি না। ফেরত: { out, art, wasl }
  function word(tok, pause) {
    var L = parse(tok), n = L.length, out = "", art = false, wasl = false, i;
    if (!n) return { out: "", art: false, wasl: false };
    var lastVow = null;       // সর্বশেষ বসানো স্বরের ধরন: "a","i","u" বা null
    var lastIsSign = false;   // সর্বশেষ আউটপুট কি স্বরচিহ্ন (পরিবর্তনযোগ্য)
    var lastIsInd = false;    // সর্বশেষ আউটপুট কি স্বতন্ত্র স্বরবর্ণ
    var assim = false;        // আগের অক্ষর আল-এর লাম (বিলীন)
    function push(s) { out += s; }
    function vowelOut(v) { out += SIGN[v]; lastVow = v; lastIsSign = true; lastIsInd = false; }
    // আল-এর শুরু ধরা
    var a0 = -1;
    if (L[0].c === "ا" && !hasVowel(L[0]) && L[1] && L[1].c === "ل") a0 = 0;
    else if (n > 2 && /[وفبكل]/.test(L[0].c) && L[1].c === "ا" && !hasVowel(L[1]) && L[2] && L[2].c === "ل") a0 = 1;
    for (i = 0; i < n; i++) {
      var l = L[i], c = l.c, last = (i === n - 1);
      var next = L[i + 1], isLastCons = last;
      // আলিফ
      if (c === "ا") {
        if (i === a0) { // আল-এর আলিফ
          art = a0 === 0; if (a0 === 0) { out = ART + IND.a; lastIsInd = true; lastVow = "a"; }
          continue;
        }
        if (i === 0) { // শুরুর হামযাতুল ওয়াসল (ক্রিয়া ইত্যাদি)
          wasl = true;
          var l3 = L[2], v3 = l3 && l3.u ? "u" : "i"; if (L[1] && L[1].c === "س" && l3 && l3.c === "م") v3 = "i";
          out = ART + IND[v3]; lastIsInd = true; lastVow = v3; continue;
        }
        if (next && next.sk && !hasVowel(l)) { continue; } // ওয়াসল আলিফ (ওয়াগফির)
        continue; // দীর্ঘ আ
      }
      if (c === "آ") { push(IND.a); lastIsInd = true; lastVow = "a"; continue; }
      if (c === "ى") { continue; }
      // বিলীন আল-এর লাম: লামে কোনো চিহ্ন নেই এবং পরের অক্ষরে শাদ্দা
      if (c === "ل" && !hasVowel(l) && !l.sk && !l.sh && next && next.sh && i > 0) { assim = true; continue; }
      if (c === "ل" && !hasVowel(l) && !l.sk && !l.sh && next && next.sh && i === 0) { assim = true; continue; }
      // হামযা / আইন
      if (HAMZA[c] || c === "ع") {
        var hv0 = vkey(l) || (l.dg ? "a" : null);
        if (hv0) { push(IND[hv0]); lastIsInd = true; lastIsSign = false; lastVow = hv0; }
        else { push("'"); lastIsInd = false; lastIsSign = false; lastVow = null; }
        continue;
      }
      // ওয়াও / ইয়া
      if (c === "و" || c === "ي") {
        var hv = hasVowel(l);
        if (!hv && !l.sh) {
          // দীর্ঘ স্বর বা দ্বিস্বর
          if (c === "و" && lastVow === "u") { if (lastIsSign) out = out.slice(0, -1) + "ূ"; else if (lastIsInd) out = out.slice(0, -1) + "ঊ"; lastVow = "uu"; continue; }
          if (c === "ي" && lastVow === "i") { if (lastIsSign) out = out.slice(0, -1) + "ী"; else if (lastIsInd) out = out.slice(0, -1) + "ঈ"; lastVow = "ii"; continue; }
          if (lastVow === "a") { push(c === "و" ? "ও" : "ই"); lastIsSign = false; lastIsInd = false; lastVow = null; continue; }
        }
        // ব্যঞ্জন হিসেবে
        var prevI = lastVow === "i" || lastVow === "ii";
        var afterVow = (lastVow === "i" || lastVow === "ii" || lastVow === "u" || lastVow === "uu") && (lastIsSign || lastIsInd);
        var y = c === "و" ? "ওয়" : (afterVow ? "য়" : "ইয়");
        var vv = vkey(l);
        var core = c === "و" ? "ওয" : "য";
        if (c === "و") core = "ওয়"; 
        if (l.sh) { push(c === "و" ? "ওওয়" : (afterVow ? "য়্য" : "ইয়্য")); }
        else push(y);
        if (vv && !(last && pause)) { vowelOut(vv); }
        else if (l.ft) { vowelOut("a"); if (!(last && pause)) push("ন"); }
        else if (l.dg) { vowelOut("a"); }
        else { lastVow = null; lastIsSign = false; }
        continue;
      }
      // সাধারণ ব্যঞ্জন
      var b = CONS[c]; if (!b) continue;
      if (c === "ة") { b = (last && pause) ? "হ" : "ত"; }
      var cons = b;
      var v = vkey(l);
      var dropV = last && pause && !l.ft && !l.dg; // থামলে শেষ হ্রস্ব স্বর বাদ
      if (l.sh) {
        if (assim && !(c === "ل")) cons = b + " " + b; else cons = b + "্" + b;
        // শুরুতে আল-এর পর সূর্য অক্ষর
      } else if (assim) { assim = false; }
      assim = false;
      push(cons);
      lastIsInd = false;
      if (l.ft) { vowelOut("a"); if (!(last && pause)) push("ন"); lastVow = "a"; }
      else if (l.kt) { if (!(last && pause)) { vowelOut("i"); push("ন"); } else { lastVow = null; lastIsSign = false; } }
      else if (l.dt) { if (!(last && pause)) { vowelOut("u"); push("ন"); } else { lastVow = null; lastIsSign = false; } }
      else if (v && !dropV) { vowelOut(v); if (l.dg && v === "a") { /* ইতিমধ্যে া */ } }
      else if (l.dg) { vowelOut("a"); }
      else { lastVow = v && dropV ? null : null; lastIsSign = false; }
      // আল-এর চান্দ্র লাম: সাকিন লাম, তারপর ফাঁকা
      if (i === a0 + 1 && a0 >= 0 && c === "ل" && l.sk) { push(" "); }
    }
    return { out: out, art: art || (a0 === 1 ? false : false), wasl: wasl, a0: a0 };
  }

  var KEEP = { "وقب": 1, "وسع": 1, "وهب": 1, "وحده": 1, "وجهت": 1, "وجهي": 1, "واليت": 1, "وعدته": 1, "وعدت": 1, "فضلك": 1, "فطر": 1, "فردا": 1, "فقير": 1, "وليي": 1, "وارثين": 1 };
  function rootW(tok) {
    return !!KEEP[tok.replace(/[\u064B-\u0652\u0670]/g, "")];
  }
  function translit(text) {
    var toks = String(text || "").replace(/\s*[۝۞]/g, "\u200B").split(/\s+/).filter(Boolean);
    var res = [], prevPause = true, prevEndsVowel = false;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], pause = /[،.؛؟!\u200B]$/.test(t) || i === toks.length - 1;
      var clean = t.replace(/[،.؛؟!\u200B]/g, "");
      if (!clean) continue;
      // সংযোজক ওয়া/ফা আলাদা করা (মূল ধাতুর অংশ হলে নয়)
      var m = /^([وف])\u064E(.+)$/.exec(clean);
      if (m && m[2].replace(/[\u064B-\u0652\u0670]/g, "").length >= 2 && !rootW(clean, m[1])) {
        res.push(m[1] === "و" ? "ওয়া" : "ফা"); prevPause = false; prevEndsVowel = true; clean = m[2];
      }
      var w = word(clean, pause), s = w.out;
      var startsMark = s.charAt(0) === ART;
      if (startsMark) {
        s = s.slice(1);
        var silent = !prevPause && prevEndsVowel && res.length;
        if (silent) { // আগের শব্দের শেষে জুড়ে দেওয়া
          var rest = s.slice(1);  // শুরুর স্বরবর্ণ (আ/ই/উ) নীরব
          res[res.length - 1] += rest;
        } else res.push(s);
      } else res.push(s);
      prevPause = pause;
      var lastCh = s.charAt(s.length - 1);
      prevEndsVowel = /[\u09BE\u09BF\u09C0\u09C1\u09C2\u0986\u0987\u0989\u0993\u09C7\u09C8]/.test(lastCh) || /[আইউঈঊ]$/.test(s);
      if (pause && /[،.؛؟!\u200B]$/.test(t)) { res[res.length - 1] += (t.slice(-1) === "،" ? "," : (i === toks.length - 1 && !/[.؛؟!]$/.test(t) ? "" : "।")); }
    }
    return res.join(" ").replace(/\s+([,।])/g, "$1").replace(/\s{2,}/g, " ").trim();
  }
  root.NDTranslit = translit;
  if (typeof module !== "undefined") module.exports = translit;
})(typeof window !== "undefined" ? window : this);
