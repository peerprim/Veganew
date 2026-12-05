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
  var cooked = load("vn_cooked", {});      // recipeId -> times
  var skillCount = load("vn_skills", {});  // skillId -> times
  var us = load("vn_us", false);           // false = metric
  var theme = load("vn_theme", "light");
  function applyTheme() { document.body.setAttribute("data-theme", theme); var m = document.querySelector("meta[name=theme-color]"); if (m) m.content = theme === "dark" ? "#0E1712" : "#F6F0E4"; }
  applyTheme();
  var savePantry = function () { save("vn_pantry", Array.from(pantry)); };

  // ---------- helpers ----------
  var byId = {}; RECIPES.forEach(function (r) { byId[r.id] = r; });
  var catOf = {}; Object.keys(CATS).forEach(function (c) { CATS[c].forEach(function (n) { catOf[n] = c; }); });
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1600); }

  // ---------- amounts: scaling, rounding, units ----------
  var FR = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };
  function frac(v) {
    var q = Math.round(v * 4) / 4, w = Math.floor(q), f = q - w;
    if (q === 0) return "0";
    return (w ? w : "") + (FR[f] || "") || "0";
  }
  function niceNum(v, step) { return Math.round(v / step) * step; }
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
  function trim(n) { return String(Math.round(n * 100) / 100); }
  function scaled(r, servings) { return r.ing.map(function (i) { return [i[0], i[1] * servings / r.base, i[2]]; }); }

  // ---------- pantry logic ----------
  function subOnHand(name) {
    var s = SUBS[name] || [];
    for (var k = 0; k < s.length; k++) if (pantry.has(s[k].name)) return s[k];
    return null;
  }
  function status(r) {
    var res = r.ing.map(function (i) {
      if (pantry.has(i[0])) return { n: i[0], s: "have" };
      var sw = subOnHand(i[0]);
      if (sw) return { n: i[0], s: "swap", sw: sw };
      return { n: i[0], s: "miss" };
    });
    var miss = res.filter(function (x) { return x.s === "miss"; });
    return { items: res, miss: miss, swaps: res.filter(function (x) { return x.s === "swap"; }), ready: miss.length === 0 };
  }
  function goesWith(name) {
    var c = {};
    RECIPES.forEach(function (r) {
      if (r.ing.some(function (i) { return i[0] === name; })) r.ing.forEach(function (i) { if (i[0] !== name && i[0] !== "Salt" && i[0] !== "Olive oil") c[i[0]] = (c[i[0]] || 0) + 1; });
    });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 8);
  }

  // ---------- nav ----------
  var tab = "pantry";
  function show(t) {
    tab = t;
    $$("#nav button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); });
    ["pantry", "explore", "create", "prep"].forEach(function (s) { $("#" + s).classList.toggle("hide", s !== t); });
    render(); window.scrollTo(0, 0);
  }
  $$("#nav button").forEach(function (b) { b.onclick = function () { show(b.dataset.t); }; });
  function render() {
    if (tab === "pantry") renderPantry();
    if (tab === "explore") renderExplore();
    if (tab === "create") renderCreate();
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
  function renderPantry() {
    var el = $("#pantry"), canMake = RECIPES.filter(function (r) { return status(r).ready; }).length;
    var h = "<div class='top'><div><h1>What's in<br>your pantry?</h1><p class='sub'>Tap what you have. It remembers.</p></div><button class='iconbtn' id='theme' aria-label='Light or dark'>" + (theme === "dark" ? "☀" : "☾") + "</button></div>";
    h += "<div class='stats'><div class='stat'><b>" + pantry.size + "</b><span>in your pantry</span></div><div class='stat g'><b>" + canMake + "</b><span>you can cook now</span></div></div>";
    h += "<button class='btn' id='seewhat' style='margin-bottom:14px'>See what I can make</button>";
    h += "<input type='search' id='pq' placeholder='Find an ingredient' value='" + esc(pq) + "'>";
    Object.keys(CATS).forEach(function (c) {
      var items = CATS[c].filter(function (n) { return n.toLowerCase().indexOf(pq.toLowerCase()) > -1; });
      if (!items.length) return;
      h += "<h2>" + c + "</h2><div class='chips'>";
      items.forEach(function (n) {
        h += "<span class='chip" + (pantry.has(n) ? " on" : "") + "' data-n='" + esc(n) + "'><span class='t'>" + esc(n) + "</span><span class='i' data-i='" + esc(n) + "'>i</span></span>";
      });
      h += "</div>";
    });
    h += "<div style='margin-top:20px'><button class='btn ghost' id='clr'>Clear everything</button></div>";
    el.innerHTML = h;
    $("#theme").onclick = function () { theme = theme === "dark" ? "light" : "dark"; save("vn_theme", theme); applyTheme(); renderPantry(); };
    var q = $("#pq", el);
    q.oninput = function () { pq = q.value; var pos = q.selectionStart; renderPantry(); var n = $("#pq"); n.focus(); n.setSelectionRange(pos, pos); };
    $$(".chip", el).forEach(function (c) {
      c.onclick = function (e) {
        var n = c.dataset.n;
        if (e.target.dataset.i) { ingredientSheet(e.target.dataset.i); return; }
        pantry.has(n) ? pantry.delete(n) : pantry.add(n); savePantry(); renderPantry(); refreshBadge();
      };
    });
    $("#clr").onclick = function () { if (pantry.size && confirm("Remove everything from your pantry?")) { pantry.clear(); savePantry(); renderPantry(); } };
    $("#seewhat").onclick = function () { exploreFilter = "Can make"; exploreSub = "Recipes"; show("explore"); };
  }
  function refreshBadge() { var n = prep.length, bd = $("#prepbadge"); bd.textContent = n; bd.classList.toggle("hide", !n); }

  // ---------- INGREDIENT SHEET ----------
  function ingredientSheet(name) {
    var info = INFO[name] || {}, cat = catOf[name] || "";
    var subs = SUBS[name] || [], gw = goesWith(name);
    var uses = RECIPES.filter(function (r) { return r.ing.some(function (i) { return i[0] === name; }); });
    var h = "<h3>" + esc(name) + "</h3><p class='sub'>" + esc(cat) + "</p>";
    h += "<p>" + esc(info.what || CAT_BLURB[cat] || "") + "</p>";
    h += "<button class='btn" + (pantry.has(name) ? " ghost" : "") + " sm' id='tg'>" + (pantry.has(name) ? "Remove from pantry" : "I have this") + "</button>";
    h += "<h2>If you don't have it</h2>";
    if (subs.length) subs.forEach(function (s) { h += "<div class='ingrow'><span><b>" + esc(s.name) + "</b>" + (s.note ? "<br><span class='sub'>" + esc(s.note) + "</span>" : "") + "</span><span class='" + (pantry.has(s.name) ? "ok" : "sub") + "'>" + (pantry.has(s.name) ? "you have it" : "") + "</span></div>"; });
    else h += "<p class='sub'>No good swap. Best to pick it up.</p>";
    if (gw.length) { h += "<h2>Goes well with</h2><div class='chips'>" + gw.map(function (g) { return "<span class='chip" + (pantry.has(g) ? " on" : "") + "'>" + esc(g) + "</span>"; }).join("") + "</div>"; }
    if (uses.length) { h += "<h2>Recipes</h2>"; uses.forEach(function (r) { h += "<div class='card' data-r='" + r.id + "'><div class='pic " + r.track + "'>" + r.emoji + "</div><div class='meta'><b>" + esc(r.name) + "</b><br><span class='sub'>" + r.track + " · " + r.time + " min</span></div></div>"; }); }
    sheet(h, function (s) {
      $("#tg", s).onclick = function () { pantry.has(name) ? pantry.delete(name) : pantry.add(name); savePantry(); closeSheet(); render(); };
      $$(".card", s).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r); }; });
    });
  }

  // ---------- EXPLORE ----------
  var exploreSub = "Recipes", exploreFilter = "All", exploreQ = "", pairSel = "Chickpeas";
  var TRACKS = ["All", "Can make", "Base", "Sauces", "Mains", "Protein", "Snacks", "Dessert", "Smoothies"];
  function card(r) {
    var st = status(r), h = "<div class='card' data-r='" + r.id + "'><div class='pic " + r.track + "'>" + r.emoji + "</div><div class='meta'><span class='tag'>" + r.track + "</span><span class='sub'>" + r.time + " min</span><br><b>" + esc(r.name) + "</b>";
    if (st.ready) h += "<div class='ok'>" + (st.swaps.length ? "Ready with a swap" : "You have everything") + "</div>";
    else h += "<div class='miss'>Missing " + st.miss.length + ": " + st.miss.slice(0, 3).map(function (m) { return esc(m.n); }).join(", ") + (st.miss.length > 3 ? "…" : "") + "</div>";
    st.swaps.slice(0, 1).forEach(function (s) { h += "<div class='swapnote'>Swap " + esc(s.n) + " → " + esc(s.sw.name) + "</div>"; });
    return h + "</div></div>";
  }
  function bindCards(el) { $$("[data-r]", el).forEach(function (c) { c.onclick = function () { recipeSheet(c.dataset.r); }; }); }
  function renderExplore() {
    var el = $("#explore");
    var h = "<h1>What shall<br>we cook?</h1><p class='sub'>Ideas from your shelf, pairings and skills.</p><div class='seg'>";
    ["Recipes", "Pairs", "Skills"].forEach(function (t) { h += "<button data-s='" + t + "' class='" + (exploreSub === t ? "on" : "") + "'>" + t + "</button>"; });
    h += "</div>";
    if (exploreSub === "Recipes") {
      if (exploreFilter === "All" && !exploreQ) {
        var best = RECIPES.slice().filter(function (r) { return r.track === "Mains" || r.track === "Protein" || r.track === "Snacks"; }).sort(function (a, b) { return status(a).miss.length - status(b).miss.length; })[0];
        if (best) { var bs = status(best); h += "<div class='hero' data-r='" + best.id + "'><div><div class='k'>" + (bs.ready ? "Cook this now" : "Closest match") + "</div><div class='n'>" + esc(best.name) + "</div><div class='m'>" + best.time + " min · " + (bs.ready ? "you have everything" : "missing " + bs.miss.length) + "</div></div><div class='bub'>" + best.emoji + "</div></div>"; }
      }
      h += "<input type='search' id='eq' placeholder='Chickpeas, sauce, roast…' value='" + esc(exploreQ) + "'><div class='scroll'>";
      TRACKS.forEach(function (t) { h += "<span class='chip" + (exploreFilter === t ? " on" : "") + "' data-f='" + t + "'>" + t + "</span>"; });
      h += "</div><div style='height:12px'></div>";
      var list = RECIPES.filter(function (r) {
        if (exploreFilter === "Can make" && !status(r).ready) return false;
        if (exploreFilter !== "All" && exploreFilter !== "Can make" && r.track !== exploreFilter) return false;
        var q = exploreQ.toLowerCase();
        if (q && (r.name + " " + r.track + " " + r.ing.map(function (i) { return i[0]; }).join(" ")).toLowerCase().indexOf(q) < 0) return false;
        return true;
      }).sort(function (a, b) { return status(a).miss.length - status(b).miss.length; });
      h += list.length ? list.map(card).join("") : "<div class='soon'>Nothing here yet. Add more to your pantry or try another filter.</div>";
    } else if (exploreSub === "Pairs") {
      var all = []; Object.keys(CATS).forEach(function (c) { all = all.concat(CATS[c]); });
      all.sort(function (a, b) { return (pantry.has(b) ? 1 : 0) - (pantry.has(a) ? 1 : 0); });
      h += "<h2>Pick an ingredient</h2><div class='scroll'>" + all.map(function (n) { return "<span class='chip" + (pairSel === n ? " on" : "") + "' data-p='" + esc(n) + "'>" + esc(n) + "</span>"; }).join("") + "</div>";
      var gw = goesWith(pairSel), uses = RECIPES.filter(function (r) { return r.ing.some(function (i) { return i[0] === pairSel; }); });
      h += "<h2>Goes well with " + esc(pairSel) + "</h2><div class='chips'>" + (gw.length ? gw.map(function (g) { return "<span class='chip" + (pantry.has(g) ? " on" : "") + "'>" + esc(g) + "</span>"; }).join("") : "<span class='sub'>No pairings yet.</span>") + "</div>";
      h += "<h2>Recipes with " + esc(pairSel) + "</h2>" + (uses.length ? uses.map(card).join("") : "<span class='sub'>None yet.</span>");
      h += "<div style='margin-top:10px'><button class='btn ghost sm' id='pinfo'>About " + esc(pairSel) + " and swaps</button></div>";
    } else {
      h += "<p class='sub'>Skills you pick up as you cook. Cook a recipe and the skills in it level up.</p>";
      Object.keys(SKILLS).forEach(function (k) {
        var n = skillCount[k] || 0, lvl = Math.min(5, n);
        h += "<div class='skillrow'><b>" + esc(SKILLS[k].name) + "</b> <span class='dots'>" + "●".repeat(lvl) + "○".repeat(5 - lvl) + "</span><br><span class='sub'>" + esc(SKILLS[k].what) + "</span></div>";
      });
    }
    el.innerHTML = h;
    $$(".seg button", el).forEach(function (b) { b.onclick = function () { exploreSub = b.dataset.s; renderExplore(); }; });
    var eq = $("#eq", el); if (eq) eq.oninput = function () { exploreQ = eq.value; var p = eq.selectionStart; renderExplore(); var n = $("#eq"); n.focus(); n.setSelectionRange(p, p); };
    $$("[data-f]", el).forEach(function (c) { c.onclick = function () { exploreFilter = c.dataset.f; renderExplore(); }; });
    $$("[data-p]", el).forEach(function (c) { c.onclick = function () { pairSel = c.dataset.p; renderExplore(); }; });
    var pi = $("#pinfo", el); if (pi) pi.onclick = function () { ingredientSheet(pairSel); };
    bindCards(el);
  }

  // ---------- RECIPE SHEET ----------
  function recipeSheet(id, servings) {
    var r = byId[id]; if (!r) return;
    var sv = servings || r.base, st = status(r), sc = scaled(r, sv);
    var h = "<div class='herotile pic " + r.track + "'>" + r.emoji + "</div><h3>" + esc(r.name) + "</h3><p class='sub'>" + r.track + " · " + r.time + " min</p>";
    h += "<div class='stepper'><button id='dn'>−</button><span><b>" + sv + "</b> " + (sv === 1 ? "serving" : "servings") + "</span><button id='up'>+</button></div>";
    h += "<div class='seg' style='margin-bottom:6px'><button data-u='m' class='" + (us ? "" : "on") + "'>Metric</button><button data-u='us' class='" + (us ? "on" : "") + "'>US</button></div>";
    h += "<h2>Ingredients</h2><div class='ingbox'>";
    sc.forEach(function (i, k) {
      var s = st.items[k];
      var right = s.s === "have" ? "<span class='ok'>✓ have</span>" : s.s === "swap" ? "<span class='swapnote'>swap: " + esc(s.sw.name) + "</span>" : "<span class='miss'>need</span>";
      h += "<div class='ingrow'><span>" + (i[2] === "pinch" ? "" : "<b>" + fmt(i[1], i[2]) + "</b> ") + esc(i[0]) + "</span>" + right + "</div>";
    });
    if (r.water) h += "<div class='ingrow'><span class='sub'>Plus " + esc(scaleWater(r.water, sv / r.base)) + "</span><span></span></div>";
    h += "</div>";
    h += "<h2>Steps</h2>";
    r.steps.forEach(function (s, k) {
      h += "<div class='step'><div class='n'>" + (k + 1) + "</div><div>" + esc(s[0]) + (s[1] ? "<br>" + s[1].map(function (x) { return "<span class='pill'>" + esc(SKILLS[x].name) + (skillCount[x] ? "" : " · new") + "</span>"; }).join("") : "") + "</div></div>";
    });
    h += "<div class='row2'><button class='btn ghost' id='addp'>Add to prep</button><button class='btn' id='did'>I cooked this</button></div>";
    sheet(h, function (s) {
      $("#dn", s).onclick = function () { recipeSheet(id, Math.max(1, sv - 1)); };
      $("#up", s).onclick = function () { recipeSheet(id, Math.min(12, sv + 1)); };
      $$("[data-u]", s).forEach(function (b) { b.onclick = function () { us = b.dataset.u === "us"; save("vn_us", us); recipeSheet(id, sv); }; });
      $("#addp", s).onclick = function () { addPrep(id, sv); closeSheet(); toast("Added to prep"); render(); };
      $("#did", s).onclick = function () {
        cooked[id] = (cooked[id] || 0) + 1; save("vn_cooked", cooked);
        r.steps.forEach(function (st2) { (st2[1] || []).forEach(function (x) { skillCount[x] = (skillCount[x] || 0) + 1; }); });
        save("vn_skills", skillCount); closeSheet(); toast("Nice. Skills levelled up"); render();
      };
    });
  }
  function scaleWater(txt, f) {
    return txt.replace(/(\d+(?:\.\d+)?)\s*(ml|tbsp)/, function (m, n, u) { return fmt(parseFloat(n) * f, u); });
  }
  function addPrep(id, sv) {
    var f = prep.filter(function (p) { return p.id === id; })[0];
    if (f) f.servings = sv; else prep.push({ id: id, servings: sv });
    save("vn_prep", prep);
  }

  // ---------- CREATE ----------
  var pickBase = null, pickMain = null, pickSauce = null;
  var MAINSET = ["Mains", "Protein", "Snacks"];
  function renderCreate() {
    var el = $("#create");
    var bases = RECIPES.filter(function (r) { return r.track === "Base"; });
    var mains = RECIPES.filter(function (r) { return MAINSET.indexOf(r.track) > -1; });
    var sauces = RECIPES.filter(function (r) { return r.track === "Sauces"; });
    var h = "<h1>Build a<br>meal</h1><p class='sub'>Pick a base, a main and a sauce. I order the work.</p><h2>Quick combos</h2><div class='scroll'>";
    COMBOS.forEach(function (c, k) { h += "<span class='chip' data-c='" + k + "'>" + c.map(function (x) { return byId[x].name; }).join(" + ") + "</span>"; });
    h += "</div>";
    function group(title, list, sel, key) {
      var s = "<h2>" + title + "</h2><div>";
      list.forEach(function (r) { s += "<button class='pick" + (sel === r.id ? " on" : "") + "' data-k='" + key + "' data-id='" + r.id + "'>" + r.emoji + " " + esc(r.name) + "</button>"; });
      return s + "</div>";
    }
    h += group("Base", bases, pickBase, "b") + group("Main or topping", mains, pickMain, "m") + group("Sauce", sauces, pickSauce, "s");
    var picks = [pickBase, pickMain, pickSauce].filter(Boolean);
    if (!picks.length) h += "<div class='soon' style='margin-top:16px'>Nothing picked yet. Try a quick combo, or tap a base, a main and a sauce.</div>";
    else {
      h += "<h2>Your plan</h2>";
      picks.forEach(function (id) { var r = byId[id], st = status(r); h += "<div class='card' data-r='" + id + "'><div class='pic " + r.track + "'>" + r.emoji + "</div><div class='meta'><b>" + esc(r.name) + "</b><br><span class='sub'>" + r.time + " min</span>" + (st.ready ? "<div class='ok'>You have it</div>" : "<div class='miss'>Missing " + st.miss.map(function (m) { return esc(m.n); }).join(", ") + "</div>") + "</div></div>"; });
      h += "<button class='btn' id='addall' style='margin-top:6px'>Add all to prep</button>";
    }
    el.innerHTML = h;
    $$("[data-c]", el).forEach(function (c) {
      c.onclick = function () {
        var combo = COMBOS[+c.dataset.c]; pickBase = pickMain = pickSauce = null;
        combo.forEach(function (id) { var t = byId[id].track; if (t === "Base") pickBase = id; else if (t === "Sauces") pickSauce = id; else pickMain = id; });
        renderCreate();
      };
    });
    $$(".pick", el).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.id, k = b.dataset.k;
        if (k === "b") pickBase = pickBase === id ? null : id;
        if (k === "m") pickMain = pickMain === id ? null : id;
        if (k === "s") pickSauce = pickSauce === id ? null : id;
        renderCreate();
      };
    });
    bindCards(el);
    var aa = $("#addall", el); if (aa) aa.onclick = function () { picks.forEach(function (id) { addPrep(id, byId[id].base); }); toast("Added to prep"); show("prep"); };
  }

  // ---------- PREP ----------
  function renderPrep() {
    var el = $("#prep");
    var h = "<h1>Your prep<br>list</h1><p class='sub'>What you plan to cook, and what to pick up.</p>";
    if (!prep.length) { el.innerHTML = h + "<div class='soon'>Nothing in prep. Open a recipe and tap “Add to prep”.</div>"; return; }
    h += "<h2>Cooking</h2>";
    prep.forEach(function (p) { var r = byId[p.id]; h += "<div class='card' data-r='" + r.id + "' data-sv='" + p.servings + "'><div class='pic " + r.track + "'>" + r.emoji + "</div><div class='meta'><b>" + esc(r.name) + "</b><br><span class='sub'>" + p.servings + " servings · " + r.time + " min</span></div><button class='btn ghost sm' data-rm='" + r.id + "'>✕</button></div>"; });
    var need = {};
    prep.forEach(function (p) { scaled(byId[p.id], p.servings).forEach(function (i) { var k = i[0] + "|" + i[2]; need[k] = (need[k] || 0) + i[1]; }); });
    var buy = Object.keys(need).filter(function (k) { var n = k.split("|")[0]; return !pantry.has(n) && !subOnHand(n); });
    h += "<h2>To pick up</h2>";
    if (!buy.length) h += "<p class='ok'>You have everything.</p>";
    else buy.forEach(function (k) { var p = k.split("|"); h += "<div class='ingrow'><span>" + esc(p[0]) + "</span><span class='sub'>" + (p[1] === "pinch" ? "" : fmt(need[k], p[1])) + "</span></div>"; });
    h += "<div style='margin-top:18px'><button class='btn ghost' id='clrp'>Clear prep</button></div>";
    el.innerHTML = h;
    $$(".card", el).forEach(function (c) { c.onclick = function (e) { if (e.target.dataset.rm) return; recipeSheet(c.dataset.r, +c.dataset.sv); }; });
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { prep = prep.filter(function (p) { return p.id !== b.dataset.rm; }); save("vn_prep", prep); render(); }; });
    $("#clrp").onclick = function () { prep = []; save("vn_prep", prep); render(); };
  }

  // ---------- CHEF ----------
  var chat = [];
  var STARTERS = ["What should I buy first to start cooking more?", "What can I swap for tahini?", "Why does my tahini sauce go clumpy?", "Plan dinner and tomorrow's lunch from my pantry"];
  function chefSheet() {
    var h = "<h3>Chef ✦</h3><p class='sub'>Knows your pantry and the classic techniques.</p><div id='msgs'></div>";
    h += "<div class='chips' id='starters' style='margin-top:10px'>" + STARTERS.map(function (s) { return "<span class='chip'>" + esc(s) + "</span>"; }).join("") + "</div>";
    h += "<div class='chatbar'><input type='text' id='ci' placeholder='Ask the chef'><button id='cs'>↑</button></div>";
    sheet(h, function (s) {
      function draw() { $("#msgs", s).innerHTML = chat.map(function (m) { return "<div class='msg " + (m.role === "user" ? "u" : "a") + "'>" + esc(m.content) + "</div>"; }).join(""); $("#starters", s).classList.toggle("hide", chat.length > 0); }
      function send(t) {
        t = (t || "").trim(); if (!t) return;
        chat.push({ role: "user", content: t }); $("#ci", s).value = ""; chat.push({ role: "assistant", content: "…" }); draw();
        fetch("/api/chef", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: chat.slice(0, -1), pantry: Array.from(pantry) }) })
          .then(function (r) { return r.json(); })
          .then(function (d) { chat[chat.length - 1].content = d.error === "no_key" ? "The chef is not switched on yet. The Anthropic API key still needs to be added in Netlify." : (d.reply || "Sorry, I could not answer that. Try again."); draw(); })
          .catch(function () { chat[chat.length - 1].content = "I can't reach the chef right now. Check your connection and try again."; draw(); });
      }
      $("#cs", s).onclick = function () { send($("#ci", s).value); };
      $("#ci", s).onkeydown = function (e) { if (e.key === "Enter") send(e.target.value); };
      $$("#starters .chip", s).forEach(function (c) { c.onclick = function () { send(c.textContent); }; });
      draw();
    });
  }
  $("#chefbtn").onclick = chefSheet;

  show("pantry");
})();
