# electro-comparateur

Simulateur de recharge de voiture électrique, réalisé par **Elarif Barouf** pendant mon stage chez **VEV**.

👉 **Voir le site : https://barouf-elarif.github.io/electro-comparateur/**

## Ce qu'on peut faire

- Choisir sa voiture (ou une voiture personnalisée), la batterie au départ, l'objectif et le prix à la borne.
- Suivre les étapes d'une vraie recharge : passer le badge, brancher (Type 2 en AC ou Combo CCS2 en DC), démarrer, suivre la charge en direct, arrêter et libérer la borne.
- Comparer chaque voiture électrique avec une thermique similaire (par exemple Peugeot e-208 et Peugeot 208 essence ou diesel), avec sa vraie consommation.
- Comparer avec le diesel et l'essence : coût de la charge, par mois, par an et sur 5 ans, CO₂ évité, temps de charge et trajets.
- Choisir où l'on charge : à la maison en heures creuses, borne publique AC, charge rapide DC en ville ou sur l'autoroute, borne Electra (avec ou sans abonnement), Superchargeur Tesla (avec une Tesla ou une autre voiture). Le prix au kWh change tout seul.
- Prix du carburant **réels, du jour** : on choisit sa ville parmi les grandes villes de France et le simulateur prend la moyenne des stations à moins de 10 km du centre, grâce à l'API ouverte de l'État.
- Les prix moyens au litre du jour dans la ville choisie pour le gazole, le SP98 et le E10, avec le prix le moins cher et le nombre de stations.
- Un bandeau « Passer à l'électrique, ça vaut le coup ? » montre tout de suite l'économie par an et sur 5 ans, et le CO₂ évité, avec les vrais prix de la ville.
- Trois langues : français, anglais et espagnol.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page du simulateur |
| `style.css` | Le style de la page |
| `simulateur.js` | Le fonctionnement du simulateur |
| `icone.svg` | L'icône du site (une prise Type 2) |

## D'où viennent les prix

- **Électricité** (TTC, décembre 2026) : maison heures creuses 0,159 €/kWh (tarif réglementé EDF), borne publique AC 0,45 € (Selectra), DC en ville 0,60 € (Selectra, Que Choisir), DC autoroute 0,60 € (Que Choisir, Ionity), Electra 0,64 € sans abonnement ni application et 0,39 € avec abonnement, sans compter le prix de l'abonnement ([Tesla Mag](https://www.tesla-mag.com/electra-hausse-prix-recharge-rapide-enquete/), [MeilleureCharge](https://www.meilleurecharge.fr/operateur/electra)), Superchargeur Tesla 0,35 € avec une Tesla et 0,50 € avec une autre voiture (Tesla Mag).
- **Voitures en 800 V sur Superchargeur Tesla V3** (Hyundai Ioniq 5 et 6, Kia EV6) : bridées à environ 100 kW, car la borne ne monte qu'à environ 500 V. Les essais donnent 97 à 126 kW ([InsideEVs](https://insideevs.com/news/779729/hyundai-ioniq-kia-ev9-fast-charging-tips-tesla/), [InsideEVs, Ioniq 5 2025](https://insideevs.com/news/751308/hyundai-charging-tesla-v3-interview/), [forum GoingElectric](https://www.goingelectric.de/forum/viewtopic.php?t=87227&start=10&lang=en)).
- **Carburant** : jeu de données « Prix des carburants en France – Flux instantané – v2 » sur [data.economie.gouv.fr](https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/), mis à jour toutes les 10 minutes. Exemple : `https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records?where=within_distance(geom, geom'POINT(7.262 43.7102)', 10km)&select=avg(gazole_prix),avg(e10_prix),count(*)` (Nice)

Site statique : HTML, CSS et JavaScript, sans dépendance. Pour le voir en local : `xdg-open index.html`.

Mon CV : https://barouf-elarif.github.io/stage-at-vev/

Soutenir le simulateur (don PayPal) : https://paypal.me/ElarifBarouf
