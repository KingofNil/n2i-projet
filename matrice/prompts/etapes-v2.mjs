// Étapes des tâches v2 (données réelles) : la matière des prompts IA. Même format que etapes.mjs.
// Après modification : node matrice/prompts/generer.mjs
// Répartition à 5 (Sasha a terminé) : chaque tâche a ses fichiers, personne n'attend personne.
//   R1 Timothé  : ondes, page Météo, check du matin, attributions et rendus
//   R2 Jules    : inscription en 3 étapes, préparer le trajet, mode démo et biome automatique
//   R3 Arthur C.: écran « Votre plan », accueil « aujourd'hui », carte au vrai tracé, hors connexion
//   R5 Arthur P.: météo réelle, secours réels, écran Urgence, points d'eau
//   R6 Maixent  : trajet réel, calcul du plan, biome automatique, MCP v2

const V2 = `contracts/api.md (la partie « v2 — données réelles », en entier)`;
const MODULES = `app/api/index.js (seulement pour comprendre l'aiguillage et le paramètre ctx : tu ne le modifies pas)`;
const EXTERNE = `app/api/externe.js (appel(url, options) et pays(lat, lon) : tu ne le modifies pas)`;

export default {
  // ---------------- R1 · Timothé ----------------
  'R1-09': {
    type: 'ui', lire: [`docs/design/charte-graphique.html (la fonction topo(), vers la ligne 265 : c'est le générateur à reprendre)`, `app/public/js/ondes.js`],
    etapes: [
      [`Dessiner les courbes de niveau dans chaque en-tête`, [
        `Dans app/public/js/ondes.js : reprends la fonction topo() de la charte (contours imbriqués, lissés, qui ne se croisent jamais) et adapte-la en JS natif, sans dépendance.`,
        `Au chargement (le fichier est déjà chargé sur toutes les pages par app.js), pour chaque élément .entete : insère en premier enfant un <svg class="ondes" aria-hidden="true" focusable="false"> qui couvre tout l'en-tête, avec 2 ou 3 foyers de 6 à 8 courbes chacun.`,
        `Les traits utilisent stroke="currentColor", fill="none", épaisseur 1.5. Aucune couleur en dur : la couleur vient du CSS.`,
        `Dans app/public/css/charte.css, ajoute seulement : .entete { position: relative; overflow: hidden; } .entete > :not(.ondes) { position: relative; } .ondes { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--surface); opacity: .22; pointer-events: none; }`,
        `Le texte de l'en-tête reste parfaitement lisible, et la page ne déborde pas à 390 px. Le fichier ondes.js fait moins de 6 Ko.`,
      ], `Sur /accueil/, /meteo/ et /reglages/ à 390 px, l'en-tête montre des courbes de niveau claires sous le titre, sans gêner la lecture ni décaler la page.`],
      [`Un motif par biome, et un mouvement lent`, [
        `Dans ondes.js : le motif dépend du biome (document.documentElement.getAttribute('data-biome')). Désert : grandes dunes aplaties. Montagne : sommets serrés. Jungle : beaucoup de petites collines. Banquise : grandes plaques. Océan : houle (lignes presque horizontales). Savane : collines douces et espacées. Une graine fixe par biome : le dessin est le même à chaque visite.`,
        `Quand le biome change (MutationObserver sur l'attribut data-biome de <html>) : fondu de 600 ms (opacité vers 0, on redessine, opacité vers .22).`,
        `Dérive lente : une animation CSS dans charte.css qui déplace le SVG de quelques pixels en 40 s, en aller-retour. Elle est coupée par @media (prefers-reduced-motion: reduce).`,
        `Ajoute dans charte.css une classe .pulse : un cercle qui s'élargit et s'efface en 2 s, en boucle (pour la position sur la carte et le bouton SOS), coupée elle aussi par prefers-reduced-motion. Applique-la au bouton .sos.`,
        `Ne touche à rien d'autre dans charte.css : ni les couleurs, ni les composants existants.`,
      ], `Dans /reglages/, changer de biome change le motif de l'en-tête avec un fondu ; avec « réduire les animations » activé dans le système, plus rien ne bouge.`],
    ],
  },
  'R1-10': {
    type: 'ui', lire: [V2, `data/mock/meteo.json`, `app/public/meteo/meteo.js`],
    etapes: [
      [`Afficher la vraie météo de ma position`, [
        `Dans app/public/meteo/ : remplace N2I.api('/api/meteo') par N2I.apiIci('/api/meteo') et N2I.api('/api/alertes') par N2I.apiIci('/api/alertes'). N2I.apiIci ajoute tout seul la position (mode démo, GPS, sinon Sossusvlei).`,
        `En haut : le lieu (meteo.lieu), puis le RESSENTI en gros (.chiffre, actuel.ressenti_c) avec le mot « ressenti » à côté, puis la température réelle en plus petit et le résumé.`,
        `Quatre pastilles avec icône + mot : UV (actuel.uv), Rafales (actuel.rafales_kmh, km/h), Humidité (actuel.humidite_pct, %), Soleil (soleil.lever – soleil.coucher). Un champ absent (ancien cache) n'affiche rien, sans erreur.`,
        `Les 5 jours : jour de la semaine, min / max, ressenti max, UV max, rafales max, résumé. Garde le cache local existant (clés n2i.meteo et n2i.alertes) pour le hors connexion.`,
      ], `/meteo/ affiche le ressenti en gros, UV, rafales, humidité, lever et coucher du soleil, et 5 jours ; la page marche encore sans réseau grâce au cache.`],
      [`Alertes, source des données et position simulée`, [
        `Les alertes de /api/alertes en .alerte, la plus grave d'abord : icône + mot du niveau (Info, Attention, Danger), titre, message, consigne. Aucune alerte : « Aucune alerte. Bonne route. »`,
        `En bas de page, toujours visible : « Données météo : Open-Meteo.com » avec un lien vers https://open-meteo.com/ (mention obligatoire, licence CC BY 4.0).`,
        `Si meteo.source vaut "mock" : une .pastille « Données d'exemple » près du lieu. Si (await N2I.position()).source vaut 'demo' : une .pastille « Position simulée : » suivie du nom du lieu.`,
        `Un bouton .bouton-2 « Actualiser » qui recharge les données et affiche l'heure de mise à jour.`,
      ], `Dans /reglages/ je choisis le Mont-Blanc en mode démo, puis /meteo/ affiche une autre météo que Sossusvlei, la pastille « Position simulée » et la mention Open-Meteo.`],
    ],
  },
  'R1-11': {
    type: 'ui', lire: [`data/mock/sac.json`, `data/mock/stocks.json`, `app/public/sac/sac.js`, V2],
    etapes: [
      [`Construire le check du matin`, [
        `Dans app/public/sac/, au-dessus de la liste existante : une .carte « Check du matin » avec 3 cases (.case, role="checkbox") : « Tout est présent », « Tout est chargé » (téléphone, balise, lampe), « Tout est en état ».`,
        `Puis 2 champs (.champ) : « Eau restante (L) » (nombre, 0 à 200, pas de 0,5) et « Nourriture restante (jours) » (nombre entier, 0 à 200). Labels visibles.`,
        `Un .bouton « Valider le check » (64 px), inactif tant que les 3 cases ne sont pas cochées et que les 2 champs ne sont pas remplis. Un texte dit ce qui manque (« Cochez les 3 cases. »).`,
        `La liste du sac existante (coches gardées dans n2i.sac) reste en dessous, sans changement.`,
      ], `/sac/ affiche le check du matin en haut ; le bouton s'active quand les 3 cases sont cochées et les 2 champs remplis, à 390 px.`],
      [`Enregistrer le check et prévenir le QG`, [
        `À la validation : lis N2I.api('/api/stocks') et trouve l'article d'id "eau". Si l'eau restante saisie est plus petite que sa quantite : déclare l'écart avec N2I.api('/api/stocks/pertes', { body: { article_id: 'eau', quantite: ecart, raison: 'Écart au check du matin' } }).`,
        `Envoie le signal « je vais bien » au QG : N2I.api('/api/centre/alerte', { body: { type: 'manuelle', message: 'Check du matin fait. Tout va bien. Eau : 5,5 L. Nourriture : 2 jours.' } }) avec les vraies valeurs.`,
        `Enregistre localStorage n2i.check = { date: 'AAAA-MM-JJ' du jour (heure locale), eau_l, nourriture_j, ok: true, heure: 'HH:MM' } (JSON). L'accueil lit cette clé pour son rappel.`,
        `Après validation, ou si n2i.check porte la date du jour : la carte affiche « Check fait à 06:12. Le QG est prévenu. » avec une icône, et un .bouton-2 « Refaire le check ».`,
        `Sans réseau : le check est quand même enregistré sur le téléphone, avec le message « Pas de réseau. Le QG sera prévenu plus tard. »`,
      ], `Je valide le check avec 30 L d'eau : curl localhost:8080/api/stocks montre l'eau à 30 et une perte de 8, et curl localhost:8080/api/centre/notifications montre le message « Check du matin fait ».`],
    ],
  },
  'R1-12': {
    type: 'ui', lire: [V2, `app/public/a-propos/index.html`, `README.md`],
    etapes: [
      [`Citer les sources de données`, [
        `Dans app/public/a-propos/ : une section « Nos données » avec une .liste. Météo, altitude et recherche de lieux : Open-Meteo.com, licence CC BY 4.0 (lien https://open-meteo.com/). Itinéraires à pied : Valhalla, serveur de FOSSGIS e.V. Pays, hôpitaux et points d'eau : © les contributeurs d'OpenStreetMap, licence ODbL (lien https://www.openstreetmap.org/copyright), via Nominatim et Overpass.`,
        `Ajoute une phrase : « Votre fiche médicale reste sur votre téléphone. » et une autre : « En mode démo, la position est simulée. »`,
        `Dans README.md, ajoute une section « Sources de données et licences » avec les mêmes mentions, et la règle : le serveur appelle ces services, jamais le navigateur ; chaque réponse est mise en cache ; sans réseau, l'appli se replie sur ses données d'exemple.`,
      ], `/a-propos/ cite Open-Meteo (CC BY 4.0), OpenStreetMap (ODbL), Valhalla, Nominatim et Overpass, avec des liens ; le README a la même section.`],
    ],
  },
  'R1-13': {
    type: 'doc', lire: [V2, `README.md`, `docs/rendus/`, `CHANGELOG.md`, `matrice/tasks.json (les tâches v2 : ce qui a été fait)`],
    etapes: [
      [`Mettre à jour le README et les rendus`, [
        `Commence par git log --oneline -40 origin/main et la liste des tâches v2 validées : tu ne décris que ce qui est réellement dans main.`,
        `README.md : l'adresse en ligne (je te la donne), le tableau des écrans avec /plan/ et la nouvelle barre du bas (Accueil, Trajet, Météo, Sac, Routine), le parcours v2 (inscription en 3 étapes, plan, mode démo, bouton SOS). Retire tous les « TODO » et « (en cours) » qui ne sont plus vrais.`,
        `docs/rendus/ : mets à jour chaque texte de rendu avec les fonctions v2 qui concernent le défi (sujet national : plan réel, vraie météo, secours réels ; curl ; MCP ; Prends tes ailes : cache et replis). Aucun chiffre inventé.`,
      ], `README.md et docs/rendus/ ne contiennent plus aucun « TODO » ni « (en cours) », et décrivent le parcours v2.`],
      [`Écrire le CHANGELOG v2 et poser le tag`, [
        `CHANGELOG.md : une entrée « v2.0 — vendredi 4 décembre » avec 3 parties : Ajouté, Modifié, Corrigé, d'après les commits [R…] de main depuis 04:00.`,
        `Après le merge de cette tâche, donne-moi les deux commandes pour poser le tag sur main : git tag v2.0 puis git push origin v2.0 (je les lance moi-même).`,
      ], `CHANGELOG.md a l'entrée v2.0, et git tag montre v2.0 sur main.`],
    ],
  },

  // ---------------- R2 · Jules ----------------
  'R2-09': {
    type: 'ui', lire: [V2, `app/public/inscription/index.html`, `app/public/inscription/inscription.js`],
    etapes: [
      [`Passer de 5 à 3 étapes : Compte, Profil, Trajet`, [
        `Dans app/public/inscription/ : garde le stepper existant et ses validations, mais regroupe en 3 étapes. Étape 1 « Votre compte » : adresse mail, téléphone, mot de passe (mêmes règles qu'aujourd'hui). Étape 2 « Votre profil » : prénom, nom, âge, poids, taille. Étape 3 « Votre trajet » : pour l'instant un simple titre (tâche R2-10).`,
        `La barre de progression dit « Étape 1 sur 3 ». Boutons « Continuer » et « Retour » (48 px au moins, 64 px pour l'action principale). On ne passe à l'étape suivante que si l'étape est valide ; l'erreur s'affiche sous le champ.`,
        `Le choix manuel du biome disparaît de l'inscription : le biome sera trouvé tout seul d'après le lieu de départ (R2-10). Dans l'envoi du profil, mets biome: N2I.biome().`,
      ], `/inscription/ affiche 3 étapes ; « Continuer » refuse un mail invalide ou un mot de passe faible avec un message sous le champ, à 390 px.`],
      [`Expliquer « Pourquoi on vous le demande » et ajouter la fiche médicale`, [
        `À l'étape 2, sous les champs : un bloc <details> « Pourquoi on vous le demande » : « Votre poids sert à calculer l'eau et la nourriture. Votre âge et votre taille servent à doser l'effort. Rien n'est vendu ni partagé. »`,
        `Puis un bloc optionnel « Fiche médicale (facultatif) » : groupe sanguin (liste : A+, A−, B+, B−, AB+, AB−, O+, O−, Je ne sais pas), allergies (texte, 200 caractères), traitements (texte, 200 caractères), contact proche : nom et téléphone.`,
        `Cette fiche n'est JAMAIS envoyée au serveur. À la fin de l'inscription, enregistre-la seulement sur le téléphone : localStorage n2i.medical = { groupe, allergies, traitements, contact_nom, contact_tel } (JSON). Écris-le à l'écran : « Cette fiche reste sur votre téléphone. Elle s'affiche en cas d'urgence. »`,
        `Tous les champs de la fiche sont facultatifs : on peut continuer sans rien remplir. Le téléphone du contact, s'il est rempli, doit avoir 10 chiffres au moins.`,
      ], `Je remplis la fiche médicale puis je termine : localStorage n2i.medical contient mes réponses, et l'onglet Réseau montre que POST /api/profil ne les contient pas.`],
    ],
  },
  'R2-10': {
    type: 'ui', lire: [V2, `data/mock/geo.json`, `data/mock/plan.json`, `app/public/inscription/inscription.js`],
    etapes: [
      [`Construire l'étape « Votre trajet »`, [
        `Dans app/public/inscription/, étape 3 : deux champs avec recherche, « Départ » et « Arrivée ». Quand on tape 2 lettres ou plus : attends 300 ms, appelle N2I.api('/api/geo?q=' + encodeURIComponent(texte)) et affiche 5 résultats au plus dans une liste de boutons (nom, pays, altitude). Un clic choisit le lieu (nom, lat, lon) et ferme la liste. Aucun résultat : « Aucun lieu trouvé. »`,
        `Sous « Départ », un .bouton-2 « Partir d'ici » : prend (await N2I.position()) comme départ, avec le nom « Ma position ».`,
        `Type de trajet : 3 boutons radio avec icône + mot : « Aller simple » (aller_simple), « Boucle » (boucle), « Aller-retour » (aller_retour). Aller simple par défaut. En boucle, le champ Arrivée devient « Point le plus loin ».`,
        `Date de départ (input date, demain par défaut, pas avant aujourd'hui). Heures de marche par jour (nombre, 1 à 12, 6 par défaut). Rythme : 3 boutons radio « Tranquille », « Normal », « Soutenu » (tranquille, normal, soutenu).`,
        `Le bouton final « Créer mon plan » (64 px) reste inactif tant que le départ et l'arrivée ne sont pas choisis dans la liste.`,
      ], `À l'étape 3, taper « dune » propose « Dune 45 » ; après avoir choisi un départ et une arrivée, le bouton « Créer mon plan » s'active.`],
      [`Envoyer le profil, créer le plan, trouver le biome`, [
        `Au clic sur « Créer mon plan » : 1) N2I.api('/api/profil', { body: … }) comme aujourd'hui, puis N2I.setProfil(reponse) ; 2) N2I.api('/api/plan', { body: { depart: { nom, lat, lon }, arrivee: { nom, lat, lon }, type, date_depart, heures_par_jour, rythme, poids_kg } }) ; 3) N2I.api('/api/biome?lat=' + depart.lat + '&lon=' + depart.lon) : si biome n'est pas null, N2I.setBiome(biome) ; 4) enregistre la fiche médicale (n2i.medical) ; 5) va sur /plan/.`,
        `Pendant l'envoi : le bouton affiche « Calcul du plan… » et est inactif (le calcul peut prendre 10 secondes).`,
        `En cas d'erreur à une étape : message clair en .alerte (le texte de l'erreur renvoyée), on reste sur l'étape 3, le bouton redevient actif. Si seul le biome échoue, on continue quand même vers /plan/.`,
        `Si un profil existe déjà (N2I.profil()), propose en haut de l'étape 1 un lien « Refaire seulement mon trajet » qui saute à l'étape 3 et n'envoie que le plan. L'adresse /inscription/?etape=3 ouvre directement l'étape 3.`,
      ], `Je termine l'inscription de Chamonix à Courmayeur : j'arrive sur /plan/, curl localhost:8080/api/plan montre mon départ et mon arrivée, et la couleur de l'appli a suivi le biome.`],
    ],
  },
  'R2-11': {
    type: 'ui', lire: [V2, `app/public/reglages/index.html`, `app/public/reglages/reglages.js`, `app/public/reglages/biomes.js`],
    etapes: [
      [`Ajouter le mode démo « Me placer à… »`, [
        `Dans app/public/reglages/ : une section « Me placer à… » avec un bouton par lieu de N2I.lieuxDemo (Sossusvlei, Mont-Blanc, Amazonie, Svalbard, Atlantique, Serengeti) : nom, pays, et le biome en mot. Cibles de 48 px au moins.`,
        `Un clic appelle N2I.setDemo(id) : la position est simulée dans toute l'appli (météo, urgence, biome, carte) et la couleur change tout de suite. Le lieu actif est marqué par une icône + le mot « Actif » (aria-pressed="true").`,
        `Un .bouton-2 « Revenir à ma vraie position » appelle N2I.setDemo(null). Sous la liste, un texte (aria-live) : « Position simulée : Mont-Blanc. Toute l'appli suit. » ou « Position réelle. »`,
      ], `Dans /reglages/, je clique « Svalbard » : la page passe aux couleurs de la banquise, et /meteo/ affiche ensuite la météo du Svalbard.`],
      [`Trouver le biome tout seul, et pouvoir le forcer`, [
        `Remplace la détection v1 (zones de /api/biomes) par : N2I.apiIci('/api/biome'). Si la réponse a un biome (pas null) : N2I.setBiome(biome) et affiche « Biome détecté : Montagne. » suivi de la raison renvoyée (reponse.raison). Si biome est null : « Biome inchangé. » et on garde le biome actuel.`,
        `Un interrupteur « Biome automatique » (case, role="switch"), mémorisé dans localStorage n2i.biome.auto (true par défaut). Quand il est actif : la détection se lance à l'ouverture de la page et avec un bouton « Détecter maintenant ».`,
        `Le sélecteur existant (afficherBiomes) devient « Forcer un biome » : choisir un biome à la main coupe l'interrupteur automatique. Dis-le à l'écran : « Biome forcé. L'automatique est coupé. »`,
        `Erreur réseau : « Détection impossible. Biome inchangé. », sans plantage.`,
      ], `Avec « Biome automatique » actif et le Mont-Blanc choisi en démo, /reglages/ affiche « Biome détecté : Montagne » et sa raison ; choisir « Jungle » à la main coupe l'automatique.`],
    ],
  },

  // ---------------- R3 · Arthur C. ----------------
  'R3-08': {
    type: 'ui', lire: [V2, `data/mock/plan.json`, `app/public/plan/index.html`, `app/public/parcours/parcours.js (pour le style de code)`],
    etapes: [
      [`Afficher le résumé du plan et les jours`, [
        `Dans app/public/plan/ : remplace la page d'attente. Crée plan.css et plan.js (chargé en defer). Lis N2I.api('/api/plan') et garde la réponse dans localStorage n2i.plan pour le hors connexion (sans réseau : affiche la dernière copie et « Hors connexion »).`,
        `En-tête : « Votre plan », puis « Départ → Arrivée » (plan.depart.nom, plan.arrivee.nom) et le type en mot (Aller simple, Boucle, Aller-retour).`,
        `En haut du contenu : le nombre de jours en .chiffre avec le mot « jours », puis 3 .pastille : distance (62,2 km), montée (205 m), marche (12,8 h). Nombres à la française (virgule).`,
        `Une .carte par jour de plan.jours : « Jour 1 · jeu. 10 déc. », la distance et la durée du jour, les fenêtres de marche (« Marchez de 06:00 à 10:30, puis de 16:30 à 19:30. »), l'eau du jour (« Eau : 6,4 L ») et le résumé.`,
        `Si plan.source vaut "ligne_droite" ou "mock" : une .pastille « Tracé estimé ». Si plan.meteo vaut "habituelle" : « Météo : conditions habituelles de la saison. »`,
      ], `/plan/ affiche « 3 jours », 62,2 km, 205 m, 12,8 h et une carte par jour avec ses fenêtres de marche, à 390 px.`],
      [`Dessiner le profil, l'eau et la nourriture`, [
        `Profil altimétrique : un SVG (viewBox 0 0 360 120, largeur 100 %) avec une aire remplie tracée d'après plan.profil (km en x, altitude en y). Remplissage var(--surface), trait var(--encre) ou currentColor : aucune couleur en dur. Sous le SVG, en texte : « De 575 m à 780 m » et les repères 0 km et le total. role="img" et aria-label qui décrit le profil.`,
        `.carte « Eau » : par jour (plan.eau.par_jour_l), au total (total_l), et en gros la phrase « Portez 12,8 L au plus. » (portage_max_l). Puis la liste des points d'eau (plan.eau.points) : icône goutte + nom + « km 13,9 ». Aucun point : « Aucun point d'eau. Portez tout. »`,
        `.carte « Nourriture » : kcal par jour, grammes par jour, poids total (« 2,6 kg pour 3 jours »).`,
      ], `/plan/ montre le profil du trajet, la phrase « Portez 12,8 L au plus. », les 3 points d'eau et « 2,6 kg pour 3 jours ».`],
      [`Afficher les dangers, la liste de sac et les liens`, [
        `Les dangers (plan.dangers), le plus grave d'abord, en .alerte : icône + mot du niveau (Attention, Danger), titre, message, consigne, et « Jour 2 » ou « km 13,9 » s'ils existent. Aucun danger : « Aucun danger repéré. Restez prudent. »`,
        `« Votre sac » : une .liste d'après plan.sac : nom, quantité, pourquoi. Les éléments obligatoires portent une icône + le mot « Obligatoire ».`,
        `En bas : .bouton « Voir la carte » (/carte/), .bouton-2 « Voir les étapes » (/parcours/), .bouton-2 « Refaire mon plan » (/inscription/?etape=3), puis l'attribution (plan.attribution) en .aide.`,
        `Tout texte venant du plan passe par N2I.esc(). Une erreur de l'API affiche « Plan indisponible. Réessayez. » avec un bouton, jamais une page blanche.`,
      ], `/plan/ affiche les 3 dangers avec icône + mot, les 9 éléments du sac, les 3 boutons et l'attribution ; rien ne déborde à 390 px.`],
    ],
  },
  'R3-09': {
    type: 'ui', lire: [V2, `data/mock/meteo.json`, `data/mock/plan.json`, `data/mock/stocks.json`, `app/public/accueil/accueil.js`],
    etapes: [
      [`Mettre le ressenti et le bulletin du matin en tête`, [
        `Dans app/public/accueil/ : la météo se lit avec N2I.apiIci('/api/meteo') et les alertes avec N2I.apiIci('/api/alertes') (position réelle ou simulée) au lieu de N2I.api.`,
        `Le gros chiffre (.chiffre) devient le RESSENTI (actuel.ressenti_c) avec le mot « ressenti », et la température réelle en plus petit à côté.`,
        `Sous le chiffre, le « bulletin du matin » en 2 phrases courtes, d'après jours[0] et le jour en cours du plan (N2I.api('/api/plan')) : « Aujourd'hui : 46 °C au plus, UV 11. » puis « Marchez de 06:00 à 10:30, puis de 16:30 à 19:30. » (fenetres du jour).`,
        `Si (await N2I.position()).source vaut 'demo' : une .pastille « Position simulée : Mont-Blanc ». Si meteo.source vaut "mock" : « Données d'exemple ».`,
        `Corrige l'avertissement du navigateur : navigator.vibrate ne s'appelle plus au chargement, seulement après un geste de l'utilisateur (premier pointerdown), et jamais deux fois pour la même alerte.`,
      ], `/accueil/ affiche le ressenti en gros et le bulletin du matin ; la console ne montre plus « Blocked call to navigator.vibrate ».`],
      [`Afficher l'eau, le jour du plan et le rappel du check`, [
        `Le jour du plan : d'après plan.date_depart et la date du jour, « Jour 2 sur 3 » (avant le départ : « Départ dans 6 jours » ; après la fin : « Trajet terminé »).`,
        `Une .carte « Eau » : N2I.api('/api/stocks'), article d'id "eau" : « Il vous reste 38 L. » puis « Besoin du jour : 6,4 L. » (eau_l du jour du plan). Si le stock est plus petit que le besoin du jour : en .alerte avec icône + mot « Danger ».`,
        `Le rappel du check du matin : lis localStorage n2i.check. Si sa date n'est pas celle du jour : une .alerte « Check du matin à faire. » avec un lien .bouton-2 vers /sac/. Sinon une ligne « Check fait à 06:12. » avec une icône.`,
        `Garde les raccourcis existants de l'accueil (carte, étapes, vigilance, stocks, urgence) et ajoute « Mon plan » (/plan/).`,
        `Un bouton SOS flottant est maintenant posé par app.js sur toutes les pages (en bas à droite, 64 px, au-dessus de la barre du bas). Ta barre fixe « Appeler le QG » passe dessous : remets ce bouton dans le flux de la page (non fixe), ou laisse 88 px libres à droite.`,
      ], `/accueil/ affiche « Jour … sur 3 » ou « Départ dans … jours », l'eau restante face au besoin du jour, et le rappel « Check du matin à faire » tant que n2i.check n'est pas daté du jour.`],
    ],
  },
  'R3-10': {
    type: 'ui', lire: [V2, `data/mock/plan.json`, `data/mock/lieux.json`, `app/public/carte/carte.js`],
    etapes: [
      [`Tracer le vrai trajet et ma position`, [
        `Dans app/public/carte/ : la carte SVG hors connexion dessine maintenant plan.trace (N2I.api('/api/plan'), copie dans n2i.plan pour le hors connexion) en une seule polyline. La projection se cale sur les bornes de la trace, avec une marge.`,
        `Marque le départ et l'arrivée (icône + nom), et la fin de chaque jour (plan.jours[i].arrivee) par un point numéroté « J1 », « J2 ».`,
        `Ma position vient de (await N2I.position()) : un cercle avec la classe .pulse si elle existe dans la charte, et le mot « Vous ». Si source vaut 'demo' : « Position simulée » sous la carte. Si la position est très loin du trajet, elle est indiquée par une phrase (« Vous êtes à 8 400 km du trajet. ») au lieu d'écraser l'échelle.`,
        `Les textes du SVG font 16 px au moins à l'écran. Les étapes dangereuses de /api/parcours restent affichées comme avant.`,
      ], `/carte/ dessine le trajet du plan (15 points pour le mock) avec départ, arrivée, J1 et J2, et ma position.`],
      [`Ajouter les points d'eau et le cap`, [
        `Points d'eau : ceux du plan (plan.eau.points) et ceux autour de moi (N2I.apiIci('/api/lieux?type=eau')), sans doublon (même nom ou moins de 200 m). Chacun : icône goutte + le mot « Eau » dans la légende, et son nom dans une liste sous la carte avec la distance.`,
        `Le cap : calcule l'azimut de ma position vers la prochaine fin de journée du plan et affiche « Cap : 042° nord-est · 12,4 km » en texte, toujours (aucun capteur requis).`,
        `Boussole, si le téléphone le permet (événement deviceorientation, après un clic sur « Activer la boussole ») : une flèche tourne vers ce cap. Sans capteur ou sans autorisation : le texte du cap suffit, sans message d'erreur.`,
      ], `/carte/ montre les points d'eau avec leur distance et la ligne « Cap : …° … · … km ».`],
    ],
  },
  'R3-11': {
    type: 'ui', lire: [`app/public/sw.js`, `app/public/js/app.js`],
    etapes: [
      [`Mettre le hors connexion à jour pour la v2`, [
        `Dans app/public/sw.js (R0 l'a déjà passé en 'n2i-v2' et en « réseau d'abord » pour les pages et les scripts : garde cette stratégie) : passe le cache à 'n2i-v3' pour que chaque téléphone reprenne tes ajouts. Ajoute 'plan' à ECRANS et '/js/ondes.js' à RESSOURCES. Un fichier absent de la liste ne doit pas faire échouer toute l'installation (c'est déjà le cas : vérifie-le).`,
        `Les appels /api/… restent en « réseau d'abord, puis cache ». Comme les adresses v2 portent ?lat=…&lon=…, en cas d'échec du réseau cherche d'abord la même adresse dans le cache, puis la même route sans tenir compte des paramètres (caches.match avec ignoreSearch).`,
        `Ne mets jamais en cache une réponse en erreur (code 400 ou plus), ni les POST.`,
        `Vérifie avec les outils de développement : Application > Service Workers, puis mode hors connexion.`,
      ], `Après une visite en ligne de /accueil/, /plan/ et /meteo/, je coupe le réseau : les 3 écrans s'affichent encore avec leurs dernières données.`],
    ],
  },

  // ---------------- R5 · Arthur P. ----------------
  'R5-08': {
    type: 'back', lire: [V2, MODULES, EXTERNE, `app/api/meteo.js`, `data/mock/meteo.json`, `data/mock/alertes.json`],
    etapes: [
      [`Servir la vraie météo du point`, [
        `Dans app/api/meteo.js, fonction meteo({ lat, lon }, ctx) : appelle Open-Meteo avec ctx.externe.appel(url, { ttl_s: 900 }), lat et lon arrondis à 2 décimales dans l'URL (meilleur cache).`,
        `URL : https://api.open-meteo.com/v1/forecast?latitude=LAT&longitude=LON&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,uv_index,weather_code&hourly=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_min,temperature_2m_max,apparent_temperature_max,apparent_temperature_min,uv_index_max,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max,weather_code,sunrise,sunset&forecast_days=5&forecast_hours=24&timezone=auto`,
        `Convertis vers le format du contrat (partie v2) : actuel { temperature_c, ressenti_c, humidite_pct, vent_kmh, rafales_kmh, uv, code, resume }, soleil { lever, coucher } en HH:MM, heures : 6 tranches de 3 h à partir de maintenant { heure, temperature_c, ressenti_c, resume }, jours : 5 jours { date, min_c, max_c, ressenti_max_c, uv_max, rafales_max_kmh, pluie_mm, code, resume, risque_orage_pct }. Températures arrondies à l'entier. Ajoute aussi ressenti_min_c dans chaque jour (il sert aux alertes de froid).`,
        `resume : une table code WMO vers français (0 Dégagé ; 1, 2, 3 Nuageux ; 45, 48 Brouillard ; 51 à 67 Pluie ; 71 à 77 Neige ; 80 à 82 Averses ; 85, 86 Averses de neige ; 95, 96, 99 Orage). risque_orage_pct : precipitation_probability_max si le code du jour est 95, 96 ou 99, sinon 0.`,
        `lieu : le nom du pays et les coordonnées (« France · 45.86, 6.83 »), avec ctx.externe.pays(lat, lon) lancé en parallèle ; « En mer » si pays vaut null ; seulement les coordonnées si pays() échoue. mis_a_jour : la date ISO de maintenant. source : "open-meteo".`,
        `Tout est dans un try/catch : si Open-Meteo ne répond pas, renvoie le mock comme le bouchon actuel, avec source: "mock". La route ne renvoie jamais d'erreur à cause du service.`,
      ], `curl "localhost:8080/api/meteo?lat=45.855&lon=6.83" renvoie source "open-meteo", 6 heures et 5 jours avec des températures de montagne ; curl "localhost:8080/api/meteo" renvoie toujours le mock de Sossusvlei (47 °C) ; avec HORS_LIGNE=1 node app/server.js, la première commande renvoie source "mock".`],
      [`Calculer les alertes par règles`, [
        `Dans app/api/meteo.js, fonction alertes({ lat, lon }, ctx) : repars de la même météo (appelle ta fonction interne : grâce au cache, Open-Meteo n'est pas rappelé).`,
        `Applique la table du contrat sur chacun des 5 jours : ressenti max > 40 °C : type chaleur, niveau danger ; code 95, 96 ou 99 : orage, danger ; rafales max > 60 km/h : vent, attention ; UV max > 8 : type autre, titre « UV très forts », attention ; ressenti min < −10 °C : froid, attention (danger sous −25 °C).`,
        `Chaque alerte suit le format v1 : { id (stable, par exemple « chaleur-2026-12-04 »), type, niveau, titre, message, consigne, debut, fin }. message : ce qui se passe, avec le chiffre (« Ressenti de 44 °C samedi. »). consigne : quoi faire, 10 mots au plus (« Restez à l'ombre de 12 h à 16 h. »). debut et fin : le jour concerné, de 00:00 à 23:59, en ISO.`,
        `Une alerte par règle et par jour au plus, triées de la plus proche à la plus lointaine. Réponse : { alertes, niveaux: ['info', 'attention', 'danger'], source }. Si la météo vient du mock : renvoie le mock des alertes avec source "mock".`,
      ], `curl "localhost:8080/api/alertes?lat=78.2232&lon=15.6267" (Svalbard) renvoie au moins une alerte de type froid ou vent si la météo du jour le justifie, et sinon "alertes": [] ; curl "localhost:8080/api/alertes" renvoie toujours les 3 alertes du mock.`],
    ],
  },
  'R5-09': {
    type: 'back', lire: [V2, MODULES, EXTERNE, `app/api/secours.js`, `data/mock/urgences.json`],
    etapes: [
      [`Donner les vrais numéros d'urgence du pays`, [
        `Crée app/api/numeros.json : une table code ISO du pays (2 lettres majuscules) vers { general, police, ambulance, pompiers }. Mets au moins : FR, IT, CH, ES, DE, AT, BE, GB, IE, NO, SJ (les numéros de la Norvège), SE, FI, IS, US, CA, MX, BR, PE, AR, CL, MA, TZ, KE, ZA, NA, NP, IN, AU, NZ.`,
        `Règle de sécurité : n'écris QUE des numéros dont tu es sûr. Dans le doute, mets seulement { "general": "112" } (le 112 marche depuis un mobile dans la plupart des pays). Un faux numéro d'urgence est pire que pas de numéro. Dis-moi lesquels tu as laissés à 112 seul, pour que je les vérifie.`,
        `Dans app/api/secours.js, fonction secours({ lat, lon }, ctx) : trouve le pays avec ctx.externe.pays(lat, lon). Pays connu : numeros = la ligne de la table (ou { general: '112' } si le pays n'y est pas). Pays null (en mer) : pays: null et numeros: { general: '112', mer: 'Canal 16 (VHF)' }. Si pays() échoue : pays: null, numeros: { general: '112' }.`,
        `Charge numeros.json une seule fois, au démarrage (require). Garde qg et position dans la réponse, comme le bouchon.`,
      ], `curl "localhost:8080/api/secours?lat=45.855&lon=6.83" renvoie pays FR et les numéros 112, 15, 17, 18 ; avec lat=30&lon=-40, pays null et le canal 16.`],
      [`Trouver le vrai hôpital le plus proche`, [
        `Dans secours() : cherche les hôpitaux autour du point, dans cet ordre, en t'arrêtant au premier qui répond avec au moins un résultat.`,
        `1) Overpass, délai de 8 s : ctx.externe.appel('https://overpass-api.de/api/interpreter', { methode: 'POST', corps: 'data=' + encodeURIComponent(requete), entetes: { 'Content-Type': 'application/x-www-form-urlencoded' }, ttl_s: 21600, delai_ms: 8000, cle: 'hopital ' + lat2 + ' ' + lon2 }) avec requete = [out:json][timeout:8];nwr(around:60000,LAT,LON)[amenity=hospital];out tags center 30; — chaque élément a lat/lon (ou center.lat/center.lon), tags.name, tags.phone ou tags['contact:phone'].`,
        `2) Nominatim (ce serveur est souvent plus disponible) : https://nominatim.openstreetmap.org/search?amenity=hospital&format=jsonv2&limit=20&extratags=1&bounded=1&accept-language=fr&viewbox=LON_MIN,LAT_MAX,LON_MAX,LAT_MIN avec une boîte de ±0,6° autour du point, puis de ±2,5° si la première est vide. Options : { ttl_s: 21600, intervalle_ms: 1100, delai_ms: 8000 } (1 requête par seconde au plus : c'est leur règle). Chaque résultat a lat, lon (en texte), name, extratags.phone.`,
        `3) Repli : les centres du mock (comme le bouchon actuel), avec source: "mock".`,
        `Garde le plus proche (ctx.haversine) à moins de 300 km : hopital = { nom (ou « Hôpital » sans nom), lat, lon, distance_km (1 décimale), telephone (ou null) }, sinon hopital: null. source : "overpass", "nominatim" ou "mock". lat2 et lon2 : le point arrondi à 2 décimales.`,
        `Aucune de ces recherches ne doit faire planter ni ralentir la route de plus de 20 s au total.`,
      ], `curl "localhost:8080/api/secours?lat=45.855&lon=6.83" renvoie un hôpital réel de la vallée de Chamonix ou de Sallanches à moins de 40 km, avec source "overpass" ou "nominatim" ; le même appel une seconde fois répond en moins de 100 ms (cache).`],
    ],
  },
  'R5-10': {
    type: 'ui', lire: [V2, `app/public/urgence/index.html`, `app/public/urgence/urgence.js`, `app/public/js/app.js (le bouton SOS : il ouvre /urgence/?sos=1 après 2 s d'appui)`],
    etapes: [
      [`Afficher le vrai numéro, mes coordonnées et l'hôpital`, [
        `Dans app/public/urgence/ : au chargement, lis s = await N2I.apiIci('/api/secours') et p = await N2I.position(). Garde la dernière réponse dans localStorage n2i.secours pour le hors connexion.`,
        `Tout en haut, le .bouton d'appel principal (64 px) : « Appeler le 112 » avec le vrai numéro s.numeros.general, en lien tel:. En dessous, un .bouton-2 par numéro présent : Police, Ambulance, Pompiers, et en mer la ligne « En mer : canal 16 (VHF) » en texte. Puis « Appeler le QG » (s.qg.telephone).`,
        `Mes coordonnées en TRÈS gros (34 px au moins, police de titre) : « 45.8550, 6.8300 », avec le pays en dessous, et un .bouton-2 « Copier » (navigator.clipboard, avec un repli silencieux).`,
        `Si p.source vaut 'demo' : une .alerte « Position simulée (mode démo). Ce ne sont pas vos vraies coordonnées. » Si p.source vaut 'memoire' ou 'defaut' : « Position approximative. »`,
        `Une .carte « Hôpital le plus proche » : nom, distance (« 8,4 km »), .bouton « Appeler » si telephone existe, et un lien « Ouvrir dans une carte » (geo:LAT,LON). hopital null : « Aucun hôpital à moins de 300 km. »`,
        `Garde en dessous le bloc v1 « Que se passe-t-il ? » (les 5 situations et le centre adapté).`,
      ], `/urgence/ à 390 px : le bouton d'appel du numéro du pays en premier, mes coordonnées en très gros, l'hôpital le plus proche avec sa distance ; en mode démo, l'avertissement « Position simulée » est visible.`],
      [`Préparer le SMS, la fiche médicale et l'alerte SOS`, [
        `Un .bouton-2 « Envoyer un SMS de secours » : lien sms: vers le contact proche de la fiche médicale (n2i.medical.contact_tel) ou, à défaut, le QG. Le texte est pré-rempli (encodeURIComponent, format sms:NUMERO?body=TEXTE) : « SOS. Je suis Prénom Nom. Position : 45.8550, 6.8300 (France). Carte : https://www.openstreetmap.org/?mlat=45.8550&mlon=6.8300 Groupe sanguin : O+. Allergies : … » avec N2I.profil() et la fiche. Les parties vides sont retirées.`,
        `Une .carte « Fiche médicale » en lecture seule d'après localStorage n2i.medical : groupe sanguin, allergies, traitements, contact proche (avec un lien tel:). Aucune fiche : « Aucune fiche médicale. Remplissez-la à l'inscription. »`,
        `Si l'adresse contient ?sos=1 (appui long sur le bouton SOS) : envoie une seule fois N2I.api('/api/centre/alerte', { body: { type: 'sos', message: 'SOS. Position : 45.8550, 6.8300.' } }), retire le paramètre de l'adresse (history.replaceState) pour ne pas renvoyer l'alerte au rechargement, et affiche en haut une .alerte « Alerte envoyée au QG. » (ou « Pas de réseau. Appelez le 112. » en cas d'échec). En mode démo, le message envoyé commence par « [DÉMO] ».`,
        `Tout texte venant des données ou de la fiche passe par N2I.esc().`,
      ], `J'ouvre /urgence/?sos=1 : « Alerte envoyée au QG » s'affiche, curl localhost:8080/api/centre/notifications montre une notification de type sos, et recharger la page n'en crée pas une seconde ; le lien SMS contient mes coordonnées.`],
    ],
  },
  'R5-11': {
    type: 'back', lire: [V2, MODULES, EXTERNE, `app/api/secours.js`, `data/mock/lieux.json`, `app/public/js/suivi.js`],
    etapes: [
      [`Servir les vrais points d'eau et hôpitaux autour`, [
        `Dans app/api/secours.js, fonction lieux({ lat, lon, type }, ctx). Pour type "eau" : d'abord Overpass (délai 8 s, cache 6 h) avec [out:json][timeout:8];(nwr(around:25000,LAT,LON)[amenity=drinking_water];nwr(around:25000,LAT,LON)[natural=spring];nwr(around:25000,LAT,LON)[man_made=water_well];);out tags center 60; — type du lieu : robinet (drinking_water), source (spring), puits (water_well).`,
        `Puis, si Overpass ne répond pas : Nominatim, https://nominatim.openstreetmap.org/search?amenity=drinking_water&format=jsonv2&limit=30&bounded=1&accept-language=fr&viewbox=LON_MIN,LAT_MAX,LON_MAX,LAT_MIN (boîte de ±0,25°), options { ttl_s: 21600, intervalle_ms: 1100 }. Puis le mock (bouchon actuel).`,
        `Pour type "hopital" : réutilise la recherche de la tâche R5-09 (même fonction interne, même cache).`,
        `Réponse du contrat : { type, lieux: [ { id, nom (ou « Point d'eau » sans nom), type, lat, lon, distance_km, telephone } ], rayon_km, source }, triés du plus proche au plus loin, 20 au plus.`,
      ], `curl "localhost:8080/api/lieux?lat=45.9237&lon=6.8693&type=eau" renvoie des points d'eau réels autour de Chamonix avec source "overpass" ou "nominatim" ; avec HORS_LIGNE=1, la réponse vient du mock.`],
      [`Faire suivre le mode démo au suivi de position`, [
        `Dans app/public/js/suivi.js : remplace l'appel direct à navigator.geolocation par N2I.position().`,
        `Si la source est 'demo', 'memoire' ou 'defaut' : n'envoie RIEN à /api/positions (une position simulée ou ancienne fausserait l'alerte d'immobilité du QG). Si la source est 'gps' : envoie comme aujourd'hui { lat, lon, precision_m }.`,
        `Pré-alerte : quand /api/suivi/statut indique immobile_depuis_min au-dessus des deux tiers de seuil_min sans être encore immobile, le bandeau demande « Vous ne bougez plus. Tout va bien ? » avec le bouton « Je vais bien » existant.`,
      ], `Avec le mode démo actif, l'onglet Réseau ne montre aucun POST /api/positions ; sans mode démo, sur localhost avec la géolocalisation autorisée, le POST part toutes les 60 s.`],
    ],
  },

  // ---------------- R6 · Maixent ----------------
  'R6-08': {
    type: 'back', lire: [V2, MODULES, EXTERNE, `app/api/trajet.js`, `data/mock/geo.json`],
    etapes: [
      [`Chercher un lieu par son nom`, [
        `Dans app/api/trajet.js, fonction geo({ q }, ctx) : appelle ctx.externe.appel('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=5&language=fr&format=json', { ttl_s: 86400 }).`,
        `Convertis results (absent s'il n'y a rien) vers le contrat : { nom (name, suivi de admin1 entre parenthèses s'il existe), pays (country), code_pays (country_code), lat (latitude), lon (longitude), altitude_m (elevation arrondie) }. Réponse : { resultats, source: "open-meteo" }.`,
        `Ajoute en tête les lieux du mock (data/mock/geo.json, via ctx.lireEtat('geo')) dont le nom contient q : les 6 lieux de démo restent trouvables. 5 résultats au plus, sans doublon de nom.`,
        `Si le service ne répond pas : la recherche dans le mock seule, avec source: "mock" (le bouchon actuel).`,
      ], `curl "localhost:8080/api/geo?q=Chamonix" renvoie Chamonix-Mont-Blanc (France, 45.92, 6.87, 1060 m) avec source "open-meteo" ; curl "localhost:8080/api/geo?q=dune" renvoie toujours « Dune 45 ».`],
      [`Tracer l'itinéraire à pied et lire les altitudes`, [
        `Fonction itineraire(points, ctx) : POST https://valhalla1.openstreetmap.de/route avec ctx.externe.appel(url, { methode: 'POST', corps: JSON.stringify({ locations: points.map((p) => ({ lat: p.lat, lon: p.lon })), costing: 'pedestrian', units: 'kilometers', directions_type: 'none' }), entetes: { 'Content-Type': 'application/json' }, ttl_s: 86400, delai_ms: 12000, cle: 'route ' + points arrondis à 4 décimales }).`,
        `La réponse a trip.legs : pour chaque leg, summary.length (km) et shape, une polyline encodée de précision 6 (on divise par 1e6). Décode chaque shape, mets les legs bout à bout, puis réduis à 200 points au plus (un point sur N, en gardant le premier et le dernier). Renvoie { distance_km (1 décimale), trace: [[lat, lon], …], source: 'valhalla' }.`,
        `Si Valhalla ne répond pas ou ne trouve pas de chemin (désert, mer, banquise) : le repli actuel en ligne droite, mais avec un point tous les 2 km environ entre les points (pour que le profil ait du relief), et source: 'ligne_droite'. Cette fonction ne lève jamais d'erreur.`,
        `Fonction altitudes(trace, ctx) : https://api.open-meteo.com/v1/elevation?latitude=LAT1,LAT2,…&longitude=LON1,LON2,… par lots de 100 points au plus, { ttl_s: 86400 }. La réponse est { elevation: [..] }. Renvoie un tableau de la même longueur que trace ; null partout si le service ne répond pas.`,
      ], `node -e "const t=require('./app/api/trajet');t.itineraire([{lat:45.9237,lon:6.8693},{lat:45.8992,lon:6.9281}],{externe:require('./app/api/externe'),haversine:()=>0}).then(r=>console.log(r.source,r.distance_km,r.trace.length))" affiche valhalla, une distance de 3 à 5 km et 200 points au plus.`],
    ],
  },
  'R6-09': {
    type: 'back', lire: [V2, MODULES, `app/api/plan.js`, `app/api/trajet.js`, `app/api/meteo.js`, `app/api/secours.js`, `data/mock/plan.json`, `data/mock/parcours.json`],
    etapes: [
      [`Écrire le calcul pur du plan`, [
        `Dans app/api/plan.js : une fonction pure et exportée calculer({ demande, distance_km, trace, altitudes, source, jours_meteo, soleil, points_eau }) qui renvoie le plan au format du contrat (partie v2, « Plan »), sans aucun appel réseau. C'est elle qui applique les formules du contrat, à la lettre.`,
        `Profil : 60 points au plus { km, altitude_m } (km cumulés le long de la trace). denivele_plus_m et denivele_moins_m : somme des montées et des descentes du profil, en ignorant les variations de moins de 3 m. altitude_min_m, altitude_max_m. Sans altitudes (null) : profil vide et dénivelés à 0.`,
        `Durée : distance_km / 5 + denivele_plus_m / 600 (ou distance_km / 4 si source vaut 'ligne_droite'), fois le rythme (tranquille 1,2 ; normal 1 ; soutenu 0,85). type aller_retour : distance, dénivelés et durée doublés (la montée de l'aller devient la descente du retour). nb_jours = Math.ceil(duree / heures_par_jour). Jours de durée égale, coupés le long de la trace : { jour, date, km, denivele_plus_m, duree_h, depart, arrivee, fenetres, eau_l, nourriture_kcal, resume }.`,
        `Fenêtres, eau et nourriture : formules du contrat, avec le max du jour pris dans jours_meteo (le dernier jour connu sert pour les jours suivants ; sans météo : 25 °C). eau : { litres_par_heure, par_jour_l, total_l, portage_max_l, points } ; nourriture : { kcal_par_jour, poids_par_jour_g, poids_total_kg }.`,
        `Dangers (règles du contrat : pente > 20 %, plus de 20 km sans eau, chaleur, froid, orage, vent) et liste de sac déduite : eau (portage_max_l), nourriture (poids total), puis selon les dangers : chapeau, lunettes et crème solaire (chaleur ou UV > 6), veste chaude et gants (froid), veste de pluie (pluie ou orage), et toujours : téléphone et batterie, trousse de secours, lampe frontale, boussole, couverture de survie. Chaque élément : { nom, quantite, pourquoi (10 mots au plus), obligatoire }.`,
      ], `node -e "const p=require('./app/api/plan');const m=require('./data/mock/plan.json');const r=p.calculer({demande:{type:'aller_simple',date_depart:'2026-12-10',heures_par_jour:6,rythme:'normal',poids_kg:74,depart:m.depart,arrivee:m.arrivee},distance_km:62.2,trace:m.trace,altitudes:m.profil.map(x=>x.altitude_m),source:'valhalla',jours_meteo:[{max_c:46,ressenti_max_c:50,code:0}],points_eau:m.eau.points});console.log(r.duree_marche_h,r.nb_jours,r.eau.par_jour_l,r.nourriture.kcal_par_jour)" affiche 12.8 3 6.4 3685.`],
      [`Assembler le plan réel et le brancher sur toute l'appli`, [
        `Fonction creer(corps, ctx) (garde erreurDemande) : 1) points = départ, passages, arrivée (boucle : on revient au départ à la fin) ; 2) const t = await require('./trajet').itineraire(points, ctx) ; 3) altitudes = await require('./trajet').altitudes(t.trace, ctx) ; 4) météo au départ : const [, m] = await require('./meteo').meteo({ lat, lon }, ctx) pour m.jours et m.soleil ; 5) points d'eau : require('./secours').lieux({ lat, lon, type: 'eau' }, ctx) au départ, au milieu et à l'arrivée de la trace, en parallèle, chaque point d'eau gardé seulement s'il est à moins de 2 km de la trace, avec son km le long du trajet ; 6) plan = calculer(…).`,
        `Chaque appel extérieur est entouré d'un try/catch : sans météo ou sans points d'eau, le plan se calcule quand même. poids_kg : celui de la demande, sinon celui du profil (ctx.lireEtat('profil').poids_kg), sinon 70.`,
        `meteo : "prevision" si la fin du trajet est à moins de 16 jours d'aujourd'hui, sinon "habituelle". attribution : la phrase du contrat. id : 'plan-' + Date.now().toString(36). cree_le : maintenant.`,
        `Enregistre : ctx.remplacer('plan', plan). Mets aussi à jour, au format v1 : l'état parcours (id, description « De Départ à Arrivée, 62 km, 3 jours. », depart, arrivee, etapes : une étape "importante" par fin de journée et par point d'eau, une "dangereuse" par danger qui a un km ; chaque étape a id, ordre, nom, lat, lon, jour, type, raison, consigne) et profil.mission = { nom: 'Départ → Arrivée', debut: date_depart, duree_jours: nb_jours, jour: 1 }. Puis await Promise.all([ctx.sauver('plan'), ctx.sauver('parcours'), ctx.sauver('profil')]).`,
        `Réponse : [201, plan]. Le tout répond en moins de 25 s même si tous les services sont lents.`,
      ], `curl -X POST localhost:8080/api/plan -H "Content-Type: application/json" -d '{"depart":{"nom":"Chamonix","lat":45.9237,"lon":6.8693},"arrivee":{"nom":"Courmayeur","lat":45.7969,"lon":6.9689}}' renvoie un plan source "valhalla" avec une trace, un profil et des jours ; ensuite curl localhost:8080/api/parcours montre des étapes de ce trajet et curl localhost:8080/api/profil la mission « Chamonix → Courmayeur ».`],
    ],
  },
  'R6-10': {
    type: 'back', lire: [V2, MODULES, EXTERNE, `app/api/biome.js`, `data/mock/biomes.json`],
    etapes: [
      [`Trouver le biome d'un point par règles`, [
        `Dans app/api/biome.js, fonction biome({ lat, lon }, ctx). Rassemble en parallèle (Promise.allSettled), chaque appel avec un cache de 30 jours ({ ttl_s: 2592000 }) et le point arrondi à 2 décimales : l'altitude (https://api.open-meteo.com/v1/elevation?latitude=LAT&longitude=LON, réponse { elevation: [n] }), le pays (ctx.externe.pays(lat, lon) : null = en mer) et le climat de l'année dernière (https://archive-api.open-meteo.com/v1/archive?latitude=LAT&longitude=LON&start_date=2025-01-01&end_date=2025-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto : moyenne de daily.temperature_2m_mean, somme de daily.precipitation_sum, en ignorant les null).`,
        `Applique les règles du contrat, dans l'ordre, la première vraie gagne : Montagne (altitude > 1 500 m) ; Banquise (latitude au-delà de 60° nord ou sud ET température moyenne < 0 °C) ; Océan (aucun pays) ; Désert (pluie < 250 mm par an) ; Jungle (entre les tropiques, latitude entre −23,5 et 23,5, ET pluie > 1 500 mm) ; Savane (entre les tropiques ET pluie de 500 à 1 500 mm) ; sinon biome: null.`,
        `Une donnée manquante (appel en échec) rend sa règle fausse, sans erreur. Si les trois appels échouent : le repli sur les zones du mock (le bouchon actuel), avec source: "zone".`,
        `Réponse : { biome, raison, altitude_m, pays (code ou null), temperature_moyenne_c, pluie_mm_an, source: "regles" }. raison : une phrase courte avec le chiffre qui décide (« Altitude : 3 623 m. », « Pluie : 12 mm par an. », « Aucun pays ici : vous êtes en mer. », « Froid polaire : −6 °C en moyenne. »).`,
      ], `Les 6 lieux de démo donnent le bon biome : curl "localhost:8080/api/biome?lat=-24.7275&lon=15.342" desert ; lat=45.855&lon=6.83 montagne ; lat=-3.4653&lon=-62.2159 jungle ; lat=78.2232&lon=15.6267 banquise ; lat=30&lon=-40 ocean ; lat=-2.3333&lon=34.8333 savane (ou montagne si l'altitude dépasse 1 500 m : dis-le-moi).`],
    ],
  },
  'R6-11': {
    type: 'back', lire: [V2, `app/mcp/outils.js`, `app/mcp/securite.js`, `app/mcp/README.md`, `app/api/index.js (ce qu'il exporte)`],
    etapes: [
      [`Ajouter les outils MCP de la v2`, [
        `Dans app/mcp/outils.js, sur le modèle des outils existants (mêmes protections, même balisage des textes venant des données) : 3 outils en lecture seule.`,
        `plan_de_marche : lit l'état « plan » (comme les autres outils lisent leur état) et renvoie un résumé : départ → arrivée, distance, montée, durée, nombre de jours, eau par jour et portage maximal, dangers (titre et consigne), et les jours (date, km, fenêtres de marche).`,
        `meteo_du_point (lat, lon obligatoires, bornes vérifiées) : appelle le module app/api/meteo.js comme le fait la route (même ctx : regarde comment app/api/index.js le construit ; si ce ctx n'est pas exporté, appelle la route en HTTP local sur le port du serveur) et renvoie le ressenti, les rafales, l'UV et les 5 jours. secours_du_point (lat, lon) : pays, numéros d'urgence, hôpital le plus proche et sa distance.`,
        `Mets à jour app/mcp/README.md : la liste des outils, avec un exemple d'appel pour chacun des 3 nouveaux.`,
      ], `Un appel tools/list sur POST /mcp montre plan_de_marche, meteo_du_point et secours_du_point ; tools/call plan_de_marche renvoie le résumé du plan en cours.`],
    ],
  },
};
