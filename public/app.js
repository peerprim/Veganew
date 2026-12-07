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
    var n = listData().buy.filter(function (b) { return !got[b.n]; }).length, bd = $("#prepbadge"); bd.textContent = n; bd.classList.toggle("hide", !n);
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
    if (picks.length) setCta("<button class='btn'>Add to my list <span class='l'>· " + picks.length + (picks.length === 1 ? " dish" : " dishes") + "</span></button>", function () { picks.forEach(function (id) { addPrep(id, byId[id].base); }); toast("Saved to Prep"); show("prep"); });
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
    if (oil && OILS[oil.type] && oilDaysLeft() >= 0 && r.ing.some(function (i) { return i[0] === OILS[oil.type].uses; })) h += "<div class='ingrow'><span>" + OILS[oil.type].emoji + " <b>Use your " + OILS[oil.type].name.toLowerCase() + " here</b><br><span class='sub'>Swap it for the olive oil and go lighter on fresh " + OILS[oil.type].uses.toLowerCase() + ". " + oilDaysLeft() + " day" + (oilDaysLeft() === 1 ? "" : "s") + " left.</span></span><span></span></div>";
    if (r.water) h += "<div class='ingrow'><span class='sub'>Plus " + esc(scaleWater(r.water, sv / r.base)) + "</span><span></span></div>";
    h += "</div>";
    h += "<h2>Steps</h2>";
    r.steps.forEach(function (s2, k) {
      h += "<div class='step'><div class='n'>" + (k + 1) + "</div><div>" + esc(s2[0]) + (s2[1] ? "<br>" + s2[1].map(function (x) { return "<span class='pill'>" + esc(SKILLS[x].name) + (skillCount[x] ? "" : " · new") + "</span>"; }).join("") : "") + "</div></div>";
    });
    var vv = vidsFor([r]).slice(0, 6);
    if (vv.length) h += "<h2>How-to videos</h2><div class='chips' style='flex-wrap:wrap'>" + vv.map(ytLink).join("") + "</div>";
    var pr = pairings(r);
    if (pr.length) h += "<h2 style='display:flex;justify-content:space-between;align-items:baseline'>Goes well with<span class='swipe'>swipe ›</span></h2><div class='gwrap'><div class='gw'>" + pr.map(function (x) { return "<div class='mini' data-go='" + x.id + "'>" + pic(x) + "<span>" + esc(x.name) + "</span></div>"; }).join("") + "</div></div>";
    h += "<div style='text-align:center'><button class='linkbtn' id='did'>✓ I cooked this</button></div>";
    h += "<div class='sheetbar'><button class='btn' id='addp'>Add to prep</button><button class='btn ghost' id='scanp'>Scan for items</button></div>";
    sheet(h, function (s) {
      $$("[data-go]", s).forEach(function (g) { g.onclick = function () { recipeSheet(g.dataset.go); s.scrollTop = 0; }; });
      $("#dn", s).onclick = function () { recipeSheet(id, Math.max(1, sv - 1)); };
      $("#up", s).onclick = function () { recipeSheet(id, Math.min(12, sv + 1)); };
      $$("[data-u]", s).forEach(function (b) { b.onclick = function () { us = b.dataset.u === "us"; save("vn_us", us); recipeSheet(id, sv); }; });
      $("#addp", s).onclick = function () { addPrep(id, sv); if (status(r).miss.length) checkSheet(r, sv, "add"); else { closeSheet(); toast("Saved to Prep. You have everything."); render(); } };
      $("#scanp", s).onclick = function () { if (status(r).miss.length) checkSheet(r, sv, "scan"); else { closeSheet(); toast("You already have everything for this."); } };
      var gw = $(".gw", s), gx = $(".gwrap", s); if (gw) gw.onscroll = function () { gx.classList.toggle("end", gw.scrollLeft + gw.clientWidth >= gw.scrollWidth - 8); };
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
    want.forEach(function (t) { RECIPES.filter(function (x) { return x.track === t && x.id !== r.id; }).forEach(function (x) { if (out.indexOf(x.id) < 0 && out.length < 12) out.push(x.id); }); });
    return out.slice(0, 12).map(function (id) { return byId[id]; });
  }
  function checkSheet(r, sv, mode) {
    var miss = status(r).miss.map(function (m) { return m.n; }), amt = {}; scaled(r, sv).forEach(function (i) { amt[i[0]] = i; });
    var need = {}; miss.forEach(function (n) { need[n] = true; });
    function draw(s) {
      var nn = miss.filter(function (n) { return need[n]; }).length;
      $("#cl", s).innerHTML = miss.map(function (n) { var i = amt[n]; return "<div class='ck'><div class='em'>" + (EMOJI[n] || "🥣") + "</div><div class='bt'><b>" + esc(n) + "</b><span class='sub'>" + (i && i[2] !== "pinch" ? fmt(i[1], i[2]) : "a pinch") + "</span></div><div class='tog'><button data-h='" + esc(n) + "' class='" + (need[n] ? "" : "on") + "'>Have it</button><button data-n='" + esc(n) + "' class='" + (need[n] ? "on" : "") + "'>Need it</button></div></div>"; }).join("");
      $("#cok", s).textContent = mode === "scan" ? (nn ? "Add " + nn + " to my shopping list" : "Done. Nothing to buy") : (nn ? "Done. " + nn + " on my list" : "Done");
      $$("[data-h]", s).forEach(function (b) { b.onclick = function () { need[b.dataset.h] = false; draw(s); }; });
      $$("[data-n]", s).forEach(function (b) { b.onclick = function () { need[b.dataset.n] = true; draw(s); }; });
    }
    sheet("<h3 style='margin-top:4px'>" + (mode === "scan" ? "Scan for items" : "Saved to Prep") + "</h3><p class='sub'>" + esc(r.name) + " · " + sv + " servings. Mark what's already in your kitchen. The rest goes on your shopping list.</p><div id='cl'></div><div class='sheetbar'><button class='btn' id='cok'>Done</button></div>", function (s) {
      draw(s);
      $("#cok", s).onclick = function () {
        miss.forEach(function (n) { if (!need[n]) pantry.add(n); }); savePantry();
        var nd = miss.filter(function (n) { return need[n]; });
        if (mode === "scan") { scans = scans.filter(function (c) { return c.id !== r.id; }); if (nd.length) scans.push({ id: r.id, servings: sv, need: nd }); save("vn_scan", scans); }
        closeSheet(); toast(nd.length ? nd.length + " item" + (nd.length > 1 ? "s" : "") + " on your list" : "You have it all"); render();
      };
    });
  }
  function addPrep(id, sv) { var f = prep.filter(function (p) { return p.id === id; })[0]; if (f) f.servings = sv; else prep.push({ id: id, servings: sv }); save("vn_prep", prep); }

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
    var n = Math.max(1, Math.min(14, Math.ceil(portions / planPP)));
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
  // ---------- PREP: saved meals -> days -> shopping list, one tab ----------
  var scans = load("vn_scan", []);
  // ---------- FLAVOURED OIL ----------
  var oil = load("vn_oil", null), oilPlan = load("vn_oilplan", null), bottle = load("vn_bottle", 400);
  var OILS = {
    garlic: { name: "Garlic oil", emoji: "🧄", uses: "Garlic", days: 4, keep: "Fridge only. Use within 4 days.", safe: "Homemade garlic oil can grow harmful bacteria if kept warm or too long. Fridge only, 4 days max. Never keep it on the counter. Spare? Freeze it in an ice tray.",
      ing: function (ml) { return [["Olive oil", ml, "ml"], ["Garlic", Math.max(2, Math.round(ml / 25)), "clove"]]; },
      steps: ["Peel the garlic and crush or slice it.", "Put the oil and garlic in a small pan on the lowest heat. Tiny bubbles only, never browning.", "Warm for 8 to 10 minutes, then take it off the heat and let it cool.", "Pour into a clean bottle (strain out the garlic if you like) and put it in the fridge straight away."] },
    chilli: { name: "Chilli oil", emoji: "🌶️", uses: "Chilli", days: 14, keep: "Cool and dark, or the fridge. About 2 weeks.", safe: "Use dry chilli only, no fresh. Keep it in a clean bottle and stop using it if it smells off.",
      ing: function (ml) { return [["Olive oil", ml, "ml"], ["Chilli", Math.max(1, Math.round(ml / 50)), "tsp"]]; },
      steps: ["Put the chilli flakes in a heatproof jar or bowl.", "Warm the oil in a small pan until it just starts to shimmer. Do not let it smoke.", "Pour the hot oil over the chilli and stir. It will sizzle.", "Cool completely, pour into a clean bottle and keep it cool and dark."] }
  };
  function oilDaysLeft() { if (!oil) return 0; var made = new Date(oil.made + "T12:00:00"), end = dAt(made, OILS[oil.type].days); return Math.round((end - todayD()) / 86400000); }
  function oilEnd() { return dAt(new Date(oil.made + "T12:00:00"), OILS[oil.type].days); }
  function dayLabel(d) { return DOW[(d.getDay() + 6) % 7] + " " + d.getDate() + "/" + (d.getMonth() + 1); }
  function oilUsers() { if (!oil) return []; var u = OILS[oil.type].uses; return RECIPES.filter(function (r) { return r.ing.some(function (i) { return i[0] === u; }); }).sort(function (a, b) { return (b.ing.some(function (i) { return i[0] === "Olive oil"; }) ? 1 : 0) + (b.track === "Bake" ? 2 : 0) - (a.ing.some(function (i) { return i[0] === "Olive oil"; }) ? 1 : 0) - (a.track === "Bake" ? 2 : 0); }); }
  function makeOilSheet(type, ml) {
    var O = OILS[type], ml2 = Math.min(ml || 150, bottle), ing = O.ing(ml2), end = dAt(todayD(), O.days);
    var h = "<h3 style='margin-top:4px'>Make flavoured oil</h3><div class='chips' style='margin:6px 0 10px'>" + Object.keys(OILS).map(function (k) { return "<button class='chip" + (k === type ? " on" : "") + "' data-ot='" + k + "'>" + OILS[k].emoji + " " + OILS[k].name + "</button>"; }).join("") + "</div>";
    h += "<div class='card' style='display:block'><div style='display:flex;align-items:center;justify-content:space-between'><b>Bottle size</b><div class='stepper sm'><button id='bd' aria-label='Smaller'>−</button><span style='min-width:64px'>" + bottle + " ml</span><button id='bu' aria-label='Bigger'>+</button></div></div>";
    h += "<div style='display:flex;align-items:center;justify-content:space-between;margin-top:10px'><b>Make</b><div class='stepper sm'><button id='md' aria-label='Less'>−</button><span style='min-width:64px'>" + ml2 + " ml</span><button id='mu' aria-label='More'>+</button></div></div>";
    h += "<div class='ring' style='margin-top:12px'><i style='width:" + Math.round(ml2 / bottle * 100) + "%'></i></div><span class='sub'>Fills " + ml2 + " of " + bottle + " ml (" + Math.round(ml2 / bottle * 100) + "%)</span></div>";
    h += "<h2>You need</h2><div class='ingbox'>" + ing.map(function (i) { var have = pantry.has(i[0]); return "<div class='ingrow'><span><b>" + fmt(i[1], i[2]) + "</b> " + esc(i[0]) + "</span>" + (have ? "<span class='ok'>✓</span>" : "<span class='miss'>need</span>") + "</div>"; }).join("") + "</div>";
    h += "<h2>Steps</h2>" + O.steps.map(function (t, k) { return "<div class='step'><div class='n'>" + (k + 1) + "</div><div>" + esc(t) + "</div></div>"; }).join("");
    h += "<div class='hint'><b>" + O.keep + "</b> Use by " + dayLabel(end) + " if you make it today.<br><span class='sub'>" + O.safe + "</span></div>";
    h += "<div class='sheetbar'><button class='btn' id='omade'>I made it</button><button class='btn ghost' id='obuy'>Add to shopping list</button></div>";
    sheet(h, function (sh) {
      $$("[data-ot]", sh).forEach(function (b) { b.onclick = function () { makeOilSheet(b.dataset.ot, ml2); }; });
      $("#bd", sh).onclick = function () { bottle = Math.max(100, bottle - 50); save("vn_bottle", bottle); makeOilSheet(type, ml2); };
      $("#bu", sh).onclick = function () { bottle = Math.min(1000, bottle + 50); save("vn_bottle", bottle); makeOilSheet(type, ml2); };
      $("#md", sh).onclick = function () { makeOilSheet(type, Math.max(25, ml2 - 25)); };
      $("#mu", sh).onclick = function () { makeOilSheet(type, Math.min(bottle, ml2 + 25)); };
      $("#omade", sh).onclick = function () { oil = { type: type, ml: ml2, made: ymd(todayD()) }; oilPlan = null; save("vn_oil", oil); save("vn_oilplan", oilPlan); closeSheet(); toast(O.name + " made. Use by " + dayLabel(oilEnd())); show("prep"); };
      $("#obuy", sh).onclick = function () { var miss = ing.filter(function (i) { return !pantry.has(i[0]); }); oilPlan = { type: type, ml: ml2 }; save("vn_oilplan", oilPlan); closeSheet(); toast(miss.length ? miss.length + " item" + (miss.length > 1 ? "s" : "") + " on your list" : "You have everything"); show("prep"); };
    });
  }
  function todayD() { var d = new Date(); d.setHours(12, 0, 0, 0); return d; }
  function runsFrom(from, days) {
    var out = [];
    for (var k = 0; k < days; k++) {
      var d = dAt(from, k);
      (planStore[ymd(d)] || []).forEach(function (id) { if (!byId[id] || hasId(dAt(d, -1), id)) return; var ri = runInfo(d, id); out.push({ r: byId[id], id: id, start: d, n: ri.n, portions: ri.portions, key: ymd(d) + id, end: dAt(d, ri.n - 1) }); });
    }
    return out;
  }
  function listData() {
    var tk = ymd(todayD()), runs = runsFrom(dAt(todayD(), -14), 60).filter(function (x) { return ymd(x.end) >= tk && !doneMeals[x.key]; });
    var srcs = runs.map(function (x) { return { r: x.r, p: x.portions, only: null, label: x.r.name }; });
    prep.forEach(function (p) { if (byId[p.id]) srcs.push({ r: byId[p.id], p: p.servings, only: null, label: byId[p.id].name }); });
    scans.forEach(function (c) { if (byId[c.id]) srcs.push({ r: byId[c.id], p: c.servings, only: c.need, label: byId[c.id].name + " (batch)" }); });
    if (oilPlan && OILS[oilPlan.type]) srcs.push({ r: { ing: OILS[oilPlan.type].ing(oilPlan.ml), base: 1 }, p: 1, only: null, label: OILS[oilPlan.type].name + " (" + oilPlan.ml + " ml)" });
    var need = {}, by = {};
    srcs.forEach(function (x) { scaled(x.r, x.p).forEach(function (i) {
      if (x.only && x.only.indexOf(i[0]) < 0) return;
      var k = i[0] + "|" + i[2]; need[k] = (need[k] || 0) + i[1]; var b2 = (by[i[0]] = by[i[0]] || []); if (b2.indexOf(x.label) < 0) b2.push(x.label); }); });
    var buy = Object.keys(need).filter(function (k) { var n = k.split("|")[0]; return !pantry.has(n) && !subOnHand(n); }).map(function (k) { var q = k.split("|"); return { n: q[0], u: q[1], amt: need[k], by: by[q[0]] }; });
    return { buy: buy, runs: runs };
  }
  function autoDate(r) {
    var cat = rcat(r);
    for (var k = 0; k < 60; k++) { var x = dAt(todayD(), k); if (!(planStore[ymd(x)] || []).some(function (id) { return byId[id] && rcat(byId[id]) === cat; })) return x; }
    return todayD();
  }
  function weekOffsetOf(d) { return Math.floor(Math.round((d - weekStart(0)) / 86400000) / 7); }
  function dropOn(src, date) {
    var p = src.split("|");
    if (p[0] === "t") { var t = prep.filter(function (x) { return x.id === p[1]; })[0]; if (!t) return; planAdd(date, t.id, t.servings); prep = prep.filter(function (x) { return x.id !== t.id; }); save("vn_prep", prep); toast("Planned from " + DOW[(date.getDay() + 6) % 7]); }
    else { var d0 = new Date(p[1] + "T12:00:00"), ri = runInfo(d0, p[2]); planRm(d0, p[2]); planAdd(date, p[2], ri.portions); toast("Moved to " + DOW[(date.getDay() + 6) % 7]); }
    render();
  }
  function bindDrag(el, days) {
    $$(".grip", el).forEach(function (g) {
      g.onpointerdown = function (e) {
        e.preventDefault(); var host = g.closest("[data-drag]"), src = host.dataset.drag, cur = null;
        var gh = document.createElement("div"); gh.className = "dragghost"; gh.textContent = host.dataset.label; document.body.appendChild(gh); host.classList.add("dragging");
        try { g.setPointerCapture(e.pointerId); } catch (x) {}
        function mv(ev) {
          gh.style.left = ev.clientX + "px"; gh.style.top = ev.clientY + "px";
          var t = document.elementFromPoint(ev.clientX, ev.clientY), row = t && t.closest ? t.closest(".wr[data-day]") : null;
          if (cur && cur !== row) cur.classList.remove("over"); if (row) row.classList.add("over"); cur = row;
          if (ev.clientY > innerHeight - 120) window.scrollBy(0, 14); else if (ev.clientY < 90) window.scrollBy(0, -14);
        }
        function end(drop) { g.onpointermove = g.onpointerup = g.onpointercancel = null; gh.remove(); host.classList.remove("dragging"); if (cur) cur.classList.remove("over"); if (drop && cur) dropOn(src, days[+cur.dataset.day]); }
        g.onpointermove = mv; g.onpointerup = function () { end(true); }; g.onpointercancel = function () { end(false); };
        mv(e);
      };
    });
  }
  function renderPrep() {
    var el = $("#prep"), days = weekDays(pweek), tk = ymd(todayD()), ld = listData(), cov = coverage(days);
    var h = header("", "Prep", "Save meals, put them on days, buy what's missing.");
    // flavoured oil
    h += "<h2 class='sec' style='margin-top:4px'>🫒 Flavoured oil</h2>";
    if (oil && OILS[oil.type]) {
      var O = OILS[oil.type], left = oilDaysLeft(), endD = oilEnd(), users = oilUsers(), planned = [];
      runsFrom(todayD(), 21).forEach(function (x) { if (x.start <= endD && x.r.ing.some(function (i) { return i[0] === O.uses; })) planned.push(x); });
      if (left < 0) h += "<div class='oilc bad'><b>" + O.emoji + " " + O.name + " is past its date</b><span class='sub'>Throw it away, don't use it.</span><button class='btn sm' id='odrop'>Thrown away</button></div>";
      else {
        h += "<div class='oilc" + (left <= 1 ? " warn" : "") + "'><div style='display:flex;align-items:center;gap:10px'><span class='oe'>" + O.emoji + "</span><div style='flex:1'><b>" + O.name + " · " + oil.ml + " ml</b><div class='sub'>Use by " + dayLabel(endD) + " · " + (left === 0 ? "last day" : left + (left === 1 ? " day" : " days") + " left") + "</div></div><button class='xs' id='odrop' aria-label='Used up'>✕</button></div>";
        h += planned.length ? "<div class='ok' style='margin-top:8px'>✓ Planned with it: " + planned.map(function (x) { return esc(x.r.name) + " (" + DOW[(x.start.getDay() + 6) % 7] + ")"; }).join(", ") + "</div>" : "<div class='miss' style='margin-top:8px'>Nothing planned with " + O.uses.toLowerCase() + " yet. Pick something:</div>";
        h += "<div class='chips' style='flex-wrap:wrap;margin-top:6px'>" + users.slice(0, 5).map(function (r) { return "<button class='chip' data-ou='" + r.id + "'>+ " + esc(r.name) + "</button>"; }).join("") + "</div>";
        h += "<div class='sub' style='margin-top:6px'>" + O.keep + "</div></div>";
      }
    } else {
      h += "<button class='oilb' id='mkoil'><span class='oe'>🫒</span><span><b>Make flavoured oil</b><br><span class='sub'>Garlic or chilli. Choose how much for your bottle.</span></span></button>";
      if (oilPlan && OILS[oilPlan.type]) h += "<div class='hint' style='margin-top:6px'>On your list: " + OILS[oilPlan.type].name + " (" + oilPlan.ml + " ml). <button class='linkbtn' id='omade2'>I made it</button> <button class='linkbtn' id='ocan'>Cancel</button></div>";
    }
    // saved meals
    h += "<h2 class='sec' style='margin-top:4px'>Saved meals</h2>";
    if (!prep.length) h += "<div class='hint'>Nothing saved. Open a recipe and tap <b>Add to prep</b>. It lands here.</div>";
    prep.forEach(function (p) {
      var r = byId[p.id]; if (!r) return; var n = Math.max(1, Math.ceil(p.servings / planPP));
      h += "<div class='tc' data-drag='t|" + r.id + "' data-label='" + esc(r.name) + "'><div class='tct'><span class='grip' aria-label='Drag onto a day'>⠿</span><span class='crp' data-r='" + r.id + "'>" + pic(r) + "</span><div class='crm' data-r='" + r.id + "'><b>" + esc(r.name) + "</b><span class='sub'>" + p.servings + " servings = " + n + (n === 1 ? " day" : " days") + "</span></div><button class='xs' data-trm='" + r.id + "' aria-label='Remove'>✕</button></div>";
      h += "<div class='tcb'><div class='stepper sm'><button data-tm='" + r.id + "' aria-label='Fewer'>−</button><span>" + p.servings + "</span><button data-tp='" + r.id + "' aria-label='More'>+</button></div><button class='chip' data-pick='" + r.id + "'>Pick day</button><button class='btn sm' data-auto='" + r.id + "'>Add to week</button></div></div>";
    });
    if (prep.length) h += "<p class='sub' style='margin:2px 0 0'>Tip: drag ⠿ onto a day below.</p>";
    // week
    h += "<h2 class='sec'>Your week</h2><div class='wknav'><button id='pwm' aria-label='Previous week'>‹</button><b>" + (pweek === 0 ? "This week" : pweek === 1 ? "Next week" : pweek === -1 ? "Last week" : days[0].getDate() + "/" + (days[0].getMonth() + 1)) + "</b><button id='pwp' aria-label='Next week'>›</button></div>";
    var np = days.reduce(function (s2, d) { return s2 + (planStore[ymd(d)] || []).length; }, 0), gaps = [];
    if (np) { h += "<div class='vit'>" + Object.keys(NUT).map(function (n) { var ok = cov[n] >= NUT[n].t; if (!ok) gaps.push(n); return "<span class='vp " + (ok ? "ok" : "no") + "'>" + (ok ? "✓ " : "") + n + "</span>"; }).join("") + "</div>"; if (gaps.length) h += "<button class='btn lime' id='fixgaps' style='margin-bottom:10px'>Fix " + gaps.length + " vitamin gap" + (gaps.length > 1 ? "s" : "") + " for me</button>"; }
    days.forEach(function (d, i) {
      var ids = planStore[ymd(d)] || [];
      var inOil = oil && OILS[oil.type] && d >= new Date(oil.made + "T00:00:00") && d <= oilEnd();
      h += "<div class='wr" + (ymd(d) === tk ? " today" : "") + "' data-day='" + i + "'>" + dot(i, true) + "<div class='wm'>" + (inOil ? "<span class='oilmark'>" + OILS[oil.type].emoji + " " + OILS[oil.type].name.toLowerCase() + " fresh</span>" : "");
      if (!ids.length) h += "<span class='sub'>" + d.getDate() + "/" + (d.getMonth() + 1) + " · free</span>";
      ids.forEach(function (id) {
        var r = byId[id]; if (!r) return; var ri = runInfo(d, id), first = ymd(ri.start) === ymd(d), key = ymd(ri.start) + id;
        if (first) h += "<div class='wi' data-drag='r|" + ymd(d) + "|" + id + "' data-label='" + esc(r.name) + "'><span class='grip'>⠿</span><span class='wn' data-r='" + r.id + "'><b>" + esc(r.name) + "</b> <i>" + ri.portions + " serv · " + ri.n + (ri.n === 1 ? " day" : " days") + "</i></span>" + (doneMeals[key] ? "<span class='ok'>✓</span>" : "<button class='chip cookb' data-cook='" + key + "'>Cook</button>") + "<button class='xs' data-rm='" + i + "|" + id + "' aria-label='Remove'>✕</button></div>";
        else h += "<div class='wi lo'><span class='wn' data-r='" + r.id + "'>↳ " + esc(r.name) + "</span></div>";
      });
      h += "</div><button class='chip' data-add='" + i + "' aria-label='Add'>+</button></div>";
    });
    h += "<div class='ppr'><span class='sub' style='flex:1'>I eat per day</span><div class='stepper sm'><button id='ppd' aria-label='Fewer'>−</button><span>" + planPP + "</span><button id='ppu' aria-label='More'>+</button></div></div>";
    h += "<button class='btn ghost' id='autofill'>" + (np ? "Fill empty days" : "Fill my week for me") + "</button>";
    // shopping list
    var buy = ld.buy, have = buy.filter(function (b) { return got[b.n]; }).length;
    h += "<h2 class='sec' style='margin-top:24px'>🛒 Shopping list</h2>";
    if (!buy.length) h += "<div class='hint ok'>✓ You have everything for your saved and planned meals.</div>";
    else {
      h += "<div class='hint'>You're missing <b>" + buy.length + " thing" + (buy.length > 1 ? "s" : "") + "</b> for your meals. They're on the list.</div><div class='basket'><b>" + have + " of " + buy.length + " in your basket</b><div class='ring'><i style='width:" + Math.round(have / buy.length * 100) + "%'></i></div></div>";
      var groups = {}; buy.forEach(function (b) { var c = catOf[b.n] || "Other"; (groups[c] = groups[c] || []).push(b); });
      Object.keys(groups).forEach(function (c) {
        h += "<div class='aisle'>" + esc(c) + "</div>";
        groups[c].forEach(function (b) { h += "<div class='buy" + (got[b.n] ? " done" : "") + "' data-got='" + esc(b.n) + "'><div class='chk'>" + (got[b.n] ? "✓" : "") + "</div><div class='em'>" + (EMOJI[b.n] || "🥣") + "</div><div class='bt'><b>" + esc(b.n) + "</b><span class='amt'>" + (b.u === "pinch" ? "a pinch" : fmt(b.amt, b.u)) + "</span><span class='sub'>for " + b.by.map(esc).join(" · ") + "</span></div></div>"; });
      });
      h += "<div class='row2'><button class='linkbtn' id='clrgot'>Untick all</button><button class='linkbtn' id='copyl'>Copy list</button></div>";
    }
    if (scans.length) h += "<div class='chips' style='flex-wrap:wrap;margin-top:8px'><span class='sub'>Batch lists:</span>" + scans.map(function (c) { return byId[c.id] ? "<button class='chip' data-sx='" + c.id + "'>" + esc(byId[c.id].name) + " ✕</button>" : ""; }).join("") + "</div>";
    h += "<details class='supp2'><summary>Always check: B12, D, iodine</summary>";
    SUPP.forEach(function (s2) { h += "<label class='supp'><input type='checkbox' data-s='" + s2.id + "'" + (suppOn[s2.id] ? " checked" : "") + "><span><b>" + s2.n + "</b><span class='sub'>" + s2.d + "</span></span></label>"; });
    h += "<p class='sub'>General guide, not medical advice.</p></details><div style='height:10px'></div>";
    el.innerHTML = h; setCta(null);
    var y0 = window.scrollY;
    $("#pwm", el).onclick = function () { pweek--; renderPrep(); }; $("#pwp", el).onclick = function () { pweek++; renderPrep(); };
    $("#autofill", el).onclick = function () { autoFill(days); renderPrep(); toast("Days filled"); };
    var fg = $("#fixgaps", el); if (fg) fg.onclick = function () {
      var used = {}; days.forEach(function (d) { (planStore[ymd(d)] || []).forEach(function (id) { used[id] = 1; }); });
      var best = RECIPES.filter(function (r) { return !used[r.id] && rcat(r) === "Meal"; }).map(function (r) { return { r: r, s: gapScore(r, gaps) * 3 + (status(r).ready ? 2 : 0) }; }).sort(function (a, b) { return b.s - a.s; })[0];
      if (best && best.s > 0) { var i = firstFree(days, "Meal"); planAdd(days[i], best.r.id, planPP * 2); render(); toast(best.r.name + " added on " + DOW[i]); } else toast("Nothing fits right now"); };
    $("#ppd", el).onclick = function () { planPP = Math.max(1, planPP - 1); save("vn_pp", planPP); render(); }; $("#ppu", el).onclick = function () { planPP = Math.min(8, planPP + 1); save("vn_pp", planPP); render(); };
    $$("[data-tm]", el).forEach(function (b) { b.onclick = function () { var t = prep.filter(function (x) { return x.id === b.dataset.tm; })[0]; t.servings = Math.max(1, t.servings - 1); save("vn_prep", prep); render(); window.scrollTo(0, y0); }; });
    $$("[data-tp]", el).forEach(function (b) { b.onclick = function () { var t = prep.filter(function (x) { return x.id === b.dataset.tp; })[0]; t.servings = Math.min(28, t.servings + 1); save("vn_prep", prep); render(); window.scrollTo(0, y0); }; });
    $$("[data-trm]", el).forEach(function (b) { b.onclick = function () { prep = prep.filter(function (x) { return x.id !== b.dataset.trm; }); save("vn_prep", prep); render(); window.scrollTo(0, y0); }; });
    $$("[data-auto]", el).forEach(function (b) { b.onclick = function () { var t = prep.filter(function (x) { return x.id === b.dataset.auto; })[0], d = autoDate(byId[t.id]); planAdd(d, t.id, t.servings); prep = prep.filter(function (x) { return x.id !== t.id; }); save("vn_prep", prep); pweek = weekOffsetOf(d); render(); toast("Planned from " + DOW[(d.getDay() + 6) % 7]); }; });
    $$("[data-pick]", el).forEach(function (b) { b.onclick = function () { var t = prep.filter(function (x) { return x.id === b.dataset.pick; })[0]; portionStage(byId[t.id], null, t.servings); }; });
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { var p = b.dataset.rm.split("|"); planRm(days[+p[0]], p[1]); render(); window.scrollTo(0, y0); }; });
    $$("[data-add]", el).forEach(function (b) { b.onclick = function () { pickMeal(+b.dataset.add); }; });
    $$("[data-cook]", el).forEach(function (b) { b.onclick = function () { var x = ld.runs.filter(function (q) { return q.key === b.dataset.cook; })[0] || runsFrom(days[0], 7).filter(function (q) { return q.key === b.dataset.cook; })[0]; if (x) cookMode({ r: x.r, portions: x.portions, key: x.key }); }; });
    $$("[data-r]", el).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r); }; });
    $$(".buy", el).forEach(function (b) { b.onclick = function () { var n = b.dataset.got; if (got[n]) delete got[n]; else got[n] = true; save("vn_got", got); render(); window.scrollTo(0, y0); }; });
    var cg = $("#clrgot", el); if (cg) cg.onclick = function () { got = {}; save("vn_got", got); render(); window.scrollTo(0, y0); };
    var cp = $("#copyl", el); if (cp) cp.onclick = function () { var t = "Veganew shopping list\n\n" + buy.map(function (b) { return "- " + b.n + (b.u === "pinch" ? "" : " " + fmt(b.amt, b.u)); }).join("\n"); try { navigator.clipboard.writeText(t); toast("Copied"); } catch (e) { toast("Could not copy"); } };
    $$("[data-sx]", el).forEach(function (b) { b.onclick = function () { scans = scans.filter(function (c) { return c.id !== b.dataset.sx; }); save("vn_scan", scans); render(); window.scrollTo(0, y0); }; });
    $$("[data-s]", el).forEach(function (b) { b.onchange = function () { suppOn[b.dataset.s] = b.checked; save("vn_supp", suppOn); }; });
    var mk = $("#mkoil", el); if (mk) mk.onclick = function () { makeOilSheet("garlic", 150); };
    var od = $("#odrop", el); if (od) od.onclick = function () { oil = null; save("vn_oil", oil); render(); };
    var om = $("#omade2", el); if (om) om.onclick = function () { oil = { type: oilPlan.type, ml: oilPlan.ml, made: ymd(todayD()) }; oilPlan = null; save("vn_oil", oil); save("vn_oilplan", oilPlan); render(); toast("Great. Clock started"); };
    var oc = $("#ocan", el); if (oc) oc.onclick = function () { oilPlan = null; save("vn_oilplan", oilPlan); render(); };
    $$("[data-ou]", el).forEach(function (b) { b.onclick = function () { portionStage(byId[b.dataset.ou], null); }; });
    bindDrag(el, days);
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
    sheet("<h2 style='margin-top:6px'>" + esc(r.name) + "</h2><div class='card' style='display:block'><div style='display:flex;align-items:center;justify-content:space-between'><b>Servings to cook</b><div class='stepper'><button id='pd' aria-label='Fewer'>−</button><span>" + p + "</span><button id='pu' aria-label='More'>+</button></div></div><div style='display:flex;align-items:center;justify-content:space-between;margin-top:10px'><span class='sub'>I eat per day</span><div class='stepper'><button id='qd' aria-label='Fewer'>−</button><span>" + planPP + "</span><button id='qu' aria-label='More'>+</button></div></div></div>"
      + "<div class='card' style='display:block'><b>That covers " + n + (n === 1 ? " day" : " days") + "</b><div class='daykey' style='margin-top:8px'>" + dd.map(function (i) { return dot(i, true); }).join("") + "</div>" + (st + n > 7 ? "<div class='sub'>Runs into next week.</div>" : "") + "</div>"
      + "<b style='display:block;margin:12px 0 6px'>Starting</b><div class='chips' style='flex-wrap:wrap'>" + DOW.map(function (w, i) { return "<button class='chip" + (i === st ? " on" : "") + "' data-st='" + i + "'>" + w + "</button>"; }).join("") + "</div>"
      + "<button class='btn' id='padd' style='width:100%;margin-top:16px'>Add to plan</button><div style='height:30px'></div>", function (s) {
      function re(a, b2) { closeSheet(); portionStage(r, startIdx, a, b2); }
      $("#pd", s).onclick = function () { re(Math.max(1, p - 1), st); }; $("#pu", s).onclick = function () { re(Math.min(28, p + 1), st); };
      $("#qd", s).onclick = function () { planPP = Math.max(1, planPP - 1); save("vn_pp", planPP); re(p, st); }; $("#qu", s).onclick = function () { planPP = Math.min(8, planPP + 1); save("vn_pp", planPP); re(p, st); };
      $$("[data-st]", s).forEach(function (b) { b.onclick = function () { re(p, +b.dataset.st); }; });
      $("#padd", s).onclick = function () { planAdd(days[st], r.id, p); prep = prep.filter(function (x) { return x.id !== r.id; }); save("vn_prep", prep); closeSheet(); render(); toast("Planned"); };
    });
  }

  show("pantry");
})();
