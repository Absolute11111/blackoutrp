--[[ BlackOut RP — inventaire FastDL (côté serveur, lecture seule)

  À quoi ça sert : refaire la liste exacte des fichiers que le serveur envoie aux joueurs, après l'ajout ou la mise à jour
  d'un addon. Le script ne modifie rien : il lit les addons et écrit un seul fichier, garrysmod/data/bo_fastdl_liste.txt
  (même format que outils/liste_fastdl.json).

  Utilisation : copier ce fichier dans garrysmod/lua/, puis dans la console du serveur :
      lua_openscript bo_fastdl_inventaire.lua
  Ensuite, récupérer data/bo_fastdl_liste.txt depuis le panel, le renommer liste_fastdl.json et le mettre dans outils/.
  Supprimer le script de garrysmod/lua/ après usage.

  Règle : un addon est retenu s'il appelle resource.AddFile / resource.AddSingleFile dans son Lua ; on prend alors tout
  le contenu de ses dossiers materials, models, sound, resource, particles (types envoyables uniquement).
]]

local ALLOWED = { vmt = true, vtf = true, png = true, jpg = true, jpeg = true, mdl = true, vvd = true, vtx = true, phy = true,
                  ani = true, wav = true, mp3 = true, ogg = true, ttf = true, otf = true, pcf = true }
local DIRS = { "materials", "models", "sound", "resource", "particles" }

local function sendsFiles(base)
    local found = false
    local function scan(rel)
        if found then return end
        local files, dirs = file.Find(base .. rel .. "/*", "MOD")
        for _, f in ipairs(files or {}) do
            if f:sub(-4) == ".lua" then
                local s = file.Read(base .. rel .. "/" .. f, "MOD") or ""
                if s:find("resource%.AddFile") or s:find("resource%.AddSingleFile") then found = true return end
            end
        end
        for _, d in ipairs(dirs or {}) do scan(rel .. "/" .. d) end
    end
    if file.IsDir(base .. "lua", "MOD") then scan("lua") end
    return found
end

local out, seen, n, bytes = {}, {}, 0, 0
local function walk(addon, base, rel)
    local files, dirs = file.Find(base .. rel .. "/*", "MOD")
    for _, f in ipairs(files or {}) do
        local ext = (f:match("%.([%w]+)$") or ""):lower()
        if ALLOWED[ext] then
            local p = rel .. "/" .. f
            local data = file.Read(base .. p, "MOD") or ""
            local key = p:lower()
            if not seen[key] then
                seen[key] = true
                n, bytes = n + 1, bytes + #data
                out[#out + 1] = string.format('{"chemin":%q,"addon":%q,"taille":%d,"sha256":%q}', p, addon, #data, util.SHA256(data))
            end
        end
    end
    for _, d in ipairs(dirs or {}) do walk(addon, base, rel .. "/" .. d) end
end

local _, addons = file.Find("addons/*", "MOD")
table.sort(addons)
for _, a in ipairs(addons) do
    local base = "addons/" .. a .. "/"
    if sendsFiles(base) then
        for _, d in ipairs(DIRS) do
            if file.IsDir(base .. d, "MOD") then walk(a, base, d) end
        end
    end
end

file.Write("bo_fastdl_liste.txt", '{"serveur":"BlackOut RP","inventaire":"' .. os.date("%Y-%m-%d %H:%M") .. '","fichiers":[\n' .. table.concat(out, ",\n") .. "\n]}")
print(string.format("[BlackOut FastDL] %d fichiers, %.1f Mo -> data/bo_fastdl_liste.txt", n, bytes / 1048576))
