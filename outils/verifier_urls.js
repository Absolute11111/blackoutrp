// Ouvrir https://absolute11111.github.io/blackoutrp/fastdl/ puis coller dans la console (ou javascript_tool).
// Vérifie HTTP 200 + taille exacte de chaque .bz2 (et des copies en minuscules). Un 503 isolé = relancer.
(async () => {
  const BASE = "https://absolute11111.github.io/blackoutrp/fastdl/";
  const idx = await (await fetch(BASE + "fichiers.json", {cache: "no-store"})).json();
  const enc = p => p.split("/").map(encodeURIComponent).join("/");
  const jobs = [];
  for (const e of idx.fichiers) {
    jobs.push([e.chemin + ".bz2", e.taille_bz2]);
    if (e.chemin !== e.chemin.toLowerCase()) jobs.push([e.chemin.toLowerCase() + ".bz2", e.taille_bz2]);
    if (!idx.sans_originaux) jobs.push([e.chemin, e.taille]);
  }
  const bad = []; let ok = 0, i = 0;
  async function w() { while (i < jobs.length) { const [p, s] = jobs[i++];
    try { const r = await fetch(BASE + enc(p), {cache: "no-store"}); const n = (await r.arrayBuffer()).byteLength;
      if (r.status === 200 && n === s) ok++; else bad.push(`${r.status} ${n}/${s} ${p}`); } catch (x) { bad.push("ERR " + p); } } }
  await Promise.all(Array.from({length: 12}, w));
  return JSON.stringify({total: jobs.length, ok, erreurs: bad.length, exemples: bad.slice(0, 20)});
})();
