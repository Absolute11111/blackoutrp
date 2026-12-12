#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BlackOut RP — fabrique le dossier FastDL à partir des addons du serveur.

Utilisation (Python 3.8+, rien à installer) :
    python build_fastdl.py <source> <sortie>

  <source> : le dossier « addons » du serveur téléchargé depuis le panel, OU le dossier garrysmod/ qui le contient,
             OU directement l'archive téléchargée (.zip, .tar.gz, .tgz, .tar).
  <sortie> : le dossier fastdl/ du dépôt GitHub Pages (il est créé ; les anciens fichiers .bz2 sont remplacés).

Ce que fait le script :
  1. trouve les addons qui envoient des fichiers aux joueurs (resource.AddFile / resource.AddSingleFile dans leur Lua) ;
  2. copie le contenu de leurs dossiers materials/ models/ sound/ resource/ particles/ (types autorisés seulement :
     jamais de .lua, .cfg, .txt, .json, .db...) avec les mêmes chemins relatifs ;
  3. compresse chaque fichier en .bz2 à côté de l'original (Garry's Mod essaie d'abord fichier.ext.bz2) ;
  4. ajoute une copie en minuscules pour les chemins qui ont des majuscules (les hébergeurs Linux et GitHub Pages
     font la différence entre « A » et « a ») ;
  5. compare avec liste_fastdl.json (inventaire du serveur du 12/12/2026) et signale les fichiers manquants ou changés ;
  6. écrit fastdl/index.html, fastdl/fichiers.txt et fastdl/fichiers.json, et affiche la taille totale.

