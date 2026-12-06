/* Veganew app. Plain JS, no build step. State is saved on the device. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------- storage ----------
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var pantry = new Set(load("vn_pantry", []));
  var prep = load("vn_prep", []);          // [{id, servings}]
  var skillCount = load("vn_skills", {});  // skillId -> times
  var us = load("vn_us", false);           // false = metric
  var theme = load("vn_theme", (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light");
  function applyTheme() { document.body.setAttribute("data-theme", theme); var m = $("meta[name=theme-color]"); if (m) m.content = theme === "dark" ? "#1E0A15" : "#FFF1F3"; }
  applyTheme();
  var savePantry = function () { save("vn_pantry", Array.from(pantry)); };

  // ---------- helpers ----------
  var byId = {}; RECIPES.forEach(function (r) { byId[r.id] = r; });
  var catOf = {}; Object.keys(CATS).forEach(function (c) { CATS[c].forEach(function (n) { catOf[n] = c; }); });
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1600); }
  // Photo with emoji fallback (if the photo fails to load the emoji tile stays)
  function pic(r, extra) { return "<div class='pic " + r.track + (extra ? " " + extra : "") + "'>" + r.emoji + (r.photo ? "<img src='" + r.photo + "' alt='' loading='lazy' onerror='this.remove()'>" : "") + "</div>"; }
  var LEAF = "<svg class='lf' viewBox='0 0 512 512'><path d='M256 438C150 372 88 262 98 104c124 18 190 140 158 334z' fill='#FFC21A'/><path d='M256 438c106-66 168-176 158-334-124 18-190 140-158 334z' fill='#C2185B'/></svg>";
  function header(eyebrow, title, sub) {
    return "<div class='hd'><h1>" + title + "</h1>" + (sub ? "<p class='sub'>" + sub + "</p>" : "") + "</div>";
  }

  // ---------- amounts: scaling, rounding, units ----------
  var FR = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };
  function frac(v) { var q = Math.round(v * 4) / 4, w = Math.floor(q), f = q - w; if (q === 0) return "0"; return ((w ? w : "") + (FR[f] || "")) || "0"; }
  function niceNum(v, step) { return Math.round(v / step) * step; }
  function trim(n) { return String(Math.round(n * 100) / 100); }
  function fmt(amount, unit) {
    if (unit === "pinch") return "a pinch";
    if (unit === "g") {
      if (us) { var oz = amount / 28.35; if (oz >= 16) return trim(oz / 16) + " lb"; return trim(niceNum(oz, 0.25)) + " oz"; }
      if (amount >= 1000) return trim(niceNum(amount / 1000, 0.05)) + " kg";
      return (amount >= 50 ? niceNum(amount, 5) : Math.round(amount)) + " g";
    }
    if (unit === "ml") {
      if (us) { var fl = amount / 29.57; if (fl >= 8) return frac(fl / 8) + " cup"; return trim(niceNum(fl, 0.5)) + " fl oz"; }
      if (amount >= 1000) return trim(niceNum(amount / 1000, 0.05)) + " l";
      return (amount >= 50 ? niceNum(amount, 5) : Math.round(amount)) + " ml";
    }
    if (unit === "tsp" || unit === "tbsp") {
      if (unit === "tsp" && amount < 0.15) return "a pinch";
      if (unit === "tsp" && amount >= 3) return fmt(amount / 3, "tbsp");
      return frac(amount) + " " + unit;
    }
    if (unit === "clove") { var c = Math.max(0.5, Math.round(amount * 2) / 2); return (c % 1 ? frac(c) : c) + (c === 1 ? " clove" : " cloves"); }
    if (unit === "piece") { var p = Math.max(0.25, Math.round(amount * 4) / 4); return frac(p) + " ×"; }
    return amount + " " + unit;
  }
  function scaled(r, servings) { return r.ing.map(function (i) { return [i[0], i[1] * servings / r.base, i[2]]; }); }
  function scaleWater(txt, f) { return txt.replace(/(\d+(?:\.\d+)?)\s*(ml|tbsp)/, function (m, n, u) { return fmt(parseFloat(n) * f, u); }); }

  // ---------- pantry logic ----------
  function subOnHand(name) { var s = SUBS[name] || []; for (var k = 0; k < s.length; k++) if (pantry.has(s[k].name)) return s[k]; return null; }
  function status(r) {
    var res = r.ing.map(function (i) {
      if (pantry.has(i[0])) return { n: i[0], s: "have" };
      var sw = subOnHand(i[0]);
      return sw ? { n: i[0], s: "swap", sw: sw } : { n: i[0], s: "miss" };
    });
    var miss = res.filter(function (x) { return x.s === "miss"; });
    return { items: res, miss: miss, swaps: res.filter(function (x) { return x.s === "swap"; }), ready: miss.length === 0 };
  }
  function statusLine(r) {
    var st = status(r);
    if (st.ready) return "<div class='ok'>✓ " + (st.swaps.length ? "Ready with a swap" : "Ready to cook") + "</div>";
    return "<div class='miss'>Missing " + st.miss.length + ": " + st.miss.slice(0, 2).map(function (m) { return esc(m.n); }).join(", ") + (st.miss.length > 2 ? "…" : "") + "</div>";
  }
  function goesWith(name) {
    var c = {};
    RECIPES.forEach(function (r) { if (r.ing.some(function (i) { return i[0] === name; })) r.ing.forEach(function (i) { if (i[0] !== name && i[0] !== "Salt" && i[0] !== "Olive oil") c[i[0]] = (c[i[0]] || 0) + 1; }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 8);
  }
  function readyCount() { return RECIPES.filter(function (r) { return status(r).ready; }).length; }
  function card(r) { return "<div class='card' data-r='" + r.id + "'>" + pic(r) + "<div class='meta'><b>" + esc(r.name) + "</b><div class='row'>" + r.track + " · " + r.time + " min</div>" + statusLine(r) + "</div></div>"; }
  function bindCards(el) { $$("[data-r]", el).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r); }; }); }

  // ---------- tabs ----------
  var tab = "pantry";
  function show(t) {
    tab = t; document.body.classList.toggle("chatmode", t === "chef");
    $$("#nav button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); });
    ["pantry", "cook", "chef", "plan", "prep"].forEach(function (s) { $("#" + s).classList.toggle("hide", s !== t); });
    render(); window.scrollTo(0, 0);
  }
  $$("#nav button").forEach(function (b) { b.onclick = function () { show(b.dataset.t); }; });
  function setCta(html, fn) { var c = $("#cta"); if (!html) { c.classList.add("hide"); c.innerHTML = ""; return; } c.classList.remove("hide"); c.innerHTML = html; $("button", c).onclick = fn; }
  function render() {
    if (tab === "pantry") renderPantry();
    if (tab === "cook") renderCook();
    if (tab === "chef") renderChef();
    if (tab === "plan") renderPlan();
    if (tab === "prep") renderPrep();
    var n = weekData().buy.filter(function (b) { return !got[b.n]; }).length, bd = $("#prepbadge"); bd.textContent = n; bd.classList.toggle("hide", !n);
  }

  // ---------- sheets ----------
  function sheet(html, onReady) {
    closeSheet();
    var bg = document.createElement("div"); bg.className = "sheetbg"; bg.id = "sheetbg";
    bg.innerHTML = '<div class="sheet"><button class="x" aria-label="Close">×</button>' + html + "</div>";
    bg.addEventListener("click", function (e) { if (e.target === bg) closeSheet(); });
    $("#layer").appendChild(bg);
    $(".x", bg).onclick = closeSheet;
    if (onReady) onReady($(".sheet", bg));
  }
  function closeSheet() { var b = $("#sheetbg"); if (b) b.remove(); }

  // ---------- PANTRY ----------
  var pq = "";
  function tile(n) { return "<div class='tile" + (pantry.has(n) ? " on" : "") + "' data-n='" + esc(n) + "'><span class='e'>" + (EMOJI[n] || "🥣") + "</span><span class='n'>" + esc(n) + "</span><button class='i' data-i='" + esc(n) + "' aria-label='About " + esc(n) + "'>ⓘ</button></div>"; }
  function renderPantry() {
    var el = $("#pantry"), rc = readyCount();
    var h = header("", "What do you have?" + LEAF, "Tap what's in your kitchen.");
    if (!pantry.size && !pq) h += "<div class='quick'><b>New here?</b><p>Start with the basics most kitchens have.</p><button class='btn lime' id='basics'>Add the basics</button></div>";
    h += "<input type='search' id='pq' placeholder='Search an ingredient' value='" + esc(pq) + "'>";
    if (pq) {
      var all = []; Object.keys(CATS).forEach(function (c) { CATS[c].forEach(function (n) { if (n.toLowerCase().indexOf(pq.toLowerCase()) > -1) all.push(n); }); });
      h += "<div style='height:10px'></div>" + (all.length ? "<div class='grid'>" + all.map(tile).join("") + "</div>" : "<div class='soon'>No match. Try another word.</div>");
    } else {
      Object.keys(CATS).forEach(function (c) {
        var n = CATS[c].filter(function (i) { return pantry.has(i); }).length;
        h += "<h2 class='sec'>" + esc(c) + " <i class='" + (n ? "has" : "") + "'>" + n + "/" + CATS[c].length + "</i></h2><div class='grid'>" + CATS[c].map(tile).join("") + "</div>";
      });
    }
    h += "<div style='display:flex;justify-content:space-between;margin-top:20px'><button class='linkbtn' id='clr'>Clear all</button><button class='linkbtn' id='theme'>" + (theme === "dark" ? "Light mode" : "Dark mode") + "</button></div>";
    el.innerHTML = h;
    var q = $("#pq", el);
    q.oninput = function () { pq = q.value; var pos = q.selectionStart; renderPantry(); var n = $("#pq"); n.focus(); n.setSelectionRange(pos, pos); };
    $$(".tile", el).forEach(function (t) {
      t.onclick = function (e) {
        if (e.target.dataset.i) { ingredientSheet(e.target.dataset.i); return; }
        var n = t.dataset.n, y = window.scrollY; pantry.has(n) ? pantry.delete(n) : pantry.add(n); savePantry(); render(); window.scrollTo(0, y);
      };
    });
    var b = $("#basics", el); if (b) b.onclick = function () { STARTER.forEach(function (n) { pantry.add(n); }); savePantry(); render(); };
    $("#clr").onclick = function () { if (pantry.size && confirm("Remove everything from your pantry?")) { pantry.clear(); savePantry(); render(); } };
    $("#theme").onclick = function () { theme = theme === "dark" ? "light" : "dark"; save("vn_theme", theme); applyTheme(); render(); };
    if (pantry.size) setCta("<button class='btn'>See what I can cook <span class='l'>· " + rc + " ready →</span></button>", function () { cookSub = "Ideas"; cookFilter = rc ? "Can make" : "All"; show("cook"); });
    else setCta(null);
  }

  // ---------- INGREDIENT SHEET ----------
  function ingredientSheet(name) {
    var info = INFO[name] || {}, cat = catOf[name] || "", subs = SUBS[name] || [], gw = goesWith(name);
    var uses = RECIPES.filter(function (r) { return r.ing.some(function (i) { return i[0] === name; }); });
    var h = "<div style='font-size:64px;margin:6px 0'>" + (EMOJI[name] || "🥣") + "</div><h3>" + esc(name) + "</h3><p class='sub'>" + esc(cat) + "</p>";
    h += "<p>" + esc(info.what || CAT_BLURB[cat] || "") + "</p>";
    h += "<h2>Don't have it? Use</h2>";
    if (subs.length) { h += "<div class='ingbox'>"; subs.forEach(function (s) { h += "<div class='ingrow'><span><b>" + esc(s.name) + "</b>" + (s.note ? "<br><span class='sub'>" + esc(s.note) + "</span>" : "") + "</span>" + (pantry.has(s.name) ? "<span class='ok'>✓ you have</span>" : "") + "</div>"; }); h += "</div>"; }
    else h += "<p class='sub'>No good swap. Best to pick it up.</p>";
    if (gw.length) h += "<h2>Goes well with</h2><div class='chips'>" + gw.map(function (g) { return "<span class='chip" + (pantry.has(g) ? " on" : "") + "'>" + esc(g) + "</span>"; }).join("") + "</div>";
    if (uses.length) h += "<h2>Recipes</h2>" + uses.map(card).join("");
    h += "<div class='sheetbar'><button class='btn" + (pantry.has(name) ? " ghost" : "") + "' id='tg'>" + (pantry.has(name) ? "Remove from pantry" : "I have this") + "</button></div>";
    sheet(h, function (s) {
      $("#tg", s).onclick = function () { pantry.has(name) ? pantry.delete(name) : pantry.add(name); savePantry(); closeSheet(); render(); };
      bindCards(s);
    });
  }

  // ---------- COOK (ideas, build, skills) ----------
  var cookSub = "Ideas", cookFilter = "All", cookQ = "";
  var TRACKS = ["All", "Trending", "Can make", "One-pot", "Bake", "Base", "Sauces", "Mains", "Protein", "Snacks", "Dessert", "Smoothies"];
  var pickBase = null, pickMain = null, pickSauce = null;
  function mini(r, sel, key) { return "<div class='mini" + (sel === r.id ? " on" : "") + "' data-k='" + key + "' data-id='" + r.id + "'>" + pic(r) + "<span>" + esc(r.name) + "</span></div>"; }
  function renderCook() {
    var el = $("#cook"), rc = readyCount();
    var h = header("", "What shall we cook?", cookSub === "Ideas" ? (rc ? rc + " ready from your pantry." : "Add to your pantry to see what's ready.") : cookSub === "Build" ? "Pick a base, a main and a sauce." : "Skills you pick up as you cook.");
    h += "<div class='seg'>" + ["Ideas", "Build", "Skills"].map(function (t) { return "<button data-s='" + t + "' class='" + (cookSub === t ? "on" : "") + "'>" + t + "</button>"; }).join("") + "</div>";
    var picks = [];
    if (cookSub === "Ideas") {
      if (cookFilter === "All" && !cookQ) {
        var best = RECIPES.filter(function (r) { return ["Mains", "Protein", "Snacks"].indexOf(r.track) > -1; }).sort(function (a, b) { return status(a).miss.length - status(b).miss.length; })[0];
        if (best) { var bs = status(best); h += "<div class='hero' data-r='" + best.id + "'><div class='em'>" + best.emoji + "</div>" + (best.photo ? "<img src='" + best.photo + "' alt='' onerror='this.remove()'>" : "") + "<div class='shade'></div><div class='t'><span class='k'>" + (bs.ready ? "Cook this now" : "Closest match") + "</span><div class='n'>" + esc(best.name) + "</div><div class='m'>" + best.time + " min · " + (bs.ready ? "you have everything" : "missing " + bs.miss.length) + "</div></div></div>"; }
      }
      h += "<input type='search' id='eq' placeholder='Search recipes' value='" + esc(cookQ) + "'><div class='chips' style='margin:10px 0 12px'>" + TRACKS.map(function (t) { return "<button class='chip" + (cookFilter === t ? " on" : "") + "' data-f='" + t + "'>" + t + "</button>"; }).join("") + "</div>";
      var list = RECIPES.filter(function (r) {
        if (cookFilter === "Can make" && !status(r).ready) return false;
        if (cookFilter === "Trending" && !r.hot) return false;
        if (cookFilter !== "All" && cookFilter !== "Can make" && cookFilter !== "Trending" && r.track !== cookFilter) return false;
        var q = cookQ.toLowerCase();
        return !q || (r.name + " " + r.track + " " + r.ing.map(function (i) { return i[0]; }).join(" ")).toLowerCase().indexOf(q) > -1;
      }).sort(function (a, b) { return status(a).miss.length - status(b).miss.length; });
      h += list.length ? list.map(card).join("") : "<div class='soon'>Nothing here yet. Add more to your pantry or pick another filter.</div>";
    } else if (cookSub === "Build") {
      var bases = RECIPES.filter(function (r) { return r.track === "Base"; });
      var mains = RECIPES.filter(function (r) { return ["Mains", "Protein", "Snacks"].indexOf(r.track) > -1; });
      var sauces = RECIPES.filter(function (r) { return r.track === "Sauces"; });
      h += "<div class='chips'>" + COMBOS.map(function (c, k) { return "<button class='chip' data-c='" + k + "'>" + c.map(function (x) { return byId[x].name; }).join(" + ") + "</button>"; }).join("") + "</div>";
      h += "<h2><span class='stepnum'>1</span>Base</h2><div class='pick'>" + bases.map(function (r) { return mini(r, pickBase, "b"); }).join("") + "</div>";
      h += "<h2><span class='stepnum'>2</span>Main</h2><div class='pick'>" + mains.map(function (r) { return mini(r, pickMain, "m"); }).join("") + "</div>";
      h += "<h2><span class='stepnum'>3</span>Sauce</h2><div class='pick'>" + sauces.map(function (r) { return mini(r, pickSauce, "s"); }).join("") + "</div>";
      picks = [pickBase, pickMain, pickSauce].filter(Boolean);
    } else {
      Object.keys(SKILLS).forEach(function (k) { var n = skillCount[k] || 0, lvl = Math.min(5, n); h += "<div class='skillrow'><span class='dots'>" + "●".repeat(lvl) + "○".repeat(5 - lvl) + "</span><b>" + esc(SKILLS[k].name) + "</b><br><span class='sub'>" + esc(SKILLS[k].what) + "</span></div>"; });
    }
    el.innerHTML = h;
    $$(".seg button", el).forEach(function (b) { b.onclick = function () { cookSub = b.dataset.s; render(); window.scrollTo(0, 0); }; });
    var eq = $("#eq", el); if (eq) eq.oninput = function () { cookQ = eq.value; var p = eq.selectionStart; render(); var n = $("#eq"); n.focus(); n.setSelectionRange(p, p); };
    $$("[data-f]", el).forEach(function (c) { c.onclick = function () { cookFilter = c.dataset.f; render(); }; });
    $$("[data-c]", el).forEach(function (c) {
      c.onclick = function () {
        pickBase = pickMain = pickSauce = null;
        COMBOS[+c.dataset.c].forEach(function (id) { var t = byId[id].track; if (t === "Base") pickBase = id; else if (t === "Sauces") pickSauce = id; else pickMain = id; });
        render();
      };
    });
    $$(".mini", el).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.id, k = b.dataset.k, y = window.scrollY;
        if (k === "b") pickBase = pickBase === id ? null : id;
        if (k === "m") pickMain = pickMain === id ? null : id;
        if (k === "s") pickSauce = pickSauce === id ? null : id;
        render(); window.scrollTo(0, y);
      };
    });
    bindCards(el);
    if (picks.length) setCta("<button class='btn'>Add to my list <span class='l'>· " + picks.length + (picks.length === 1 ? " dish" : " dishes") + "</span></button>", function () { picks.forEach(function (id) { addPrep(id, byId[id].base); }); toast("Added to your list"); show("prep"); });
    else setCta(null);
  }

  // ---------- RECIPE SHEET ----------
  function recipeSheet(id, servings) {
    var r = byId[id]; if (!r) return;
    var sv = servings || r.base, st = status(r), sc = scaled(r, sv);
    var h = "<div class='herotile pic " + r.track + "'>" + r.emoji + (r.photo ? "<img src='" + r.photo + "' alt='' onerror='this.remove()'>" : "") + "</div>";
    h += "<h3>" + esc(r.name) + "</h3><p class='sub'>" + r.track + " · " + r.time + " min</p>";
    h += "<div class='facts'><div class='stepper'><button id='dn' aria-label='Fewer'>−</button><span>" + sv + (sv === 1 ? " serving" : " servings") + "</span><button id='up' aria-label='More'>+</button></div><div class='unit'><button data-u='m' class='" + (us ? "" : "on") + "'>Metric</button><button data-u='us' class='" + (us ? "on" : "") + "'>US</button></div></div>";
    h += "<h2>Ingredients</h2><div class='ingbox'>";
    sc.forEach(function (i, k) {
      var s = st.items[k];
      var right = s.s === "have" ? "<span class='ok'>✓</span>" : s.s === "swap" ? "<span class='swapnote'>use " + esc(s.sw.name) + "</span>" : "<span class='miss'>need</span>";
      h += "<div class='ingrow'><span>" + (i[2] === "pinch" ? "" : "<b>" + fmt(i[1], i[2]) + "</b> ") + esc(i[0]) + "</span>" + right + "</div>";
    });
    if (r.water) h += "<div class='ingrow'><span class='sub'>Plus " + esc(scaleWater(r.water, sv / r.base)) + "</span><span></span></div>";
    h += "</div>";
    var vv = vidsFor([r]).slice(0, 4);
    if (vv.length) h += "<h2>Watch first</h2><div class='chips' style='flex-wrap:wrap'>" + vv.map(ytLink).join("") + "</div>";
    var pr = pairings(r);
    if (pr.length) h += "<h2>Goes well with</h2><div class='pick'>" + pr.map(function (x) { return "<div class='mini' data-go='" + x.id + "'>" + pic(x) + "<span>" + esc(x.name) + "</span></div>"; }).join("") + "</div>";
    h += "<h2>Steps</h2>";
    r.steps.forEach(function (s, k) {
      h += "<div class='step'><div class='n'>" + (k + 1) + "</div><div>" + esc(s[0]) + (s[1] ? "<br>" + s[1].map(function (x) { return "<span class='pill'>" + esc(SKILLS[x].name) + (skillCount[x] ? "" : " · new") + "</span>"; }).join("") : "") + "</div></div>";
    });
    h += "<div class='sheetbar'><button class='btn ghost' id='addp'>Add to list</button><button class='btn' id='did'>I cooked this</button></div>";
    sheet(h, function (s) {
      $$("[data-go]", s).forEach(function (g) { g.onclick = function () { recipeSheet(g.dataset.go); s.scrollTop = 0; }; });
      $("#dn", s).onclick = function () { recipeSheet(id, Math.max(1, sv - 1)); };
      $("#up", s).onclick = function () { recipeSheet(id, Math.min(12, sv + 1)); };
      $$("[data-u]", s).forEach(function (b) { b.onclick = function () { us = b.dataset.u === "us"; save("vn_us", us); recipeSheet(id, sv); }; });
      $("#addp", s).onclick = function () { addPrep(id, sv); closeSheet(); toast("Added to your list"); render(); };
      $("#did", s).onclick = function () {
        r.steps.forEach(function (st2) { (st2[1] || []).forEach(function (x) { skillCount[x] = (skillCount[x] || 0) + 1; }); });
        save("vn_skills", skillCount); closeSheet(); toast("Nice. Skills levelled up"); render();
      };
    });
  }
  function pairings(r) {
    var out = [];
    COMBOS.forEach(function (c) { if (c.indexOf(r.id) > -1) c.forEach(function (x) { if (x !== r.id && out.indexOf(x) < 0) out.push(x); }); });
    var want = { Base: ["Mains", "Protein", "Sauces"], Sauces: ["Base", "Protein", "Mains"], Mains: ["Base", "Sauces"], Protein: ["Base", "Sauces"], "One-pot": ["Base", "Bake", "Snacks"], Bake: ["One-pot", "Smoothies", "Sauces"], Snacks: ["Smoothies", "Sauces"], Dessert: ["Smoothies"], Smoothies: ["Snacks", "Dessert"] }[r.track] || [];
    want.forEach(function (t) { RECIPES.filter(function (x) { return x.track === t && x.id !== r.id; }).forEach(function (x) { if (out.indexOf(x.id) < 0 && out.length < 6) out.push(x.id); }); });
    return out.slice(0, 6).map(function (id) { return byId[id]; });
  }
  function addPrep(id, sv) { var f = prep.filter(function (p) { return p.id === id; })[0]; if (f) f.servings = sv; else prep.push({ id: id, servings: sv }); save("vn_prep", prep); }

  // ---------- LIST: Buy -> Cook (visual, 10-year-old simple) ----------
  function renderPrep() {
    var el = $("#prep"), wd = weekData(), plan = wd.plan, buy = wd.buy;
    var h = header("", "Shop & cook", "Everything on one page. Scroll, or jump.");
    if (!plan.length) { el.innerHTML = h + "<div class='empty'><div class='big'>🗓️</div><b>Nothing planned yet</b><p>Pick meals for your days first.</p><button class='btn' id='gop'>Plan my week</button></div>"; $("#gop", el).onclick = function () { show("plan"); }; setCta(null); return; }
    var have = buy.filter(function (b) { return got[b.n]; }).length, allGot = !buy.length || have === buy.length;
    h += "<div class='steps2'><button data-jump='sec-over'>Plan</button><button data-jump='sec-buy'>Buy" + (allGot ? " ✓" : "") + "</button><button data-jump='sec-cook'>Cook</button></div>";
    {
      h += "<div id='sec-over'></div><div class='daykey'><span class='sub'>Your week at a glance. Nothing to tap.</span></div>";
      wd.blocks.forEach(function (bl, bi) {
        var items = plan.filter(function (p) { return p.block === bl; }), c = DAYC[bi % 7];
        h += "<div class='ov' style='border-color:" + c[0] + "'><div class='ovh' style='background:" + c[0] + ";color:" + c[1] + "'>" + blockName(bl) + "<span>" + (items.length ? "cook on " + DOW[bl[0].i] : "free") + "</span></div>";
        if (!items.length) h += "<div class='sub' style='padding:12px'>Nothing planned. Eat leftovers or go out.</div>";
        items.forEach(function (p) { h += "<div class='ovr' data-r='" + p.r.id + "' style='cursor:pointer'>" + pic(p.r) + "<div class='meta'><b>" + esc(p.r.name) + "</b><div class='row'>" + p.portions + " portions · " + p.r.time + " min" + (doneMeals[p.key] ? " · ✓ cooked" : "") + "</div>" + (p.bi && p.batch ? "<div class='sub'>" + p.bi.keep + "</div>" : "") + "</div></div>"; });
        h += "</div>";
      });
      plan.filter(function (p) { return p.manual; }).forEach(function (p) { h += "<div class='ov'><div class='ovh' style='background:var(--ink);color:var(--bg)'>Extra<span>cook anytime</span></div><div class='ovr'>" + pic(p.r) + "<div class='meta'><b>" + esc(p.r.name) + "</b><div class='row'>" + p.portions + " portions · " + p.r.time + " min</div></div></div></div>"; });
      h += "<button class='btn ghost' id='copyl' style='width:100%;margin-top:12px'>Copy plan as text</button>";
    }
    {
      h += "<h2 class='sec' id='sec-buy' style='margin-top:22px'>Shopping list</h2>";
      var pct = buy.length ? Math.round(have / buy.length * 100) : 100;
      h += "<div class='basket'><div><b>" + (buy.length ? have + " of " + buy.length + " in your basket" : "You have everything!") + "</b></div><div class='ring'><i style='width:" + pct + "%'></i></div></div>";
      h += "<div class='daykey'>" + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return dot(i); }).join("") + "<span class='sub'>= which day needs it</span></div>";
      var groups = {}; buy.forEach(function (b) { var c = catOf[b.n] || "Other"; (groups[c] = groups[c] || []).push(b); });
      Object.keys(groups).forEach(function (c) {
        h += "<h2 class='sec'>" + esc(c) + "</h2>";
        groups[c].forEach(function (b) {
          var ds = Object.keys(b.by.days).map(Number).sort();
          h += "<div class='buy" + (got[b.n] ? " done" : "") + "' data-got='" + esc(b.n) + "'><div class='chk'>" + (got[b.n] ? "✓" : "") + "</div><div class='em'>" + (EMOJI[b.n] || "🥣") + "</div><div class='bt'><b>" + esc(b.n) + "</b><span class='amt'>" + (b.u === "pinch" ? "a pinch" : fmt(b.amt, b.u)) + "</span><span class='sub'>" + b.by.meals.map(esc).join(" · ") + "</span></div><div class='dds'>" + ds.map(function (i) { return dot(i); }).join("") + "</div></div>";
        });
      });
      if (buy.length) h += "<button class='linkbtn' id='clrgot'>Untick all</button>";
    }
    {
      h += "<h2 class='sec' id='sec-cook' style='margin-top:22px'>Cook</h2><p class='sub' style='margin:0 0 10px'>Tap <b>Start cooking</b> and it walks you through, one step at a time.</p>";
      var cook = plan.slice().sort(function (x, y) { return (x.days.length ? x.days[0] : 9) - (y.days.length ? y.days[0] : 9); });
      cook.forEach(function (p) {
        var fd = p.days.length ? p.days[0] : 0, c = DAYC[fd], dn = doneMeals[p.key];
        var vs = vidsFor([p.r]).slice(0, 3);
        h += "<div class='cc" + (dn ? " done" : "") + "'><div class='cch' style='background:" + c[0] + ";color:" + c[1] + "'>" + (p.days.length ? "Cook on " + DOW[fd] + " for " + blockName(p.block) : "Cook anytime") + (p.batch ? " · batch" : "") + (dn ? " · ✓ done" : "") + "</div>";
        h += "<div class='ccb'>" + pic(p.r) + "<div class='meta'><b>" + esc(p.r.name) + "</b><div class='row'>" + p.portions + " portions · " + p.r.time + " min</div>" + (p.days.length ? "<div class='eats'><span class='sub'>Eat on</span> " + p.days.map(function (i) { return dot(i); }).join("") + (p.portions / planPP > p.n ? " <span class='sub'>+ " + (p.portions / planPP - p.n) + " spare</span>" : "") + "</div>" : "") + "</div></div>";
        if (p.bi) h += "<div class='tipline'>" + (p.batch ? "Batch on: " : "Tip: make extra. ") + p.bi.keep + "</div>";
        if (vs.length) h += "<div class='chips' style='flex-wrap:wrap;padding:0 12px 4px'>" + vs.map(ytLink).join("") + "</div>";
        h += "<div class='ccf'><button class='btn' data-go='" + p.key + "' style='background:" + c[0] + ";color:" + c[1] + "'>" + (dn ? "Cook again" : "Start cooking") + "</button>" + (p.bi ? "<button class='chip" + (p.batch ? " on" : "") + "' data-batch='" + p.r.id + "'>" + (p.batch ? "Batch ✓" : "Batch it") + "</button>" : "") + (p.manual ? "<button class='chip' data-rm='" + p.r.id + "'>Remove</button>" : "") + "</div></div>";
      });
      h += "<div class='card' style='display:block;margin-top:6px'><div style='display:flex;align-items:center;justify-content:space-between'><b>Portions per day</b><div class='stepper'><button id='ppd' aria-label='Fewer'>−</button><span>" + planPP + "</span><button id='ppu' aria-label='More'>+</button></div></div></div>";
    }
    h += "<div style='height:10px'></div>";
    el.innerHTML = h; setCta(null);
    $$("[data-jump]", el).forEach(function (b) { b.onclick = function () { var t = document.getElementById(b.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }; });
    $$(".buy", el).forEach(function (b) { b.onclick = function () { var n = b.dataset.got; if (got[n]) delete got[n]; else got[n] = true; save("vn_got", got); renderPrep(); }; });
    var cpb = $("#copyl", el); if (cpb) cpb.onclick = function () {
      var t = "My Veganew week\n\n"; wd.blocks.forEach(function (bl) { var its = plan.filter(function (p) { return p.block === bl; }); t += blockName(bl) + ": " + (its.length ? its.map(function (p) { return p.r.name + " (" + p.portions + " portions)"; }).join(", ") : "free") + "\n"; });
      t += "\nBuy:\n" + buy.map(function (b) { return "- " + b.n + (b.u === "pinch" ? "" : " " + fmt(b.amt, b.u)); }).join("\n");
      try { navigator.clipboard.writeText(t); toast("Copied"); } catch (e) { toast("Could not copy"); } };
    $$("[data-r]", el).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r, byId[c.dataset.r].base); }; });
    var cg = $("#clrgot", el); if (cg) cg.onclick = function () { got = {}; save("vn_got", got); renderPrep(); };
    var pd = $("#ppd", el); if (pd) { pd.onclick = function () { planPP = Math.max(1, planPP - 1); save("vn_pp", planPP); renderPrep(); }; $("#ppu", el).onclick = function () { planPP = Math.min(8, planPP + 1); save("vn_pp", planPP); renderPrep(); }; }
    $$("[data-batch]", el).forEach(function (b) { b.onclick = function () { batchOn[b.dataset.batch] = !batchOn[b.dataset.batch]; save("vn_batch", batchOn); renderPrep(); }; });
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { prep = prep.filter(function (p) { return p.id !== b.dataset.rm; }); save("vn_prep", prep); render(); }; });
    $$("[data-go]", el).forEach(function (b) { b.onclick = function () { var p = plan.filter(function (x) { return x.key === b.dataset.go; })[0]; if (p) cookMode(p); }; });
  }

  // ---------- COOK MODE: one big step at a time ----------
  function cookMode(p) {
    var r = p.r, sc = scaled(r, p.portions), st = status(r), idx = -1, total = r.steps.length;
    var layer = $("#layer"), box = document.createElement("div"); box.className = "cmode"; layer.appendChild(box);
    function stepVids(txt) { var t = txt.toLowerCase(); return Object.keys(VIDS).filter(function (n) { return t.indexOf(n.toLowerCase()) > -1; }).slice(0, 2); }
    function draw() {
      var pct = Math.round((idx + 1) / (total + 1) * 100), h = "<div class='cmtop'><button class='x2' id='cmx' aria-label='Close'>×</button><div class='ring'><i style='width:" + pct + "%'></i></div><span>" + (idx < 0 ? "Get ready" : "Step " + (idx + 1) + "/" + total) + "</span></div><div class='cmbody'>";
      if (idx < 0) {
        h += "<div class='cmhero'>" + pic(r) + "</div><h1>" + esc(r.name) + "</h1><p class='sub'>" + p.portions + " portions · " + r.time + " min</p><h2>Get these out</h2>";
        sc.forEach(function (i, k) { var s = st.items[k]; h += "<div class='buy' style='cursor:default'><div class='em'>" + (EMOJI[i[0]] || "🥣") + "</div><div class='bt'><b>" + esc(i[0]) + "</b><span class='amt'>" + (i[2] === "pinch" ? "a pinch" : fmt(i[1], i[2])) + "</span>" + (s.s === "swap" ? "<span class='sub'>use " + esc(s.sw.name) + "</span>" : "") + "</div></div>"; });
        if (r.water) h += "<div class='buy' style='cursor:default'><div class='em'>💧</div><div class='bt'><b>Water</b><span class='amt'>" + esc(scaleWater(r.water, p.portions / r.base)) + "</span></div></div>";
      } else {
        var s = r.steps[idx], vs = stepVids(s[0]);
        h += "<div class='bignum'>" + (idx + 1) + "</div><div class='bigtext'>" + esc(s[0]) + "</div>";
        if (s[1]) h += "<div>" + s[1].map(function (x) { return "<span class='pill'>" + esc(SKILLS[x].name) + "</span>"; }).join("") + "</div>";
        if (vs.length) h += "<div class='chips' style='flex-wrap:wrap;margin-top:14px'>" + vs.map(ytLink).join("") + "</div>";
      }
      h += "</div><div class='cmbar'>" + (idx >= 0 ? "<button class='btn ghost' id='cmb'>Back</button>" : "") + "<button class='btn' id='cmn'>" + (idx < 0 ? "Let's go →" : idx === total - 1 ? "Done ✓" : "Next →") + "</button></div>";
      box.innerHTML = h;
      $("#cmx", box).onclick = function () { box.remove(); };
      var bk = $("#cmb", box); if (bk) bk.onclick = function () { idx--; draw(); };
      $("#cmn", box).onclick = function () {
        if (idx < total - 1) { idx++; draw(); box.querySelector(".cmbody").scrollTop = 0; return; }
        r.steps.forEach(function (s2) { (s2[1] || []).forEach(function (x) { skillCount[x] = (skillCount[x] || 0) + 1; }); }); save("vn_skills", skillCount);
        doneMeals[p.key] = true; save("vn_done", doneMeals); box.remove(); toast("Nice! Meal cooked 🎉"); render();
      };
    }
    draw();
  }

  // ---------- CHEF (its own tab) ----------
  var chat = [];
  var STARTERS = ["What should I buy first?", "What can I swap for tahini?", "Quick dinner from my pantry", "What do I need vitamin-wise?"];
  // Offline chef: answers from the app's own data when the AI is not reachable
  function localChef(q) {
    var t = q.toLowerCase(), out;
    var names = Object.keys(CATS).reduce(function (x, c) { return x.concat(CATS[c]); }, []);
    var sw = Object.keys(SUBS).filter(function (n) { return t.indexOf(n.toLowerCase()) > -1; })[0];
    if (sw && /swap|instead|replace|substitut|without|out of/.test(t)) return "Instead of " + sw + ": " + SUBS[sw].map(function (s) { return s.name + " (" + s.note + ")"; }).join(" Or ");
    if (/vitamin|b12|iron|calcium|protein|omega|zinc|nutri/.test(t)) return "Open the Plan tab. It checks your week for iron, protein, calcium, zinc, omega-3, vitamin C, A and folate, and can fill the gaps for you. B12 needs a supplement or fortified foods on a vegan diet, and in the dark months vitamin D too.";
    if (/buy|start|first|beginner|basics/.test(t)) return "Start with the basics: rice, onion, garlic, olive oil, salt and a tin of chickpeas. Then add lentils, tinned tomatoes, oats, soy sauce and nutritional yeast. That cooks a lot of meals for little money.";
    if (/dinner|lunch|cook|make|eat|hungry|pantry|have/.test(t)) {
      var ready = RECIPES.filter(function (r) { return status(r).ready; });
      if (ready.length) { var pick = ready.slice().sort(function () { return Math.random() - .5; }).slice(0, 3); return "You can cook these right now: " + pick.map(function (r) { return r.emoji + " " + r.name + " (" + r.time + " min)"; }).join(", ") + ". Open Cook to see the steps."; }
      var near = RECIPES.map(function (r) { return { r: r, m: status(r).miss.length }; }).sort(function (x, y) { return x.m - y.m; }).slice(0, 3);
      return "Nothing is fully ready yet. Closest: " + near.map(function (x) { return x.r.name + " (missing " + x.m + ")"; }).join(", ") + ". Add what you have in Pantry.";
    }
    var hit = names.filter(function (n) { return t.indexOf(n.toLowerCase()) > -1; })[0];
    if (hit) { var uses = RECIPES.filter(function (r) { return r.ing.some(function (i) { return i[0] === hit; }); }).slice(0, 4); return hit + " goes into: " + uses.map(function (r) { return r.name; }).join(", ") + ". Tap the ⓘ on it in Pantry for tips and swaps."; }
    return "I can help with swaps, what to cook from your pantry, what to buy first and vitamins. Try one of those.";
  }
  function renderChef() {
    var el = $("#chef");
    var h = header("", "Ask the chef", pantry.size ? "Knows your " + pantry.size + " pantry items." : "Knows the classic techniques.");
    h += "<div class='chatwrap'><div id='msgs'></div><div class='chips' id='starters'>" + STARTERS.map(function (t) { return "<button class='chip'>" + esc(t) + "</button>"; }).join("") + "</div>";
    h += "<div class='chatbar'><input type='text' id='ci' placeholder='Ask anything about cooking'><button id='cs' aria-label='Send'>↑</button></div></div>";
    el.innerHTML = h; setCta(null);
    function draw() { var m = $("#msgs", el); m.innerHTML = chat.map(function (x) { return "<div class='msg " + (x.role === "user" ? "u" : "a") + "'>" + esc(x.content) + "</div>"; }).join(""); $("#starters", el).classList.toggle("hide", chat.length > 0); m.scrollTop = m.scrollHeight; }
    function send(t) {
      t = (t || "").trim(); if (!t) return;
      chat.push({ role: "user", content: t }); $("#ci", el).value = ""; chat.push({ role: "assistant", content: "…" }); draw();
      var fin = function (txt) { chat[chat.length - 1].content = txt; draw(); };
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 25000);
      fetch("/api/chef", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: chat.slice(0, -1), pantry: Array.from(pantry) }) })
        .then(function (r) { return r.json(); })
        .then(function (d) { clearTimeout(to); fin(d.reply || localChef(t)); })
        .catch(function () { clearTimeout(to); fin(localChef(t)); });
    }
    $("#cs", el).onclick = function () { send($("#ci", el).value); };
    $("#ci", el).onkeydown = function (e) { if (e.key === "Enter") send(e.target.value); };
    $$("#starters .chip", el).forEach(function (c) { c.onclick = function () { send(c.textContent); }; });
    draw();
  }

  // ---------- how-to videos (YouTube searches) + batch cooking ----------
  var VIDS = { "Onion": "how to dice an onion", "Garlic": "how to peel and mince garlic", "Bell pepper": "how to cut a bell pepper", "Sweet potato": "how to peel and cube sweet potato", "Cabbage": "how to cut cabbage", "Broccoli": "how to cut broccoli into florets", "Cauliflower": "how to cut cauliflower", "Zucchini": "how to cut zucchini", "Mushrooms": "how to clean and slice mushrooms", "Avocado": "how to cut an avocado", "Ginger": "how to peel and grate ginger", "Beets": "how to peel and cut beets", "Kale": "how to strip and chop kale", "Carrots": "how to cut carrots", "Tofu": "how to press and cook tofu", "Tempeh": "how to cook tempeh", "Potatoes": "how to cut potatoes", "Rice": "how to cook fluffy rice", "Red lentils": "how to cook red lentils", "Green/brown lentils": "how to cook lentils", "Chickpeas": "how to cook chickpeas", "Quinoa": "how to cook quinoa", "Lemon": "how to juice a lemon", "Corn": "how to cut corn off the cob", "Dry yeast": "how to knead bread dough" };
  function ytLink(ing) { return "<a class='chip yt' target='_blank' rel='noopener' href='https://www.youtube.com/results?search_query=" + encodeURIComponent(VIDS[ing] + " for beginners") + "'>▶ " + esc(VIDS[ing].replace(/^how to /, "How to ")) + "</a>"; }
  function vidsFor(rs) { var seen = {}, out = []; rs.forEach(function (r) { r.ing.forEach(function (i) { if (VIDS[i[0]] && !seen[i[0]]) { seen[i[0]] = 1; out.push(i[0]); } }); }); return out; }
  function batchInfo(r) {
    var s = r.name + " " + r.track;
    if (/granola|cookie|brownie|muffin/i.test(s)) return { keep: "keeps 1 to 2 weeks in a tin or jar" };
    if (/soup|stew|chili|curry|dal|dahl|bolognese|shepherd|pilaf|One-pot|casserole|beans|lentil|rice pot|ragu|pie/i.test(s)) return { keep: "keeps 4 days in the fridge, 3 months in the freezer" };
    if (/Sauces|hummus|dip|mash|dressing/i.test(s)) return { keep: "keeps 5 days in the fridge" };
    if (/burger|balls|nugget|falafel|patty/i.test(s)) return { keep: "freeze raw or cooked, 3 months" };
    return null;
  }
  var batchOn = load("vn_batch", {}), planPP = load("vn_pp", 2);

  // ---------- PLAN (week / month + vitamin check) ----------
  var NUT = {
    "Iron": { t: 5, src: ["Red lentils", "Green/brown lentils", "Chickpeas", "Kidney beans", "Black beans", "White beans", "Tofu", "Tempeh", "Spinach", "Kale", "Quinoa", "Oats", "Cashews", "Sesame seeds", "Tahini", "Peas", "Edamame"], tip: "Pair with lemon or peppers: vitamin C helps you absorb iron." },
    "Protein": { t: 7, src: ["Red lentils", "Green/brown lentils", "Chickpeas", "Kidney beans", "Black beans", "White beans", "Tofu", "Tempeh", "Edamame", "Peas", "Quinoa", "Peanut butter"], tip: "Beans, lentils, tofu or tempeh once a day covers it." },
    "Calcium": { t: 5, src: ["Tofu", "Kale", "Broccoli", "Tahini", "Almonds", "Sesame seeds", "White beans", "Plant milk"], tip: "Pick calcium-set tofu and fortified plant milk." },
    "Zinc": { t: 4, src: ["Chickpeas", "Red lentils", "Green/brown lentils", "Cashews", "Sesame seeds", "Tahini", "Sunflower seeds", "Tempeh", "Peas", "Oats"], tip: "Soaking beans and sourdough bread help absorption." },
    "Omega-3": { t: 3, src: ["Walnuts", "Edamame"], tip: "A handful of walnuts a day. Add flax or chia if you can." },
    "Vitamin C": { t: 5, src: ["Lemon", "Bell pepper", "Broccoli", "Berries", "Tinned tomatoes", "Kale", "Cauliflower", "Potatoes", "Peas"], tip: "Add fresh veg or a squeeze of lemon at the end." },
    "Vitamin A": { t: 4, src: ["Carrots", "Sweet potato", "Spinach", "Kale", "Bell pepper"], tip: "Orange and dark green veg." },
    "Folate": { t: 5, src: ["Red lentils", "Green/brown lentils", "Chickpeas", "Black beans", "Spinach", "Kale", "Broccoli", "Avocado", "Edamame", "Peas"], tip: "Leafy greens and legumes." }
  };
  var SUPP = [
    { id: "b12", n: "Vitamin B12", d: "Not found in plants. Take a supplement (or eat fortified foods daily). The one non-negotiable." },
    { id: "d", n: "Vitamin D", d: "Little sun in the dark months. Consider a vegan D3 or D2 supplement October to March." },
    { id: "iodine", n: "Iodine", d: "Use iodised salt, or a small supplement if you avoid salt." }
  ];
  var planStore = load("vn_plan", {}), suppOn = load("vn_supp", {}), pview = "week", pweek = 0;
  var DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function ymd(d) { var m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (x < 10 ? "0" : "") + x; }
  function weekStart(off) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return d; }
  function weekDays(off) { var s = weekStart(off), out = []; for (var i = 0; i < 7; i++) { var d = new Date(s); d.setDate(s.getDate() + i); out.push(d); } return out; }
  var nutOfCache = {};
  function nutOf(r) {
    if (nutOfCache[r.id]) return nutOfCache[r.id];
    var set = {}; r.ing.forEach(function (i) { Object.keys(NUT).forEach(function (k) { if (NUT[k].src.indexOf(i[0]) > -1) set[k] = 1; }); });
    return (nutOfCache[r.id] = Object.keys(set));
  }
  function coverage(days) {
    var cnt = {}; Object.keys(NUT).forEach(function (k) { cnt[k] = 0; });
    days.forEach(function (d) { var s = {}; (planStore[ymd(d)] || []).forEach(function (id) { if (byId[id]) nutOf(byId[id]).forEach(function (k) { s[k] = 1; }); }); Object.keys(s).forEach(function (k) { cnt[k]++; }); });
    return cnt;
  }
  var ptStore = load("vn_pt", {});
  function rcat(r) { if (r.track === "Dessert") return "Dessert"; if (/Snacks|Smoothies/.test(r.track) || /scramble|pancake|porridge|oat|granola|toast|breakfast|waffle|muesli/i.test(r.name)) return "Breakfast"; return "Meal"; }
  function dAt(d, k) { var x = new Date(d); x.setDate(x.getDate() + k); return x; }
  function hasId(d, id) { return (planStore[ymd(d)] || []).indexOf(id) > -1; }
  function runInfo(d, id) { var s = new Date(d); while (hasId(dAt(s, -1), id)) s = dAt(s, -1); var n = 0; while (hasId(dAt(s, n), id)) n++; return { start: s, n: n, portions: ptStore[ymd(s) + id] || n * planPP }; }
  function planAdd(start, id, portions) {
    var n = Math.max(1, Math.min(7, Math.ceil(portions / planPP)));
    for (var k = 0; k < n; k++) { var key = ymd(dAt(start, k)), l = (planStore[key] = planStore[key] || []); if (l.indexOf(id) < 0) l.push(id); }
    ptStore[ymd(start) + id] = portions; save("vn_pt", ptStore); save("vn_plan", planStore);
  }
  function planRm(d, id) {
    var ri = runInfo(d, id);
    for (var k = 0; k < ri.n; k++) { var key = ymd(dAt(ri.start, k)), l = planStore[key] || [], j = l.indexOf(id); if (j > -1) l.splice(j, 1); }
    delete ptStore[ymd(ri.start) + id]; save("vn_pt", ptStore); save("vn_plan", planStore);
  }
  function firstFree(days, cat) { for (var i = 0; i < days.length; i++) { if (!(planStore[ymd(days[i])] || []).some(function (id) { return byId[id] && rcat(byId[id]) === cat; })) return i; } return 0; }
  function blockName(bl) { return bl.length === 1 ? DOW[bl[0].i] : DOW[bl[0].i] + " to " + DOW[bl[bl.length - 1].i]; }
  function gapScore(r, gaps) { return nutOf(r).filter(function (k) { return gaps.indexOf(k) > -1; }).length; }
  function autoFill(days) {
    var used = {}; days.forEach(function (d) { (planStore[ymd(d)] || []).forEach(function (id) { used[id] = 1; }); });
    var meals = RECIPES.filter(function (r) { return /Mains|Protein|One-pot|Base/.test(r.track) && r.id; });
    var i = 0;
    while (i < 7) {
      if ((planStore[ymd(days[i])] || []).some(function (id) { return byId[id] && rcat(byId[id]) === "Meal"; })) { i++; continue; }
      var cov = coverage(days), gaps = Object.keys(NUT).filter(function (n) { return cov[n] < NUT[n].t; }), best = null, bs = -1;
      meals.forEach(function (r) { if (used[r.id]) return; var sc = gapScore(r, gaps) * 3 + (status(r).ready ? 2 : 0) + Math.random(); if (sc > bs) { bs = sc; best = r; } });
      if (!best) break; used[best.id] = 1; planAdd(days[i], best.id, planPP * 2); i += 2;
    }
  }
  var got = load("vn_got", {}), doneMeals = load("vn_done", {}), lstep = "over";
  var DAYC = [["#C2185B", "#fff"], ["#FFC21A", "#3A2400"], ["#7C4DFF", "#fff"], ["#FF7043", "#fff"], ["#00A6A6", "#fff"], ["#F06292", "#fff"], ["#4A0D2B", "#fff"]];
  function bc(i) { return DAYC[i % 7]; }
  function dot(i, big) { var c = bc(i); return "<span class='dd" + (big ? " big" : "") + "' style='background:" + c[0] + ";color:" + c[1] + "'>" + DOW[i][0] + "</span>"; }
  function weekData() {
    var days = weekDays(pweek), bls = [], plan = [];
    days.forEach(function (d, i) {
      (planStore[ymd(d)] || []).forEach(function (id) {
        var r = byId[id]; if (!r || (i > 0 && hasId(days[i - 1], id))) return;
        var n = 0; while (i + n < 7 && hasId(days[i + n], id)) n++;
        var bl = days.slice(i, i + n).map(function (x, j) { return { d: x, i: i + j }; }), bi2 = batchInfo(r), b = !!(bi2 && batchOn[id]);
        var base = ptStore[ymd(d) + id] || n * planPP;
        bls.push(bl); plan.push({ r: r, n: n, days: bl.map(function (x) { return x.i; }), block: bl, bi: bi2, batch: b, portions: Math.min(24, base + (b ? 2 * planPP : 0)), manual: false, key: ymd(d) + id });
      });
    });
    prep.forEach(function (p) { if (byId[p.id]) plan.push({ r: byId[p.id], n: 1, days: [], block: null, bi: batchInfo(byId[p.id]), batch: false, portions: p.servings, manual: true, key: "m" + p.id }); });
    var need = {}, by = {};
    plan.forEach(function (p) { scaled(p.r, p.portions).forEach(function (i) { var k = i[0] + "|" + i[2]; need[k] = (need[k] || 0) + i[1]; var x = (by[i[0]] = by[i[0]] || { meals: [], days: {} }); if (x.meals.indexOf(p.r.name) < 0) x.meals.push(p.r.name); p.days.forEach(function (di) { x.days[di] = 1; }); }); });
    var buy = Object.keys(need).filter(function (k) { var n = k.split("|")[0]; return !pantry.has(n) && !subOnHand(n); }).map(function (k) { var q = k.split("|"); return { n: q[0], u: q[1], amt: need[k], by: by[q[0]] }; });
    return { plan: plan, buy: buy, days: days, blocks: bls };
  }
  function renderPlan() {
    var el = $("#plan"), days = weekDays(pweek), cov = coverage(days), today = ymd(new Date()), cp = null;
    var h = header("", "Your plan", "Pick a meal and portions. We fill the days.");
    h += "<div class='seg'><button data-v='week' class='" + (pview === "week" ? "on" : "") + "'>Week</button><button data-v='month' class='" + (pview === "month" ? "on" : "") + "'>Month</button></div>";
    if (pview === "month") {
      h += "<div class='card' style='display:block'><b>Next 4 weeks</b><p class='sub'>Tap a week to plan it.</p></div>";
      for (var w = 0; w < 4; w++) {
        var wd = weekDays(w), c = coverage(wd), met = Object.keys(NUT).filter(function (n) { return c[n] >= NUT[n].t; }).length, meals = wd.reduce(function (s, d) { return s + (planStore[ymd(d)] || []).length; }, 0), pct = Math.round(met / Object.keys(NUT).length * 100);
        h += "<div class='wk' data-w='" + w + "'><div><b>" + (w === 0 ? "This week" : w === 1 ? "Next week" : "In " + w + " weeks") + "</b><div class='sub'>" + wd[0].getDate() + "/" + (wd[0].getMonth() + 1) + " to " + wd[6].getDate() + "/" + (wd[6].getMonth() + 1) + " · " + meals + " meals</div></div><div class='ring'><i style='width:" + pct + "%'></i></div><span class='pct'>" + pct + "%</span></div>";
      }
    } else {
      h += "<div class='wknav'><button id='pwm' aria-label='Previous week'>‹</button><b>" + (pweek === 0 ? "This week" : pweek === 1 ? "Next week" : pweek === -1 ? "Last week" : days[0].getDate() + "/" + (days[0].getMonth() + 1)) + "</b><button id='pwp' aria-label='Next week'>›</button></div>";
      days.forEach(function (d, i) {
        var ids = planStore[ymd(d)] || [], isToday = ymd(d) === today;
        h += "<div class='day" + (isToday ? " today" : "") + "' style='border-left:8px solid " + DAYC[i][0] + "'><div class='dh'>" + dot(i, true) + "<b style='width:auto'>" + DOW[i] + " " + d.getDate() + "/" + (d.getMonth() + 1) + "</b><span></span><button class='chip' data-add='" + i + "'>+ Add</button></div>";
        if (!ids.length) h += "<div class='sub' style='padding:8px 0 2px'>Nothing planned.</div>";
        ids.forEach(function (id) {
          var r = byId[id]; if (!r) return; var ri = runInfo(d, id), first = ymd(ri.start) === ymd(d);
          var tag = first ? "Cook · " + ri.portions + " portions · lasts " + ri.n + (ri.n === 1 ? " day" : " days") : "Leftovers from " + DOW[(ri.start.getDay() + 6) % 7];
          h += "<div class='pm'><span class='pmn' data-r='" + r.id + "' style='cursor:pointer'>" + pic(r) + "<span>" + esc(r.name) + "<br><span class='sub'>" + tag + "</span></span></span><button data-rm='" + i + "|" + id + "' aria-label='Remove'>✕</button></div>";
        });
        h += "</div>";
      });
      h += "<button class='btn lime' id='autofill' style='width:100%;margin:12px 0'>Fill my week for me</button>";
      var np = days.reduce(function (s, d) { return s + (planStore[ymd(d)] || []).length; }, 0);
      if (np) h += "<button class='btn' id='golist' style='width:100%;margin-bottom:6px'>See my plan, shopping &amp; cooking →</button>";
      h += "<h2>Vitamin check</h2><div class='nutbox'>";
      var gaps = [];
      Object.keys(NUT).forEach(function (n) {
        var c = cov[n], t = NUT[n].t, ok = c >= t; if (!ok) gaps.push(n);
        h += "<div class='nut'><div class='nl'><b>" + n + "</b><span class='" + (ok ? "ok" : "miss") + "'>" + (ok ? "✓ covered" : c + "/" + t + " days") + "</span></div><div class='ring'><i style='width:" + Math.min(100, Math.round(c / t * 100)) + "%'></i></div>" + (ok ? "" : "<div class='sub'>" + NUT[n].tip + "</div>") + "</div>";
      });
      h += "</div>";
      if (gaps.length) {
        var sug = RECIPES.map(function (r) { return { r: r, s: gapScore(r, gaps) }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || (status(b.r).ready ? 1 : 0) - (status(a.r).ready ? 1 : 0); }).slice(0, 4);
        h += "<h2>To fix the gaps (" + gaps.join(", ") + ")</h2>";
        sug.forEach(function (x) { h += "<div class='card' data-r='" + x.r.id + "'>" + pic(x.r) + "<div class='meta'><b>" + esc(x.r.name) + "</b><div class='row'>Covers " + nutOf(x.r).filter(function (k) { return gaps.indexOf(k) > -1; }).join(", ") + "</div></div><button class='chip' data-fix='" + x.r.id + "'>+ Add</button></div>"; });
      }
      h += "<h2>Always check</h2>";
      SUPP.forEach(function (s) { h += "<label class='supp'><input type='checkbox' data-s='" + s.id + "'" + (suppOn[s.id] ? " checked" : "") + "><span><b>" + s.n + "</b><span class='sub'>" + s.d + "</span></span></label>"; });
      h += "<p class='sub' style='margin-top:10px'>General guide, not medical advice.</p>";
    }
    el.innerHTML = h; setCta(null);
    $$(".seg button", el).forEach(function (b) { b.onclick = function () { pview = b.dataset.v; renderPlan(); }; });
    $$(".wk", el).forEach(function (b) { b.onclick = function () { pweek = +b.dataset.w; pview = "week"; renderPlan(); window.scrollTo(0, 0); }; });
    var pm = $("#pwm", el); if (pm) pm.onclick = function () { pweek--; renderPlan(); };
    var pp = $("#pwp", el); if (pp) pp.onclick = function () { pweek++; renderPlan(); };
    var gl = $("#golist", el); if (gl) gl.onclick = function () { show("prep"); };
    var af = $("#autofill", el); if (af) af.onclick = function () { autoFill(days); renderPlan(); toast("Week filled"); };
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { var p = b.dataset.rm.split("|"); planRm(days[+p[0]], p[1]); renderPlan(); }; });
    $$("[data-add]", el).forEach(function (b) { b.onclick = function () { pickMeal(+b.dataset.add); }; });
    $$("[data-fix]", el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var r = byId[b.dataset.fix], i = firstFree(days, rcat(r)); planAdd(days[i], r.id, planPP * 2); renderPlan(); toast("Added on " + DOW[i]); }; });
    $$("[data-r]", el).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r, byId[c.dataset.r].base); }; });
    $$("[data-s]", el).forEach(function (b) { b.onchange = function () { suppOn[b.dataset.s] = b.checked; save("vn_supp", suppOn); }; });
  }
  var pcat = "Meal";
  function pickMeal(startIdx) {
    var list = RECIPES.slice().sort(function (a, b) { return (status(b).ready ? 1 : 0) - (status(a).ready ? 1 : 0); }), CATS2 = [["Meal", "Meals"], ["Dessert", "Desserts"], ["Breakfast", "Breakfast & snacks"], ["All", "All"]];
    sheet("<h2 style='margin-top:6px'>Add to your plan</h2><div class='chips' style='flex-wrap:wrap;margin-bottom:8px'>" + CATS2.map(function (c) { return "<button class='chip" + (pcat === c[0] ? " on" : "") + "' data-pc='" + c[0] + "'>" + c[1] + "</button>"; }).join("") + "</div><input type='search' id='pmq' placeholder='Search recipes'><div id='pml'></div><div style='height:30px'></div>", function (s) {
      function draw(q) { $("#pml", s).innerHTML = list.filter(function (r) { return (pcat === "All" || rcat(r) === pcat) && (!q || r.name.toLowerCase().indexOf(q) > -1); }).slice(0, 40).map(function (r) { return "<div class='card' data-p='" + r.id + "'>" + pic(r) + "<div class='meta'><b>" + esc(r.name) + "</b>" + statusLine(r) + "</div></div>"; }).join(""); $$("[data-p]", s).forEach(function (c) { c.onclick = function () { portionStage(byId[c.dataset.p], startIdx); }; }); }
      $$("[data-pc]", s).forEach(function (b) { b.onclick = function () { pcat = b.dataset.pc; closeSheet(); pickMeal(startIdx); }; });
      $("#pmq", s).oninput = function (e) { draw(e.target.value.toLowerCase()); }; draw("");
    });
  }
  function portionStage(r, startIdx, p0, st0) {
    var days = weekDays(pweek), st = st0 != null ? st0 : (startIdx != null ? startIdx : firstFree(days, rcat(r))), p = p0 || planPP * 2, n = Math.max(1, Math.min(7, Math.ceil(p / planPP)));
    var dd = []; for (var k = 0; k < n; k++) dd.push((st + k) % 7);
    sheet("<h2 style='margin-top:6px'>" + esc(r.name) + "</h2><div class='card' style='display:block'><div style='display:flex;align-items:center;justify-content:space-between'><b>Portions to cook</b><div class='stepper'><button id='pd' aria-label='Fewer'>−</button><span>" + p + "</span><button id='pu' aria-label='More'>+</button></div></div><div style='display:flex;align-items:center;justify-content:space-between;margin-top:10px'><span class='sub'>I eat per day</span><div class='stepper'><button id='qd' aria-label='Fewer'>−</button><span>" + planPP + "</span><button id='qu' aria-label='More'>+</button></div></div></div>"
      + "<div class='card' style='display:block'><b>That covers " + n + (n === 1 ? " day" : " days") + "</b><div class='daykey' style='margin-top:8px'>" + dd.map(function (i) { return dot(i, true); }).join("") + "</div>" + (st + n > 7 ? "<div class='sub'>Runs into next week.</div>" : "") + "</div>"
      + "<b style='display:block;margin:12px 0 6px'>Starting</b><div class='chips' style='flex-wrap:wrap'>" + DOW.map(function (w, i) { return "<button class='chip" + (i === st ? " on" : "") + "' data-st='" + i + "'>" + w + "</button>"; }).join("") + "</div>"
      + "<button class='btn' id='padd' style='width:100%;margin-top:16px'>Add to plan</button><div style='height:30px'></div>", function (s) {
      function re(a, b2) { closeSheet(); portionStage(r, startIdx, a, b2); }
      $("#pd", s).onclick = function () { re(Math.max(1, p - 1), st); }; $("#pu", s).onclick = function () { re(Math.min(28, p + 1), st); };
      $("#qd", s).onclick = function () { planPP = Math.max(1, planPP - 1); save("vn_pp", planPP); re(p, st); }; $("#qu", s).onclick = function () { planPP = Math.min(8, planPP + 1); save("vn_pp", planPP); re(p, st); };
      $$("[data-st]", s).forEach(function (b) { b.onclick = function () { re(p, +b.dataset.st); }; });
      $("#padd", s).onclick = function () { planAdd(days[st], r.id, p); closeSheet(); renderPlan(); toast("Planned"); };
    });
  }

  show("pantry");
})();
