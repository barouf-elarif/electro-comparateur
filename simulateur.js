// Simulateur de recharge : les mêmes étapes que mes tests de borne chez VEV
//  1. passer le badge (autorisation)   2. brancher (Type 2 en AC ou Combo CCS2 en DC)
//  3. démarrer et suivre la charge en direct (statut, puissance, énergie)   4. arrêter et libérer la borne
// Réglages : la voiture (ou une voiture personnalisée), la batterie au départ, l'objectif, le prix à la borne.
// Comparatifs : diesel ou essence, coût aux 100 km, CO₂, par mois / an / 5 ans, temps de charge selon la puissance, trajets.
(function () {
  // le comparateur et le simulateur sont deux sections de la même page (dans #app)
  var root = document.getElementById("app") || document.getElementById("simulateur");
  if (!root) return;
  var html = document.documentElement;
  var $ = function (sel) { return root.querySelector(sel); };
  var $$ = function (sel) { return root.querySelectorAll(sel); };

  // Voitures (valeurs approximatives) : batterie utile (kWh), consommation (kWh/100 km), charge max en AC et en DC (kW)
  var CARS = [
    { id: "moyenne", g: "autre", n: { fr: "Voiture électrique moyenne", en: "Average electric car", es: "Coche eléctrico medio" }, bat: 60, conso: 16, ac: 22, dc: 350 },
    { id: "model3", g: "tesla", n: "Tesla Model 3", bat: 60, conso: 14.5, ac: 11, dc: 170 },
    { id: "model3lr", g: "tesla", n: { fr: "Tesla Model 3 Grande Autonomie", en: "Tesla Model 3 Long Range", es: "Tesla Model 3 Gran Autonomía" }, bat: 75, conso: 15, ac: 11, dc: 250 },
    { id: "modely", g: "tesla", n: "Tesla Model Y", bat: 60, conso: 15.5, ac: 11, dc: 175 },
    { id: "models", g: "tesla", n: "Tesla Model S", bat: 95, conso: 18, ac: 11, dc: 250 },
    { id: "zoe", g: "europe", n: "Renault Zoé", bat: 52, conso: 17, ac: 22, dc: 50 },
    { id: "megane", g: "europe", n: "Renault Mégane E-Tech", bat: 60, conso: 16, ac: 22, dc: 130 },
    { id: "e208", g: "europe", n: "Peugeot e-208", bat: 48, conso: 15.5, ac: 11, dc: 100 },
    { id: "id3", g: "europe", n: "Volkswagen ID.3", bat: 58, conso: 15.5, ac: 11, dc: 120 },
    { id: "mg4", g: "asie", n: "MG4", bat: 64, conso: 16, ac: 11, dc: 140 },
    { id: "ioniq5", g: "asie", n: "Hyundai Ioniq 5", bat: 77, conso: 17, ac: 11, dc: 230, v800: true },
    { id: "ioniq6", g: "asie", n: "Hyundai Ioniq 6", bat: 77, conso: 15, ac: 11, dc: 235, v800: true },
    { id: "ev6", g: "asie", n: "Kia EV6", bat: 77, conso: 17.5, ac: 11, dc: 235, v800: true },
    { id: "dolphin", g: "asie", n: "BYD Dolphin", bat: 60, conso: 16, ac: 11, dc: 88 },
    { id: "seal", g: "asie", n: "BYD Seal", bat: 82, conso: 17, ac: 11, dc: 150 },
    { id: "500e", g: "europe", n: "Fiat 500e", bat: 42, conso: 14, ac: 11, dc: 85 },
    { id: "spring", g: "europe", n: "Dacia Spring", bat: 27, conso: 14, ac: 7, dc: 30 },
    { id: "perso", g: "perso", n: { fr: "Personnalisée…", en: "Custom…", es: "Personalizado…" }, bat: 60, conso: 16, ac: 11, dc: 150 }
  ];
  // Voitures thermiques à comparer : version, carburant (essence ou diesel), consommation mixte approximative en L/100 km (cycle WLTP).
  // Pour en ajouter une : une ligne avec un identifiant unique (la dernière, « perso », reste à la fin).
  var THERMALS = [
    { id: "moy_e", n: { fr: "Voiture thermique moyenne", en: "Average fuel car", es: "Coche de combustión medio" }, v: "", f: "essence", c: 6.5 },
    { id: "moy_d", n: { fr: "Voiture thermique moyenne", en: "Average fuel car", es: "Coche de combustión medio" }, v: "", f: "diesel", c: 6 },
    { id: "twingo_e", n: "Renault Twingo", v: "SCe 65", f: "essence", c: 5.3 },
    { id: "clio_e", n: "Renault Clio", v: "TCe 90", f: "essence", c: 5.6 },
    { id: "clio_d", n: "Renault Clio", v: "Blue dCi 100", f: "diesel", c: 4.3 },
    { id: "c208_e", n: "Peugeot 208", v: "PureTech 100", f: "essence", c: 5.5 },
    { id: "c208_d", n: "Peugeot 208", v: "BlueHDi 100", f: "diesel", c: 4.3 },
    { id: "punto_e", n: "Fiat Punto", v: "1.2 8v", f: "essence", c: 5.3 },
    { id: "punto_d", n: "Fiat Punto", v: "1.3 Multijet", f: "diesel", c: 4.3 },
    { id: "f500_e", n: "Fiat 500", v: "1.0 Hybrid 70", f: "essence", c: 5.3 },
    { id: "f500_d", n: "Fiat 500", v: "1.3 Multijet 95", f: "diesel", c: 4.2 },
    { id: "sandero_e", n: "Dacia Sandero", v: "TCe 90", f: "essence", c: 5.7 },
    { id: "sandero_d", n: "Dacia Sandero", v: "Blue dCi 95", f: "diesel", c: 4.3 },
    { id: "golf_e", n: "Volkswagen Golf", v: "1.5 TSI 130", f: "essence", c: 6.0 },
    { id: "golf_d", n: "Volkswagen Golf", v: "2.0 TDI 115", f: "diesel", c: 4.8 },
    { id: "megane_e", n: "Renault Mégane", v: "TCe 140", f: "essence", c: 6.4 },
    { id: "megane_d", n: "Renault Mégane", v: "Blue dCi 115", f: "diesel", c: 4.8 },
    { id: "ceed_e", n: "Kia Ceed", v: "1.5 T-GDi 140", f: "essence", c: 6.3 },
    { id: "ceed_d", n: "Kia Ceed", v: "1.6 CRDi 136", f: "diesel", c: 4.8 },
    { id: "bmw3_e", n: "BMW Série 3", v: "320i", f: "essence", c: 6.6 },
    { id: "bmw3_d", n: "BMW Série 3", v: "320d", f: "diesel", c: 5.0 },
    { id: "bmwx3_e", n: "BMW X3", v: "20", f: "essence", c: 7.8 },
    { id: "bmwx3_d", n: "BMW X3", v: "20d", f: "diesel", c: 5.8 },
    { id: "merce_e", n: "Mercedes Classe E", v: "E 200", f: "essence", c: 7.5 },
    { id: "merce_d", n: "Mercedes Classe E", v: "E 220 d", f: "diesel", c: 5.3 },
    { id: "tucson_e", n: "Hyundai Tucson", v: "1.6 T-GDi 150", f: "essence", c: 7.4 },
    { id: "tucson_d", n: "Hyundai Tucson", v: "1.6 CRDi 136", f: "diesel", c: 5.6 },
    { id: "sportage_e", n: "Kia Sportage", v: "1.6 T-GDi 150", f: "essence", c: 7.3 },
    { id: "sportage_d", n: "Kia Sportage", v: "1.6 CRDi 136", f: "diesel", c: 5.5 },
    { id: "perso", n: { fr: "Autre thermique…", en: "Other fuel car…", es: "Otro coche de combustión…" }, v: "", f: "essence", c: 6.5 }
  ];
  // Thermique proposée au départ pour chaque voiture électrique (tant qu'on n'en a pas choisi une soi-même)
  var TWIN_DEFAULT = { moyenne: "moy_e", model3: "bmw3_e", model3lr: "bmw3_e", modely: "bmwx3_e", models: "merce_e", zoe: "clio_e", megane: "megane_e",
                       e208: "c208_e", id3: "golf_e", mg4: "ceed_e", ioniq5: "tucson_e", ioniq6: "bmw3_e", ev6: "sportage_e", dolphin: "golf_e", seal: "bmw3_e", "500e": "f500_e", spring: "sandero_e" };
  function thermalEntry() { return THERMALS.filter(function (t) { return t.id === cfg.thermal; })[0] || THERMALS[0]; }
  function pickThermal(id) {
    var t = THERMALS.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    cfg.thermal = id;
    if (id !== "perso") { cfg.tFuel = t.f; cfg.tConso = t.c; }
  }
  // Thermique « jumelle » de la voiture électrique.
  // Au démarrage, on ne remplace pas une thermique choisie à la main (force absent).
  // Quand on change de voiture électrique (force = true), la jumelle est toujours choisie,
  // dans le même carburant que la thermique d'avant (essence ou diesel) quand cette version existe.
  function applyTwin(force) {
    var twin = TWIN_DEFAULT[cfg.car];
    if (!twin || (!force && cfg.thermalPicked)) return;
    if (cfg.tFuel === "diesel") {
      var d = twin.replace(/_e$/, "_d");
      if (THERMALS.some(function (x) { return x.id === d; })) twin = d;
    }
    pickThermal(twin);
    cfg.thermalPicked = false;
  }
  var GROUPS = [
    { g: "europe", n: { fr: "Marques européennes", en: "European brands", es: "Marcas europeas" } },
    { g: "asie", n: { fr: "Marques asiatiques", en: "Asian brands", es: "Marcas asiáticas" } },
    { g: "tesla", n: "Tesla" },
    { g: "autre", n: { fr: "Autres", en: "Others", es: "Otros" } },
    { g: "perso", n: { fr: "À toi de choisir", en: "Your choice", es: "Tú eliges" } }
  ];
  // Puissances qu'on peut choisir à la borne selon la prise (kW)
  var POWERS = { ac: [3.7, 7.4, 11, 22], dc: [50, 100, 150, 350] };
  var DEFAULT_POWER = { ac: 11, dc: 150 };
  // Voitures en 800 V (v800 dans CARS) sur un Superchargeur Tesla V3, qui ne monte qu'à environ 500 V : la voiture doit élever
  // la tension elle-même et charge beaucoup moins vite. Essais publiés : 97 kW (Kia EV6 2024, Ioniq 6) à 126 kW (Ioniq 5 2025),
  // selon InsideEVs et des essais de propriétaires (forum GoingElectric). On prend 100 kW, une valeur ronde et prudente.
  var SC_800 = 100;
  var FUELS = {
    diesel: { n: { fr: "Diesel", en: "Diesel", es: "Diésel" }, price: 1.70, conso: 6, co2: 2.65 },
    essence: { n: { fr: "Essence", en: "Petrol", es: "Gasolina" }, price: 1.80, conso: 6.5, co2: 2.30 }
  };
  // Prix de l'électricité selon l'endroit où l'on charge (€/kWh TTC, valeurs de référence de décembre 2026)
  var PLACES = [
    { id: "home", price: 0.159, n: { fr: "🏠 À la maison, heures creuses", en: "🏠 At home, off-peak", es: "🏠 En casa, horas valle" } },
    { id: "acpub", price: 0.45, n: { fr: "🔌 Borne publique AC", en: "🔌 Public AC charger", es: "🔌 Cargador público AC" } },
    { id: "dcville", price: 0.60, n: { fr: "⚡ Charge rapide DC en ville", en: "⚡ DC fast charging in town", es: "⚡ Carga rápida DC en ciudad" } },
    { id: "dcauto", price: 0.60, n: { fr: "🛣️ Charge rapide DC sur l’autoroute", en: "🛣️ DC fast charging on the motorway", es: "🛣️ Carga rápida DC en autopista" } },
    { id: "electra", price: 0.64, n: { fr: "⚡ Electra, charge rapide sans abonnement", en: "⚡ Electra, fast charging without subscription", es: "⚡ Electra, carga rápida sin suscripción" } },   // sans abonnement ni appli
    { id: "electrab", price: 0.39, n: { fr: "⚡ Electra, charge rapide avec abonnement", en: "⚡ Electra, fast charging with subscription", es: "⚡ Electra, carga rápida con suscripción" } },   // avec abonnement (prix de l'abonnement non compté)
    { id: "sctesla", price: 0.35, n: { fr: "🚘 Superchargeur Tesla, avec une Tesla", en: "🚘 Tesla Supercharger, with a Tesla", es: "🚘 Supercargador Tesla, con un Tesla" } },
    { id: "scother", price: 0.50, n: { fr: "🚘 Superchargeur Tesla, autre voiture", en: "🚘 Tesla Supercharger, other car", es: "🚘 Supercargador Tesla, otro coche" } },
    { id: "perso", price: 0.45, n: { fr: "✏️ Mon prix", en: "✏️ My price", es: "✏️ Mi precio" } }
  ];
  // Grandes villes : [identifiant, nom, longitude, latitude du centre]. Prix = moyenne des stations à moins de 10 km.
  var CITIES = [
    ["aix", "Aix-en-Provence", 5.4474, 43.5297],
    ["ajaccio", "Ajaccio", 8.7369, 41.9192],
    ["amiens", "Amiens", 2.2958, 49.8941],
    ["angers", "Angers", -0.5632, 47.4784],
    ["antibes", "Antibes", 7.125, 43.5808],
    ["bastia", "Bastia", 9.4509, 42.697],
    ["besancon", "Besançon", 6.0241, 47.2378],
    ["bordeaux", "Bordeaux", -0.5792, 44.8378],
    ["brest", "Brest", -4.4861, 48.3904],
    ["caen", "Caen", -0.3707, 49.1829],
    ["cannes", "Cannes", 7.0128, 43.5528],
    ["clermont", "Clermont-Ferrand", 3.087, 45.7772],
    ["dijon", "Dijon", 5.0415, 47.322],
    ["grenoble", "Grenoble", 5.7245, 45.1885],
    ["lehavre", "Le Havre", 0.1079, 49.4944],
    ["lemans", "Le Mans", 0.1996, 48.0061],
    ["lille", "Lille", 3.0573, 50.6292],
    ["limoges", "Limoges", 1.2611, 45.8336],
    ["lyon", "Lyon", 4.8357, 45.764],
    ["marseille", "Marseille", 5.3698, 43.2965],
    ["metz", "Metz", 6.1757, 49.1193],
    ["montpellier", "Montpellier", 3.8767, 43.6108],
    ["nantes", "Nantes", -1.5536, 47.2184],
    ["nice", "Nice", 7.262, 43.7102],
    ["nimes", "Nîmes", 4.3601, 43.8367],
    ["orleans", "Orléans", 1.9093, 47.903],
    ["paris", "Paris", 2.3522, 48.8566],
    ["perpignan", "Perpignan", 2.8954, 42.6887],
    ["reims", "Reims", 4.0317, 49.2583],
    ["rennes", "Rennes", -1.6778, 48.1173],
    ["rouen", "Rouen", 1.0993, 49.4432],
    ["saintetienne", "Saint-Étienne", 4.3872, 45.4397],
    ["strasbourg", "Strasbourg", 7.7521, 48.5734],
    ["toulon", "Toulon", 5.928, 43.1242],
    ["toulouse", "Toulouse", 1.4442, 43.6047],
    ["tours", "Tours", 0.6848, 47.3941]
  ];
  var RADIUS_KM = 10;
  function city(id) { return CITIES.filter(function (x) { return x[0] === id; })[0]; }
  function cityName(id) { var c = city(id); return c ? c[1] : id; }
  var FUEL_API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records";
  var CO2_ELEC = 0.05;   // kg de CO2 par kWh (électricité française, très bas carbone)
  var TREE = 25;         // kg de CO2 absorbés par un arbre en un an (environ)

  // Réglages choisis (gardés pour la prochaine visite)
  var cfg = (function () {
    var d = { v: 3, prices: null, car: "moyenne", bat: 60, conso: 16, ac: 22, dc: 350, start: 20, target: 80, place: "acpub", price: 0.45,
              dPrice: 1.70, ePrice: 1.80, thermal: "moy_e", thermalPicked: false, tFuel: "essence", tConso: 6.5, home: 0.159, km: 1000, trip: "200", tripKm: 100, city: "nice", live: true, simDone: false };
    try {
      var s = JSON.parse(localStorage.getItem("sim-cfg") || "{}");
      // anciens réglages (avant les prix de référence de décembre 2026) : on garde tout sauf les prix
      if (!s.v || s.v < 2) { s.price = s.home = s.dPrice = s.ePrice = s.place = s.v = undefined; }
      for (var k in s) if (k in d && s[k] !== undefined) d[k] = s[k];
    } catch (e) {}
    // prix du kWh par lieu (modifiables) : on complète avec les valeurs par défaut
    var p = {}, saved = d.prices || {};
    PLACES.forEach(function (pl) { var v = saved[pl.id]; p[pl.id] = typeof v === "number" && v >= 0 && v <= 2 ? v : pl.price; });
    d.prices = p; d.v = 3;
    if (!PLACES.some(function (pl) { return pl.id === d.place; })) d.place = "acpub";
    d.price = p[d.place]; d.home = p.home;
    if (!THERMALS.some(function (t) { return t.id === d.thermal; })) d.thermal = "moy_e";
    if (d.tFuel !== "diesel" && d.tFuel !== "essence") d.tFuel = "essence";
    if (typeof d.tConso !== "number" || d.tConso < 2 || d.tConso > 20) d.tConso = 6.5;
    return d;
  })();
  function saveCfg() { try { localStorage.setItem("sim-cfg", JSON.stringify(cfg)); } catch (e) {} }

  var T = {
    fr: { idle: "Disponible", auth: "Autorisé", plugged: "Véhicule branché", charging: "En charge", full: "Objectif atteint", done: "Terminé, borne libérée",
          mBadge: "🪪 Badge accepté : la charge est autorisée. Branche maintenant le câble.",
          mPlug: { ac: "🔌 Type 2 branché : courant alternatif, de 3,7 à 22 kW. Choisis la puissance de la borne.",
                   dc: "⚡ Combo CCS2 branché : courant continu, de 50 à 350 kW. C’est la charge rapide. Choisis la puissance." },
          mPower: function (p) { return "🎚️ Puissance de la borne réglée sur " + p + " kW."; },
          mLimit: function (b, c) { return " La voiture n’accepte que " + c + " kW : la borne de " + b + " kW ne charge pas plus vite."; },
          mV800: function (c) { return " Superchargeur Tesla V3 (environ 500 V) et voiture en 800 V : elle doit élever la tension elle-même, donc pas plus de " + c + " kW environ."; },
          mStart: "▶ La charge démarre. Suis-la en direct sur la plateforme.",
          mFull: function (p) { return "🔋 Objectif atteint (" + p + " %) ! La borne s’arrête toute seule."; },
          mTaper: "📉 Au-dessus de 80 %, la puissance baisse pour protéger la batterie.",
          ticket: function (e, d, c, pr) { return "🧾 Ticket : " + e + " kWh en " + d + ", soit " + c + " € (" + pr + " €/kWh). La borne est libérée."; },
          save: function (km, c, n) { return " 🚗 " + km + " km d’autonomie : ça aurait coûté " + c + " € avec " + n + "."; },
          restart: "Nouvelle charge", min: "min", h: "h",
          info: function (c, r) { return "Recharge max de la voiture : " + c.ac + " kW en AC, " + c.dc + " kW en DC · Autonomie batterie pleine : environ " + r + " km"; },
          span: function (a, b) { return "(de " + a + " % à " + b + " %)"; },
          trees: function (n) { return "≈ " + n + " arbre" + (n > 1 ? "s" : "") + " pendant un an"; },
          stops: function (n) { return n === 0 ? "✅ Pas besoin de s’arrêter : une charge suffit." : "🔌 Il faut environ " + n + " arrêt" + (n > 1 ? "s" : "") + " de recharge rapide (10 → 80 %) en route."; },
          tripCo2: function (a, b) { return " 🌱 CO₂ : " + a + " kg en diesel / essence, " + b + " kg en électrique."; },
          noCharge: "aucune charge",
          mNewCar: "🔄 Réglage changé : la borne est libérée. Passe le badge pour une nouvelle charge.",
          tesla: " · Tesla : en Europe, elle se charge avec une prise Combo CCS2, comme pendant mon test chez VEV." },
    en: { idle: "Available", auth: "Authorized", plugged: "Vehicle plugged in", charging: "Charging", full: "Target reached", done: "Finished, charger released",
          mBadge: "🪪 Badge accepted: charging is authorized. Now plug in the cable.",
          mPlug: { ac: "🔌 Type 2 plugged in: alternating current, from 3.7 to 22 kW. Choose the charger’s power.",
                   dc: "⚡ Combo CCS2 plugged in: direct current, from 50 to 350 kW. This is fast charging. Choose the power." },
          mPower: function (p) { return "🎚️ Charger power set to " + p + " kW."; },
          mLimit: function (b, c) { return " The car only accepts " + c + " kW: the " + b + " kW charger is no faster."; },
          mV800: function (c) { return " Tesla V3 Supercharger (about 500 V) and an 800 V car: the car has to boost the voltage itself, so no more than about " + c + " kW."; },
          mStart: "▶ Charging starts. Follow it live on the platform.",
          mFull: function (p) { return "🔋 Target reached (" + p + "%)! The charger stops by itself."; },
          mTaper: "📉 Above 80%, power drops to protect the battery.",
          ticket: function (e, d, c, pr) { return "🧾 Receipt: " + e + " kWh in " + d + ", that’s €" + c + " (€" + pr + "/kWh). The charger is released."; },
          save: function (km, c, n) { return " 🚗 " + km + " km of range: it would have cost €" + c + " with " + n + "."; },
          restart: "New charge", min: "min", h: "h",
          info: function (c, r) { return "Car’s max charging: " + c.ac + " kW AC, " + c.dc + " kW DC · Full battery range: about " + r + " km"; },
          span: function (a, b) { return "(from " + a + "% to " + b + "%)"; },
          trees: function (n) { return "≈ " + n + " tree" + (n > 1 ? "s" : "") + " for a year"; },
          stops: function (n) { return n === 0 ? "✅ No need to stop: one charge is enough." : "🔌 You need about " + n + " fast-charging stop" + (n > 1 ? "s" : "") + " (10 → 80%) on the way."; },
          tripCo2: function (a, b) { return " 🌱 CO₂: " + a + " kg diesel / petrol, " + b + " kg electric."; },
          noCharge: "no charging",
          mNewCar: "🔄 Setting changed: the charger is released. Swipe the badge for a new charge.",
          tesla: " · Tesla: in Europe, it charges with a Combo CCS2 plug, like during my test at VEV." },
    es: { idle: "Disponible", auth: "Autorizado", plugged: "Vehículo conectado", charging: "Cargando", full: "Objetivo alcanzado", done: "Terminado, cargador liberado",
          mBadge: "🪪 Tarjeta aceptada: la carga está autorizada. Ahora conecta el cable.",
          mPlug: { ac: "🔌 Tipo 2 conectado: corriente alterna, de 3,7 a 22 kW. Elige la potencia del cargador.",
                   dc: "⚡ Combo CCS2 conectado: corriente continua, de 50 a 350 kW. Es la carga rápida. Elige la potencia." },
          mPower: function (p) { return "🎚️ Potencia del cargador ajustada a " + p + " kW."; },
          mLimit: function (b, c) { return " El coche solo acepta " + c + " kW: el cargador de " + b + " kW no carga más rápido."; },
          mV800: function (c) { return " Supercargador Tesla V3 (unos 500 V) y coche de 800 V: el coche tiene que elevar la tensión él mismo, así que no más de unos " + c + " kW."; },
          mStart: "▶ La carga empieza. Síguela en directo en la plataforma.",
          mFull: function (p) { return "🔋 ¡Objetivo alcanzado (" + p + " %)! El cargador se detiene solo."; },
          mTaper: "📉 Por encima del 80 %, la potencia baja para proteger la batería.",
          ticket: function (e, d, c, pr) { return "🧾 Ticket: " + e + " kWh en " + d + ", o sea " + c + " € (" + pr + " €/kWh). El cargador queda libre."; },
          save: function (km, c, n) { return " 🚗 " + km + " km de autonomía: habría costado " + c + " € con " + n + "."; },
          restart: "Nueva carga", min: "min", h: "h",
          info: function (c, r) { return "Carga máx. del coche: " + c.ac + " kW en AC, " + c.dc + " kW en DC · Autonomía con batería llena: unos " + r + " km"; },
          span: function (a, b) { return "(del " + a + " % al " + b + " %)"; },
          trees: function (n) { return "≈ " + n + " árbol" + (n > 1 ? "es" : "") + " durante un año"; },
          stops: function (n) { return n === 0 ? "✅ No hace falta parar: una carga basta." : "🔌 Hacen falta unas " + n + " parada" + (n > 1 ? "s" : "") + " de carga rápida (10 → 80 %) en el camino."; },
          tripCo2: function (a, b) { return " 🌱 CO₂: " + a + " kg diésel / gasolina, " + b + " kg en eléctrico."; },
          noCharge: "ninguna carga",
          mNewCar: "🔄 Ajuste cambiado: el cargador queda libre. Pasa la tarjeta para una nueva carga.",
          tesla: " · Tesla: en Europa, se carga con un conector Combo CCS2, como en mi prueba en VEV." }
  };
  function tr() { return T[html.lang] || T.fr; }
  function L(o) { return typeof o === "string" ? o : (o[html.lang] || o.fr); }
  // nombres avec une virgule en français et en espagnol
  function num(x, d) { var v = x.toFixed(d); return html.lang === "en" ? v : v.replace(".", ","); }
  function euro(x, d) { d = d === undefined ? 2 : d; return html.lang === "en" ? (x < 0 ? "-€" + num(-x, d) : "€" + num(x, d)) : num(x, d) + " €"; }
  function money(x) { return euro(Math.round(x), 0); }
  function kw(p) { return num(p, p % 1 ? 1 : 0); }
  function fmtTime(m) {
    var t = tr();
    if (m < 60) return Math.max(0, Math.round(m)) + " " + t.min;
    var hh = Math.floor(m / 60), mm = Math.round(m % 60);
    if (mm === 60) { hh++; mm = 0; }
    return hh + " " + t.h + " " + String(mm).padStart(2, "0");
  }
  function car() { return cfg.car === "perso" ? { bat: cfg.bat, conso: cfg.conso, ac: cfg.ac, dc: cfg.dc } : CARS.filter(function (c) { return c.id === cfg.car; })[0] || CARS[0]; }
  // Bridage d'une voiture en 800 V sur un Superchargeur Tesla (voir SC_800) ; sinon pas de limite
  function boosted(kind) { return kind === "dc" && !!car().v800 && (cfg.place === "sctesla" || cfg.place === "scother"); }
  function capFor(kind) { return boosted(kind) ? SC_800 : Infinity; }
  function fuel() { return FUELS[cfg.fuel] || FUELS.diesel; }

  // ---------- La charge en direct ----------
  var state, plug, soc, energy, minutes, power, maxPower, timer, tapered, startSoc, lastCharge = null;
  function reset() {
    clearInterval(timer);
    state = "idle"; plug = null; soc = cfg.start; energy = 0; minutes = 0; power = 0; maxPower = 0; tapered = false;
    fillPowers();
  }
  function fillPowers() {
    var sel = $(".sim-power-select select");
    sel.innerHTML = "";
    if (!plug) { sel.innerHTML = "<option>—</option>"; return; }
    POWERS[plug].forEach(function (p) {
      var o = document.createElement("option");
      o.value = p; o.textContent = kw(p) + " kW";
      if (p === DEFAULT_POWER[plug]) o.selected = true;
      sel.appendChild(o);
    });
    maxPower = DEFAULT_POWER[plug];
  }
  // Puissance réelle : la plus petite entre la borne et ce que la voiture accepte, puis la baisse en DC quand la batterie se remplit
  function powerFor(s, p, kind) {
    var c = car(), m = Math.min(p, kind === "ac" ? c.ac : c.dc);
    if (kind === "ac") return s < 98 ? m : Math.min(m, 3);
    var f;
    if (s < 50) f = 1;
    else if (s < 80) f = 1 - (s - 50) / 30 * 0.6;    // 100 % -> 40 %
    else f = 0.4 - (s - 80) / 20 * 0.35;             // 40 % -> 5 %
    // En 800 V sur Superchargeur : la batterie suit sa propre courbe (celle de la voiture) et la borne la plafonne à SC_800,
    // donc palier plat jusque vers 80 %, quelle que soit la puissance affichée de la borne au-dessus de 100 kW (comme dans les essais)
    if (boosted(kind) && p > SC_800) return Math.min(SC_800, Math.max(5, c.dc * f));
    return Math.max(Math.min(5, m), m * f);
  }
  // Temps (minutes) pour aller d'un niveau à un autre avec une puissance de borne donnée
  function chargeTime(p, kind, from, to) {
    var c = car(), s = from, t = 0, dt = 0.5;
    while (s < to && t < 6000) { s += powerFor(s, p, kind) * dt / 60 / c.bat * 100; t += dt; }
    return t;
  }

  // ---------- Comparatif pour une énergie donnée (kWh) ----------
  // fuel / co2Fuel = la voiture thermique choisie (carburant et consommation du comparateur)
  function compare(e) {
    var c = car();
    var km = e / c.conso * 100, l = km / 100 * cfg.tConso;
    return { km: km, elec: e * cfg.price, home: e * cfg.home, fuel: l * (cfg.tFuel === "diesel" ? cfg.dPrice : cfg.ePrice),
             co2Fuel: l * FUELS[cfg.tFuel].co2, co2Elec: e * CO2_ELEC };
  }

  // ---------- Exports (charge et comparaison) ----------
  // À l'arrêt, on garde un relevé de la charge (les réglages peuvent changer ensuite).
  // L'export passe par l'impression du navigateur (« Enregistrer au format PDF ») : aucune bibliothèque.
  function fuelInfo() {
    var live = cfg.live && fuelLive && fuelLive.n;
    return { thermal: cfg.thermal, tFuel: cfg.tFuel, tConso: cfg.tConso, fuelPrice: cfg.tFuel === "diesel" ? cfg.dPrice : cfg.ePrice,
             city: live ? cityName(cfg.city) : null, manual: !cfg.live };
  }
  function snapshot(x) {
    var c = car(), kind = plug, r = fuelInfo();
    r.date = new Date(); r.car = cfg.car; r.bat = c.bat; r.place = cfg.place; r.plug = kind; r.pmax = maxPower;
    r.real = Math.min(maxPower, kind === "ac" ? c.ac : c.dc, capFor(kind)); r.s0 = startSoc; r.s1 = soc; r.e = energy; r.m = minutes; r.price = cfg.price; r.x = x;
    return r;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function pRow(k, v) { return "<tr><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>"; }
  function pTotal(k, v) { return "<tr class=\"pr-total\"><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>"; }
  function pCar(id, bat) {
    return id === "perso" ? L({ fr: "Voiture personnalisée", en: "Custom car", es: "Coche personalizado" }) + " (" + kw(bat) + " kWh)"
                          : L((CARS.filter(function (c) { return c.id === id; })[0] || CARS[0]).n);
  }
  function pThermal(r) {
    var th = THERMALS.filter(function (t) { return t.id === r.thermal; })[0] || THERMALS[0];
    return (th.id === "perso" ? L({ fr: "Thermique", en: "Fuel car", es: "Coche de combustión" }) : L(th.n) + (th.v ? " " + th.v : "")) +
           " (" + L(FUELS[r.tFuel].n).toLowerCase() + ", " + lPer100(r.tConso) + ")";
  }
  function pFuel(r) {
    var src = r.manual ? L({ fr: "prix saisi à la main", en: "price entered by hand", es: "precio introducido a mano" })
            : r.city ? L({ fr: "moyenne des stations autour de " + r.city + ", en direct", en: "average of the stations around " + r.city + ", live", es: "media de las estaciones alrededor de " + r.city + ", en directo" })
            : L({ fr: "prix par défaut", en: "default price", es: "precio por defecto" });
    return euro(r.fuelPrice, 3) + "/L (" + src + ")";
  }
  function pPlace(id) { return L(PLACES.filter(function (p) { return p.id === id; })[0].n); }
  // Imprime un rapport : titre, date, corps (tableaux), note des sources ; le nom de fichier proposé est le titre de la page
  var printBox = null;
  function printReport(title, fileWord, date, body, note) {
    var lang = html.lang || "fr", pad = function (n) { return String(n).padStart(2, "0"); };
    var when = date.toLocaleString(lang === "en" ? "en-GB" : lang === "es" ? "es-ES" : "fr-FR", { dateStyle: "long", timeStyle: "short" });
    var url = location.href.split("#")[0].split("?")[0];
    printBox = printBox || document.body.appendChild(Object.assign(document.createElement("div"), { className: "sim-print" }));
    printBox.innerHTML = "<h1>" + esc(title) + "</h1><p class=\"pr-date\">" + esc(when) + "</p>" + body +
      "<p class=\"pr-note\">" + esc(note + " " + L({ fr: "Sources des prix et des chiffres : ", en: "Sources of prices and figures: ", es: "Fuentes de los precios y las cifras: " }) + url + "#sources") + "</p>";
    var old = document.title;
    document.title = fileWord + " " + date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " + pad(date.getHours()) + "h" + pad(date.getMinutes());
    document.body.classList.add("printing");
    var done = function () { document.body.classList.remove("printing"); document.title = old; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 1000);   // si « afterprint » n'arrive pas (certains téléphones)
  }
  var NOTE_CO2 = { fr: "CO₂ : environ 50 g par kWh d’électricité en France.", en: "CO₂: about 50 g per kWh of electricity in France.", es: "CO₂: unos 50 g por kWh de electricidad en Francia." };
  // Rapport d'une charge (bouton « Exporter la charge »)
  function exportCharge() {
    var r = lastCharge; if (!r) return;
    var x = r.x, saved = x.fuel - x.elec, co2 = x.co2Fuel - x.co2Elec;
    var body =
      "<h2>🔋 " + esc(L({ fr: "La charge", en: "The charge", es: "La carga" })) + "</h2><table>" +
      pRow(L({ fr: "Voiture", en: "Car", es: "Coche" }), pCar(r.car, r.bat)) +
      pRow(L({ fr: "Lieu de charge", en: "Charging place", es: "Lugar de carga" }), pPlace(r.place)) +
      pRow(L({ fr: "Prise", en: "Plug", es: "Conector" }), (r.plug === "dc" ? "Combo CCS2 (DC)" : "Type 2 (AC)") + " · " +
          L({ fr: "borne ", en: "charger ", es: "cargador " }) + kw(r.pmax) + " kW, " + L({ fr: "max réel ", en: "real max ", es: "máx. real " }) + kw(r.real) + " kW") +
      pRow(L({ fr: "Batterie", en: "Battery", es: "Batería" }), Math.round(r.s0) + " % → " + Math.round(r.s1) + " %") +
      pRow(L({ fr: "Énergie", en: "Energy", es: "Energía" }), num(r.e, 1) + " kWh") +
      pRow(L({ fr: "Durée", en: "Duration", es: "Duración" }), fmtTime(r.m)) +
      pRow(L({ fr: "Prix du kWh", en: "Price per kWh", es: "Precio del kWh" }), euro(r.price) + "/kWh") +
      pTotal(L({ fr: "Coût de la charge", en: "Cost of the charge", es: "Coste de la carga" }), euro(x.elec)) + "</table>" +
      "<h2>⚖️ " + esc(L({ fr: "Comparé à une voiture thermique", en: "Compared with a fuel car", es: "Comparado con un coche de combustión" })) + "</h2><table>" +
      pRow(L({ fr: "Autonomie ajoutée", en: "Range added", es: "Autonomía añadida" }), "≈ " + Math.round(x.km) + " km") +
      pRow(L({ fr: "Voiture thermique", en: "Fuel car", es: "Coche de combustión" }), pThermal(r)) +
      pRow(L({ fr: "Prix du carburant", en: "Fuel price", es: "Precio del combustible" }), pFuel(r)) +
      pRow(L({ fr: "Mêmes km en thermique", en: "Same km with fuel", es: "Mismos km con combustible" }), euro(x.fuel)) +
      pTotal(saved >= 0 ? L({ fr: "Économie", en: "Savings", es: "Ahorro" }) : L({ fr: "Surcoût", en: "Extra cost", es: "Sobrecoste" }), euro(Math.abs(saved))) +
      pRow("CO₂", num(x.co2Fuel, 1) + " kg " + L({ fr: "en thermique", en: "with fuel", es: "con combustible" }) + ", " + num(x.co2Elec, 1) + " kg " +
          L({ fr: "en électrique", en: "electric", es: "en eléctrico" }) + " → " + num(Math.max(0, co2), 1) + " kg " + L({ fr: "évités", en: "avoided", es: "evitados" })) +
      "</table>";
    printReport("🧾 " + L({ fr: "Rapport de charge", en: "Charging report", es: "Informe de carga" }), L({ fr: "Charge", en: "Charge", es: "Carga" }), r.date, body,
      L({ fr: "Charge simulée : les valeurs des voitures (batterie, consommation, puissance) sont approximatives.", en: "Simulated charge: car values (battery, consumption, power) are approximate.", es: "Carga simulada: los valores de los coches (batería, consumo, potencia) son aproximados." }) + " " + L(NOTE_CO2));
  }
  // Rapport de la comparaison (bouton « Exporter la comparaison ») : mêmes calculs que le bandeau
  function exportCmp() {
    var c = car(), r = fuelInfo(), m = compare(cfg.km / 100 * c.conso);
    var homeYear = (m.fuel - m.home) * 12, pubYear = (m.fuel - m.elec) * 12, co2 = (m.co2Fuel - m.co2Elec) * 12;
    var perMonth = L({ fr: " / mois", en: " / month", es: " / mes" }), perYear = L({ fr: " / an", en: " / year", es: " / año" });
    var gain = function (v, k) { return pTotal(L(k) + (v < 0 ? " (" + L({ fr: "surcoût", en: "extra cost", es: "sobrecoste" }) + ")" : ""), money(Math.abs(v))); };
    var body =
      "<h2>🚗 " + esc(L({ fr: "Tes réglages", en: "Your settings", es: "Tus ajustes" })) + "</h2><table>" +
      pRow(L({ fr: "Voiture électrique", en: "Electric car", es: "Coche eléctrico" }), pCar(cfg.car, c.bat) + " · " + num(c.conso, c.conso % 1 ? 1 : 0) + " kWh/100 km") +
      pRow(L({ fr: "Voiture thermique", en: "Fuel car", es: "Coche de combustión" }), pThermal(r)) +
      pRow(L({ fr: "Ville", en: "City", es: "Ciudad" }), cityName(cfg.city)) +
      pRow(L({ fr: "Prix du carburant", en: "Fuel price", es: "Precio del combustible" }), pFuel(r)) +
      pRow(L({ fr: "Distance", en: "Distance", es: "Distancia" }), cfg.km + " km" + perMonth) +
      pRow(L({ fr: "Électricité à la maison", en: "Electricity at home", es: "Electricidad en casa" }), euro(cfg.home) + "/kWh (" + pPlace("home").replace(/^\S+\s/, "") + ")") +
      pRow(L({ fr: "Électricité à la borne choisie", en: "Electricity at the chosen charger", es: "Electricidad en el cargador elegido" }), euro(cfg.price) + "/kWh (" + pPlace(cfg.place).replace(/^\S+\s/, "") + ")") +
      "</table>" +
      "<h2>💶 " + esc(L({ fr: "Ce que tu paies chaque mois", en: "What you pay each month", es: "Lo que pagas cada mes" })) + "</h2><table>" +
      pRow(L({ fr: "En thermique", en: "With fuel", es: "Con combustible" }), money(m.fuel) + perMonth) +
      pRow(L({ fr: "En électrique, à la maison", en: "Electric, at home", es: "En eléctrico, en casa" }), money(m.home) + perMonth) +
      pRow(L({ fr: "En électrique, à la borne choisie", en: "Electric, at the chosen charger", es: "En eléctrico, en el cargador elegido" }), money(m.elec) + perMonth) +
      "</table>" +
      "<h2>🌱 " + esc(L({ fr: "Ce que tu économises", en: "What you save", es: "Lo que ahorras" })) + "</h2><table>" +
      gain(homeYear, { fr: "Par an, en chargeant à la maison", en: "Per year, charging at home", es: "Al año, cargando en casa" }) +
      gain(homeYear * 5, { fr: "Sur 5 ans, en chargeant à la maison", en: "Over 5 years, charging at home", es: "En 5 años, cargando en casa" }) +
      gain(pubYear, { fr: "Par an, seulement à la borne choisie", en: "Per year, only at the chosen charger", es: "Al año, solo en el cargador elegido" }) +
      pRow(L({ fr: "CO₂ évité", en: "CO₂ avoided", es: "CO₂ evitado" }), (co2 >= 1000 ? num(co2 / 1000, 1) + " t" : Math.round(Math.max(0, co2)) + " kg") + perYear +
          " (≈ " + Math.max(1, Math.round(co2 / TREE)) + " " + L({ fr: "arbres", en: "trees", es: "árboles" }) + ")") +
      "</table>";
    printReport("⚖️ " + L({ fr: "Comparaison électrique / thermique", en: "Electric / fuel comparison", es: "Comparación eléctrico / combustión" }), L({ fr: "Comparaison", en: "Comparison", es: "Comparación" }), new Date(), body,
      L({ fr: "Les valeurs des voitures sont approximatives ; les vrais prix varient selon l’opérateur, l’abonnement et l’heure. Un arbre absorbe environ 25 kg de CO₂ par an.",
          en: "Car values are approximate; real prices vary with the operator, the subscription and the time of day. A tree absorbs about 25 kg of CO₂ per year.",
          es: "Los valores de los coches son aproximados; los precios reales varían según el operador, la suscripción y la hora. Un árbol absorbe unos 25 kg de CO₂ al año." }) + " " + L(NOTE_CO2));
  }

  function say(msg) { var m = $(".sim-msg"); m.textContent = msg; m.classList.toggle("on", !!msg); }

  function render() {
    var t = tr();
    var sim = $(".sim");
    sim.dataset.state = state; sim.dataset.plug = plug || "";
    // le coût de la charge et le comparateur n'apparaissent qu'une fois une charge simulée
    $("#simulateur .sim-compare").hidden = !cfg.simDone;
    $("#comparateur").hidden = !simLaunched;
    $(".sim-status").textContent = { idle: t.idle, auth: t.auth, plugged: t.plugged, charging: t.charging, full: t.full, done: t.done }[state];
    $(".sim-power").textContent = (state === "charging" ? num(power, power < 10 ? 1 : 0) : "0") + " kW";
    $(".sim-energy").textContent = num(energy, 1) + " kWh";
    $(".sim-soc").textContent = Math.floor(soc) + " %";
    $(".sim-time").textContent = fmtTime(minutes);
    $(".sim-power-select select").disabled = !plug || state === "done";
    // tant qu'aucune énergie n'est chargée, on montre la charge prévue (batterie au départ → objectif)
    var planned = energy <= 0, c0 = car();
    var x = compare(planned ? c0.bat * (cfg.target - cfg.start) / 100 : energy);
    var plan = planned ? L({ fr: "prévu ", en: "planned ", es: "previsto " }) + t.span(cfg.start, cfg.target) : "";
    // en haut (simulateur) : uniquement l'électrique
    // à la maison, le prix « maison » est le prix de la charge : on retire la ligne « maison »
    var atHome = cfg.place === "home", sc = $("#simulateur .sim-compare");
    $$("#simulateur .sim-not-home").forEach(function (el) { el.hidden = atHome; });
    $(".cmp-km").textContent = Math.round(x.km) + " km";
    $(".cmp-plan").textContent = plan;
    $(".cmp-elec").textContent = euro(x.elec);
    $(".cmp-home").textContent = euro(x.home);
    $(".cmp-co2").textContent = num(x.co2Elec, 1) + " kg";
    var maxE = Math.max(x.elec, x.home, 0.01);
    $(".cmp-bar-elec").style.width = (x.elec / maxE * 100) + "%";
    $(".cmp-bar-home").style.width = (x.home / maxE * 100) + "%";
    // en bas (comparateur, onglet « Cette charge ») : la même charge comparée au thermique
    $(".b-km").textContent = Math.round(x.km) + " km";
    $(".b-plan").textContent = plan;
    $(".b-elec").textContent = euro(x.elec);
    $(".b-home").textContent = euro(x.home);
    $(".cmp-fuel-name").textContent = thermalName();
    $(".cmp-fuel").textContent = euro(x.fuel);
    $(".cmp-save").textContent = euro(x.fuel - x.elec);
    $(".cmp-save").classList.toggle("neg", x.fuel - x.elec < 0);
    $(".b-co2").textContent = num(x.co2Fuel, 1) + " kg → " + num(x.co2Elec, 1) + " kg";
    var max = Math.max(x.fuel, x.elec, x.home, 0.01);
    $(".cmp-bar-fuel").style.width = (x.fuel / max * 100) + "%";
    $(".cmp-bar-fuel").classList.toggle("diesel", cfg.tFuel === "diesel");
    $(".b-bar-elec").style.width = (x.elec / max * 100) + "%";
    $(".b-bar-home").style.width = (x.home / max * 100) + "%";
    $(".sim-bat").setAttribute("width", (56 * soc / 100).toFixed(1));
    $(".sim-screen-text").textContent =
      state === "idle" ? "--" : state === "auth" ? "OK" : state === "plugged" ? plug.toUpperCase() :
      state === "charging" ? Math.round(power) + "kW" : "✓";
    var can = { badge: state === "idle" || state === "done", plug: state === "auth", start: state === "plugged", stop: state === "charging" || state === "full", pdf: state === "done" && !!lastCharge, cmpx: true };
    var pdf = $(".sim-pdf"); if (pdf) pdf.hidden = !can.pdf;
    // une seule prise : celle du lieu de charge choisi (AC à la maison et aux bornes AC, DC pour la charge rapide ; les deux avec « Mon prix »)
    var kind = placeKind();
    $$('.sim-btn[data-plug]').forEach(function (b) { b.hidden = !!kind && b.dataset.plug !== kind; });
    var hint = $(".sim-plug-hint"); if (hint) hint.hidden = !kind;
    $$(".sim-btn").forEach(function (b) { b.disabled = !can[b.dataset.act]; });
    $$(".sim-steps li").forEach(function (li) { li.classList.toggle("sim-current", !!can[li.dataset.step]); });
    var badge = $('[data-act="badge"]');
    if (state === "done") { badge.dataset.restart = "1"; badge.setAttribute("data-label", t.restart); }
    else delete badge.dataset.restart;
    renderCards();
  }

  function tick() {
    var speed = parseInt($(".sim-speed-sel").value, 10);   // minutes simulées par minute réelle
    var dtMin = speed * 0.1 / 60;                          // un tick = 0,1 s réelle
    var c = car();
    power = powerFor(soc, maxPower, plug);
    energy += power * dtMin / 60;
    soc = Math.min(100, cfg.start + energy / c.bat * 100);
    minutes += dtMin;
    if (!tapered && soc >= 80 && plug === "dc" && cfg.target > 80) { tapered = true; say(tr().mTaper); }
    if (soc >= cfg.target) {
      clearInterval(timer); state = "full"; power = 0;
      soc = cfg.target; energy = c.bat * (cfg.target - cfg.start) / 100;
      say(tr().mFull(cfg.target));
    }
    render();
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest(".sim-btn");
    if (!b || b.disabled) return;
    var act = b.dataset.act, t = tr();
    if (act === "pdf") { exportCharge(); return; }
    if (act === "cmpx") { exportCmp(); return; }
    if (act === "badge") {
      if (state === "done") reset();
      state = "auth"; say(t.mBadge);
    } else if (act === "plug") {
      plug = b.dataset.plug;
      state = "plugged"; fillPowers();
      say(t.mPlug[plug] + limitNote());
    } else if (act === "start") {
      startSoc = soc;   // batterie au départ, pour le rapport PDF
      if (soc >= cfg.target) { say(t.mFull(cfg.target)); state = "full"; render(); return; }
      state = "charging"; say(t.mStart + limitNote());
      simLaunched = true;
      clearInterval(timer); timer = setInterval(tick, 100);
    } else if (act === "stop") {
      clearInterval(timer);
      var x = compare(energy);
      state = "done"; power = 0;
      lastCharge = snapshot(x);
      cfg.simDone = true; saveCfg();
      say(t.ticket(num(energy, 1), fmtTime(minutes), num(x.elec, 2), num(cfg.price, 2)) + t.save(Math.round(x.km), num(x.fuel, 2), thermalName()));
    }
    render();
  });
  // La voiture limite la puissance ?
  function limitNote() {
    if (!plug) return "";
    var lim = plug === "ac" ? car().ac : car().dc;
    if (boosted(plug) && maxPower > SC_800) return tr().mV800(kw(SC_800));
    return maxPower > lim ? tr().mLimit(kw(maxPower), kw(lim)) : "";
  }
  $(".sim-power-select select").addEventListener("change", function (e) {
    maxPower = parseFloat(e.target.value);
    say(tr().mPower(kw(maxPower)) + limitNote());
    if (state === "charging") power = powerFor(soc, maxPower, plug);
    render();
  });

  // ---------- Réglages ----------
  // Menu des voitures par groupes : marques européennes, asiatiques, puis Tesla et le reste
  // Deux menus « Voiture » (simulateur et comparateur) : même liste, même choix
  function fillCars() {
    var opts = GROUPS.map(function (gr) {
      return '<optgroup label="' + L(gr.n) + '">' + CARS.filter(function (c) { return c.g === gr.g; }).map(function (c) {
        return '<option value="' + c.id + '">' + L(c.n) + "</option>";
      }).join("") + "</optgroup>";
    }).join("");
    $$(".set-car").forEach(function (sel) { sel.innerHTML = opts; });
    if (!CARS.some(function (c) { return c.id === cfg.car; })) cfg.car = "moyenne";
    $$(".set-car").forEach(function (sel) { sel.value = cfg.car; });
  }
  function carEntry() { return CARS.filter(function (c) { return c.id === cfg.car; })[0] || CARS[0]; }
  function paintSettings() {
    var c = car();
    $(".set-bat").value = c.bat; $(".set-conso").value = c.conso; $(".set-maxac").value = c.ac; $(".set-maxdc").value = c.dc;
    $$(".set-custom").forEach(function (l) { l.hidden = cfg.car !== "perso"; });
    $(".set-start").value = cfg.start; $(".out-start").textContent = cfg.start + " %";
    $(".set-target").value = cfg.target; $(".out-target").textContent = cfg.target + " %";
    $$(".set-car").forEach(function (sel) { sel.value = cfg.car; });
    paintKwh();
    $$(".set-city").forEach(function (sel) {
      if (!sel.options.length) sel.innerHTML = CITIES.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("");
      sel.value = cfg.city; if (!sel.value) { cfg.city = "nice"; sel.value = "nice"; }
    });
    $$(".set-km, .set-km2").forEach(function (r) { r.value = cfg.km; });
    $$(".out-km").forEach(function (o) { o.textContent = cfg.km + " km"; });
    paintFuelLive();
    $(".set-dprice").value = cfg.dPrice; $(".set-eprice").value = cfg.ePrice;
    paintThermal();
    $(".set-km").value = cfg.km; $(".out-km").textContent = cfg.km + " km";
    $(".set-trip").value = cfg.trip; $(".set-tripkm").value = cfg.tripKm;
    $(".set-trip-custom").hidden = cfg.trip !== "custom";
    var e = carEntry();
    var CHIPS = [
      ["🔋", { fr: "Batterie", en: "Battery", es: "Batería" }, num(c.bat, c.bat % 1 ? 1 : 0) + " kWh"],
      ["📉", { fr: "Consommation", en: "Consumption", es: "Consumo" }, num(c.conso, c.conso % 1 ? 1 : 0) + " kWh/100 km"],
      ["🛣️", { fr: "Autonomie (batterie pleine)", en: "Range (full battery)", es: "Autonomía (batería llena)" }, "≈ " + Math.round(c.bat / c.conso * 100) + " km"],
      ["🔌", { fr: "Charge max en AC", en: "Max AC charging", es: "Carga máx. en AC" }, kw(c.ac) + " kW"],
      ["⚡", { fr: "Charge max en DC", en: "Max DC charging", es: "Carga máx. en DC" }, kw(c.dc) + " kW"]
    ];
    $(".set-info").innerHTML = '<span class="ci-name">' + (e.g === "perso" ? L({ fr: "Ma voiture", en: "My car", es: "Mi coche" }) : L(e.n)) + "</span>" +
      CHIPS.map(function (x) { return '<span class="ci"><span class="ci-l">' + x[0] + " " + L(x[1]) + '</span><b>' + x[2] + "</b></span>"; }).join("") +
      (e.g === "tesla" ? '<span class="ci-note">' + tr().tesla.replace(/^ · /, "") + "</span>" : "");
    $(".sim-car-name").textContent = e.g === "perso" ? L({ fr: "Ma voiture", en: "My car", es: "Mi coche" }) : L(e.n);
    $(".sim").dataset.brand = e.g;
    // les menus déroulants ne peuvent pas cacher les traductions : on écrit le texte dans la bonne langue
    var trip = $(".set-trip");
    trip.querySelector('[value="30"]').textContent = L({ fr: "Aller-retour au lycée (30 km)", en: "Return trip to school (30 km)", es: "Ida y vuelta al instituto (30 km)" });
    trip.querySelector('[value="custom"]').textContent = L({ fr: "Autre distance…", en: "Other distance…", es: "Otra distancia…" });
  }
  // Menu « voiture thermique » : modèle, carburant et consommation
  function paintThermal() {
    var sel = $(".set-thermal");
    sel.innerHTML = THERMALS.map(function (t) {
      var lab = t.id === "perso" ? L(t.n) : L(t.n) + (t.v ? " " + t.v : "") + " · " + L(FUELS[t.f].n).toLowerCase() + " · " + lPer100(t.c);
      return '<option value="' + t.id + '">' + lab + "</option>";
    }).join("");
    sel.value = cfg.thermal;
    $(".set-tfuel").innerHTML = ["essence", "diesel"].map(function (f) { return '<option value="' + f + '">' + L(FUELS[f].n) + "</option>"; }).join("");
    $(".set-tfuel").value = cfg.tFuel;
    $(".set-tcustom").hidden = cfg.thermal !== "perso";
    if (document.activeElement !== $(".set-tconso")) $(".set-tconso").value = cfg.tConso;
  }
  function thermalName() {
    var t = thermalEntry();
    return t.id === "perso" ? L({ fr: "une thermique " + L(FUELS[cfg.tFuel].n).toLowerCase() + " à " + lPer100(cfg.tConso), en: "a " + L(FUELS[cfg.tFuel].n).toLowerCase() + " car at " + lPer100(cfg.tConso), es: "un coche de " + L(FUELS[cfg.tFuel].n).toLowerCase() + " a " + lPer100(cfg.tConso) })
                            : L(t.n) + (t.v ? " " + t.v : "") + " (" + L(FUELS[t.f].n).toLowerCase() + ")";
  }
  var PLACE_PLUG = { home: "ac", acpub: "ac", dcville: "dc", dcauto: "dc", electra: "dc", electrab: "dc", sctesla: "dc", scother: "dc" };   // « Mon prix » : pas de type imposé
  function placeKind() { return PLACE_PLUG[cfg.place] || null; }
  function defPrice(id) { return PLACES.filter(function (x) { return x.id === id; })[0].price; }
  // Panneau « Prix du kWh » : une ligne par lieu, le bouton rond choisit le lieu, le champ modifie le prix
  function paintKwh() {
    var box = $(".kwh-list");
    if (!box.children.length) box.innerHTML = PLACES.map(function (p) {
      return '<label class="kwh-row"><input type="radio" name="kwh-place" class="kwh-radio" value="' + p.id + '"><span class="kwh-name"></span>' +
             '<span class="kwh-val"><input autocomplete="off" type="number" class="kwh-in" data-id="' + p.id + '" min="0" max="2" step="0.01"> €/kWh</span></label>';
    }).join("");
    $$(".kwh-row").forEach(function (row, i) {
      var p = PLACES[i], r = row.querySelector(".kwh-radio"), n = row.querySelector(".kwh-in");
      row.querySelector(".kwh-name").textContent = L(p.n);
      r.checked = cfg.place === p.id; row.classList.toggle("kwh-on", r.checked);
      if (document.activeElement !== n) n.value = cfg.prices[p.id];
      n.classList.toggle("kwh-edited", cfg.prices[p.id] !== p.price);
    });
  }
  function readNum(el, min, max, def) {
    var v = parseFloat(String(el.value).replace(",", "."));
    if (isNaN(v)) return def;
    return Math.min(max, Math.max(min, v));
  }
  function onSetting(e) {
    var el = e.target;
    if (!el.matches || !el.matches("input, select") || el.matches(".sim-speed-sel, .sim-power-select select")) return;
    if (el.matches(".set-car")) {
      cfg.car = el.value;
      var c = CARS.filter(function (x) { return x.id === cfg.car; })[0];
      if (cfg.car !== "perso" && c) { cfg.bat = c.bat; cfg.conso = c.conso; cfg.ac = c.ac; cfg.dc = c.dc; }
      applyTwin(true);
    }
    if (el.matches(".set-bat")) cfg.bat = readNum(el, 15, 130, 60);
    if (el.matches(".set-conso")) cfg.conso = readNum(el, 10, 35, 16);
    if (el.matches(".set-maxac")) cfg.ac = readNum(el, 3, 22, 11);
    if (el.matches(".set-maxdc")) cfg.dc = readNum(el, 20, 350, 150);
    if (el.matches(".set-start")) { cfg.start = +el.value; if (cfg.target <= cfg.start) cfg.target = Math.min(100, cfg.start + 5); }
    if (el.matches(".set-target")) { cfg.target = +el.value; if (cfg.target <= cfg.start) cfg.start = Math.max(0, cfg.target - 5); }
    if (el.matches(".kwh-radio")) cfg.place = el.value;
    if (el.matches(".kwh-in")) cfg.prices[el.dataset.id] = readNum(el, 0, 2, defPrice(el.dataset.id));
    cfg.price = cfg.prices[cfg.place]; cfg.home = cfg.prices.home;
    if (el.matches(".set-dprice, .set-eprice")) { cfg.live = false; fuelLive = null; }
    if (el.matches(".set-city")) { cfg.city = el.value; cfg.live = true; fuelLive = null; fetchFuel(); }
    if (el.matches(".set-dprice")) cfg.dPrice = readNum(el, 0.5, 4, 1.7);
    if (el.matches(".set-thermal")) { pickThermal(el.value); cfg.thermalPicked = true; }
    if (el.matches(".set-tfuel")) { cfg.tFuel = el.value; cfg.thermal = "perso"; cfg.thermalPicked = true; }
    if (el.matches(".set-tconso")) { cfg.tConso = readNum(el, 2, 20, 6.5); cfg.thermal = "perso"; cfg.thermalPicked = true; }
    if (el.matches(".set-eprice")) cfg.ePrice = readNum(el, 0.5, 4, 1.8);
    if (el.matches(".set-km, .set-km2")) cfg.km = +el.value;
    if (el.matches(".set-trip")) cfg.trip = el.value;
    if (el.matches(".set-tripkm")) cfg.tripKm = readNum(el, 1, 5000, 100);
    saveCfg();
    // la batterie de départ ne change qu'entre deux charges
    // changer de voiture (ou de batterie au départ) pendant une charge : la borne s'arrête et on recommence
    var resets = el.matches(".kwh-radio, .set-car, .set-bat, .set-conso, .set-maxac, .set-maxdc, .set-start");
    if (resets && state !== "idle") { reset(); say(tr().mNewCar); }
    else if (state === "idle") soc = cfg.start;
    // ne pas réécrire le champ qu'on est en train de taper
    var typing = el.matches("input[type=number]") ? el : null, keep = typing ? typing.value : null;
    paintSettings();
    if (typing) typing.value = keep;
    render(); renderMonth(); renderTimes(); renderTrip();
  }
  // Tout réinitialiser : réglages, prix et onglets reviennent à l'état du premier démarrage (la langue et le thème sont gardés)
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".reset-all")) return;
    try {
      Object.keys(localStorage).filter(function (k) { return k === "sim-cfg" || k.indexOf("sim-tab-") === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    } catch (err) {}
    location.reload();
  });
  root.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".kwh-reset")) return;
    PLACES.forEach(function (p) { cfg.prices[p.id] = p.price; });
    cfg.price = cfg.prices[cfg.place]; cfg.home = cfg.prices.home; saveCfg();
    paintKwh(); render(); renderMonth(); renderTimes(); renderTrip();
  });
  root.addEventListener("input", onSetting);
  root.addEventListener("change", function (e) { if (e.target.matches && e.target.matches("select")) onSetting(e); });

  // ---------- Prix du carburant en direct (open data de l'État : prix-carburants.gouv.fr) ----------
  // Prix réels du jour : moyenne des stations à moins de 10 km du centre de la ville choisie.
  var simLaunched = false;   // une charge a été lancée pendant cette visite : le comparateur peut s'ouvrir
  var fuelLive = null, fuelBusy = false;
  function getJSON(params) {
    var q = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    return fetch(FUEL_API + "?" + q).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function fetchFuel() {
    var dep = cfg.city, c = city(dep);
    if (!c) return;
    fuelBusy = true; paintFuelLive(); renderVerdict();
    getJSON({ where: "within_distance(geom, geom'POINT(" + c[2] + " " + c[3] + ")', " + RADIUS_KM + "km)", select: "avg(gazole_prix) as g, min(gazole_prix) as gmin, count(gazole_prix) as gn, avg(sp98_prix) as sp98, min(sp98_prix) as sp98min, count(sp98_prix) as sp98n, avg(e10_prix) as e10, min(e10_prix) as e10min, count(e10_prix) as e10n, avg(sp95_prix) as sp95, count(*) as n, max(gazole_maj) as maj", limit: 1 }).then(function (d) {
      var a = (d.results || [])[0];
      fuelBusy = false;
      if (dep !== cfg.city || !cfg.live) return;   // la ville a changé entre-temps, ou prix saisis à la main
      if (!a || !a.n || !(a.g || a.e10 || a.sp95)) { fuelLive = { none: true }; defaultFuel(); return; }
      fuelLive = { n: a.n, maj: a.maj || "", where: cityName(dep),
                   pump: [["gazole", a.g, a.gmin, a.gn], ["sp98", a.sp98, a.sp98min, a.sp98n], ["e10", a.e10, a.e10min, a.e10n]] };
      if (a.g) cfg.dPrice = Math.round(a.g * 1000) / 1000;
      if (a.e10 || a.sp95) cfg.ePrice = Math.round((a.e10 || a.sp95) * 1000) / 1000;
      saveCfg();
      paintSettings(); render(); renderMonth(); renderTimes(); renderTrip();
    }).catch(function () {
      fuelBusy = false;
      if (dep !== cfg.city || !cfg.live) return;
      fuelLive = { error: true }; defaultFuel();
    });
  }
  function defaultFuel() {
    cfg.dPrice = FUELS.diesel.price; cfg.ePrice = FUELS.essence.price; saveCfg();
    paintSettings(); render(); renderMonth(); renderTimes(); renderTrip();
  }
  function paintFuelLive() {
    var box = $(".fuel-live"); if (!box) return;
    var f = fuelLive, txt, btn = false;
    if (!cfg.live) { txt = L({ fr: "✏️ Prix du carburant saisis à la main.", en: "✏️ Fuel prices entered by hand.", es: "✏️ Precios del combustible introducidos a mano." }); btn = true; }
    else if (fuelBusy) txt = L({ fr: "⏳ Recherche des prix à la pompe…", en: "⏳ Looking up pump prices…", es: "⏳ Buscando los precios en el surtidor…" });
    else if (!f) txt = "";
    else if (f.error) txt = L({ fr: "⚠️ Prix en direct indisponibles pour l’instant : valeurs par défaut.", en: "⚠️ Live prices unavailable right now: using default values.", es: "⚠️ Precios en directo no disponibles por ahora: valores por defecto." });
    else if (f.none) txt = L({ fr: "⚠️ Aucune station trouvée autour de cette ville : valeurs par défaut.", en: "⚠️ No station found around this city: using default values.", es: "⚠️ No se encontró ninguna estación alrededor de esta ciudad: valores por defecto." });
    else {
      var date = f.maj ? new Date(f.maj).toLocaleDateString(html.lang === "en" ? "en-GB" : html.lang, { day: "numeric", month: "long" }) : "";
      var st = f.n + " " + L(f.n > 1 ? { fr: "stations", en: "stations", es: "estaciones" } : { fr: "station", en: "station", es: "estación" });
      txt = L({ fr: "📍 Prix réels à la pompe, ", en: "📍 Real pump prices, ", es: "📍 Precios reales en el surtidor, " }) + f.where + " (" + L({ fr: "moyenne de ", en: "average of ", es: "media de " }) + st + L({ fr: " à moins de ", en: " within ", es: " a menos de " }) + RADIUS_KM + " km)" +
            (date ? L({ fr: ", mis à jour le ", en: ", updated ", es: ", actualizado el " }) + date : "") + L({ fr: " · source : prix-carburants.gouv.fr", en: " · source: prix-carburants.gouv.fr", es: " · fuente: prix-carburants.gouv.fr" });
    }
    box.textContent = txt;
    if (btn) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "fuel-live-btn";
      b.textContent = L({ fr: "Reprendre les prix en direct", en: "Use live prices again", es: "Volver a los precios en directo" });
      b.addEventListener("click", function () { cfg.live = true; saveCfg(); fetchFuel(); });
      box.appendChild(document.createTextNode(" ")); box.appendChild(b);
    }
  }

  // ---------- Coût aux 100 km, CO₂, temps, autonomie ----------
  function renderCards() {
    var c = car(), t = tr(), x = compare(c.conso);   // 100 km = « conso » kWh
    $(".c100").innerHTML = "⚡ " + euro(x.elec) + (cfg.place === "home" ? "" : "<br>🏠 " + euro(x.home));   // à la maison : même prix, une seule ligne
    $(".bc100").innerHTML = "⛽ " + euro(x.fuel) + "<br>⚡ " + euro(x.elec) + "<br>🏠 " + euro(x.home);
    var year = compare(cfg.km * 12 / 100 * c.conso), saved = year.co2Fuel - year.co2Elec;
    $(".cco2").innerHTML = "<b>" + num(saved / 1000, 1) + " t</b><br>" + t.trees(Math.max(1, Math.round(saved / TREE)));
    var p = plug ? maxPower : DEFAULT_POWER.dc, kind = plug || "dc";
    var real = Math.min(p, kind === "ac" ? c.ac : c.dc, capFor(kind));
    $(".ctime").innerHTML = "<b>" + fmtTime(c.conso / real * 60) + "</b> (" + kw(real) + " kW)";
    $(".crange").innerHTML = "<b>≈ " + Math.round(c.bat / c.conso * 100) + " km</b><br>" + kw(c.bat) + " kWh";
  }

  // ---------- Par mois / an / 5 ans ----------
  function renderMonth() {
    var c = car(), m = compare(cfg.km / 100 * c.conso);
    $(".m-fuel").textContent = money(m.fuel);
    $(".m-elec").textContent = money(m.elec);
    $(".m-home").textContent = money(m.home);
    [[1, "1"], [12, "12"], [60, "60"]].forEach(function (k) {
      $(".s-b" + k[1]).textContent = money((m.fuel - m.elec) * k[0]);
      $(".s-b" + k[1]).classList.toggle("neg", m.fuel - m.elec < 0);
      $(".s-h" + k[1]).textContent = money((m.fuel - m.home) * k[0]);
      var co2 = (m.co2Fuel - m.co2Elec) * k[0];
      $(".s-c" + k[1]).textContent = co2 >= 1000 ? num(co2 / 1000, 1) + " t" : Math.round(co2) + " kg";
    });
    renderCards();
    renderVerdict();
  }

  // ---------- Prix au litre à la pompe dans la ville choisie (gazole, SP98, E10) ----------
  function perLitre(x) { return html.lang === "en" ? "€" + num(x, 3) + "/L" : num(x, 3) + " €/L"; }
  function renderPump(where) {
    var box = $(".v-pump"); if (!box) return;
    var f = cfg.live ? fuelLive : null;
    box.hidden = !(cfg.live && (fuelBusy || (f && f.pump)));
    if (box.hidden) return;
    $(".v-pump-where").textContent = where;
    var date = f && f.maj && !fuelBusy ? new Date(f.maj).toLocaleDateString(html.lang === "en" ? "en-GB" : html.lang, { day: "numeric", month: "long" }) : "";
    $(".v-pump-date").textContent = date ? L({ fr: "mis à jour le ", en: "updated ", es: "actualizado el " }) + date : "";
    ["gazole", "sp98", "e10"].forEach(function (id) {
      var tile = $('.v-pump-grid [data-fuel="' + id + '"]');
      var p = f && f.pump && !fuelBusy ? f.pump.filter(function (x) { return x[0] === id; })[0] : null;
      var ok = p && p[1];
      tile.querySelector(".p-avg").textContent = fuelBusy ? "…" : ok ? perLitre(p[1]) : L({ fr: "pas vendu ici", en: "not sold here", es: "no se vende aquí" });
      tile.querySelector(".p-min").textContent = ok && p[2] ? L({ fr: "dès ", en: "from ", es: "desde " }) + perLitre(p[2]) : "";
      tile.querySelector(".p-n").textContent = ok ? p[3] + " " + L(p[3] > 1 ? { fr: "stations", en: "stations", es: "estaciones" } : { fr: "station", en: "station", es: "estación" }) : "";
      tile.classList.toggle("off", !fuelBusy && !ok);
    });
  }

  // ---------- La thermique comparée (affichée dans « Ce que tu économises ») ----------
  function lPer100(x) { return num(x, x % 1 ? 1 : 0) + " L/100 km"; }
  function renderTwin() {
    if (!$(".v-twin")) return;
    var t = thermalEntry();
    $(".v-twin-name").textContent = t.id === "perso" ? thermalName() : L(t.n) + (t.v ? " " + t.v : "");
    $(".v-twin-detail").textContent = "(" + L(FUELS[cfg.tFuel].n).toLowerCase() + ", " + lPer100(cfg.tConso) + ")";
  }

  // ---------- Bandeau « Ça vaut le coup ? » : l'économie sur un an, avec les vrais prix de la ville ----------
  function renderVerdict() {
    var box = $(".verdict"); if (!box) return;
    var c = car(), m = compare(cfg.km / 100 * c.conso);
    var homeYear = (m.fuel - m.home) * 12, pubYear = (m.fuel - m.elec) * 12;
    var co2 = (m.co2Fuel - m.co2Elec) * 12;
    var e = carEntry(), carName = e.g === "perso" ? L({ fr: "ta voiture", en: "your car", es: "tu coche" }) : L(e.n);
    $(".v-car-name").textContent = carName;
    renderTwin();
    var where = cityName(cfg.city), live = cfg.live && fuelLive && fuelLive.n;
    box.classList.toggle("loading", !!(cfg.live && fuelBusy));
    var save = $(".v-block-save"); if (save) save.classList.toggle("loading", !!(cfg.live && fuelBusy));
    renderPump(where);
    $(".v-big").textContent = money(Math.max(0, homeYear));
    $(".v-5y").textContent = money(Math.max(0, homeYear * 5));
    $(".v-co2").textContent = co2 >= 1000 ? num(co2 / 1000, 1) + " t" : Math.round(co2) + " kg";
    $(".v-trees").textContent = Math.max(1, Math.round(co2 / TREE));
    $(".v-pub").textContent = money(pubYear);
    $(".v-pub-line").hidden = pubYear <= 0;
    $(".v-fuel").textContent = money(m.fuel);
    $(".v-home").textContent = money(m.home);
    $(".v-elec").textContent = money(m.elec);
    if (cfg.live && fuelBusy) {
      $(".v-ctx").textContent = L({ fr: "⏳ Recherche des prix réels à la pompe (" + where + ")…", en: "⏳ Looking up real pump prices (" + where + ")…", es: "⏳ Buscando los precios reales en el surtidor (" + where + ")…" });
      return;
    }
    $(".v-ctx").textContent = L({
      fr: "Avec " + carName + ", " + cfg.km + " km par mois, " + (live ? "aux prix réels du jour à " + where : "aux prix moyens du carburant") + ", en rechargeant à la maison en heures creuses :",
      en: "With " + carName + ", " + cfg.km + " km a month, " + (live ? "at today’s real prices in " + where : "at average fuel prices") + ", charging at home off-peak:",
      es: "Con " + carName + ", " + cfg.km + " km al mes, " + (live ? "a los precios reales de hoy en " + where : "a precios medios del combustible") + ", cargando en casa en horas valle:"
    });
  }

  // ---------- Temps de charge selon la puissance de la borne ----------
  function renderTimes() {
    var from = cfg.start, to = cfg.target, c = car(), rows = [];
    $(".cmp-span").textContent = tr().span(from, to);
    [["ac", 3.7], ["ac", 7.4], ["ac", 11], ["ac", 22], ["dc", 50], ["dc", 150], ["dc", 350]].forEach(function (r) {
      rows.push({ kind: r[0], p: r[1], real: Math.min(r[1], r[0] === "ac" ? c.ac : c.dc, capFor(r[0])), t: to > from ? chargeTime(r[1], r[0], from, to) : 0 });
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.t; })) || 1;
    $(".cmp-times").innerHTML = rows.map(function (r) {
      var limited = r.real < r.p;
      return '<span class="cmp-name">' + (r.kind === "ac" ? "🔌 " : "⚡ ") + kw(r.p) + " kW" +
             (limited ? ' <small class="lim">→ ' + kw(r.real) + " kW</small>" : "") + "</span>" +
             '<span class="cmp-track"><span class="cmp-bar ' + (r.kind === "ac" ? "cmp-bar-home" : "cmp-bar-elec") + '" style="width:' + (r.t / max * 100) + '%"></span></span>' +
             "<strong>" + (r.t ? fmtTime(r.t) : tr().noCharge) + "</strong>";
    }).join("");
    renderPrices();
  }

  // ---------- Prix de la charge selon la puissance de la borne (mêmes lignes que les temps) ----------
  // AC : prix du lieu choisi s'il est en AC, sinon la borne publique AC ; DC : idem avec la charge rapide en ville
  function renderPrices() {
    var from = cfg.start, to = cfg.target, c = car();
    var kwh = to > from ? c.bat * (to - from) / 100 : 0;
    $(".cmp-span-p").textContent = tr().span(from, to);
    var kindSel = placeKind();
    function priceFor(kind) {
      if (!kindSel || kindSel === kind) return cfg.price;
      return cfg.prices[kind === "ac" ? "acpub" : "dcville"];
    }
    var rows = [["ac", 3.7], ["ac", 7.4], ["ac", 11], ["ac", 22], ["dc", 50], ["dc", 150], ["dc", 350]].map(function (r) {
      return { kind: r[0], p: r[1], real: Math.min(r[1], r[0] === "ac" ? c.ac : c.dc, capFor(r[0])), cost: kwh * priceFor(r[0]) };
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.cost; })) || 1;
    $(".cmp-prices").innerHTML = rows.map(function (r) {
      var limited = r.real < r.p;
      return '<span class="cmp-name">' + (r.kind === "ac" ? "🔌 " : "⚡ ") + kw(r.p) + " kW" +
             (limited ? ' <small class="lim">→ ' + kw(r.real) + " kW</small>" : "") + "</span>" +
             '<span class="cmp-track"><span class="cmp-bar ' + (r.kind === "ac" ? "cmp-bar-home" : "cmp-bar-elec") + '" style="width:' + (r.cost / max * 100) + '%"></span></span>' +
             "<strong>" + (kwh ? euro(r.cost) : tr().noCharge) + "</strong>";
    }).join("");
  }

  // ---------- Lien ABRP pour les trajets Nice → ville (lien non officiel : paramètre « destinations ») ----------
  // Codes ABRP des voitures (laissés sans encodage : avec « %3A » à la place de « : », ABRP semblait ignorer la voiture). Sans code (voiture moyenne ou perso), pas de car_model.
  var ABRP_CAR = {
    model3: "tesla:m3:24:60lfp", model3lr: "tesla:m3:20:bt37_21:heatpump", modely: "tesla:my:26:60:rwd", models: "tesla:ms:21:bts1",
    zoe: "renault:zoe:20:52:r135", megane: "renault:megane:22:60", e208: "peugeot:e208:20:50", id3: "volkswagen:id3:23:58",
    mg4: "mg:mg4:22:64", ioniq5: "hyundai:ioniq5:23:77:lr:rwd", ev6: "kia:ev6:22:77", "500e": "fiat:500e:20:42:none", spring: "dacia:spring:22:27"
  };
  var TRIP_TO = { "200": "marseille", "470": "lyon", "930": "paris" };
  function renderAbrp() {
    var to = TRIP_TO[cfg.trip], box = $(".abrp-box");
    box.hidden = !to;
    if (!to) return;
    var pts = [city("nice"), city(to)].map(function (c) { return { address: c[1], lat: c[3], lon: c[2] }; });
    $(".abrp-link").href = "https://abetterrouteplanner.com/?" + (ABRP_CAR[cfg.car] ? "car_model=" + ABRP_CAR[cfg.car] + "&" : "") + "destinations=" + encodeURIComponent(JSON.stringify(pts));
  }

  // ---------- Trajets ----------
  function renderTrip() {
    renderAbrp();
    var c = car(), t = tr(), km = cfg.trip === "custom" ? cfg.tripKm : +cfg.trip;
    var x = compare(km / 100 * c.conso);
    $(".t-fuel").textContent = euro(x.fuel);
    $(".t-elec").textContent = euro(x.elec);
    $(".t-home").textContent = euro(x.home);
    // départ batterie pleine (on garde 10 % de marge), puis arrêts de recharge rapide de 10 % à 80 %
    var range = c.bat / c.conso * 100, stops = Math.max(0, Math.ceil((km - range * 0.9) / (range * 0.7)));
    $(".cmp-trip-info").textContent = t.stops(stops) + t.tripCo2(num(x.co2Fuel, 1), num(x.co2Elec, 1));
  }

  // ---------- Onglets du comparatif (l'onglet choisi est gardé) ----------
  // Chaque section a ses propres onglets (comparateur : mois / trajet ; simulateur : cette charge / temps)
  function showTab(box, name) {
    box.querySelectorAll(".cmp-tabs [data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"); });
    box.querySelectorAll(".cmp-panel").forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    try { localStorage.setItem("sim-tab-" + box.dataset.group, name); } catch (e) {}
  }
  $$(".sim-compare").forEach(function (box) {
    box.querySelectorAll(".cmp-tabs [data-tab]").forEach(function (b) { b.addEventListener("click", function () { showTab(box, b.dataset.tab); }); });
    var saved = null; try { saved = localStorage.getItem("sim-tab-" + box.dataset.group); } catch (e) {}
    var first = box.querySelector(".cmp-tabs [data-tab]").dataset.tab;
    showTab(box, saved && box.querySelector('.cmp-panel[data-panel="' + saved + '"]') ? saved : first);
  });

  // Changement de langue : réécrire les textes
  new MutationObserver(function () {
    var p = maxPower; fillPowers(); if (plug) { maxPower = p; $(".sim-power-select select").value = p; }
    fillCars(); paintSettings(); render(); renderMonth(); renderTimes(); renderTrip(); say("");
  }).observe(html, { attributes: true, attributeFilter: ["lang"] });

  // Firefox se souvient de l'état des champs quand on recharge la page (F5), même s'ils étaient grisés :
  // on remet tous les réglages actifs au démarrage (sinon le menu « Voiture » pouvait rester bloqué)
  $$(".sim-mini select, .sim-mini input, .sim-compare select, .sim-compare input, .sim-speed-sel").forEach(function (el) { el.disabled = false; });
  applyTwin();
  fillCars(); paintSettings();
  $(".sim-open").addEventListener("click", function () { $("#simulateur").classList.remove("sim-closed"); });
  // « Ouvrir le comparateur » : comme « Ouvrir le simulateur », déplie la section et la fait défiler à l'écran
  $(".cmp-open").addEventListener("click", function (e) {
    var sec = $("#comparateur");
    sec.classList.remove("cmp-closed");
    e.currentTarget.setAttribute("aria-expanded", "true");
    renderVerdict(); renderMonth(); renderTrip();
    try { sec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { sec.scrollIntoView(); }
  });
  $(".sim-more").addEventListener("click", function (e) {
    var open = $("#simulateur").classList.toggle("sim-collapsed") === false;
    e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
  });
  reset(); render(); renderMonth(); renderTimes(); renderTrip();
  if (cfg.live) fetchFuel();
  else renderVerdict();
})();
