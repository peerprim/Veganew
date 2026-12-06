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
  function applyTheme() { document.body.setAttribute("data-theme", theme); var m = $("meta[name=theme-color]"); if (m) m.content = theme === "dark" ? "#14120F" : "#FBF6EE"; }
  applyTheme();
  var savePantry = function () { save("vn_pantry", Array.from(pantry)); };

  // ---------- helpers ----------
  var byId = {}; RECIPES.forEach(function (r) { byId[r.id] = r; });
  var catOf = {}; Object.keys(CATS).forEach(function (c) { CATS[c].forEach(function (n) { catOf[n] = c; }); });
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1600); }
  // Photo with emoji fallback (if the photo fails to load the emoji tile stays)
  function pic(r, extra) { return "<div class='pic " + r.track + (extra ? " " + extra : "") + "'>" + r.emoji + (r.photo ? "<img src='" + r.photo + "' alt='' loading='lazy' onerror='this.remove()'>" : "") + "</div>"; }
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
    tab = t;
    $$("#nav button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); });
    ["pantry", "cook", "chef", "prep"].forEach(function (s) { $("#" + s).classList.toggle("hide", s !== t); });
    render(); window.scrollTo(0, 0);
  }
  $$("#nav button").forEach(function (b) { b.onclick = function () { show(b.dataset.t); }; });
  function setCta(html, fn) { var c = $("#cta"); if (!html) { c.classList.add("hide"); c.innerHTML = ""; return; } c.classList.remove("hide"); c.innerHTML = html; $("button", c).onclick = fn; }
  function render() {
    if (tab === "pantry") renderPantry();
    if (tab === "cook") renderCook();
    if (tab === "chef") renderChef();
    if (tab === "prep") renderPrep();
    var n = prep.length, bd = $("#prepbadge"); bd.textContent = n; bd.classList.toggle("hide", !n);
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
    var h = header("", "What do you have?", "Tap what's in your kitchen.");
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

  // ---------- LIST ----------
  function renderPrep() {
    var el = $("#prep");
    var h = header("", "Your list", "What to cook and what to pick up.");
    if (!prep.length) { el.innerHTML = h + "<div class='soon'>Nothing yet. Open a recipe and tap “Add to list”.</div>"; setCta(null); return; }
    h += "<h2>Cooking</h2>";
    prep.forEach(function (p) { var r = byId[p.id]; h += "<div class='card' data-r='" + r.id + "' data-sv='" + p.servings + "'>" + pic(r) + "<div class='meta'><b>" + esc(r.name) + "</b><div class='row'>" + p.servings + " servings · " + r.time + " min</div>" + statusLine(r) + "</div><button class='chip' data-rm='" + r.id + "' aria-label='Remove'>✕</button></div>"; });
    var need = {};
    prep.forEach(function (p) { scaled(byId[p.id], p.servings).forEach(function (i) { var k = i[0] + "|" + i[2]; need[k] = (need[k] || 0) + i[1]; }); });
    var buy = Object.keys(need).filter(function (k) { var n = k.split("|")[0]; return !pantry.has(n) && !subOnHand(n); });
    h += "<h2>To pick up</h2>";
    if (!buy.length) h += "<p class='ok'>✓ You have everything.</p>";
    else { h += "<div class='ingbox'>"; buy.forEach(function (k) { var p = k.split("|"); h += "<div class='ingrow'><span><b>" + esc(p[0]) + "</b></span><span class='sub'>" + (p[1] === "pinch" ? "" : fmt(need[k], p[1])) + "</span></div>"; }); h += "</div>"; }
    h += "<button class='linkbtn' id='clrp' style='margin-top:14px'>Clear list</button>";
    el.innerHTML = h;
    $$(".card", el).forEach(function (c) { c.onclick = function (e) { if (e.target.dataset.rm) return; recipeSheet(c.dataset.r, +c.dataset.sv); }; });
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { prep = prep.filter(function (p) { return p.id !== b.dataset.rm; }); save("vn_prep", prep); render(); }; });
    $("#clrp").onclick = function () { prep = []; save("vn_prep", prep); render(); };
    setCta(null);
  }

  // ---------- CHEF (its own tab) ----------
  var chat = [];
  var STARTERS = ["What should I buy first?", "What can I swap for tahini?", "Why is my tahini sauce clumpy?", "Plan dinner from my pantry"];
  function renderChef() {
    var el = $("#chef");
    var h = header("", "Ask the chef", pantry.size ? "Knows your " + pantry.size + " pantry items." : "Knows the classic techniques.");
    h += "<div id='msgs'></div><div class='chips' id='starters'>" + STARTERS.map(function (t) { return "<button class='chip'>" + esc(t) + "</button>"; }).join("") + "</div>";
    h += "<div class='chatbar'><input type='text' id='ci' placeholder='Ask anything about cooking'><button id='cs' aria-label='Send'>↑</button></div>";
    el.innerHTML = h; setCta(null);
    function draw() { $("#msgs", el).innerHTML = chat.map(function (m) { return "<div class='msg " + (m.role === "user" ? "u" : "a") + "'>" + esc(m.content) + "</div>"; }).join(""); $("#starters", el).classList.toggle("hide", chat.length > 0); window.scrollTo(0, document.body.scrollHeight); }
    function send(t) {
      t = (t || "").trim(); if (!t) return;
      chat.push({ role: "user", content: t }); $("#ci", el).value = ""; chat.push({ role: "assistant", content: "…" }); draw();
      fetch("/api/chef", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: chat.slice(0, -1), pantry: Array.from(pantry) }) })
        .then(function (r) { return r.json(); })
        .then(function (d) { chat[chat.length - 1].content = d.error === "no_key" ? "The chef is not switched on yet. The Anthropic API key still needs to be added in Netlify." : (d.reply || "Sorry, I could not answer that. Try again."); draw(); })
        .catch(function () { chat[chat.length - 1].content = "I can't reach the chef right now. Check your connection and try again."; draw(); });
    }
    $("#cs", el).onclick = function () { send($("#ci", el).value); };
    $("#ci", el).onkeydown = function (e) { if (e.key === "Enter") send(e.target.value); };
    $$("#starters .chip", el).forEach(function (c) { c.onclick = function () { send(c.textContent); }; });
    draw(); window.scrollTo(0, 0);
  }

  show("pantry");
})();
