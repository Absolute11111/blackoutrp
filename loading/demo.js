/* BlackOut RP — simulation d'un chargement Garry's Mod (aperçu : index.html?demo=1).
   Reproduit l'ordre et le format des appels de GMod. N'est jamais chargé en jeu. */
(function () {
  var files = [
    "materials/blackout/hud/badges.png", "materials/blackout/hud/pass_elite.png", "materials/blackout/hud/pass_veteran.png",
    "resource/fonts/blackoutdisplay.ttf", "resource/fonts/blackouttext.ttf", "materials/blackout/jobs/f4_staff.png",
    "materials/blackout/atm/screen.png", "materials/blackout/staff/back_fondateur.png", "sound/atc_bank/beep.wav",
    "models/lockpeek/screwdriver.mdl", "materials/models/lockpeek/screwdriver.vtf", "materials/casual/handcuffs/handcuffs_base.vtf"
  ];
  var speed = (window.BO_DEMO_SPEED || 1), q = [], t = 0;
  function at(dt, fn) { t += dt; q.push([t, fn]); }
  at(300, function () { GameDetails("[FR/QC] Blackout RP - DarkRP [OFFICIEL]", "", "rp_glife_sunshine_v1", 64, "76561198000000000", "darkrp", 1, "fr"); });
  at(200, function () { SetStatusChanged("Retrieving server info..."); });
  at(1800, function () { SetStatusChanged("Mounting Addons"); });
  for (var w = 1; w <= 8; w++) (function (w) { at(700, function () { SetStatusChanged("Workshop: Downloading " + w + "/8"); }); })(w);
  at(600, function () { SetStatusChanged("Workshop Complete"); });
  at(500, function () { SetStatusChanged("Sending client info..."); });
  at(600, function () { SetFilesTotal(files.length); SetFilesNeeded(files.length); });
  for (var i = 0; i < files.length; i++) (function (i) {
    at(550, function () { DownloadingFile(files[i]); SetStatusChanged("Downloading '" + files[i] + "'"); });
    at(150, function () { SetFilesNeeded(files.length - i - 1); });
  })(i);
  at(500, function () { SetStatusChanged("Receiving Lua..."); });
  at(3200, function () { SetStatusChanged("Received all Lua files we needed!"); });
  at(400, function () { SetStatusChanged("Loading map..."); });
  at(2200, function () { SetStatusChanged("Precaching"); });
  at(1600, function () { SetStatusChanged("Starting Lua..."); });
  at(1200, function () { SetStatusChanged("Lua Started!"); });
  at(1400, function () { if (window.BO_Finish) BO_Finish(); });
  for (var k = 0; k < q.length; k++) (function (e) { setTimeout(e[1], e[0] / speed); })(q[k]);
})();
