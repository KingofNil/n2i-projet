**Notre skill a trouvé 9 gaspillages dans notre propre code. Après correction : 78 % de processus git en moins, 99,7 % de lectures en moins.**

# Rendu · GreenSkill

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Écrire une skill d'IA qui traque le code gourmand et propose des correctifs.

## Ce que nous avons fait

### La skill `/greenskill-analyser`

Une skill Claude Code qui analyse un dossier ou un fichier. Elle rend un rapport : où, gravité, gain, correctif en diff.

Sa méthode, en étapes :

1. Délimiter la cible et noter le propriétaire de chaque fichier.
2. Repérer les chemins chauds : requêtes, `setInterval`, écouteurs, boucles.
3. Chercher la mémoire gaspillée : fuites, caches sans plafond, écouteurs jamais retirés.
4. Chercher le CPU gaspillé : boucles inutiles, polling trop fréquent, regex lourdes, JSON en trop.
5. Chercher les entrées-sorties inutiles.

Sa règle d'or : elle ne modifie que les fichiers de la personne qui demande.
Pour les autres, elle écrit le correctif dans le rapport. Par défaut, elle n'applique rien.

### Appliquée à tout notre dépôt

- **9 problèmes trouvés** : 1 de gravité haute, 3 moyenne, 5 basse.
- **4 corrigés** dans l'outillage (`matrice/server.js`) : historique git relu pour rien, double sérialisation, regex recompilées, fichiers relus sur le disque.
- **5 transmis** aux propriétaires par issue GitHub, avec le diff : #25 (API et curl, R5) et #26 (`app.js`, R1).
- Aucun problème dans le serveur MCP.

### Mesures avant / après (10 passages sans push)

| Mesure | Avant | Après | Gain |
|---|---:|---:|---:|
| Processus git | 90 | 20 | − 78 % |
| Données lues | 6 066 Ko | 18 Ko | − 99,7 % |
| Temps passé dans git | 819 ms | 326 ms | − 60 % |
| Mémoire (RSS) à la fin | 68,8 Mo | 26,2 Mo | − 42,6 Mo |

L'état publié est identique avant et après : 104 542 octets, comparés octet par octet.
Sur une nuit : environ 8 400 processus git et 700 Mo de lecture évités.

## Où le voir

- La skill : `.claude/skills/greenskill-analyser/` (`SKILL.md`, `references/checklist.md`, `references/exemple-rapport.md`).
- Le rapport complet, avec mesures et diffs : `docs/defis/greenskill.md`.
- Les issues : https://github.com/KingofNil/n2i-projet/issues/25 et https://github.com/KingofNil/n2i-projet/issues/26

## Le tester en une commande

Dans le dépôt, avec Claude Code :

```bash
claude "/greenskill-analyser app/"
```

La skill rend son rapport sans rien modifier.
