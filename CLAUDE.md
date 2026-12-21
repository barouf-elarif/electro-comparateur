# CLAUDE.md

Consignes pour travailler sur ce dépôt.

## Le projet

Site statique publié avec GitHub Pages. Il contient deux sections :

1. **Simulateur de recharge** : on choisit une voiture électrique, on passe le badge, on branche (Type 2 en AC ou CCS2 en DC), on lance la charge et on la suit en direct.
2. **Comparateur** : il compare la voiture électrique à une voiture thermique, avec les vrais prix du carburant dans la ville choisie. Il affiche le coût par mois, les économies, le CO₂ évité et les trajets.

Le site est en HTML, CSS et JavaScript, sans outil de build, sans framework et sans dépendance. Le site a été réalisé pendant un stage. Le public visé est le grand public : le but est de convaincre de passer à l'électrique, avec des chiffres honnêtes.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page : en-tête, section `#simulateur`, section `#comparateur`, « Comment ça marche ? », pied de page |
| `simulateur.js` | Toute la logique (une seule IIFE) |
| `style.css` | Le style de la page |
| `themes.css`, `themes.js` | Thèmes de couleurs **générés** : ne pas les modifier à la main |
| `outils/themes.py` | Régénère les thèmes à partir du dépôt du CV voisin : `python3 outils/themes.py ../stage-at-vev` |
| `icone.svg` | Icône du site |
| `icones/` | Installation comme une application : `manifest.webmanifest` et icônes PNG (tirées de `icone.svg`) |
| `sw.js` | Service worker minimal, sans cache : Chrome l'exige pour proposer l'installation (comme sur le CV) |
| `.nojekyll` | Demande à GitHub Pages de publier les fichiers tels quels |
| `README.md` | Présentation publique, sources des prix |

## Organisation de `simulateur.js`

- **Élément racine** : `root = #app`, qui contient les deux sections. `$()` et `$$()` cherchent dans `root`. Un élément placé en dehors de `#app` n'est pas trouvé.
- **Tables de données** en haut du fichier. Pour ajouter une voiture ou une ville, on ajoute une ligne :
  - `CARS` : voitures électriques (batterie utile, consommation, charge maximale en AC et en DC) ;
  - `THERMALS` et `TWIN_DEFAULT` : voitures thermiques et thermique associée par défaut à chaque électrique ;
  - `PLACES` : lieux de charge et prix du kWh ;
  - `CITIES` : grandes villes avec leurs coordonnées ;
  - `ABRP_CAR` : codes de voitures pour le lien ABRP.
- **Réglages** : un seul objet `cfg`, enregistré dans `localStorage["sim-cfg"]` par `saveCfg()`. Pour ajouter un réglage, mettre sa valeur par défaut dans l'objet `d` au début. Les anciens réglages sont migrés avec le champ `v`.
- **Autres clés de `localStorage`** : `sim-tab-<groupe>` (onglet choisi par section), `lang` et `theme`. Les deux dernières sont partagées avec le CV, qui est sur le même domaine github.io. Le simulateur ouvre tous les thèmes du CV (même les secrets et ceux du labo) : il ne lit pas la clé `unlocked` du CV.
- **Événements** : un écouteur `input` et un écouteur `change` sur `root` appellent `onSetting()`. Cette fonction met `cfg` à jour, puis appelle `paintSettings()` et les `render*()`.
- **Affichage** : `render()` (simulateur), `renderMonth()`, `renderVerdict()`, `renderTrip()`, `renderTimes()`, etc. Il faut toujours réafficher après un changement de `cfg`.
- **Prix du carburant** : `fetchFuel()` interroge l'API ouverte data.economie.gouv.fr (jeu « prix-des-carburants-en-france-flux-instantane-v2 »). Elle fait la moyenne des stations dans un rayon de `RADIUS_KM` autour de la ville. L'API autorise les appels depuis un navigateur (CORS `*`). En cas d'échec, `defaultFuel()` revient aux prix par défaut.
- **Visibilité** : le simulateur s'ouvre avec le bouton `.sim-open`. Le comparateur reste caché jusqu'au lancement d'une charge pendant la visite (`simLaunched`, qui n'est pas enregistré), puis il s'ouvre avec `.cmp-open`.

## Règles

- **Trois langues partout** (français, anglais, espagnol).
  - Dans le HTML : `<span data-lang="fr">…</span><span data-lang="en">…</span><span data-lang="es">…</span>`.
  - Dans le JS : `L({ fr: …, en: …, es: … })` ou les textes de `T`.
  - Les nombres passent par `num()` et `euro()` : virgule en français et en espagnol, point en anglais.
- **Ton** : tutoiement, phrases simples, emojis comme dans le reste de la page.
- **Honnêteté des chiffres** : ne jamais inventer un prix ou une valeur sans le dire.
  - Les sources sont citées dans la note `.sim-note` (trois langues) et dans le `README.md`. Il faut les mettre à jour si une valeur change.
  - Le bandeau compare au carburant le moins cher, pour ne pas exagérer les économies.
- **Ne jamais modifier `themes.css` ni `themes.js` à la main** : il faut relancer `outils/themes.py`.
- **Le lien ABRP n'est pas officiel** : le dire si on le modifie.
- **Commentaires du code** : en français.

## Tester

- **Serveur local** : `python3 -I -m http.server 8000`, à lancer depuis le dépôt, puis ouvrir http://127.0.0.1:8000/. Le `-I` évite qu'un fichier `.py` du dossier courant masque un module de Python.
- **Capture sans interface** : `firefox -headless -no-remote -profile <dossier vide> -screenshot capture.png --window-size=1100,2000 http://127.0.0.1:8000/`.
  - La capture est prise au chargement de la page. Il faut donc couper les animations, sinon on voit des panneaux vides en plein fondu.
  - Pour tester des clics, injecter un petit script de test dans une **copie** de la page, jamais dans le dépôt.
- **Toujours vérifier** sur ordinateur et au format téléphone (390 px de large), et dans les trois langues si des textes changent.
- **Avant de publier**, contrôler l'équilibre des balises : autant de `<div>` que de `</div>`, autant de `<section>` que de `</section>`.

## Git et publication

- **Vérifier `git status` et `git log` avant de modifier quoi que ce soit** : d'autres sessions peuvent travailler sur le dépôt en même temps.
- **Messages de commit en français**, qui décrivent le changement visible. Exemple : « Comparateur caché tant qu'aucune charge n'est lancée, puis un bouton « Ouvrir le comparateur » le déplie ».
- **Un push sur `main` publie le site** : GitHub Pages se met à jour en une à deux minutes. **Demander avant de pousser.**
- **Cache** : le navigateur garde les fichiers environ 10 minutes. Après une mise en ligne, recharger avec Ctrl + Shift + R.

## Confidentialité

- **Aucune information personnelle** dans le code, les commits, ce fichier ou le README : pas d'adresse e-mail, pas de numéro de téléphone, pas d'identifiant de compte, pas d'information interne à une entreprise.
  - Seule exception, voulue par l'auteur : le lien de don PayPal.me du pied de page (et du README). Ne pas en ajouter d'autre.
- **Aucun secret** : le site n'a besoin d'aucune clé d'API. N'en ajouter aucune, et ne jamais mettre de jeton ou de mot de passe dans le dépôt, qui est public.
- **Données** : n'envoyer aux services extérieurs (API des carburants, ABRP) que les données nécessaires, c'est-à-dire des coordonnées de ville et un modèle de voiture, jamais de données sur le visiteur.
