# Assistant de l'explorateur

## Le projet

Un explorateur part seul pendant 121 jours dans le désert du Namib, jusqu'à +47 °C. Cette application web mobile (420 px de large au maximum) vous aide à rester concentré et en sécurité, même épuisé. Elle réunit check-lists, cockpit (météo, alertes, carte, parcours), tests de vigilance et suivi par un QG.

## Lancer en local

Aucune installation n'est requise : il suffit de Node.js 18 ou plus.

```bash
node app/server.js
```

Ouvrez ensuite `http://localhost:8080` dans votre navigateur en mode téléphone (390 px de large).

Pour la version terminal (80 colonnes) :

```bash
curl -s http://localhost:8080
```

## Les écrans

| Écran | URL | Ce qu'il fait |
|---|---|---|
| Entrée | `/` | Redirige vers l'inscription sans profil, sinon vers l'accueil |
| Accueil | `/accueil/` | Chiffre vital, alerte la plus grave, prochaine étape, bouton « Appeler le QG » |
| Inscription | `/inscription/` | Stepper : contact, identité, corps, mot de passe, biome |
| Météo et alertes | `/meteo/` | Prévisions par heure et sur 5 jours, liste des alertes |
| Mon parcours | `/parcours/` | Décrire son parcours, voir les étapes importantes et dangereuses |
| Carte | `/carte/` | Carte hors connexion du parcours et position actuelle |
| Mes tâches | `/taches/` | Les tâches du jour, à cocher |
| Mon sac | `/sac/` | Contrôle du sac avant une sortie |
| Tout va bien ? | `/vigilance/` | Tests de réflexe, de mémoire et de logique |
| Mes stocks | `/stocks/` | Stocks restants, déclarer une perte |
| Rationnement | `/rations/` | Combien manger et boire par jour |
| Urgence | `/urgence/` | Appeler le centre d'urgence le plus proche, suivi d'immobilité |
| Réglages | `/reglages/` | Choisir son biome (la couleur de l'appli change) |
| À propos | `/a-propos/` | Équipe, licence, crédits des ressources libres |

## Les défis

- **Sujet national (2018, Stéphane Lévin)** : check-lists, cockpit portable et télé-assistance.
- **curl-moi ça** : version terminal 80 colonnes (`app/curl/`).
- **GreenSkill** : skill IA appliquée pour éviter le code gourmand.
- **IA qu'à demander** : serveur MCP en HTTP sur `/mcp` (`app/mcp/`).
- **Making-of** : journal automatique du projet (`making-of/`).
- **Prends tes ailes** : polices allégées et mémoire maîtrisée (300 Mo max.).

## L'équipe

Équipe **120F** (B1 EPSI Lille) — Nuit de l'Info 2026 :

- **Timothé Desprez (R1)** : intégration et rendus (`docs/equipe/timothe.md`)
- **Jules Larzillière (R2)** : inscription et biomes (`docs/equipe/jules.md`)
- **Arthur Carpentier (R3)** : cockpit et carte (`docs/equipe/arthur-c.md`)
- **Sasha Vlamynck (R4)** : vigilance et ressources (`docs/equipe/sasha.md`)
- **Arthur Prévot (R5)** : back et urgence (`docs/equipe/arthur-p.md`)
- **Maixent Cauwet (R6)** : IA, MCP et GreenSkill (`docs/equipe/maixent.md`)

## Licence

Ce projet est sous licence MIT. Consultez [LICENSE](LICENSE) pour le texte complet.
