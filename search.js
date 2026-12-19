/* নূর দোয়া — ফাজি সার্চ
   আরবি, বাংলা উচ্চারণ, ইংরেজি উচ্চারণ ও বাংলা বর্ণনা: সবকিছুকে একটি "ধ্বনি-কাঠামো" (consonant skeleton)-তে নামিয়ে মেলানো হয়,
   যাতে বানান ভুল বা ভিন্ন বানানেও সবচেয়ে কাছের দোয়া পাওয়া যায়। */
(function (root) {
  var BN = {
    "ক": "k", "খ": "k", "গ": "g", "ঘ": "g", "ঙ": "n", "চ": "s", "ছ": "s", "জ": "j", "ঝ": "j", "ঞ": "n",
    "ট": "t", "ঠ": "t", "ড": "d", "ঢ": "d", "ণ": "n", "ত": "t", "থ": "t", "দ": "d", "ধ": "d", "ন": "n",
    "প": "f", "ফ": "f", "ব": "b", "ভ": "b", "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "s", "ষ": "s", "স": "s",
    "হ": "h", "ড়": "r", "ঢ়": "r", "য়": "", "ৎ": "t", "ং": "n", "ঃ": "h", "ঁ": ""
  };
  var AR = {
    "ب": "b", "ت": "t", "ث": "s", "ج": "j", "ح": "h", "خ": "k", "د": "d", "ذ": "j", "ر": "r", "ز": "j",
    "س": "s", "ش": "s", "ص": "s", "ض": "d", "ط": "t", "ظ": "j", "غ": "g", "ف": "f", "ق": "k", "ك": "k", "ک": "k",
    "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "t", "ع": "", "ء": "", "ئ": "", "ؤ": "", "ا": "", "أ": "", "إ": "", "آ": "",
    "و": "", "ي": "", "ى": "", "ی": ""
  };
  var LAT = { "q": "k", "c": "k", "z": "j", "x": "ks", "p": "f", "v": "f" };

  function stripMarks(s) {
    return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200c\u200d]/g, "");
  }

  // Arabic/Bangla/Latin টেক্সটকে ধ্বনি-কাঠামোতে রূপান্তর
  function skeleton(text) {
    if (!text) return "";
    var s = stripMarks(String(text).toLowerCase()).normalize("NFC");
    // বাংলা: য়, ড়, ঢ় (নুক্তাসহ বা ছাড়া) এবং য-ফলা সামলানো
    s = s.replace(/\u09DF|\u09AF\u09BC/g, "").replace(/\u09DC|\u09A1\u09BC/g, "r").replace(/\u09DD|\u09A2\u09BC/g, "r").replace(/\u09CD\u09AF/g, "");
    // ইংরেজি ডিগ্রাফ
    s = s.replace(/sh/g, "s").replace(/kh/g, "k").replace(/gh/g, "g").replace(/th/g, "t").replace(/dh/g, "d").replace(/ch/g, "s").replace(/ph/g, "f");
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (BN.hasOwnProperty(ch)) out += BN[ch];
      else if (AR.hasOwnProperty(ch)) out += AR[ch];
      else if (/[a-z]/.test(ch)) {
        if (LAT.hasOwnProperty(ch)) out += LAT[ch];
        else if ("aeiouyw".indexOf(ch) === -1) out += ch;
      } else if (/[\s]/.test(ch)) out += " ";
      // বাংলা স্বরবর্ণ, চিহ্ন ও অন্যান্য: বাদ
    }
    // ডাবল অক্ষর একটি করা
    out = out.replace(/(.)\1+/g, "$1");
    return out.replace(/\s+/g, " ").trim();
  }

  function noSpace(s) { return s.replace(/ /g, ""); }

  function bigrams(s) {
    var m = {}, n = 0;
    for (var i = 0; i < s.length - 1; i++) { var g = s.substr(i, 2); m[g] = (m[g] || 0) + 1; n++; }
    return { m: m, n: n };
  }

  function grams(s, n) {
    var m = {}, c = 0;
    for (var i = 0; i + n <= s.length; i++) { var g = s.substr(i, n); m[g] = (m[g] || 0) + 1; c++; }
    return { m: m, n: c };
  }
  function overlap(a, b) {
    var inter = 0;
    for (var g in a.m) if (b.m[g]) inter += Math.min(a.m[g], b.m[g]);
    return inter;
  }

  // ধ্বনি-কাঠামো দুটির মিল (০–১)। ত্রি-গ্রাম ব্যবহার করা হয় যাতে লম্বা আরবি টেক্সটে দৈবাৎ মিল না ধরে।
  function simSkeleton(q, t) {
    q = noSpace(q); t = noSpace(t);
    if (q.length < 2 || !t) return 0;
    var cov = q.length / t.length;
    if (t.indexOf(q) !== -1) {
      if (q.length >= 5) return Math.min(1, 0.85 + 0.15 * Math.min(1, cov * 1.5));
      return cov >= 0.75 ? 0.85 + 0.15 * cov : 0.2 + 0.5 * cov;
    }
    if (q.length < 4) return 0;
    var a = grams(q, 3), b = grams(t, 3);
    var inter = overlap(a, b);
    var contain = a.n ? inter / a.n : 0;
    var dice = (a.n + b.n) ? (2 * inter) / (a.n + b.n) : 0;
    var r = Math.min(1, cov);
    return 0.92 * (contain * (1 - r * 0.5) + dice * r * 0.5);
  }

  // বর্ণনামূলক শব্দ (বাংলা/ইংরেজি) মেলানো
  function wordsOf(s) {
    return stripMarks(String(s).toLowerCase()).replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  }
  function stemBn(w) {
    // সাধারণ বিভক্তি ছেঁটে নেওয়া: ঘুমের → ঘুম
    return w.replace(/(গুলো|গুলি|দের|েরা|ের|কে|তে|ে|য়|র)$/u, "");
  }
  function descScore(qWords, fields) {
    if (!qWords.length) return 0;
    var hit = 0, counted = 0;
    qWords.forEach(function (qw) {
      if (qw.length < 2) return;
      counted++;
      var qs = stemBn(qw), best = 0;
      for (var i = 0; i < fields.length; i++) {
        var fw = fields[i];
        var ws = stemBn(fw);
        if (fw === qw || ws === qs) { best = 1; break; }
        if (qs.length >= 3 && (ws.indexOf(qs) === 0 || qs.indexOf(ws) === 0 && ws.length >= 3)) best = Math.max(best, 0.85);
        else if (qs.length >= 4 && (ws.indexOf(qs) !== -1)) best = Math.max(best, 0.6);
      }
      hit += best;
    });
    return counted ? hit / counted : 0;
  }

  // OCR বা ভয়েসে অক্ষর ভুল হলে: দ্বি-গ্রাম dice (দৈর্ঘ্য কাছাকাছি হলে ভালো কাজ করে)
  function simLenient(q, t) {
    q = noSpace(q); t = noSpace(t);
    if (q.length < 6 || t.length < 4) return 0;
    var a = grams(q, 2), b = grams(t, 2);
    var inter = overlap(a, b);
    var dice = (a.n + b.n) ? (2 * inter) / (a.n + b.n) : 0;
    var lenRatio = Math.min(q.length, t.length) / Math.max(q.length, t.length);
    return Math.max(0, (dice - 0.25)) * 1.2 * (0.5 + 0.5 * lenRatio);
  }

  function buildIndex(duas) {
    return duas.map(function (d) {
      var titleSk = skeleton(d.title);
      var tlSk = skeleton(d.tl);
      var arSk = skeleton(d.ar);
      var kwSk = (d.kw || []).map(skeleton).filter(Boolean);
      var descWords = wordsOf([d.title, (d.kw || []).join(" ")].join(" "));
      var descWords2 = wordsOf([d.purpose, d.when].join(" "));
      return { d: d, titleSk: titleSk, tlSk: tlSk, arSk: arSk, kwSk: kwSk, descWords: descWords, descWords2: descWords2 };
    });
  }

  var STOP = ["দোয়া", "দোআ", "দুআ", "দুয়া", "দোয়াটা", "দোয়াটি", "জন্য", "এর", "কি", "কী", "কিসের", "করে", "যখন", "সময়", "পড়ার", "পড়া", "পড়ি", "শরীফ", "শরিফ", "আছে", "একটা", "একটি", "কোন", "কোনো", "বলে", "বলা", "যা", "যাওয়ার", "যাওয়া", "যাবার", "ঢোকার", "সময়ে", "সেই", "ওই", "dua", "doa", "dwa", "for", "the", "of", "a", "to", "when", "sharif"];
  function clean(q) {
    var ws = String(q).split(/\s+/).filter(Boolean);
    var kept = ws.filter(function (w) { return STOP.indexOf(w.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "")) === -1; });
    return kept.join(" ");
  }

  function search(index, query, limit, opts) {
    var lenient = !!(opts && opts.lenient);
    query = clean((query || "").trim());
    if (!query) return [];
    var qSk = skeleton(query);
    var qWords = wordsOf(query);
    var results = index.map(function (e) {
      var phon = Math.max(
        simSkeleton(qSk, e.arSk),
        simSkeleton(qSk, e.tlSk),
        simSkeleton(qSk, e.titleSk)
      );
      if (lenient) phon = Math.max(phon, simLenient(qSk, e.arSk), simLenient(qSk, e.tlSk));
      var kwBest = 0;
      for (var i = 0; i < e.kwSk.length; i++) kwBest = Math.max(kwBest, simSkeleton(qSk, e.kwSk[i]) * 0.97);
      var desc = Math.max(descScore(qWords, e.descWords), descScore(qWords, e.descWords2) * 0.75);
      var score = Math.max(phon, kwBest, desc * 0.92);
      // দুই ধরনের মিল একসাথে থাকলে সামান্য বোনাস
      if (phon > 0.4 && desc > 0.4) score = Math.min(1, score + 0.05);
      return { d: e.d, score: score };
    }).filter(function (r) { return r.score >= 0.3; });
    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, limit || 5);
  }

  var api = { skeleton: skeleton, buildIndex: buildIndex, search: search, stripMarks: stripMarks };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NDSearch = api;
})(typeof window !== "undefined" ? window : this);
