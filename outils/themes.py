#!/usr/bin/env python3
"""Recopie les couleurs des thèmes du CV (stage-at-vev) dans le simulateur.

À relancer quand on ajoute ou modifie un thème dans le CV :
    python3 outils/themes.py ../stage-at-vev
Crée themes.css (les couleurs de chaque thème) et themes.js (la liste des thèmes pour le menu).
"""
import json, os, re, sys

cv = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "stage-at-vev")
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
css = open(os.path.join(cv, "style.css"), encoding="utf-8").read()
js = open(os.path.join(cv, "theme.js"), encoding="utf-8").read()
index = open(os.path.join(cv, "index.html"), encoding="utf-8").read()
interets = open(os.path.join(cv, "interets.html"), encoding="utf-8").read()

def liste(nom):
    return re.findall(r'"([a-z0-9]+)"', re.search(r"var " + nom + r" = \[(.*?)\];", js, re.S).group(1))
themes, secrets, labo = liste("THEMES"), liste("LOCKABLE"), liste("LAB_THEMES")

# Couleurs : le premier bloc de variables de chaque thème qui donne --accent (seulement les variables --…) ;
# les autres blocs, comme les couleurs des combats de boss (--fx-…), sont ignorés
sortie = ["/* Fichier créé par outils/themes.py à partir du CV : ne pas modifier à la main */"]
for t, bloc in re.findall(r'^html\[data-theme="([a-z0-9]+)"\] \{([^}]*)\}', css, re.M):
    if t not in themes or f'"{t}"' in "".join(sortie[1:]) and False:
        continue
    decl = [d.strip() for d in bloc.split(";") if d.strip().startswith("--") or d.strip().startswith("color-scheme")]
    if any(x.startswith("--accent:") for x in decl) and not any(s.startswith(f'html[data-theme="{t}"]') for s in sortie):
        sortie.append(f'html[data-theme="{t}"] {{ ' + "; ".join(decl) + "; }")
open(os.path.join(here, "themes.css"), "w", encoding="utf-8").write("\n".join(sortie) + "\n")

# Noms affichés dans le menu (repris des boutons du CV)
noms = {}
for html in (index, interets):
    for t, contenu in re.findall(r'data-theme-choice="([a-z0-9]+)"[^>]*>(.*?)</button>', html, re.S):
        if t in noms:
            continue
        fr = re.search(r'<span data-lang="fr">(.*?)</span>', contenu)
        nom = re.search(r'class="secret-name">(.*?)</span>', contenu) or fr or re.search(r"<span>(.*?)</span>", contenu)
        ico = re.match(r"\s*([^<\s]+)\s", contenu)
        texte = re.sub(r"<[^>]+>", "", nom.group(1)) if nom else t
        noms[t] = ((ico.group(1) + " ") if ico and not ico.group(1).startswith("<") else "") + texte.replace("&amp;", "&")
liste_js = [{"id": t, "nom": noms.get(t, t), "groupe": "secret" if t in secrets else "labo" if t in labo else "base"} for t in themes]
open(os.path.join(here, "themes.js"), "w", encoding="utf-8").write(
    "// Fichier créé par outils/themes.py à partir du CV : ne pas modifier à la main\nwindow.THEMES_CV = " + json.dumps(liste_js, ensure_ascii=False, indent=0) + ";\n")
print(len(sortie) - 1, "thèmes")
