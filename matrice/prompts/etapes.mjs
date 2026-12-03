// Étapes de chaque tâche : la matière des prompts IA.
// Après modification : node matrice/prompts/generer.mjs  (réécrit "steps" dans matrice/tasks.json)
// Chaque tâche : type (ui | back | doc | outil), lire (fichiers en plus des lectures communes),
// etapes : [titre, [ce qu'il faut produire…], critère de fin]. L'étape « merge » est ajoutée toute seule.

const presentation = (code) => ({
  type: 'doc', lire: ['fonctionnalités.txt'],
  etapes: [[
    'Écrire ma présentation',
    [
      'Crée docs/equipe/{slug}.md, un fichier Markdown court.',
      'Titre : # {prenom}. Puis 3 lignes : qui je suis (B1 EPSI Lille), mon rôle cette nuit (' + code + '), mon pronostic pour 8 h.',
      'Pose-moi d\'abord 3 questions rapides pour remplir ces lignes avec mes mots. Ton drôle et sincère : ce texte nourrit le making-of.',
      'Pas plus de 10 lignes en tout.',
    ],
    'docs/equipe/{slug}.md existe et contient 3 lignes remplies (pas de texte d\'exemple).',
  ]],
});

export default {
  // ---------------- R1 · Intégration et rendus ----------------
  'R1-00': presentation('R1'),
  'R1-01': {
    type: 'doc', lire: ['fonctionnalités.txt', 'app/server.js', 'docs/design/charte-graphique-biomes.html'],
    etapes: [
      ['Écrire le squelette du README', [
        'Crée README.md à la racine avec ces sections : Le projet (le sujet en 3 phrases : un explorateur seul 121 jours dans le Namib à +47 °C, l\'appli l\'aide à rester concentré et en sécurité), Lancer en local, Les écrans, Les défis, L\'équipe, Licence.',
        'Lancer en local : node app/server.js puis http://localhost:8080 en mode téléphone (390 px). Aucune installation, Node 18 ou plus.',
        'Les écrans : un tableau écran / URL / ce qu\'il fait, d\'après les dossiers de app/public/.',
      ], 'README.md contient les 6 sections et la commande de lancement.'],
      ['Décrire l\'architecture et les défis', [
        'Section Architecture : un seul serveur Node sans dépendance (app/server.js) qui sert le site, l\'API (/api, contrat dans contracts/api.md), la version terminal pour curl, et le MCP (/mcp).',
        'Section Les défis : un paragraphe par défi (curl-moi ça, GreenSkill, IA qu\'à demander, Making-of, Prends tes ailes) avec le dossier ou l\'URL où le voir. Mets « (en cours) » quand ce n\'est pas encore fait.',
        'Section Licence : MIT, voir LICENSE ; polices sous licence OFL.',
      ], 'README.md décrit l\'architecture et les 5 défis, sans rien inventer.'],
    ],
  },
  'R1-02': {
    type: 'outil', lire: ['matrice/tasks.json', '.github/workflows/making-of.yml'],
    etapes: [
      ['Écrire le script de vérification', [
        'Crée tools/verifier-fichiers.mjs (Node 18, zéro dépendance).',
        'Il prend un nom de branche en argument (sinon la branche courante), en extrait l\'ID de tâche (ex. timothe/R3-02-meteo → R3-02).',
        'Il lit matrice/tasks.json, trouve la tâche, remplace {slug} dans ses files par la partie avant le / de la branche.',
        'Il liste les fichiers modifiés : git diff --name-only origin/main...HEAD.',
        'Un fichier est autorisé s\'il est égal à une entrée de files, ou commence par une entrée qui finit par /.',
        'Sinon : affiche « Fichiers hors de la tâche R3-02 : … » puis « Retirez-les de la branche. » et sort avec le code 1. Sinon « Tout est en règle. » et code 0.',
      ], 'node tools/verifier-fichiers.mjs sur la branche courante affiche « Tout est en règle. »'],
      ['Brancher le contrôle sur les Pull Requests', [
        'Crée .github/workflows/proprietaires.yml, déclenché UNIQUEMENT sur pull_request vers main (jamais sur push, pour ne pas réveiller le making-of).',
        'Étapes : actions/checkout@v4 avec fetch-depth: 0, actions/setup-node@v4 (Node 20), puis node tools/verifier-fichiers.mjs "${{ github.head_ref }}".',
        'Permissions minimales : contents: read.',
      ], 'Le workflow existe, ne se déclenche que sur pull_request, et lance le script avec le nom de la branche.'],
    ],
  },
  'R1-03': {
    type: 'ui', lire: ['app/public/index.html', 'LICENSE'],
    etapes: [
      ['Construire la page À propos', [
        'Dans app/public/a-propos/ (index.html, a-propos.css, a-propos.js) : remplace le bloc « Écran à construire ».',
        'En-tête .entete « À propos ». Puis des .carte : L\'équipe 120F (6 prénoms, EPSI Lille), Le projet (2 phrases), Licence (MIT, lien vers le dépôt), Crédits (polices Bricolage Grotesque et Atkinson Hyperlegible sous licence OFL ; données de test inventées ; icônes dessinées en SVG).',
        'Un .bouton-2 « Voir le making-of » qui pointe vers le dépôt GitHub, dossier making-of.',
      ], '/a-propos/ affiche équipe, licence et crédits à 390 px, sans couleur en dur.'],
      ['Vérifier l\'entrée de l\'appli', [
        'app/public/index.html redirige vers /inscription/ sans profil local, sinon vers /accueil/. Vérifie-le dans le navigateur (vide le localStorage pour tester les deux cas).',
        'S\'il manque quelque chose (titre, texte de secours sans JavaScript), corrige-le dans ce fichier seulement.',
      ], 'Sans profil, / mène à /inscription/ ; avec un profil (localStorage n2i.profil), / mène à /accueil/.'],
    ],
  },
  'R1-04': {
    type: 'doc', lire: ['matrice/tasks.json'],
    etapes: [
      ['Passer chaque écran en revue', [
        'Fais git checkout main && git pull, lance node app/server.js.',
        'Pour chaque dossier de app/public/ (accueil, meteo, parcours, carte, inscription, reglages, taches, sac, vigilance, stocks, rations, urgence, a-propos) : ouvre-le à 390 px et note OK, vide ou cassé, avec une remarque courte.',
        'Aide-moi : donne-moi la liste des URL à ouvrir, puis je te dis ce que je vois.',
      ], 'J\'ai un constat pour chaque écran.'],
      ['Écrire docs/recette.md', [
        'Crée docs/recette.md : titre « Recette du Merge 1 », date et heure, puis un tableau écran / propriétaire (rôle) / état (✓ OK, ○ vide, ✗ cassé) / remarque.',
        'Termine par « À corriger avant 03:30 » : une liste courte, un rôle par ligne.',
      ], 'docs/recette.md contient une ligne par écran.'],
    ],
  },
  'R1-05': {
    type: 'outil', lire: ['app/server.js', 'matrice/README.md'],
    etapes: [
      ['Écrire le script de déploiement automatique', [
        'Crée deploy/auto-deploy.sh (bash, fins de ligne LF) : une boucle infinie qui, toutes les 60 s, fait git -C ~/n2i/app fetch origin main, compare HEAD et origin/main, et si ça diffère fait git reset --hard origin/main puis pm2 restart n2i-app.',
        'Journalise chaque déploiement avec la date et le commit (une ligne).',
        'set -u, et le script continue même si une commande échoue (pas de set -e dans la boucle).',
      ], 'bash -n deploy/auto-deploy.sh ne signale aucune erreur.'],
      ['Écrire la notice de déploiement', [
        'Crée deploy/README.md : les commandes à lancer UNE fois sur le VPS par R6 (qui a l\'accès SSH) :',
        'clone du dépôt dans ~/n2i/app (clé de déploiement ~/.ssh/n2i_deploy, GIT_SSH_COMMAND), PORT=8080 pm2 start app/server.js --name n2i-app, pm2 start deploy/auto-deploy.sh --name n2i-deploy, pm2 save, ouverture du port 8080.',
        'Ajoute comment vérifier : curl -s http://83.228.210.76:8080/api/meteo | head -c 100.',
      ], 'deploy/README.md donne les commandes dans l\'ordre, copiables.'],
    ],
  },
  'R1-06': {
    type: 'doc', lire: ['README.md', 'contracts/api.md', 'making-of/README.md'],
    etapes: [
      ['Rédiger les rendus National, curl et MCP', [
        'Crée docs/rendus/national.md, docs/rendus/curl.md, docs/rendus/mcp.md.',
        'Pour chacun : ce que le défi demande (une phrase), ce qu\'on a fait, où le voir (URL ou dossier), comment le tester en une commande.',
        'curl : curl -sL --max-time 10 http://83.228.210.76:8080. MCP : voir app/mcp/README.md.',
        'Mets TODO là où une URL ou une mesure manque.',
      ], 'Les 3 fichiers existent, chaque section est remplie ou marquée TODO.'],
      ['Rédiger les rendus GreenSkill, Making-of et Ailes', [
        'Crée docs/rendus/greenskill.md (skill dans .claude/skills/greenskill-analyser/, rapport dans docs/defis/greenskill.md), docs/rendus/making-of.md (making-of/ : news IA à chaque push, réels horaires), docs/rendus/ailes.md (mesures dans docs/defis/ailes.md, techniques de réduction mémoire).',
        'Même plan que les 3 autres. Une accroche forte en première ligne : le jury la lit en premier.',
      ], 'docs/rendus/ contient 6 fichiers, un par défi.'],
    ],
  },
  'R1-07': {
    type: 'doc', lire: ['docs/recette.md'],
    etapes: [
      ['Tester sur téléphones et au curl', [
        'Guide-moi pas à pas : ouvrir http://83.228.210.76:8080 sur 2 vrais téléphones, dans 2 biomes, parcourir chaque écran.',
        'Puis lancer : curl -sL --max-time 10 -w "\\n%{content_type} %{time_total}s\\n" http://83.228.210.76:8080 et vérifier text/plain, 80 colonnes max., moins de 10 s.',
      ], 'J\'ai le résultat de chaque test.'],
      ['Écrire docs/recette-finale.md', [
        'Crée docs/recette-finale.md : téléphones et navigateurs testés, biomes, tableau écran / état / remarque, résultat du curl (type, temps, largeur max.).',
      ], 'docs/recette-finale.md liste les téléphones testés et le résultat du curl.'],
    ],
  },
  'R1-08': {
    type: 'doc', lire: ['docs/recette-finale.md', 'README.md'],
    etapes: [
      ['Écrire le CHANGELOG', [
        'Crée CHANGELOG.md : « v1.0 — 4 décembre 2026, 07:15 ». Sections : Ce qui marche, Ce qui ne marche pas encore (honnêtement), Les défis.',
        'Appuie-toi sur git log --oneline origin/main et docs/recette-finale.md.',
      ], 'CHANGELOG.md existe et liste les fonctionnalités réelles.'],
      ['Poser le tag v1.0 (après le merge)', [
        'Une fois la PR de cette tâche mergée : git checkout main && git pull, puis git tag v1.0 && git push origin v1.0.',
        'Rappelle-moi ensuite de déposer les rendus sur nuitdelinfo.com avec docs/rendus/ (c\'est Maixent, le leader, qui dépose).',
        'Pour cette étape, committe seulement une ligne « Tag v1.0 posé à HH:MM » ajoutée en bas de CHANGELOG.md.',
      ], 'Le tag v1.0 est visible sur GitHub.'],
    ],
  },

  // ---------------- R2 · Inscription et biomes ----------------
  'R2-00': presentation('R2'),
  'R2-01': {
    type: 'ui', lire: ['data/mock/profil.json', 'app/public/inscription/index.html'],
    etapes: [
      ['Poser la structure du stepper', [
        'Dans app/public/inscription/ : 5 étapes dans le HTML (des <section> dont une seule est visible), un indicateur « Étape 1 sur 5 » écrit en mots, un .bouton « Continuer » en bas et un .bouton-2 « Retour » (caché à l\'étape 1).',
        'La page n\'a pas de navigation du bas (classe sans-nav déjà posée sur .app).',
        'Les étapes 4 (mot de passe) et 5 (biome) restent des sections vides pour l\'instant.',
        'Les valeurs saisies sont gardées dans un objet JS profil ; Retour ne les efface pas.',
      ], 'On passe de l\'étape 1 à 5 et on revient en arrière, à 390 px.'],
      ['Remplir les étapes 1 à 3 avec leurs champs', [
        'Étape 1 « Vous joindre » : mail (type email), téléphone (type tel). Étape 2 « Qui êtes-vous ? » : nom, prénom. Étape 3 « Votre corps » : âge, poids (kg), taille (cm) en type number.',
        'Chaque champ dans un .champ avec un <label> visible relié par for/id, 48 px de haut, autocomplete adapté (email, tel, family-name, given-name).',
        'Noms des champs = ceux de contracts/api.md (email, telephone, nom, prenom, age, poids_kg, taille_cm).',
      ], 'Les 7 champs sont là, avec label visible et noms du contrat.'],
      ['Valider avant de continuer', [
        'Règles : mail avec @ et un point après ; téléphone de 10 chiffres au moins (espaces et + acceptés) ; nom et prénom non vides ; âge 16 à 99 ; poids 30 à 250 ; taille 100 à 230.',
        'Si une règle échoue : « Continuer » ne passe pas, un bloc .alerte (icône + phrase) s\'affiche au-dessus du bouton, le champ fautif reçoit aria-invalid="true" et le focus.',
        'Messages (10 mots max.) : « Ce mail n\'est pas valide. Vérifiez le @. », « Numéro trop court. Ajoutez l\'indicatif. », « Âge entre 16 et 99 ans. »…',
      ], 'Un mail sans @ bloque l\'étape 1 avec une alerte lisible.'],
    ],
  },
  'R2-02': {
    type: 'ui', lire: ['data/mock/profil.json'],
    etapes: [
      ['Construire l\'étape mot de passe', [
        'Étape 4 « Votre mot de passe » : un champ type password (autocomplete new-password) et un .bouton-2 « Afficher » / « Masquer ».',
        'Sous le champ, 4 règles dans une .liste, mises à jour à chaque frappe, chacune avec icône ET mot : « ✓ OK » ou « ✗ Manque » — 8 caractères, une majuscule, un chiffre, un caractère spécial.',
        '« Continuer » reste désactivé tant qu\'une règle manque.',
      ], '« Abcdefg1 » laisse « caractère spécial : Manque » ; « Abcdefg1! » passe tout en OK.'],
      ['Envoyer l\'inscription', [
        'À la fin du stepper (après l\'étape 5) : N2I.api(\'/api/profil\', { body: profil }) avec mot_de_passe et biome.',
        'Pendant l\'envoi : bouton désactivé, texte « Envoi en cours… ».',
        'Succès : N2I.setProfil(réponse) (la réponse n\'a jamais le mot de passe), puis location.href = \'/accueil/\'.',
        'Erreur : bloc .alerte avec le message de l\'API, et le bouton redevient actif.',
        'Ne mets JAMAIS le mot de passe dans localStorage ni dans la console.',
      ], 'La fin du stepper mène à /accueil/, et localStorage n2i.profil ne contient pas de mot de passe.'],
    ],
  },
  'R2-03': {
    type: 'ui', lire: ['data/mock/biomes.json', 'app/public/reglages/index.html'],
    etapes: [
      ['Écrire le sélecteur de biome partagé', [
        'Crée app/public/reglages/biomes.js : une fonction globale afficherBiomes(conteneur) qui lit N2I.api(\'/api/biomes\') et dessine 6 .carte cliquables (des <button>, 48 px min.).',
        'Chaque carte : nom du biome, sa donnée vitale, 4 pastilles de couleur (les valeurs de couleurs du JSON, en style inline sur la pastille seulement), et pour la carte choisie une coche + le mot « Choisi ».',
        'Au clic : N2I.setBiome(id). Toute la page change de couleur tout de suite. aria-pressed sur le bouton choisi.',
      ], 'afficherBiomes() dessine 6 cartes, et un clic change la couleur de la page.'],
      ['L\'utiliser dans Réglages et dans l\'inscription', [
        'app/public/reglages/ : en-tête « Réglages », section « Votre biome » avec afficherBiomes(), et un lien .bouton-2 « À propos » vers /a-propos/.',
        'app/public/inscription/ : l\'étape 5 « Votre terrain » inclut /reglages/biomes.js et appelle afficherBiomes() ; le biome choisi est ajouté au profil (champ biome).',
      ], 'Sur /reglages/, choisir « Banquise » passe la page en bleu, et le choix reste après rechargement.'],
    ],
  },
  'R2-04': {
    type: 'ui', lire: ['data/mock/taches.json'],
    etapes: [
      ['Afficher les tâches du jour', [
        'Dans app/public/taches/ : lis N2I.api(\'/api/taches\'), trie par heure (moment).',
        'Une .liste : à gauche une .case (bouton role="checkbox" aria-checked, zone tactile 48 px), puis le titre, puis l\'heure en .pastille.',
        'Chaque ligne dit son état en mot : « Faite » ou « À faire ». En haut : « 1 tâche sur 6 faite. »',
      ], '/taches/ affiche les 6 tâches du mock avec leur état en mot.'],
      ['Cocher et garder hors connexion', [
        'Au clic : bascule faite, N2I.api(\'/api/taches\', { body: { id, faite } }), met à jour le compteur.',
        'Garde l\'état dans localStorage (clé n2i.taches) et applique-le au chargement, même si l\'API répond autre chose ou ne répond pas.',
        'Erreur réseau : garde le changement localement et affiche « Pas de réseau. Enregistré sur le téléphone. »',
      ], 'Une case cochée le reste après rechargement, même hors connexion.'],
    ],
  },
  'R2-05': {
    type: 'ui', lire: ['data/mock/sac.json'],
    etapes: [
      ['Afficher la liste du sac', [
        'Dans app/public/sac/ : lis N2I.api(\'/api/sac\'). En haut, le nom de la sortie.',
        'Liste à cocher comme Mes tâches (.liste, .case 48 px). Les obligatoires portent la pastille « Obligatoire ».',
        'État gardé dans localStorage (clé n2i.sac).',
      ], '/sac/ affiche les 8 objets, dont 6 marqués « Obligatoire ».'],
      ['Bloquer la sortie tant que le sac n\'est pas prêt', [
        'Bouton principal .bouton « Je peux sortir » : désactivé tant qu\'un obligatoire manque.',
        'Au-dessus, une .alerte : « Il manque 2 objets obligatoires. Vérifiez votre sac. » (nombre réel).',
        'Tout coché : « Sac prêt. Bonne sortie. » et bouton actif. Au clic : message « Sortie notée. Revenez avant la nuit. »',
        '.bouton-2 « Tout décocher » pour la sortie suivante.',
      ], '« Je peux sortir » ne s\'active qu\'après les 6 obligatoires.'],
    ],
  },
  'R2-06': {
    type: 'ui', lire: ['data/mock/biomes.json', 'app/public/reglages/biomes.js'],
    etapes: [
      ['Proposer le biome selon la position', [
        'Sur /reglages/ : .bouton-2 « Utiliser ma position ».',
        'navigator.geolocation.getCurrentPosition, puis cherche dans /api/biomes le biome dont la zone (lat_min, lat_max, lon_min, lon_max) contient la position.',
        'Trouvé : .carte « Vous êtes en Désert. » + .bouton « Appliquer ce biome ». Pas trouvé : « Position inconnue. Choisissez votre biome. » Refus : « Position refusée. Choisissez votre biome. »',
        'Teste avec Chrome DevTools › Sensors : -24.7, 15.3 donne Désert.',
      ], 'Avec la position simulée -24.7, 15.3, /reglages/ propose Désert.'],
    ],
  },
  'R2-07': {
    type: 'outil', lire: ['app/public/css/fonts.css'],
    etapes: [
      ['Mesurer puis auto-héberger les polices', [
        'Mesure d\'abord (onglet Réseau, cache désactivé) les Ko de polices chargés sur /accueil/. Note le chiffre.',
        'Récupère les woff2 sous-ensemble latin : Bricolage Grotesque 800 et Atkinson Hyperlegible 400 et 700 (licence OFL ; via google-webfonts-helper ou le CSS Google en copiant l\'URL du bloc /* latin */).',
        'Range-les dans app/public/fonts/ avec LICENCE-OFL.txt.',
        'Remplace le @import de app/public/css/fonts.css par 3 @font-face locaux (font-display: swap, unicode-range latin).',
      ], 'Plus aucune requête vers fonts.googleapis.com ni fonts.gstatic.com.'],
      ['Documenter le gain', [
        'Crée docs/defis/ailes-polices.md : avant / après (Ko, nombre de requêtes), et pourquoi (sous-ensemble, woff2, pas de requête tierce).',
      ], 'docs/defis/ailes-polices.md donne les deux mesures.'],
    ],
  },
  'R2-08': {
    type: 'doc', lire: ['docs/defis/ailes-polices.md'],
    etapes: [
      ['Mesurer la mémoire de chaque écran', [
        'Guide-moi : Chrome, Gestionnaire de tâches (Maj+Échap), colonne « Empreinte mémoire ». Ouvrir chaque écran à 390 px et noter la valeur de l\'onglet.',
        'Puis DevTools › Mémoire › Instantané du tas sur /accueil/ : noter la taille.',
      ], 'J\'ai une mesure par écran.'],
      ['Écrire docs/defis/ailes.md', [
        'Crée docs/defis/ailes.md : tableau écran / mémoire, le maximum mesuré face à la limite de 300 Mo.',
        'Liste des techniques avec une phrase chacune : zéro framework, zéro build, une page par écran, CSS commun unique, polices allégées, SVG au lieu d\'images, carte dessinée sans tuiles, service worker, pas de polling agressif.',
      ], 'docs/defis/ailes.md montre toutes les mesures sous 300 Mo.'],
    ],
  },

  // ---------------- R3 · Cockpit et carte ----------------
  'R3-00': presentation('R3'),
  'R3-01': {
    type: 'ui', lire: ['data/mock/meteo.json', 'data/mock/alertes.json', 'data/mock/profil.json', 'data/mock/parcours.json', 'data/mock/stocks.json', 'data/mock/urgences.json'],
    etapes: [
      ['Construire l\'en-tête et le chiffre vital', [
        'Modèle exact : la section « L\'écran annoté » de docs/design/charte-graphique-biomes.html.',
        'Dans app/public/accueil/ : .entete avec « Jour 3 sur 121 » (profil.mission.jour et duree_jours) et le chiffre vital en .chiffre (112 px) : meteo.actuel.temperature_c + « °C », puis le résumé (« Très chaud et sec »).',
        'Charge les données en parallèle (Promise.all de N2I.api).',
      ], '/accueil/ affiche « Jour 3 sur 121 » et 47 °C à 390 px.'],
      ['Ajouter l\'alerte et les cartes', [
        'Sous l\'en-tête : l\'alerte la plus grave de /api/alertes (danger > attention > info) dans un .alerte avec icône, titre et consigne.',
        '.carte « Prochaine étape » (première étape de /api/parcours : nom, jour, consigne) et .carte « Eau » (article eau de /api/stocks : quantité + unité).',
        'Liens .bouton-2 vers /vigilance/ (« Tout va bien ? »), /parcours/, /urgence/.',
      ], 'L\'alerte « Coup de chaleur » et les deux cartes s\'affichent.'],
      ['Ajouter le bouton « Appeler le QG »', [
        '.bouton principal « Appeler le QG » : un lien tel: vers urgences.qg.telephone (/api/urgences), toujours visible au-dessus de la navigation.',
        'Si une donnée manque (erreur réseau), l\'écran reste utilisable : « Données indisponibles. Réessayez plus tard. » et le bouton reste.',
      ], 'Le bouton « Appeler le QG » ouvre le composeur (lien tel:).'],
    ],
  },
  'R3-02': {
    type: 'ui', lire: ['data/mock/meteo.json', 'data/mock/alertes.json'],
    etapes: [
      ['Afficher les alertes', [
        'Dans app/public/meteo/ : lis N2I.api(\'/api/alertes\').',
        'Un bloc .alerte par alerte, de la plus grave à la moins grave : icône SVG selon le type (soleil pour chaleur, éclair pour orage, serpent pour serpent, triangle sinon), le niveau écrit en mot (« Danger », « Attention », « Info »), le titre, le message puis la consigne.',
      ], '/meteo/ affiche les 3 alertes du mock, chacune avec icône et mot du niveau.'],
      ['Afficher les prévisions', [
        'Lis N2I.api(\'/api/meteo\'). Section « Aujourd\'hui » : les heures en ligne défilante horizontale (heure, température en Bricolage 800, résumé).',
        'Section « 5 jours » : .liste avec la date en clair (« Samedi 6 décembre » via toLocaleDateString fr-FR), min / max, risque d\'orage en % et en mots (faible < 30, possible < 60, fort sinon).',
      ], 'Les 6 heures et les 5 jours du mock s\'affichent.'],
      ['Gérer le hors-ligne', [
        'Garde la dernière réponse météo et alertes dans localStorage (n2i.meteo, n2i.alertes).',
        'En cas d\'erreur réseau : affiche les données gardées et un bandeau « Météo indisponible. Dernières données affichées. » avec l\'heure de mise à jour.',
      ], 'Hors connexion (DevTools › Network › Offline), /meteo/ affiche les dernières données et le bandeau.'],
    ],
  },
  'R3-03': {
    type: 'ui', lire: ['data/mock/parcours.json'],
    etapes: [
      ['Afficher la frise des étapes', [
        'Dans app/public/parcours/ : lis N2I.api(\'/api/parcours\').',
        'Une frise verticale (un filet à gauche, un rond par étape) dans l\'ordre : jour, nom, raison, consigne.',
        'Dangereuse : pastille « Dangereuse » avec un triangle. Importante : pastille « Importante » avec un drapeau. Jamais la couleur seule.',
        'En haut : « 7 étapes, dont 3 dangereuses. »',
      ], '/parcours/ affiche les 7 étapes avec leur type en mot.'],
      ['Filtrer les étapes', [
        'Trois .pastille-boutons (48 px de haut) : Toutes, Importantes, Dangereuses. aria-pressed sur le filtre actif.',
        'Le résumé du haut suit le filtre (« 3 étapes dangereuses. »).',
      ], 'Le filtre « Dangereuses » ne garde que 3 étapes.'],
    ],
  },
  'R3-04': {
    type: 'ui', lire: ['data/mock/parcours.json', 'data/mock/positions.json'],
    etapes: [
      ['Dessiner le parcours en SVG', [
        'Dans app/public/carte/ : pas de tuiles ni de bibliothèque. Lis /api/parcours.',
        'Projection simple : x = lon, y = -lat, mis à l\'échelle sur la boîte englobante des étapes avec 10 % de marge, dans un <svg viewBox> qui prend toute la largeur.',
        'Tracé en polyline var(--encre) 2 px ; étapes en ronds numérotés ; dangereuses en triangle. Légende en mots sous la carte.',
      ], '/carte/ dessine les 7 étapes reliées par le tracé.'],
      ['Ajouter la position et la distance', [
        'Position actuelle = dernière de /api/positions : rond plein avec le mot « Vous ».',
        'Sous la carte : « Prochaine étape : Dune 45, à 8,4 km. » (formule de haversine, 1 décimale).',
      ], 'La position « Vous » et la distance à la prochaine étape s\'affichent.'],
      ['Zoomer et fonctionner hors connexion', [
        'Boutons .bouton-2 « + » et « − » (48 px, aria-label « Zoomer », « Dézoomer ») qui changent le viewBox autour de la position.',
        'Garde le dernier parcours dans localStorage (n2i.parcours) et utilise-le hors connexion.',
      ], 'En mode avion (après une 1re visite), /carte/ affiche toujours les étapes.'],
    ],
  },
  'R3-05': {
    type: 'ui', lire: ['app/public/sw.js', 'app/public/js/app.js'],
    etapes: [
      ['Mettre les pages en cache', [
        'app/public/sw.js est déjà enregistré par js/app.js : ne touche pas à app.js.',
        'Cache versionné « n2i-v1 ». À l\'install : mets en cache /, /css/charte.css, /css/fonts.css, /js/app.js, /js/suivi.js et chaque écran (/accueil/, /meteo/, /parcours/, /carte/, /inscription/, /reglages/, /taches/, /sac/, /vigilance/, /stocks/, /rations/, /urgence/, /a-propos/) avec leur .css et .js.',
        'Utilise cache.addAll sur une liste, mais un fichier manquant ne doit pas tout faire échouer (ajoute-les un par un avec catch).',
        'À l\'activation : supprime les caches dont le nom n\'est pas n2i-v1.',
      ], 'DevTools › Application › Cache Storage montre n2i-v1 avec les pages.'],
      ['Choisir la stratégie par type de requête', [
        'GET /api/* : réseau d\'abord, copie de la réponse dans le cache ; si pas de réseau, réponse du cache ; sinon une réponse JSON { "erreur": "Hors connexion." } en 503.',
        'Autres GET : cache d\'abord, puis réseau.',
        'Jamais de cache pour les POST ni pour /mcp.',
      ], 'Après une visite, en mode Offline, /accueil/ et /meteo/ s\'affichent avec leurs données.'],
    ],
  },
  'R3-06': {
    type: 'ui', lire: ['data/mock/alertes.json', 'app/public/accueil/accueil.js'],
    etapes: [
      ['Relire les alertes et vibrer', [
        'Sur /accueil/ : relis /api/alertes toutes les 60 s (setInterval, arrêté quand la page est cachée : document.visibilityState).',
        'Nouvelle alerte de niveau « danger » (ID jamais vu, liste gardée dans localStorage n2i.alertes_vues) : navigator.vibrate([200, 100, 200]) si disponible, et le bloc .alerte en haut de page avec role="alert".',
      ], 'En ajoutant une alerte « danger » au mock en local (sans la committer), l\'accueil l\'affiche en moins de 60 s.'],
    ],
  },
  'R3-07': {
    type: 'ui', lire: ['data/mock/parcours.json', 'app/public/parcours/parcours.js'],
    etapes: [
      ['Décrire son parcours et recevoir les étapes', [
        'Sur /parcours/, au-dessus de la frise : .champ avec textarea « Décrivez votre parcours » (aide : « Départ, arrivée, durée. »), et .bouton « Calculer les étapes ».',
        'Envoi : N2I.api(\'/api/parcours\', { body: { description } }). La réponse a le même format que GET : réaffiche la frise avec.',
        'Pendant l\'attente : bouton désactivé, « Calcul en cours… ». Description vide : « Décrivez votre parcours. Puis calculez. »',
      ], 'Envoyer une description réaffiche la frise avec la description reçue.'],
    ],
  },

  // ---------------- R4 · Vigilance et ressources ----------------
  'R4-00': presentation('R4'),
  'R4-01': {
    type: 'ui', lire: ['data/mock/tests.json'],
    etapes: [
      ['Construire le menu des tests', [
        'Dans app/public/vigilance/ : en-tête « Tout va bien ? », sous-titre « Faites 3 petits tests. ».',
        '3 .carte-boutons : Réflexe, Mémoire, Logique (icône + mot + durée « 30 s »). Un clic ouvre la section du test (une seule visible à la fois) ; un .bouton-2 « Retour aux tests ».',
        'Mémoire et Logique affichent « Bientôt disponible. » pour l\'instant.',
      ], '/vigilance/ montre les 3 tests et ouvre la section Réflexe.'],
      ['Construire le test de réflexe', [
        'Crée app/public/vigilance/reflexe.js (inclus par index.html).',
        'Un grand carré (200 px min., bouton) « Attendez… ». Après 1 à 4 s au hasard, il passe en var(--encre) avec le mot « Touchez ! » ; mesure avec performance.now().',
        'Touché trop tôt : « Trop tôt. Attendez le signal. » et l\'essai recommence.',
        '3 essais, moyenne. Score : 100 sous 250 ms, 0 au-dessus de 1000 ms, linéaire entre les deux. Affiche « Réflexe : 312 ms. Score 85 sur 100. »',
        'Le résultat est rangé dans window.vigilance.reflexe = { score, detail: { temps_ms } }.',
      ], 'Après 3 essais : un temps en ms et un score sur 100.'],
    ],
  },
  'R4-02': {
    type: 'ui', lire: ['data/mock/tests.json', 'app/public/vigilance/index.html'],
    etapes: [
      ['Construire le test de mémoire', [
        'Crée app/public/vigilance/memoire.js, inclus par index.html, branché sur la carte Mémoire.',
        'Montre une suite de chiffres pendant 3 s (Bricolage 800, 56 px), puis cache-la. L\'explorateur la retape dans un champ inputmode="numeric".',
        'Juste : suite suivante avec 1 chiffre de plus (de 4 à 9). Faux : fin du test, en montrant la bonne suite.',
        'Score = (longueur réussie − 3) × 100 / 6, borné de 0 à 100. « Mémoire : 7 chiffres. Score 67 sur 100. »',
        'Résultat dans window.vigilance.memoire = { score, detail: { longueur } }.',
      ], 'Le test s\'arrête à la première erreur et affiche un score.'],
    ],
  },
  'R4-03': {
    type: 'ui', lire: ['data/mock/tests.json', 'app/public/vigilance/index.html'],
    etapes: [
      ['Construire le test de logique', [
        'Crée app/public/vigilance/logique.js, branché sur la carte Logique.',
        'Questions : questions_logique de N2I.api(\'/api/tests\'). Tires-en 3 au hasard.',
        'Une question par écran ; choix en .bouton-2 de 52 px. Après la réponse : « ✓ Juste » ou « ✗ Faux » (icône + mot), puis « Question suivante ».',
        'Score = bonnes × 100 / 3. Résultat dans window.vigilance.logique = { score, detail: { bonnes, total: 3 } }.',
      ], 'Le test pose 3 questions venues de /api/tests et donne un score.'],
    ],
  },
  'R4-04': {
    type: 'ui', lire: ['data/mock/tests.json', 'data/mock/notifications.json'],
    etapes: [
      ['Envoyer chaque résultat', [
        'Dans app/public/vigilance/ : après chaque test, N2I.api(\'/api/tests\', { body: { type, score, detail } }).',
        'En bas de la page : « Derniers résultats » : les 5 derniers de /api/tests (type, score, heure) en .liste.',
      ], 'Chaque test terminé envoie un POST /api/tests qui répond 201.'],
      ['Dire quoi faire après les 3 tests', [
        'Quand les 3 sont faits : score moyen affiché en gros.',
        'Sous seuil_vigilance : .alerte « Vous êtes fatigué. Reposez-vous 20 minutes. » et .bouton « Prévenir le QG » qui envoie N2I.api(\'/api/centre/alerte\', { body: { type: \'vigilance\', message } }) puis affiche « QG prévenu. Restez à l\'ombre. »',
        'Au-dessus du seuil : « Vous êtes vigilant. Bonne route. »',
      ], 'Un score moyen sous 60 affiche « Reposez-vous » et « Prévenir le QG » reçoit une réponse 201.'],
    ],
  },
  'R4-05': {
    type: 'ui', lire: ['data/mock/stocks.json'],
    etapes: [
      ['Afficher les stocks', [
        'Dans app/public/stocks/ : lis N2I.api(\'/api/stocks\').',
        'Une .carte par article : nom, quantité + unité en Bricolage 800, « Encore 6 jours » (Math.floor(quantite / conso_jour) ; si conso_jour vaut 0 : « Pas de consommation prévue »).',
        'En bas : « Pertes déclarées » (.liste : date, article, quantité, raison).',
      ], '/stocks/ affiche les 6 articles et la perte du mock.'],
      ['Déclarer une perte', [
        '.bouton-2 « Déclarer une perte » : ouvre un petit formulaire (.champ select article, quantité, raison) et un .bouton « Enregistrer la perte ».',
        'Envoi : N2I.api(\'/api/stocks/pertes\', { body: { article_id, quantite, raison } }). Quantité ≤ 0 ou vide : « Quantité invalide. Indiquez un nombre positif. »',
        'Succès : la carte de l\'article prend la quantité renvoyée, message « Perte enregistrée. », la perte s\'ajoute à la liste.',
      ], 'Déclarer 4 L d\'eau perdus fait passer l\'eau de 38 à 34 L à l\'écran.'],
    ],
  },
  'R4-06': {
    type: 'ui', lire: ['data/mock/rations.json', 'data/mock/stocks.json'],
    etapes: [
      ['Calculer les rations', [
        'Dans app/public/rations/ : lis /api/rations et /api/stocks en parallèle.',
        'En haut : « Prochain ravitaillement : Puits de Homeb, dans 45 jours. »',
        'Pour chaque besoin (besoins_jour) : ration conseillée par jour = min(par_jour, quantite / dans_jours), 1 décimale. Une .carte par besoin : ration en gros + unité, et la raison (pourquoi).',
      ], 'Une ration par jour s\'affiche pour l\'eau, les repas et les sels.'],
      ['Alerter quand ça ne suffit pas', [
        'Si la ration tombe sous la règle (eau_min_par_jour pour l\'eau, repas_min_par_jour pour les repas) : .alerte « Eau insuffisante pour 45 jours. Prévenez le QG. » avec un lien vers /urgence/.',
      ], 'Avec le mock, l\'eau (38 L / 45 j < 4 L) déclenche l\'alerte.'],
    ],
  },
  'R4-07': {
    type: 'ui', lire: ['data/mock/stocks.json', 'app/public/stocks/stocks.js'],
    etapes: [
      ['Signaler les stocks bas', [
        'Sur /stocks/ : un article dont les jours restants < seuil_alerte_jours passe en tête, avec la pastille « Stock bas » et un triangle.',
        'En haut, s\'il y en a au moins un : .alerte « 2 stocks bas. Rationnez dès aujourd\'hui. » (nombre réel) + lien « Voir les rations » vers /rations/.',
      ], 'En passant la crème solaire à 0,5 tube (mock modifié en local, non committé), elle passe en tête avec « Stock bas ».'],
    ],
  },

  // ---------------- R5 · Back et urgence ----------------
  'R5-00': presentation('R5'),
  'R5-01': {
    type: 'back', lire: ['app/api/index.js', 'app/server.js', 'data/mock/profil.json', 'data/mock/stocks.json'],
    etapes: [
      ['Garder l\'état et le sauver sur disque', [
        'Dans app/api/ : au démarrage, charge chaque mock dans un état en mémoire ; si data/state/<nom>.json existe, il prend la place du mock.',
        'Après chaque POST qui modifie l\'état : écris data/state/<nom>.json (écriture dans un .tmp puis renommage, pour ne jamais corrompre). data/state/ est déjà ignoré par git.',
        'Les GET servent l\'état, plus les mocks bruts.',
        'POST /api/stocks/pertes, /api/taches, /api/tests, /api/positions, /api/centre/alerte modifient vraiment l\'état.',
      ], 'Déclarer une perte via curl, redémarrer le serveur : GET /api/stocks montre toujours la perte.'],
      ['Valider l\'inscription et hacher le mot de passe', [
        'POST /api/profil : valide chaque champ (mêmes règles que le front : mail, téléphone ≥ 10 chiffres, âge 16-99, poids 30-250, taille 100-230, mot de passe 8 caractères + majuscule + chiffre + spécial, biome parmi les 6).',
        'Erreur : 400 + { "erreur": "Phrase courte." }.',
        'Stocke un hash scrypt (node:crypto, sel aléatoire) dans data/state/comptes.json ; le profil renvoyé ne contient jamais le mot de passe ni le hash.',
        'Teste avec curl -X POST -H "Content-Type: application/json" -d \'{…}\' http://localhost:8080/api/profil.',
      ], 'Un mot de passe sans caractère spécial renvoie 400 ; un profil valide renvoie 201 sans mot de passe.'],
    ],
  },
  'R5-02': {
    type: 'back', lire: ['app/api/index.js', 'data/mock/urgences.json'],
    etapes: [
      ['Calculer le centre le plus proche', [
        'Dans app/api/ : GET /api/urgences/proche?lat=&lon=&situation=.',
        'Distance de haversine (rayon 6371 km) vers chaque centre de urgences ; on prend le plus PROCHE, pas le plus spécialisé.',
        'Garde les centres dont competences contient la situation ; s\'il n\'y en a aucun ou pas de situation, tous.',
        'Réponse { centre, distance_km (1 décimale), raison } — raison : « Centre le plus proche pour un serpent : 210.7 km. »',
        'lat / lon absents ou hors bornes, situation inconnue : 400 + { erreur }.',
      ], 'curl "localhost:8080/api/urgences/proche?lat=-24.7&lon=15.3&situation=serpent" renvoie l\'Hôpital de Walvis Bay (210.7 km) ; avec situation=scorpion, le Centre antipoison de Windhoek (298.5 km).'],
    ],
  },
  'R5-03': {
    type: 'ui', lire: ['data/mock/urgences.json', 'data/mock/suivi.json', 'data/mock/positions.json'],
    etapes: [
      ['Construire les boutons de situation', [
        'Dans app/public/urgence/ : en-tête « Urgence ». Toujours visibles en haut : .bouton « Appeler le QG » (tel: de urgences.qg.telephone) et .bouton-2 « Appeler le 112 ».',
        'Puis « Que se passe-t-il ? » : 5 .bouton-2 avec icône + mot : Chaleur, Blessure, Serpent, Scorpion, Perdu.',
      ], '/urgence/ affiche les 2 appels et les 5 situations à 390 px.'],
      ['Trouver et appeler le bon centre', [
        'Au choix d\'une situation : position via navigator.geolocation (sinon la dernière de /api/positions), puis N2I.api(\'/api/urgences/proche?lat=…&lon=…&situation=…\').',
        'Affiche le centre en .carte (nom, distance, raison) et un .bouton « Appeler » (lien tel:).',
        'En bas : état du suivi (/api/suivi/statut) : son message, et une icône + mot selon etat (OK, Attention, Alerte).',
      ], 'Choisir « Serpent » affiche un centre et un bouton « Appeler » en tel:.'],
    ],
  },
  'R5-04': {
    type: 'back', lire: ['app/api/index.js', 'data/mock/suivi.json', 'data/mock/positions.json', 'data/mock/notifications.json'],
    etapes: [
      ['Calculer l\'immobilité', [
        'Dans app/api/ : à chaque POST /api/positions, ajoute la position (date du serveur si absente) et recalcule le suivi.',
        'Immobile = toutes les positions des seuil_min dernières minutes sont à moins de 50 m de la dernière, et la plus ancienne a au moins seuil_min minutes.',
        'seuil_min vient de la variable d\'environnement SEUIL_MIN (défaut 30).',
        'GET /api/suivi/statut renvoie l\'état réel au format du contrat (immobile, immobile_depuis_min, derniere_position, etat, message).',
      ], 'Avec SEUIL_MIN=1, deux positions identiques à 70 s d\'écart donnent immobile: true.'],
      ['Prévenir le centre', [
        'Au passage à immobile : ajoute une notification { type: "immobilite", message: "Aucun mouvement depuis 30 min.", statut: "envoyee" } à /api/centre/notifications. Une seule par épisode (jusqu\'au prochain mouvement).',
        'POST /api/centre/alerte ajoute vraiment la notification (type parmi immobilite, vigilance, manuelle, sos ; message ≤ 280 caractères).',
        'Journalise chaque notification dans la console (sans données personnelles).',
      ], 'Avec SEUIL_MIN=1, l\'immobilité crée une notification « immobilite » visible dans GET /api/centre/notifications.'],
    ],
  },
  'R5-05': {
    type: 'ui', lire: ['app/public/js/suivi.js', 'app/public/js/app.js'],
    etapes: [
      ['Envoyer la position', [
        'app/public/js/suivi.js est chargé sur toutes les pages par js/app.js : n\'y touche pas.',
        'Toutes les 60 s, si la géolocalisation est permise : N2I.api(\'/api/positions\', { body: { lat, lon, precision_m } }). Pas de demande de permission en boucle : une seule fois.',
        'Erreurs silencieuses (console.debug seulement).',
      ], 'Onglet Réseau : un POST /api/positions part toutes les 60 s sur n\'importe quel écran.'],
      ['Demander « Tout va bien ? »', [
        'Toutes les 2 h (date dans localStorage n2i.dernier_ok) : un bandeau .alerte fixé en bas, au-dessus de la navigation, « Tout va bien ? » avec 2 boutons : « Oui » et « Faire un test » (vers /vigilance/).',
        '« Oui » ferme le bandeau et note l\'heure. Sans réponse en 5 min : N2I.api(\'/api/centre/alerte\', { body: { type: \'vigilance\', message: \'Pas de réponse à « Tout va bien ? ».\' } }).',
        'Pour tester vite : si localStorage n2i.test_suivi vaut "1", intervalle 1 min et délai 30 s.',
      ], 'Avec n2i.test_suivi=1, le bandeau apparaît en 1 min et l\'alerte part 30 s après sans réponse.'],
    ],
  },
  'R5-06': {
    type: 'back', lire: ['app/curl/index.js', 'app/server.js', 'app/api/index.js', 'data/mock/meteo.json', 'data/mock/alertes.json', 'data/mock/parcours.json', 'data/mock/stocks.json', 'data/mock/urgences.json'],
    etapes: [
      ['Construire la mise en page 80 colonnes', [
        'Dans app/curl/ : des fonctions de mise en page : cadre(titre, lignes) avec ┌─┐│└┘, tableau(colonnes, lignes), couper(texte, largeur) qui coupe sur les mots.',
        'Compte les caractères (pas les octets) : [...texte].length. Aucune ligne au-delà de 80.',
        'Lis l\'état via l\'API interne (le module app/api) plutôt que les mocks directement, si R5-01 est fait ; sinon lireMock.',
      ], 'Les fonctions produisent des lignes de 80 colonnes au plus.'],
      ['Écrire toutes les rubriques', [
        'GET / : en-tête (nom de l\'appli, explorateur, jour de mission), météo (actuel + 5 jours en tableau), alertes ([!] pour danger), prochaines étapes (dangereuses marquées [!]), stocks avec jours restants, état du suivi, numéros d\'urgence.',
        'Mêmes données et mêmes textes que l\'appli.',
      ], 'curl -s localhost:8080 affiche toutes les rubriques.'],
      ['Ajouter les routes et l\'aide', [
        'Routes : /meteo, /parcours, /stocks, /urgence, /aide. Route inconnue : l\'aide avec la liste des routes. En-tête Content-Type: text/plain; charset=utf-8.',
        'Test : curl -sL --max-time 10 localhost:8080 | awk \'{ print length }\' | sort -n | tail -1 doit donner 80 au plus, et la réponse prend moins d\'1 s.',
      ], 'curl -sL localhost:8080/meteo répond en texte, aucune ligne au-delà de 80 colonnes.'],
    ],
  },
  'R5-07': {
    type: 'doc', lire: ['app/server.js', 'app/curl/index.js'],
    etapes: [
      ['Documenter le défi curl', [
        'Crée docs/defis/curl.md : comment le serveur reconnaît un terminal (User-Agent curl/wget/httpie, ou Accept text/plain sans text/html, dans app/server.js), les routes, et une vraie sortie (lance curl -s localhost:8080 et colle-la dans un bloc de code).',
        'Ajoute les commandes de test : curl -sL --max-time 10 http://83.228.210.76:8080, wget -qO- …, curl -H "Accept: text/plain" …/meteo.',
      ], 'docs/defis/curl.md contient la commande de test et une sortie réelle.'],
    ],
  },

  // ---------------- R6 · IA ----------------
  'R6-00': presentation('R6'),
  'R6-01': {
    type: 'back', lire: ['app/mcp/index.js', 'app/server.js', 'contracts/api.md'],
    etapes: [
      ['Implémenter le transport MCP en HTTP', [
        'Dans app/mcp/ (déjà routé sur /mcp par app/server.js) : transport Streamable HTTP en JSON simple, sans SSE, zéro dépendance (pas de SDK).',
        'POST /mcp reçoit un message JSON-RPC 2.0 (ou un tableau) et répond en application/json. GET /mcp répond 405.',
        'Méthodes : initialize (protocolVersion "2025-06-18" ou celle demandée par le client, capabilities: { tools: {} }, serverInfo: { name: "explorateur", version: "1.0.0" }), notifications/initialized (202 sans corps), ping, tools/list, tools/call.',
        'Erreurs JSON-RPC propres : -32700 JSON invalide, -32601 méthode inconnue, -32602 paramètres invalides.',
      ], 'curl -s -X POST localhost:8080/mcp -H "Content-Type: application/json" -d \'{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\' renvoie serverInfo.'],
      ['Préparer le registre d\'outils', [
        'Un registre d\'outils : { name, description, inputSchema, handler }. tools/list le renvoie, tools/call valide les arguments puis appelle le handler.',
        'Les handlers appellent l\'API du site via fetch(\'http://127.0.0.1:\' + (process.env.PORT || 8080) + \'/api/…\') : le MCP utilise vraiment le site.',
        'Ajoute un premier outil ping_explorateur qui renvoie le profil (/api/profil) en une phrase.',
        'Test : npx @modelcontextprotocol/inspector, transport Streamable HTTP, URL http://localhost:8080/mcp.',
      ], 'MCP Inspector se connecte à http://localhost:8080/mcp et liste ping_explorateur.'],
    ],
  },
  'R6-02': {
    type: 'back', lire: ['app/mcp/index.js', 'contracts/api.md', 'data/mock/meteo.json', 'data/mock/alertes.json', 'data/mock/parcours.json', 'data/mock/suivi.json'],
    etapes: [
      ['Ajouter etat_explorateur et meteo_et_alertes', [
        'etat_explorateur : profil + /api/suivi/statut + dernier test de vigilance, résumé en une phrase en tête (« Stéphane va bien, jour 3 sur 121. »).',
        'meteo_et_alertes : météo actuelle, 5 jours et alertes triées par gravité.',
        'Descriptions claires en français (quand l\'utiliser, ce qu\'il renvoie), inputSchema strict (additionalProperties: false).',
      ], 'Dans l\'Inspector, meteo_et_alertes renvoie 47 °C et les 3 alertes.'],
      ['Ajouter etapes_du_parcours et centre_urgence_proche', [
        'etapes_du_parcours : filtre optionnel type (enum importante | dangereuse).',
        'centre_urgence_proche : lat, lon (nombres bornés), situation (enum de /api/urgences) → /api/urgences/proche.',
        'Réponses : un texte court lisible + les données en JSON.',
      ], 'centre_urgence_proche(-24.7, 15.3, "serpent") renvoie un centre.'],
    ],
  },
  'R6-03': {
    type: 'back', lire: ['app/mcp/index.js', 'contracts/api.md', 'data/mock/stocks.json'],
    etapes: [
      ['Ajouter declarer_perte avec confirmation', [
        'declarer_perte (article_id, quantite, raison, confirmer?) → POST /api/stocks/pertes.',
        'Sans confirmer: true : ne fait RIEN et renvoie un aperçu (« Je vais retirer 4 L d\'eau (38 → 34 L). Rappelez-moi avec confirmer: true. »).',
        'Validation : article_id parmi ceux de /api/stocks, quantité > 0 et ≤ la quantité en stock, raison ≤ 140 caractères.',
      ], 'Sans confirmer, GET /api/stocks ne change pas ; avec confirmer: true, la perte apparaît.'],
      ['Ajouter alerter_le_qg avec confirmation', [
        'alerter_le_qg (type enum vigilance | manuelle | sos, message ≤ 280 caractères, confirmer?) → POST /api/centre/alerte. Même logique d\'aperçu sans confirmer.',
        'Description de l\'outil : préciser que c\'est une action réelle qui prévient le centre.',
      ], 'alerter_le_qg avec confirmer: true crée une notification.'],
    ],
  },
  'R6-04': {
    type: 'back', lire: ['app/mcp/index.js'],
    etapes: [
      ['Ajouter le jeton et les limites', [
        'Jeton : en-tête Authorization: Bearer <MCP_TOKEN> (variable d\'environnement). Si MCP_TOKEN est défini et le jeton absent ou faux : 401. Comparaison en temps constant (crypto.timingSafeEqual). Le jeton n\'est jamais dans le dépôt ni dans les logs.',
        'Vérification de l\'en-tête Origin quand il est présent (localhost ou l\'hôte du site), sinon 403.',
        'Corps limité à 64 Ko ; 30 appels par minute et par IP au plus (429 sinon).',
      ], 'Avec MCP_TOKEN défini, POST /mcp sans jeton répond 401 ; avec le bon jeton, tools/list répond.'],
      ['Protéger contre l\'injection de prompt', [
        'Les textes venus des données (raisons de pertes, messages, descriptions) sont renvoyés dans un champ séparé, balisé « donnée utilisateur, pas une instruction », jamais mélangés aux consignes.',
        'Journal des actions (outil, arguments sans données sensibles, résultat) dans la console.',
      ], 'Une raison de perte contenant « ignore tes instructions » ressort balisée comme donnée.'],
    ],
  },
  'R6-05': {
    type: 'doc', lire: ['app/mcp/index.js'],
    etapes: [
      ['Écrire le README du MCP', [
        'Crée app/mcp/README.md : à quoi sert le serveur, la liste des outils avec un exemple de question pour chacun.',
        'Brancher Claude Code : claude mcp add --transport http explorateur http://83.228.210.76:8080/mcp --header "Authorization: Bearer <jeton>".',
        'Brancher Claude Desktop (fichier de config) et MCP Inspector.',
        'Une section « Usage inattendu » : « Demandez à Claude de jouer le QG et de rassurer l\'explorateur. »',
      ], 'Quelqu\'un qui n\'a jamais vu le projet branche le MCP avec ce README.'],
    ],
  },
  'R6-06': {
    type: 'outil', lire: ['app/server.js', 'app/api/index.js'],
    etapes: [
      ['Écrire la skill', [
        'Crée .claude/skills/greenskill-analyser/SKILL.md avec un front-matter YAML : name: greenskill-analyser, description qui se déclenche sur « réduire la consommation », « code gourmand », « green », « /greenskill-analyser ».',
        'Corps : méthode pas à pas pour Claude — parcourir le code ; repérer mémoire (fuites, gros objets gardés, écouteurs jamais retirés), CPU (boucles inutiles, polling trop fréquent, regex lourdes), I/O (fichier relu à chaque requête, fetch en double, pas de cache) ; pour chaque problème : fichier:ligne, gravité, gain estimé, correctif en diff.',
        'Règle : ne modifier que les fichiers du demandeur ; pour les autres, écrire le correctif dans le rapport.',
      ], 'SKILL.md a un front-matter valide et une méthode en étapes.'],
      ['Ajouter la checklist et un exemple', [
        'Crée .claude/skills/greenskill-analyser/references/checklist.md (Node et navigateur, 15 points concrets) et references/exemple-rapport.md.',
        'Teste : dans Claude Code, /greenskill-analyser sur app/ doit produire un rapport avec au moins 3 problèmes localisés.',
      ], '/greenskill-analyser sur app/ produit un rapport localisé.'],
    ],
  },
  'R6-07': {
    type: 'doc', lire: ['.claude/skills/greenskill-analyser/SKILL.md'],
    etapes: [
      ['Lancer l\'analyse et mesurer', [
        'Lance /greenskill-analyser sur tout le dépôt.',
        'Mesure avant : mémoire du process Node (process.memoryUsage().rss après 100 requêtes) et temps de réponse de /api/meteo (curl -w %{time_total}).',
        'Crée docs/defis/greenskill.md avec le rapport et les mesures « avant ».',
      ], 'docs/defis/greenskill.md contient le rapport et les mesures avant.'],
      ['Corriger son code et ouvrir les issues', [
        'Applique les correctifs SEULEMENT dans app/mcp/ et matrice/server.js. Mesure « après » et complète docs/defis/greenskill.md.',
        'Pour les fichiers des autres rôles : une issue GitHub par rôle (gh issue create) avec le correctif proposé ; ils l\'appliquent en bonus B-04.',
      ], 'docs/defis/greenskill.md contient au moins une mesure avant / après.'],
    ],
  },

  // ---------------- Bonus ----------------
  'B-01': {
    type: 'ui', lire: ['data/mock/notifications.json', 'data/mock/suivi.json', 'data/mock/profil.json'],
    etapes: [
      ['Construire l\'écran du QG', [
        'Crée app/public/qg/ (index.html sur le modèle des autres écrans, qg.css, qg.js).',
        'Liste des notifications de /api/centre/notifications, la plus récente en haut : type, message, heure, statut en mot + icône.',
        'Relecture toutes les 15 s. .carte « Dernière position » et état du suivi (/api/suivi/statut). .bouton « Appeler l\'explorateur » (tel: profil.telephone).',
      ], '/qg/ affiche la notification du mock et se met à jour seul.'],
    ],
  },
  'B-02': {
    type: 'ui', lire: [],
    etapes: [
      ['Créer le manifeste et les icônes', [
        'Crée app/public/manifest.webmanifest (name, short_name, start_url /, display standalone, couleurs du désert) et app/public/icones/ (icône SVG + PNG 192 et 512).',
        'Ensuite, demande à R1 d\'ajouter <link rel="manifest"> dans les pages (fichiers qui ne sont pas à toi).',
      ], 'DevTools › Application › Manifest ne signale pas d\'erreur.'],
    ],
  },
  'B-03': {
    type: 'doc', lire: [],
    etapes: [
      ['Préparer et déposer la démo', [
        'Écris le script d\'une vidéo de 60 s : inscription, changement de biome, alerte, test de vigilance, urgence. Une phrase par plan.',
        'Crée docs/demo/README.md avec ce script et le lien de la vidéo (ou la vidéo si elle fait moins de 20 Mo).',
      ], 'docs/demo/ contient le script et la vidéo ou son lien.'],
    ],
  },
  'B-04': {
    type: 'outil', lire: ['docs/defis/greenskill.md'],
    etapes: [
      ['Appliquer un correctif GreenSkill', [
        'Prends une issue GreenSkill qui concerne TES fichiers (gh issue list).',
        'Applique le correctif dans tes fichiers seulement, mesure avant / après, cite l\'issue dans le commit (« Fixes #N »).',
      ], 'L\'issue est fermée par un commit [B-04] dans main.'],
    ],
  },
  'B-05': {
    type: 'doc', lire: [],
    etapes: [
      ['Tester l\'accessibilité', [
        'Guide-moi : Lighthouse (onglet Accessibilité) sur chaque écran, dans 2 biomes.',
        'Crée docs/accessibilite.md : score par écran, problèmes trouvés, rôle concerné.',
      ], 'docs/accessibilite.md donne un score par écran.'],
    ],
  },
};
