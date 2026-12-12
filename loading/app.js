/* BlackOut RP — écran de chargement (sv_loadingurl)
   Écrit en JavaScript « ancien » (ES5) : fonctionne dans le navigateur intégré de Garry's Mod (CEF/Chromium),
   et se dégrade proprement si une API manque (canvas, audio, localStorage, backdrop-filter...).

   Garry's Mod appelle ces fonctions globales :
     GameDetails(servername, serverurl, mapname, maxplayers, steamid, gamemode, volume, language)
     SetFilesTotal(total)      SetFilesNeeded(needed)
     DownloadingFile(fileName) SetStatusChanged(status)
*/
(function () {
  "use strict";
  var CFG = window.BO_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var now = function () { return (window.performance && performance.now) ? performance.now() : +new Date(); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  function text(el, s) { if (el) { if ("textContent" in el) el.textContent = s; else el.innerText = s; } }
  function addClass(el, c) { if (el && (" " + el.className + " ").indexOf(" " + c + " ") < 0) el.className = (el.className + " " + c).replace(/^\s+/, ""); }
  function removeClass(el, c) { if (el) el.className = (" " + el.className + " ").replace(" " + c + " ", " ").replace(/^\s+|\s+$/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ----------------------------------------------------------- échelle */
  function rescale() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1080;
    var k = Math.min(w / 1920, h / 1080);
    document.documentElement.style.fontSize = clamp(16 * k, 9, 26) + "px";
    if (w / h < 1.6 || w < 1500) addClass(document.body, "compact"); else removeClass(document.body, "compact");
    sizeRain();
  }

  /* ------------------------------------------------------- diaporama */
  var slides = [], slideIdx = -1;
  function nextSlide() {
    if (!slides.length) return;
    var prev = slides[slideIdx];
    slideIdx = (slideIdx + 1) % slides.length;
    var s = slides[slideIdx];
    s.className = "slide";
    void s.offsetWidth;                       // relance l'animation Ken Burns
    s.className = "slide on kb" + (slideIdx % 3);
    if (prev && prev !== s) setTimeout(function () { removeClass(prev, "on"); }, 60);
  }
  function startSlides() {
    var all = $("bg").getElementsByTagName("div");
    for (var i = 0; i < all.length; i++) slides.push(all[i]);
    // ordre aléatoire à chaque connexion, en gardant la première image (la plus parlante)
    for (var j = slides.length - 1; j > 1; j--) { var r = 1 + Math.floor(Math.random() * j); var t = slides[j]; slides[j] = slides[r]; slides[r] = t; }
    nextSlide();
    setInterval(nextSlide, (CFG.slideSeconds || 8) * 1000);
  }

  /* -------------------------------------------------- pluie (canvas) */
  var rain = $("rain"), ctx = null, drops = [], embers = [], rw = 0, rh = 0;
  try { ctx = rain.getContext && rain.getContext("2d"); } catch (e) { ctx = null; }
  function sizeRain() {
    if (!ctx) return;
    rw = rain.width = Math.floor((window.innerWidth || 1920) / 1.5);   // demi-résolution : plus léger, et la pluie est floue de toute façon
    rh = rain.height = Math.floor((window.innerHeight || 1080) / 1.5);
    drops = [];
    var n = Math.floor(rw * rh / 4200);
    for (var i = 0; i < n; i++) drops.push(newDrop(true));
    embers = [];
    for (var k = 0; k < 18; k++) embers.push(newEmber(true));
  }
  function newDrop(any) {
    var z = Math.random();
    return { x: Math.random() * rw * 1.2 - rw * 0.1, y: any ? Math.random() * rh : -20, l: 8 + z * 16, v: 9 + z * 12, a: 0.05 + z * 0.16 };
  }
  function newEmber(any) {
    return { x: Math.random() * rw, y: any ? Math.random() * rh : rh + 10, r: 0.6 + Math.random() * 1.8, v: 0.15 + Math.random() * 0.45, p: Math.random() * 6.28 };
  }
  var lastRain = 0;
  function drawRain(t) {
    if (!ctx) return;
    if (t - lastRain < 30) return;            // ~33 images/s suffisent
    lastRain = t;
    ctx.clearRect(0, 0, rw, rh);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(200,210,230,1)";
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      ctx.globalAlpha = d.a;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.22, d.y + d.l); ctx.stroke();
      d.y += d.v; d.x -= d.v * 0.22;
      if (d.y > rh + 20) drops[i] = newDrop(false);
    }
    for (var k = 0; k < embers.length; k++) {
      var e = embers[k];
      e.y -= e.v; e.p += 0.02; e.x += Math.sin(e.p) * 0.3;
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(e.p * 1.7);
      ctx.fillStyle = "#ff173d";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.283); ctx.fill();
      if (e.y < -10) embers[k] = newEmber(false);
    }
    ctx.globalAlpha = 1;
  }

  /* ----------------------------------------------------- accroche */
  function startTagline() {
    var el = $("tagline"); if (!el) return;
    var s = el.getAttribute("data-text") || "";
    el.innerHTML = "";
    var spans = [];
    for (var i = 0; i < s.length; i++) {
      var sp = document.createElement("span"); sp.className = "ch"; text(sp, s.charAt(i)); el.appendChild(sp); spans.push(sp);
    }
    var cur = document.createElement("span"); cur.className = "cursor"; el.appendChild(cur);
    var i2 = 0;
    setTimeout(function step() {
      if (i2 < spans.length) { addClass(spans[i2++], "on"); setTimeout(step, i2 < 2 ? 260 : 70); }
    }, 1400);
  }

  /* -------------------------------------------------------- astuces */
  var tips = CFG.tips || [], tipIdx = -1, tipStart = 0;
  function showTip(first) {
    if (!tips.length) return;
    tipIdx = (tipIdx + 1) % tips.length;
    var t = tips[tipIdx], cat = $("tip-cat"), tx = $("tip-text");
    var apply = function () {
      text(cat, t[0]); tx.innerHTML = t[1];
      text($("tip-count"), pad(tipIdx + 1) + " / " + pad(tips.length));
      removeClass(cat, "out"); removeClass(tx, "out");
      tipStart = now();
    };
    if (first) { apply(); return; }
    addClass(cat, "out"); addClass(tx, "out");
    setTimeout(apply, 600);
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function startTips() {
    tipIdx = Math.floor(Math.random() * tips.length) - 1;
    showTip(true);
    setInterval(function () { showTip(false); }, (CFG.tipSeconds || 9) * 1000);
  }

  /* ------------------------------------------------------- musique */
  var audio = $("bgm"), musicBtn = $("music"), muted = false, gameVol = null, fadeT0 = 0, started = false;
  try { muted = window.localStorage && localStorage.getItem("bo_loading_muted") === "1"; } catch (e) { muted = false; }
  function targetVolume() {
    var v = (gameVol === null || isNaN(gameVol)) ? (CFG.defaultVolume || 0.3) : gameVol * (CFG.musicGain || 0.5);
    return clamp(v, 0, 1);
  }
  function refreshMusicBtn() {
    if (!musicBtn) return;
    if (muted) addClass(musicBtn, "off"); else removeClass(musicBtn, "off");
    text($("music-state"), muted ? "OFF" : "ON");
  }
  function startMusic() {
    if (!audio || !audio.play) { if (musicBtn) musicBtn.style.display = "none"; return; }
    started = true;
    audio.volume = 0;
    fadeT0 = now();
    if (muted) return;
    try {
      var p = audio.play();
      if (p && p["catch"]) p["catch"](function () {
        // lecture automatique refusée : on attend un clic n'importe où
        text($("music-label"), "CLIQUER POUR LE SON");
        var once = function () { document.removeEventListener("mousedown", once, false); text($("music-label"), "MUSIQUE"); fadeT0 = now(); try { audio.play(); } catch (e) {} };
        document.addEventListener("mousedown", once, false);
      });
    } catch (e) {}
  }
  function tickMusic(t) {
    if (!started || !audio) return;
    var target = muted ? 0 : targetVolume();
    var k = clamp((t - fadeT0) / 1000 / (CFG.musicFadeIn || 4), 0, 1);
    var want = target * k * k;                       // fondu doux
    var cur = audio.volume;
    var v = muted ? Math.max(0, cur - 0.04) : (Math.abs(want - cur) < 0.02 ? want : cur + (want - cur) * 0.15);
    try { audio.volume = clamp(v, 0, 1); } catch (e) {}
    if (muted && audio.volume === 0 && !audio.paused) audio.pause();
  }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem("bo_loading_muted", muted ? "1" : "0"); } catch (e) {}
    if (!muted && audio) { fadeT0 = now() - 1500; try { audio.play(); } catch (e) {} }
    refreshMusicBtn();
  }
  if (musicBtn) musicBtn.onclick = toggleMute;
  document.onkeydown = function (e) { e = e || window.event; if ((e.keyCode || e.which) === 77) toggleMute(); };   // touche M

  /* ------------------------------------------------- progression */
  // Étapes et leur part de la barre (en %)
  var STEPS = [
    { label: "Récupération des infos du serveur", from: 0, to: 8 },
    { label: "Montage des addons Workshop", from: 8, to: 30 },
    { label: "Téléchargement des fichiers", from: 30, to: 62 },
    { label: "Envoi des fichiers Lua", from: 62, to: 84 },
    { label: "Chargement de la carte", from: 84, to: 99 }
  ];
  var S = { step: 0, sub: 0, subKnown: false, total: 0, needed: 0, shown: 0, ready: false, lastEvent: now(), file: "" };

  // Messages connus de Garry's Mod -> [étape, texte en français]
  var STATUS = [
    [/retrieving server info|requesting server info|server info/i, 0, "Récupération des infos du serveur…"],
    [/sending client info/i, 0, "Envoi de tes infos au serveur…"],
    [/client info sent/i, 0, "Infos envoyées au serveur"],
    [/workshop complete/i, 1, "Addons Workshop prêts"],
    [/mounting|workshop|addon/i, 1, "Montage des addons Workshop…"],
    [/downloading lua|receiving lua|sending lua|lua files|clientside lua|client lua/i, 3, "Réception des fichiers Lua…"],
    [/received all lua/i, 3, "Tous les fichiers Lua sont reçus"],
    [/download|retrieving|fastdl|t[ée]l[ée]charg/i, 2, "Téléchargement des fichiers…"],
    [/parsing game info|game info/i, 3, "Lecture des infos de jeu…"],
    [/starting lua/i, 3, "Démarrage des scripts…"],
    [/lua started/i, 4, "Scripts lancés"],
    [/loading map|map/i, 4, "Chargement de la carte…"],
    [/precach/i, 4, "Préchargement des modèles et des sons…"],
    [/loading resources|resource/i, 4, "Chargement des ressources…"],
    [/creating|spawning|initiali[sz]/i, 4, "Préparation du monde…"],
    [/sending|connect/i, 0, "Connexion au serveur…"],
    [/chargement/i, 4, null]
  ];

  function setStep(i) {
    i = clamp(i, 0, STEPS.length - 1);
    if (i <= S.step && S.lastStepSet) return;   // l'étape ne recule jamais
    if (i !== S.step) { S.sub = 0; S.subKnown = false; }
    S.step = i; S.lastStepSet = true;
    var lbl = $("step-label");
    addClass(lbl, "out");
    setTimeout(function () { text(lbl, STEPS[S.step].label); removeClass(lbl, "out"); }, 300);
    text($("step-num"), "ÉTAPE " + (S.step + 1) + " / " + STEPS.length);
    var lis = $("steps").getElementsByTagName("li");
    for (var k = 0; k < lis.length; k++) lis[k].className = k < S.step ? "done" : (k === S.step ? "active" : "");
  }
  function setDetail(label, value) {
    $("detail").innerHTML = (label ? "<span class='lbl'>" + esc(label) + "</span>" : "") + esc(value || "");
  }
  function refreshFiles() {
    var el = $("files");
    if (S.total > 0) {
      var done = clamp(S.total - S.needed, 0, S.total);
      el.innerHTML = "<b>" + done + "</b> / " + S.total + " FICHIERS" + (S.needed > 0 ? " · " + S.needed + " RESTANTS" : "");
    } else el.innerHTML = "";
  }
  function cleanFile(f) {
    f = String(f || "").replace(/\\/g, "/").replace(/^\s+|\s+$/g, "");
    return f.length > 90 ? "…" + f.slice(-88) : f;
  }

  /* --- rappels appelés par Garry's Mod --- */
  window.GameDetails = function (servername, serverurl, mapname, maxplayers, steamid, gamemode, volume, language) {
    S.lastEvent = now();
    if (servername) { text($("srv-name"), servername); }
    if (mapname) {
      var pretty = (CFG.maps && CFG.maps[mapname]) || mapname;
      $("srv-map").innerHTML = esc(pretty) + (pretty !== mapname ? "<small>" + esc(mapname) + "</small>" : "");
      text($("kicker-map"), String(mapname).toUpperCase());
    }
    if (maxplayers) $("srv-max").innerHTML = "<span class='hl'>" + esc(maxplayers) + "</span> places";
    if (gamemode) text($("srv-mode"), /darkrp/i.test(gamemode) ? "DarkRP" : gamemode);
    if (steamid) showPlayer(String(steamid));
    var v = parseFloat(volume);
    if (!isNaN(v)) gameVol = clamp(v, 0, 1);
    setDetail("", "Infos du serveur reçues");
    if (!S.lastStepSet) setStep(0);
  };
  window.SetFilesTotal = function (total) {
    S.lastEvent = now();
    S.total = Math.max(0, parseInt(total, 10) || 0);
    if (S.needed === 0 || S.needed > S.total) S.needed = S.total;
    refreshFiles();
  };
  window.SetFilesNeeded = function (needed) {
    S.lastEvent = now();
    S.needed = Math.max(0, parseInt(needed, 10) || 0);
    if (S.total < S.needed) S.total = S.needed;
    if (S.step === 2 && S.total > 0) { S.sub = clamp((S.total - S.needed) / S.total, 0, 1); S.subKnown = true; }
    refreshFiles();
  };
  window.DownloadingFile = function (fileName) {
    S.lastEvent = now();
    if (S.step < 2) setStep(2);
    S.file = cleanFile(fileName);
    setDetail("↓", S.file);
    if (S.total > 0) { S.sub = clamp((S.total - S.needed) / S.total, 0, 1); S.subKnown = true; }
  };
  window.SetStatusChanged = function (status) {
    S.lastEvent = now();
    status = String(status || "");
    var fr = null, st = -1;
    for (var i = 0; i < STATUS.length; i++) {
      if (STATUS[i][0].test(status)) { st = STATUS[i][1]; fr = STATUS[i][2]; break; }
    }
    if (st >= 0) setStep(st);
    // « Workshop : 3/12 » ou « 12 of 40 » : vraie progression dans l'étape
    var m = status.match(/(\d+)\s*(?:\/|of|sur)\s*(\d+)/i);
    if (m && +m[2] > 0) { S.sub = clamp(+m[1] / +m[2], 0, 1); S.subKnown = true; }
    var quoted = status.match(/['"]([^'"]+\.[a-z0-9]{2,4})['"]/i);   // Downloading 'materials/x.vtf'
    if (quoted) setDetail("↓", cleanFile(quoted[1]));
    else setDetail("", fr || status);
  };

  function finish() {
    S.ready = true;
    addClass(document.body, "ready");
    text($("step-num"), "PRÊT");
    text($("step-label"), "Entrée en ville");
    var lis = $("steps").getElementsByTagName("li");
    for (var k = 0; k < lis.length; k++) lis[k].className = "done";
    setDetail("", "Bienvenue à BlackOut. La ville t'attend.");
  }
  window.BO_Finish = finish;   // utilisé par la démo (Garry's Mod ferme simplement la page quand on apparaît)

  /* --- SteamID64 -> STEAM_0:X:Y sans perte (les nombres JS n'ont que 53 bits) --- */
  function subtractDec(a, b) {   // a - b, chaînes décimales positives, a >= b
    var res = "", carry = 0, i = a.length - 1, j = b.length - 1;
    for (; i >= 0; i--, j--) {
      var d = (+a.charAt(i)) - carry - (j >= 0 ? +b.charAt(j) : 0);
      carry = d < 0 ? 1 : 0; if (d < 0) d += 10;
      res = d + res;
    }
    return res.replace(/^0+(?=\d)/, "");
  }
  function steam64to32(id) {
    if (!/^7656\d{13}$/.test(id)) return null;
    var acc = subtractDec(id, "76561197960265728");
    var n = parseInt(acc, 10);   // < 2^32 : exact
    return "STEAM_0:" + (n % 2) + ":" + Math.floor(n / 2);
  }
  function showPlayer(id) {
    var sid = steam64to32(id) || id;
    $("srv-me").innerHTML = "<span class='hl'>" + esc(sid) + "</span>";
    if (CFG.nameApi && window.XMLHttpRequest) {
      try {
        var x = new XMLHttpRequest();
        x.open("GET", CFG.nameApi + encodeURIComponent(id), true);
        x.timeout = 4000;
        x.onload = function () { try { var j = JSON.parse(x.responseText); if (j && j.name) $("srv-me").innerHTML = esc(j.name) + "<small>" + esc(sid) + "</small>"; } catch (e) {} };
        x.send();
      } catch (e) {}
    }
  }

  /* --- boucle d'animation : la barre avance toujours en douceur --- */
  function tick() {
    var t = now();
    var st = STEPS[S.step];
    if (!S.subKnown) {
      // pas de chiffres : on avance doucement vers 85 % de l'étape, sans jamais l'atteindre
      S.sub += (0.85 - S.sub) * 0.0025;
    }
    var target = S.ready ? 100 : st.from + (st.to - st.from) * clamp(S.sub, 0, 1);
    if (target > S.shown) S.shown += Math.max((target - S.shown) * (S.ready ? 0.12 : 0.06), S.ready ? 0.4 : 0.01);
    var pct = clamp(S.shown, 0, 100);
    $("fill").style.width = pct + "%";
    $("head").style.left = pct + "%";
    text($("pct"), Math.floor(pct));
    // barre de l'astuce
    var tb = $("tip-bar"); if (tb && tipStart) tb.style.width = clamp((t - tipStart) / ((CFG.tipSeconds || 9) * 1000) * 100, 0, 100) + "%";
    tickMusic(t);
    drawRain(t);
  }
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame;
  function loop() { tick(); if (raf) raf(loop); }

  /* ------------------------------------------------------- démarrage */
  function boot() {
    rescale();
    window.onresize = rescale;
    refreshMusicBtn();
    startSlides();
    startTagline();
    startTips();
    // valeurs passées dans l'adresse (sv_loadingurl "...?steamid=%s&map=%m"), utiles avant GameDetails
    var q = {};
    String(location.search || "").replace(/^\?/, "").replace(/([^=&]+)=([^&]*)/g, function (_, k, v) { q[k] = decodeURIComponent(v.replace(/\+/g, " ")); });
    if (q.map && q.map !== "%m") { $("srv-map").innerHTML = esc((CFG.maps && CFG.maps[q.map]) || q.map); text($("kicker-map"), q.map.toUpperCase()); }
    if (q.steamid && q.steamid !== "%s") showPlayer(q.steamid);
    setStep(0);
    setDetail("", "Connexion au serveur…");
    setTimeout(startMusic, (CFG.musicDelay || 0.6) * 1000);
    if (raf) raf(loop); else setInterval(tick, 33);
    // aperçu dans un navigateur : ?demo=1 simule un chargement complet
    if (q.demo) { var s = document.createElement("script"); s.src = "demo.js"; document.body.appendChild(s); }
  }
  if (document.readyState === "complete" || document.readyState === "interactive") boot();
  else document.addEventListener("DOMContentLoaded", boot, false);
})();
