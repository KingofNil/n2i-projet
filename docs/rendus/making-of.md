**Personne n'a écrit ce journal à la main : une IA l'a rédigé à chaque push, en direct, toute la nuit.**

# Rendu · Making-of

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Raconter la fabrication du projet pendant la nuit, sous forme de journal.

## Ce que nous avons fait

Un journal **automatique** : chaque push sur `main` déclenche un workflow GitHub Actions.

1. Il récupère les commits du push et leur diff.
2. Il regarde les workflows en échec depuis la dernière news.
3. Il envoie tout à une IA (OpenAI, `gpt-4o-mini`), avec les 5 dernières news pour la continuité.
4. L'IA rédige une news typée : avancée, échec, correctif, design, documentation, infra ou pivot.
5. Le workflow committe la news dans `making-of/`.

Les horaires sont **réels** : chaque news porte l'heure exacte du push.
Exemple : « Avancée · 04/12/2026 00:45:07 · branche `main` ».

Pour que les news soient justes, toute l'équipe suit une règle de commit.
L'ID de la tâche entre crochets, puis un résumé clair et sincère : `[R1-05.1] script de déploiement automatique…`.

### Les chiffres (4 décembre, 04:38)

- **68 news** depuis 21:08 (heure de Paris), le jeudi 3 décembre. Dernière news : 04:35.
- 67 avancées, 1 correctif.
- Chaque news garde ses commits, ses statistiques de diff et le modèle utilisé (`making-of/news.json`).
- Le total continue d'augmenter jusqu'à la fin de la nuit : chaque push ajoute une news.

### Une page web, aux couleurs de l'appli

`making-of/index.html` affiche le journal avec la charte graphique du projet. On peut filtrer par type de news.

## Où le voir

- Le journal en page web : `making-of/index.html`.
- Une news par fichier : `making-of/news/`.
- Toutes les données : `making-of/news.json`.
- Le workflow : `.github/workflows/making-of.yml`. Le générateur : `making-of/scripts/generate-news.mjs` (Node, zéro dépendance).
- Sur GitHub : https://github.com/KingofNil/n2i-projet/tree/main/making-of

## Le tester en une commande

```bash
node making-of/scripts/generate-news.mjs --dry-run
```

Affiche ce qui serait envoyé à l'IA pour le dernier commit, sans clé et sans rien publier.