Options :
    --liste <fichier.json>   inventaire de référence (par défaut : liste_fastdl.json à côté de ce script)
    --sans-originaux         ne garder que les .bz2 (moitié moins de place ; GMod sait s'en contenter)
    --addons a,b,c           forcer la liste des addons à inclure (sinon : détection automatique)
"""
import argparse, bz2, hashlib, json, os, re, shutil, sys, tarfile, tempfile, zipfile, html, time

CONTENT_DIRS = ("materials", "models", "sound", "resource", "particles")
ALLOWED = re.compile(r"\.(vmt|vtf|png|jpe?g|mdl|vvd|vtx|phy|ani|wav|mp3|ogg|ttf|otf|pcf)$", re.I)
ADDFILE = re.compile(r"resource\.Add(?:Single)?File\s*\(", re.I)
FORBIDDEN = re.compile(r"\.(lua|cfg|txt|json|db|ini|sql|dat|vdf|bat|sh|exe|dll|so)$", re.I)


def say(*a):
    print(*a, flush=True)


def open_source(src):
    """Renvoie (dossier_addons, dossier_temporaire_ou_None)."""
    tmp = None
    if os.path.isfile(src):
        tmp = tempfile.mkdtemp(prefix="bo_fastdl_")
        say("Décompression de l'archive…")
        if zipfile.is_zipfile(src):
            with zipfile.ZipFile(src) as z:
                for m in z.namelist():
                    if ".." in m.replace("\\", "/").split("/"):
                        raise SystemExit("Archive refusée : chemin dangereux " + m)
                z.extractall(tmp)
        else:
            with tarfile.open(src) as t:
                for m in t.getmembers():
                    if m.name.startswith("/") or ".." in m.name.split("/") or m.issym() or m.islnk():
                        raise SystemExit("Archive refusée : chemin dangereux " + m.name)
                t.extractall(tmp)
        src = tmp
    # cherche un dossier « addons »
    cands = []
    for root, dirs, files in os.walk(src):
        if os.path.basename(root).lower() == "addons":
            cands.append(root)
            dirs[:] = []
    if not cands:
        # l'archive contient peut-être directement les dossiers des addons
        cands = [src]
    cands.sort(key=len)
    return cands[0], tmp


def addon_sends_files(addon_dir):
    lua = os.path.join(addon_dir, "lua")
    if not os.path.isdir(lua):
        return False
    for root, _, files in os.walk(lua):
        for f in files:
            if f.lower().endswith(".lua"):
                try:
                    with open(os.path.join(root, f), "r", encoding="utf-8", errors="ignore") as fh:
                        if ADDFILE.search(fh.read()):
                            return True
                except OSError:
                    pass
    return False


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def human(n):
    for u in ("o", "Ko", "Mo", "Go"):
        if n < 1024 or u == "Go":
            return ("%.1f %s" % (n, u)).replace(".", ",")
        n /= 1024.0


def main():
    ap = argparse.ArgumentParser(description="Fabrique le FastDL BlackOut")
    ap.add_argument("source")
    ap.add_argument("sortie")
    ap.add_argument("--liste", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "liste_fastdl.json"))
    ap.add_argument("--sans-originaux", action="store_true")
    ap.add_argument("--addons", default="")
    a = ap.parse_args()

    addons_dir, tmp = open_source(a.source)
    try:
        say("Addons trouvés dans :", addons_dir)
        names = sorted(d for d in os.listdir(addons_dir) if os.path.isdir(os.path.join(addons_dir, d)))
        if a.addons:
            wanted = [x.strip() for x in a.addons.split(",") if x.strip()]
            chosen = [n for n in names if n in wanted]
        else:
            chosen = [n for n in names if addon_sends_files(os.path.join(addons_dir, n))]
        say("Addons qui envoient des fichiers (%d) : %s" % (len(chosen), ", ".join(chosen)))

        ref = {}
        if os.path.isfile(a.liste):
            with open(a.liste, "r", encoding="utf-8") as fh:
                for e in json.load(fh)["fichiers"]:
                    ref.setdefault(e["chemin"].lower(), e)

        out = os.path.abspath(a.sortie)
        os.makedirs(out, exist_ok=True)
        files = {}      # chemin (casse d'origine) -> (addon, données)
        conflicts = []
        for n in chosen:
            base = os.path.join(addons_dir, n)
            for top in os.listdir(base):
                if top.lower() not in CONTENT_DIRS or not os.path.isdir(os.path.join(base, top)):
                    continue
                for root, _, fs in os.walk(os.path.join(base, top)):
                    for f in fs:
                        full = os.path.join(root, f)
                        rel = os.path.relpath(full, base).replace("\\", "/")
                        if FORBIDDEN.search(f) or not ALLOWED.search(f):
                            continue
                        with open(full, "rb") as fh:
                            data = fh.read()
                        key = rel.lower()
                        prev = next((k for k in files if k.lower() == key), None)
                        if prev is not None:
                            if sha256(files[prev][1]) != sha256(data):
                                conflicts.append((rel, files[prev][0], n))
                            continue   # premier addon (ordre alphabétique) gardé
                        files[rel] = (n, data)

        say("Fichiers à publier :", len(files))
        index = []
        total_raw = total_bz = 0
        t0 = time.time()
        for i, rel in enumerate(sorted(files)):
            addon, data = files[rel]
            comp = bz2.compress(data, 9)
            targets = [rel] + ([rel.lower()] if rel != rel.lower() else [])
            for tgt in targets:
                dst = os.path.join(out, *tgt.split("/"))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if not a.sans_originaux:
                    with open(dst, "wb") as fh:
                        fh.write(data)
                with open(dst + ".bz2", "wb") as fh:
                    fh.write(comp)
            total_raw += len(data)
            total_bz += len(comp)
            index.append({"chemin": rel, "addon": addon, "taille": len(data), "taille_bz2": len(comp), "sha256": sha256(data)})
            if (i + 1) % 50 == 0:
                say("  %d / %d…" % (i + 1, len(files)))

        # comparaison avec l'inventaire du serveur
        have = {e["chemin"].lower(): e for e in index}
        missing = [e for k, e in ref.items() if k not in have]
        changed = [e for k, e in ref.items() if k in have and have[k]["sha256"] != e["sha256"]]
        extra = [e for k, e in have.items() if ref and k not in ref]

        with open(os.path.join(out, "fichiers.json"), "w", encoding="utf-8") as fh:
            json.dump({"genere": time.strftime("%Y-%m-%d %H:%M"), "fichiers": index}, fh, ensure_ascii=False, indent=1)
        with open(os.path.join(out, "fichiers.txt"), "w", encoding="utf-8") as fh:
            for e in index:
                fh.write("%s\t%d\t%d\t%s\n" % (e["chemin"], e["taille"], e["taille_bz2"], e["addon"]))
        rows = "".join("<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>" % (
            html.escape(e["chemin"]), human(e["taille"]), human(e["taille_bz2"]), html.escape(e["addon"])) for e in index)
        with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as fh:
            fh.write("<!DOCTYPE html><meta charset='utf-8'><title>BlackOut RP — FastDL</title>"
                     "<style>body{background:#08080b;color:#ddd;font:14px Consolas,monospace;margin:32px}h1{color:#ff173d;font:600 22px Arial}"
                     "table{border-collapse:collapse}td{padding:2px 14px 2px 0;border-bottom:1px solid #222}</style>"
                     "<h1>BLACKOUT RP — FastDL</h1><p>%d fichiers · %s (%s compressés en .bz2). Fichiers servis à Garry's Mod via sv_downloadurl.</p>"
                     "<table><tr><td>chemin</td><td>taille</td><td>.bz2</td><td>addon</td></tr>%s</table>" % (
                         len(index), human(total_raw), human(total_bz), rows))

        # taille du dossier produit
        disk = 0
        for root, _, fs in os.walk(out):
            for f in fs:
                disk += os.path.getsize(os.path.join(root, f))
        say("")
        say("Terminé en %.0f s." % (time.time() - t0))
        say("  %d fichiers, %s d'origine, %s en .bz2 (%.0f %%)." % (len(index), human(total_raw), human(total_bz), 100.0 * total_bz / max(total_raw, 1)))
        say("  Taille du dossier %s : %s" % (out, human(disk)))
        if conflicts:
            say("  Attention, même chemin dans plusieurs addons avec un contenu différent (premier gardé) :")
            for rel, a1, a2 in conflicts:
                say("    %s  (%s gardé, %s ignoré)" % (rel, a1, a2))
        if ref:
            say("  Comparaison avec l'inventaire : %d manquants, %d modifiés, %d nouveaux." % (len(missing), len(changed), len(extra)))
            for e in missing[:30]:
                say("    MANQUANT  %s  (%s)" % (e["chemin"], e["addon"]))
            if len(missing) > 30:
                say("    … et %d autres" % (len(missing) - 30))
        big = [e for e in index if e["taille"] > 50 * 1024 * 1024]
        if big:
            say("  Attention : fichiers de plus de 50 Mo (GitHub refuse au-delà de 100 Mo) :", ", ".join(e["chemin"] for e in big))
    finally:
        if tmp:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
