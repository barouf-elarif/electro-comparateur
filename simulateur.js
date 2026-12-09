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
    { id: "zoe", g: "autre", n: "Renault Zoé", bat: 52, conso: 17, ac: 22, dc: 50 },
    { id: "megane", g: "autre", n: "Renault Mégane E-Tech", bat: 60, conso: 16, ac: 22, dc: 130 },
    { id: "e208", g: "autre", n: "Peugeot e-208", bat: 48, conso: 15.5, ac: 11, dc: 100 },
    { id: "id3", g: "autre", n: "Volkswagen ID.3", bat: 58, conso: 15.5, ac: 11, dc: 120 },
    { id: "mg4", g: "autre", n: "MG4", bat: 64, conso: 16, ac: 11, dc: 140 },
    { id: "ioniq5", g: "autre", n: "Hyundai Ioniq 5", bat: 77, conso: 17, ac: 11, dc: 230 },
    { id: "ev6", g: "autre", n: "Kia EV6", bat: 77, conso: 17.5, ac: 11, dc: 235 },
    { id: "500e", g: "autre", n: "Fiat 500e", bat: 42, conso: 14, ac: 11, dc: 85 },
    { id: "spring", g: "autre", n: "Dacia Spring", bat: 27, conso: 14, ac: 7, dc: 30 },
    { id: "perso", g: "perso", n: { fr: "Personnalisée…", en: "Custom…", es: "Personalizado…" }, bat: 60, conso: 16, ac: 11, dc: 150 }
  ];
  // Thermique similaire à chaque voiture électrique : [version, consommation en L/100 km] en essence et en diesel.
  // Consommations mixtes approximatives (cycle WLTP). Pour une nouvelle voiture : ajouter une ligne avec le même identifiant.
  var TWINS = {
    moyenne:  { n: { fr: "Voiture thermique moyenne", en: "Average fuel car", es: "Coche de combustión medio" }, e: ["", 6.5], d: ["", 6] },
    model3:   { n: "BMW Série 3", e: ["320i", 6.6], d: ["320d", 5.0] },
    model3lr: { n: "BMW Série 3", e: ["320i", 6.6], d: ["320d", 5.0] },
    modely:   { n: "BMW X3", e: ["20", 7.8], d: ["20d", 5.8] },
    models:   { n: "Mercedes Classe E", e: ["E 200", 7.5], d: ["E 220 d", 5.3] },
    zoe:      { n: "Renault Clio", e: ["TCe 90", 5.6], d: ["Blue dCi 100", 4.3] },
    megane:   { n: "Renault Mégane", e: ["TCe 140", 6.4], d: ["Blue dCi 115", 4.8] },
    e208:     { n: "Peugeot 208", e: ["PureTech 100", 5.5], d: ["BlueHDi 100", 4.3] },
    id3:      { n: "Volkswagen Golf", e: ["1.5 TSI 130", 6.0], d: ["2.0 TDI 115", 4.8] },
    mg4:      { n: "Kia Ceed", e: ["1.5 T-GDi 140", 6.3], d: ["1.6 CRDi 136", 4.8] },
    ioniq5:   { n: "Hyundai Tucson", e: ["1.6 T-GDi 150", 7.4], d: ["1.6 CRDi 136", 5.6] },
    ev6:      { n: "Kia Sportage", e: ["1.6 T-GDi 150", 7.3], d: ["1.6 CRDi 136", 5.5] },
    "500e":   { n: "Fiat 500", e: ["1.0 Hybrid 70", 5.3], d: ["1.3 Multijet 95", 4.2] },
    spring:   { n: "Dacia Sandero", e: ["TCe 90", 5.7], d: ["Blue dCi 95", 4.3] }
  };
  // Choisir une voiture électrique règle la consommation de sa jumelle thermique (on peut ensuite la changer à la main)
  function applyTwin() {
    var t = TWINS[cfg.car];
    if (t) { cfg.eConso = t.e[1]; cfg.dConso = t.d[1]; }
    cfg.twinEdited = false;
  }
  var GROUPS = [
    { g: "tesla", n: "Tesla" },
    { g: "autre", n: { fr: "Autres marques", en: "Other brands", es: "Otras marcas" } },
    { g: "perso", n: { fr: "À toi de choisir", en: "Your choice", es: "Tú eliges" } }
  ];
  // Puissances qu'on peut choisir à la borne selon la prise (kW)
  var POWERS = { ac: [3.7, 7.4, 11, 22], dc: [50, 100, 150, 350] };
  var DEFAULT_POWER = { ac: 11, dc: 150 };
  var FUELS = {
    diesel: { n: { fr: "Diesel", en: "Diesel", es: "Diésel" }, price: 1.70, conso: 6, co2: 2.65 },
    essence: { n: { fr: "Essence", en: "Petrol", es: "Gasolina" }, price: 1.80, conso: 6.5, co2: 2.30 }
  };
  // Prix de l'électricité selon l'endroit où l'on charge (€/kWh TTC, valeurs de référence de décembre 2026)
  var PLACES = [
    { id: "home", price: 0.159, n: { fr: "🏠 À la maison, heures creuses (0,159 €)", en: "🏠 At home, off-peak (€0.159)", es: "🏠 En casa, horas valle (0,159 €)" } },
    { id: "acpub", price: 0.45, n: { fr: "🔌 Borne publique AC (0,45 €)", en: "🔌 Public AC charger (€0.45)", es: "🔌 Cargador público AC (0,45 €)" } },
    { id: "dcville", price: 0.60, n: { fr: "⚡ Charge rapide DC en ville (0,60 €)", en: "⚡ DC fast charging in town (€0.60)", es: "⚡ Carga rápida DC en ciudad (0,60 €)" } },
    { id: "dcauto", price: 0.60, n: { fr: "🛣️ Charge rapide DC sur l’autoroute (0,60 €)", en: "🛣️ DC fast charging on the motorway (€0.60)", es: "🛣️ Carga rápida DC en autopista (0,60 €)" } },
    { id: "sctesla", price: 0.35, n: { fr: "🚘 Superchargeur Tesla, avec une Tesla (0,35 €)", en: "🚘 Tesla Supercharger, with a Tesla (€0.35)", es: "🚘 Supercargador Tesla, con un Tesla (0,35 €)" } },
    { id: "scother", price: 0.50, n: { fr: "🚘 Superchargeur Tesla, autre voiture (0,50 €)", en: "🚘 Tesla Supercharger, other car (€0.50)", es: "🚘 Supercargador Tesla, otro coche (0,50 €)" } },
    { id: "perso", price: null, n: { fr: "✏️ Mon prix", en: "✏️ My price", es: "✏️ Mi precio" } }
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
    var d = { v: 2, car: "moyenne", bat: 60, conso: 16, ac: 22, dc: 350, start: 20, target: 100, place: "acpub", price: 0.45,
              dPrice: 1.70, dConso: 6, ePrice: 1.80, eConso: 6.5, home: 0.159, km: 1000, trip: "200", tripKm: 100, city: "nice", live: true, twinEdited: false };
    try {
      var s = JSON.parse(localStorage.getItem("sim-cfg") || "{}");
      // anciens réglages (avant les prix de référence de décembre 2026) : on garde tout sauf les prix
      if (s.v !== 2) { delete s.price; delete s.home; delete s.dPrice; delete s.ePrice; delete s.place; delete s.v; }
      for (var k in s) if (k in d) d[k] = s[k];
    } catch (e) {}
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
          mStart: "▶ La charge démarre. Suis-la en direct sur la plateforme.",
          mFull: function (p) { return "🔋 Objectif atteint (" + p + " %) ! La borne s’arrête toute seule."; },
          mTaper: "📉 Au-dessus de 80 %, la puissance baisse pour protéger la batterie.",
          ticket: function (e, d, c, pr) { return "🧾 Ticket : " + e + " kWh en " + d + ", soit " + c + " € (" + pr + " €/kWh). La borne est libérée."; },
          save: function (km, d, e) { return " 🚗 " + km + " km d’autonomie : ça aurait coûté " + d + " € en diesel et " + e + " € en essence."; },
          restart: "Nouvelle charge", min: "min", h: "h",
          info: function (c, r) { return "Recharge max de la voiture : " + c.ac + " kW en AC, " + c.dc + " kW en DC · Autonomie batterie pleine : environ " + r + " km"; },
          span: function (a, b) { return "(de " + a + " % à " + b + " %)"; },
          trees: function (n) { return "≈ " + n + " arbre" + (n > 1 ? "s" : "") + " pendant un an"; },
          fill: "un plein ≈ 5 min",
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
          mStart: "▶ Charging starts. Follow it live on the platform.",
          mFull: function (p) { return "🔋 Target reached (" + p + "%)! The charger stops by itself."; },
          mTaper: "📉 Above 80%, power drops to protect the battery.",
          ticket: function (e, d, c, pr) { return "🧾 Receipt: " + e + " kWh in " + d + ", that’s €" + c + " (€" + pr + "/kWh). The charger is released."; },
          save: function (km, d, e) { return " 🚗 " + km + " km of range: it would have cost €" + d + " with diesel and €" + e + " with petrol."; },
          restart: "New charge", min: "min", h: "h",
          info: function (c, r) { return "Car’s max charging: " + c.ac + " kW AC, " + c.dc + " kW DC · Full battery range: about " + r + " km"; },
          span: function (a, b) { return "(from " + a + "% to " + b + "%)"; },
          trees: function (n) { return "≈ " + n + " tree" + (n > 1 ? "s" : "") + " for a year"; },
          fill: "a full tank ≈ 5 min",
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
          mStart: "▶ La carga empieza. Síguela en directo en la plataforma.",
          mFull: function (p) { return "🔋 ¡Objetivo alcanzado (" + p + " %)! El cargador se detiene solo."; },
          mTaper: "📉 Por encima del 80 %, la potencia baja para proteger la batería.",
          ticket: function (e, d, c, pr) { return "🧾 Ticket: " + e + " kWh en " + d + ", o sea " + c + " € (" + pr + " €/kWh). El cargador queda libre."; },
          save: function (km, d, e) { return " 🚗 " + km + " km de autonomía: habría costado " + d + " € con diésel y " + e + " € con gasolina."; },
          restart: "Nueva carga", min: "min", h: "h",
          info: function (c, r) { return "Carga máx. del coche: " + c.ac + " kW en AC, " + c.dc + " kW en DC · Autonomía con batería llena: unos " + r + " km"; },
          span: function (a, b) { return "(del " + a + " % al " + b + " %)"; },
          trees: function (n) { return "≈ " + n + " árbol" + (n > 1 ? "es" : "") + " durante un año"; },
          fill: "un depósito ≈ 5 min",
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
  function fuel() { return FUELS[cfg.fuel] || FUELS.diesel; }

  // ---------- La charge en direct ----------
  var state, plug, soc, energy, minutes, power, maxPower, timer, tapered;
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
    return Math.max(Math.min(5, m), m * f);
  }
  // Temps (minutes) pour aller d'un niveau à un autre avec une puissance de borne donnée
  function chargeTime(p, kind, from, to) {
    var c = car(), s = from, t = 0, dt = 0.5;
    while (s < to && t < 6000) { s += powerFor(s, p, kind) * dt / 60 / c.bat * 100; t += dt; }
    return t;
  }

  // ---------- Comparatif pour une énergie donnée (kWh) ----------
  // fuel / co2Fuel = diesel ; ess / co2Ess = essence
  function compare(e) {
    var c = car();
    var km = e / c.conso * 100, ld = km / 100 * cfg.dConso, le = km / 100 * cfg.eConso;
    return { km: km, elec: e * cfg.price, home: e * cfg.home, fuel: ld * cfg.dPrice, ess: le * cfg.ePrice,
             co2Fuel: ld * FUELS.diesel.co2, co2Ess: le * FUELS.essence.co2, co2Elec: e * CO2_ELEC };
  }

  function say(msg) { var m = $(".sim-msg"); m.textContent = msg; m.classList.toggle("on", !!msg); }

  function render() {
    var t = tr();
    var sim = $(".sim");
    sim.dataset.state = state; sim.dataset.plug = plug || "";
    $(".sim-status").textContent = { idle: t.idle, auth: t.auth, plugged: t.plugged, charging: t.charging, full: t.full, done: t.done }[state];
    $(".sim-power").textContent = (state === "charging" ? num(power, power < 10 ? 1 : 0) : "0") + " kW";
    $(".sim-energy").textContent = num(energy, 1) + " kWh";
    $(".sim-soc").textContent = Math.floor(soc) + " %";
    $(".sim-time").textContent = fmtTime(minutes);
    $(".sim-power-select select").disabled = !plug || state === "done";
    // tant qu'aucune énergie n'est chargée, on montre la charge prévue (batterie au départ → objectif)
    var planned = energy <= 0, c0 = car();
    var x = compare(planned ? c0.bat * (cfg.target - cfg.start) / 100 : energy);
    $(".cmp-km").textContent = Math.round(x.km) + " km";
    $(".cmp-plan").textContent = planned ? L({ fr: "prévu ", en: "planned ", es: "previsto " }) + t.span(cfg.start, cfg.target) : "";
    $(".cmp-elec").textContent = euro(x.elec);
    $(".cmp-diesel").textContent = euro(x.fuel);
    $(".cmp-home").textContent = euro(x.home);
    $(".cmp-essence").textContent = euro(x.ess);
    $(".cmp-save").textContent = euro(x.fuel - x.elec) + " (" + L(FUELS.diesel.n).toLowerCase() + ") · " + euro(x.ess - x.elec) + " (" + L(FUELS.essence.n).toLowerCase() + ")";
    $(".cmp-save").classList.toggle("neg", x.fuel - x.elec < 0 && x.ess - x.elec < 0);
    $(".cmp-co2").textContent = num(x.co2Fuel, 1) + " kg (" + L(FUELS.diesel.n).toLowerCase() + ") · " + num(x.co2Ess, 1) + " kg (" + L(FUELS.essence.n).toLowerCase() + ") → " + num(x.co2Elec, 1) + " kg";
    var max = Math.max(x.fuel, x.ess, x.elec, x.home, 0.01);
    $(".cmp-bar-essence").style.width = (x.ess / max * 100) + "%";
    $(".cmp-bar-elec").style.width = (x.elec / max * 100) + "%";
    $(".cmp-bar-home").style.width = (x.home / max * 100) + "%";
    $(".cmp-bar-diesel").style.width = (x.fuel / max * 100) + "%";
    $(".sim-bat").setAttribute("width", (56 * soc / 100).toFixed(1));
    $(".sim-screen-text").textContent =
      state === "idle" ? "--" : state === "auth" ? "OK" : state === "plugged" ? plug.toUpperCase() :
      state === "charging" ? Math.round(power) + "kW" : "✓";
    var can = { badge: state === "idle" || state === "done", plug: state === "auth", start: state === "plugged", stop: state === "charging" || state === "full" };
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
    if (act === "badge") {
      if (state === "done") reset();
      state = "auth"; say(t.mBadge);
    } else if (act === "plug") {
      plug = b.dataset.plug; state = "plugged"; fillPowers();
      say(t.mPlug[plug] + limitNote());
    } else if (act === "start") {
      if (soc >= cfg.target) { say(t.mFull(cfg.target)); state = "full"; render(); return; }
      state = "charging"; say(t.mStart + limitNote());
      clearInterval(timer); timer = setInterval(tick, 100);
    } else if (act === "stop") {
      clearInterval(timer);
      var x = compare(energy);
      state = "done"; power = 0;
      say(t.ticket(num(energy, 1), fmtTime(minutes), num(x.elec, 2), num(cfg.price, 2)) + t.save(Math.round(x.km), num(x.fuel, 2), num(x.ess, 2)));
    }
    render();
  });
  // La voiture limite la puissance ?
  function limitNote() {
    if (!plug) return "";
    var lim = plug === "ac" ? car().ac : car().dc;
    return maxPower > lim ? tr().mLimit(kw(maxPower), kw(lim)) : "";
  }
  $(".sim-power-select select").addEventListener("change", function (e) {
    maxPower = parseFloat(e.target.value);
    say(tr().mPower(kw(maxPower)) + limitNote());
    if (state === "charging") power = powerFor(soc, maxPower, plug);
    render();
  });

  // ---------- Réglages ----------
  // Menu des voitures en deux groupes : Tesla, ou une autre marque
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
    $(".set-price").value = cfg.price;
    $$(".set-car").forEach(function (sel) { sel.value = cfg.car; });
    var place = $(".set-place");
    place.innerHTML = PLACES.map(function (p) { return '<option value="' + p.id + '">' + L(p.n) + "</option>"; }).join("");
    place.value = cfg.place; if (!place.value) { cfg.place = "perso"; place.value = "perso"; }
    $$(".set-city").forEach(function (sel) {
      if (!sel.options.length) sel.innerHTML = CITIES.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("");
      sel.value = cfg.city; if (!sel.value) { cfg.city = "nice"; sel.value = "nice"; }
    });
    $$(".set-km, .set-km2").forEach(function (r) { r.value = cfg.km; });
    $$(".out-km").forEach(function (o) { o.textContent = cfg.km + " km"; });
    paintFuelLive();
    $(".set-dprice").value = cfg.dPrice; $(".set-dconso").value = cfg.dConso; $(".set-eprice").value = cfg.ePrice; $(".set-econso").value = cfg.eConso; $(".set-home").value = cfg.home;
    $(".set-km").value = cfg.km; $(".out-km").textContent = cfg.km + " km";
    $(".set-trip").value = cfg.trip; $(".set-tripkm").value = cfg.tripKm;
    $(".set-trip-custom").hidden = cfg.trip !== "custom";
    var e = carEntry();
    $(".set-info").textContent = tr().info({ ac: kw(c.ac), dc: kw(c.dc) }, Math.round(c.bat / c.conso * 100)) + (e.g === "tesla" ? tr().tesla : "");
    $(".sim-car-name").textContent = e.g === "perso" ? L({ fr: "Ma voiture", en: "My car", es: "Mi coche" }) : L(e.n);
    $(".sim").dataset.brand = e.g;
    // les menus déroulants ne peuvent pas cacher les traductions : on écrit le texte dans la bonne langue
    var trip = $(".set-trip");
    trip.querySelector('[value="30"]').textContent = L({ fr: "Aller-retour au lycée (30 km)", en: "Return trip to school (30 km)", es: "Ida y vuelta al instituto (30 km)" });
    trip.querySelector('[value="custom"]').textContent = L({ fr: "Autre distance…", en: "Other distance…", es: "Otra distancia…" });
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
      applyTwin();
    }
    if (el.matches(".set-bat")) cfg.bat = readNum(el, 15, 130, 60);
    if (el.matches(".set-conso")) cfg.conso = readNum(el, 10, 35, 16);
    if (el.matches(".set-maxac")) cfg.ac = readNum(el, 3, 22, 11);
    if (el.matches(".set-maxdc")) cfg.dc = readNum(el, 20, 350, 150);
    if (el.matches(".set-start")) { cfg.start = +el.value; if (cfg.target <= cfg.start) cfg.target = Math.min(100, cfg.start + 5); }
    if (el.matches(".set-target")) { cfg.target = +el.value; if (cfg.target <= cfg.start) cfg.start = Math.max(0, cfg.target - 5); }
    if (el.matches(".set-place")) { cfg.place = el.value; var pl = PLACES.filter(function (x) { return x.id === cfg.place; })[0]; if (pl && pl.price !== null) cfg.price = pl.price; }
    if (el.matches(".set-price")) { cfg.price = readNum(el, 0, 2, 0.45); var same = PLACES.filter(function (x) { return x.id === cfg.place; })[0]; if (!same || same.price !== cfg.price) cfg.place = "perso"; }
    if (el.matches(".set-dprice, .set-eprice")) { cfg.live = false; fuelLive = null; }
    if (el.matches(".set-city")) { cfg.city = el.value; cfg.live = true; fuelLive = null; fetchFuel(); }
    if (el.matches(".set-dprice")) cfg.dPrice = readNum(el, 0.5, 4, 1.7);
    if (el.matches(".set-dconso, .set-econso")) cfg.twinEdited = true;
    if (el.matches(".set-dconso")) cfg.dConso = readNum(el, 2, 20, 6);
    if (el.matches(".set-eprice")) cfg.ePrice = readNum(el, 0.5, 4, 1.8);
    if (el.matches(".set-econso")) cfg.eConso = readNum(el, 2, 20, 6.5);
    if (el.matches(".set-home")) cfg.home = readNum(el, 0, 1, 0.159);
    if (el.matches(".set-km, .set-km2")) cfg.km = +el.value;
    if (el.matches(".set-trip")) cfg.trip = el.value;
    if (el.matches(".set-tripkm")) cfg.tripKm = readNum(el, 1, 5000, 100);
    saveCfg();
    // la batterie de départ ne change qu'entre deux charges
    // changer de voiture (ou de batterie au départ) pendant une charge : la borne s'arrête et on recommence
    var resets = el.matches(".set-car, .set-bat, .set-conso, .set-maxac, .set-maxdc, .set-start");
    if (resets && state !== "idle") { reset(); say(tr().mNewCar); }
    else if (state === "idle") soc = cfg.start;
    // ne pas réécrire le champ qu'on est en train de taper
    var typing = el.matches("input[type=number]") ? el : null, keep = typing ? typing.value : null;
    paintSettings();
    if (typing) typing.value = keep;
    render(); renderMonth(); renderTimes(); renderTrip();
  }
  root.addEventListener("input", onSetting);
  root.addEventListener("change", function (e) { if (e.target.matches && e.target.matches("select")) onSetting(e); });

  // ---------- Prix du carburant en direct (open data de l'État : prix-carburants.gouv.fr) ----------
  // Prix réels du jour : moyenne des stations à moins de 10 km du centre de la ville choisie.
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
    $(".c100").innerHTML = "⛽ " + L(FUELS.diesel.n) + " " + euro(x.fuel) + "<br>⛽ " + L(FUELS.essence.n) + " " + euro(x.ess) + "<br>⚡ " + euro(x.elec) + "<br>🏠 " + euro(x.home);
    var year = compare(cfg.km * 12 / 100 * c.conso), saved = year.co2Fuel - year.co2Elec;
    $(".cco2").innerHTML = "<b>" + num(saved / 1000, 1) + " t</b><br>" + t.trees(Math.max(1, Math.round(saved / TREE)));
    var p = plug ? maxPower : DEFAULT_POWER.dc, kind = plug || "dc";
    var real = Math.min(p, kind === "ac" ? c.ac : c.dc);
    $(".ctime").innerHTML = "<b>" + fmtTime(c.conso / real * 60) + "</b> (" + kw(real) + " kW)<br>" + t.fill;
    $(".crange").innerHTML = "<b>≈ " + Math.round(c.bat / c.conso * 100) + " km</b><br>" + kw(c.bat) + " kWh";
  }

  // ---------- Par mois / an / 5 ans ----------
  function renderMonth() {
    var c = car(), m = compare(cfg.km / 100 * c.conso);
    $(".m-diesel").textContent = money(m.fuel);
    $(".m-essence").textContent = money(m.ess);
    $(".m-elec").textContent = money(m.elec);
    $(".m-home").textContent = money(m.home);
    [[1, "1"], [12, "12"], [60, "60"]].forEach(function (k) {
      $(".s-b" + k[1]).textContent = money((m.fuel - m.elec) * k[0]);
      $(".s-b" + k[1]).classList.toggle("neg", m.fuel - m.elec < 0);
      $(".s-be" + k[1]).textContent = money((m.ess - m.elec) * k[0]);
      $(".s-be" + k[1]).classList.toggle("neg", m.ess - m.elec < 0);
      $(".s-h" + k[1]).textContent = money((m.fuel - m.home) * k[0]);
      $(".s-he" + k[1]).textContent = money((m.ess - m.home) * k[0]);
      [["s-c", m.co2Fuel], ["s-ce", m.co2Ess]].forEach(function (z) {
        var co2 = (z[1] - m.co2Elec) * k[0];
        $("." + z[0] + k[1]).textContent = co2 >= 1000 ? num(co2 / 1000, 1) + " t" : Math.round(co2) + " kg";
      });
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
    var box = $(".v-twin"); if (!box) return;
    var t = TWINS[cfg.car], e = L({ fr: "essence", en: "petrol", es: "gasolina" }), d = L({ fr: "diesel", en: "diesel", es: "diésel" });
    var name = t && !cfg.twinEdited ? L(t.n) : L({ fr: "une thermique avec ta consommation", en: "a fuel car with your consumption", es: "un coche de combustión con tu consumo" });
    var ver = function (v) { return t && !cfg.twinEdited && v ? v + ", " : ""; };
    $(".v-twin-name").textContent = name;
    $(".v-twin-detail").textContent = "(" + ver(t && t.e[0]) + e + " " + lPer100(cfg.eConso) + " · " + ver(t && t.d[0]) + d + " " + lPer100(cfg.dConso) + ")";
  }

  // ---------- Bandeau « Ça vaut le coup ? » : l'économie sur un an, avec les vrais prix de la ville ----------
  function renderVerdict() {
    var box = $(".verdict"); if (!box) return;
    var c = car(), m = compare(cfg.km / 100 * c.conso);
    var cheapFuel = Math.min(m.fuel, m.ess);                 // on compare au carburant le moins cher : pas d'exagération
    var homeYear = (cheapFuel - m.home) * 12, pubYear = (cheapFuel - m.elec) * 12;
    var co2 = (Math.min(m.co2Fuel, m.co2Ess) - m.co2Elec) * 12;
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
    $(".v-fuel").textContent = money(m.fuel) + " / " + money(m.ess);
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
      rows.push({ kind: r[0], p: r[1], real: Math.min(r[1], r[0] === "ac" ? c.ac : c.dc), t: to > from ? chargeTime(r[1], r[0], from, to) : 0 });
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.t; })) || 1;
    $(".cmp-times").innerHTML = rows.map(function (r) {
      var limited = r.real < r.p;
      return '<span class="cmp-name">' + (r.kind === "ac" ? "🔌 " : "⚡ ") + kw(r.p) + " kW" +
             (limited ? ' <small class="lim">→ ' + kw(r.real) + " kW</small>" : "") + "</span>" +
             '<span class="cmp-track"><span class="cmp-bar ' + (r.kind === "ac" ? "cmp-bar-home" : "cmp-bar-elec") + '" style="width:' + (r.t / max * 100) + '%"></span></span>' +
             "<strong>" + (r.t ? fmtTime(r.t) : tr().noCharge) + "</strong>";
    }).join("");
  }

  // ---------- Trajets ----------
  function renderTrip() {
    var c = car(), t = tr(), km = cfg.trip === "custom" ? cfg.tripKm : +cfg.trip;
    var x = compare(km / 100 * c.conso);
    $(".t-diesel").textContent = euro(x.fuel);
    $(".t-essence").textContent = euro(x.ess);
    $(".t-elec").textContent = euro(x.elec);
    $(".t-home").textContent = euro(x.home);
    // départ batterie pleine (on garde 10 % de marge), puis arrêts de recharge rapide de 10 % à 80 %
    var range = c.bat / c.conso * 100, stops = Math.max(0, Math.ceil((km - range * 0.9) / (range * 0.7)));
    $(".cmp-trip-info").textContent = t.stops(stops) + t.tripCo2(num(x.co2Fuel, 1) + " / " + num(x.co2Ess, 1), num(x.co2Elec, 1));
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
  $$(".sim-settings select, .sim-settings input, .sim-compare select, .sim-compare input, .sim-speed-sel").forEach(function (el) { el.disabled = false; });
  if (!cfg.twinEdited) applyTwin();
  fillCars(); paintSettings();
  reset(); render(); renderMonth(); renderTimes(); renderTrip();
  if (cfg.live) fetchFuel();
  else renderVerdict();
})();
