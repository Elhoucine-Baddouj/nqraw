# ADR-0007 — Argon2id plutôt que scrypt pour le hash des mots de passe

**Statut** : Accepté — 2026-12-06

## Contexte

L'application de référence utilise scrypt pour le hash des mots de passe élèves/admin. Le choix
d'algorithme de hash est une décision de sécurité technique, pas un comportement visible ou
une règle métier du cahier — elle entre donc dans le périmètre de l'évaluation indépendante.

## Options considérées

1. scrypt (continuité avec la référence).
2. bcrypt.
3. Argon2id.

## Décision

Argon2id, avec des paramètres (mémoire, itérations, parallélisme) ajustés après mesure sur
l'infrastructure de production réelle.

## Justification

- bcrypt : limite de longueur d'entrée et résistance moindre aux attaques matérielles modernes
  (GPU/ASIC) comparée aux algorithmes "memory-hard" récents — écarté pour un projet neuf.
- scrypt : solide et toujours acceptable, mais Argon2id est l'algorithme explicitement
  recommandé par OWASP pour le hash de mot de passe en 2024+, avec une meilleure résistance
  démontrée aux attaques par matériel dédié, à coût d'implémentation quasi identique.
- Le coût de migration est négligeable sur un projet neuf (pas de mots de passe existants à
  migrer), donc aucune raison de ne pas adopter la recommandation actuelle la plus robuste.

## Conséquences

- Nécessite une bibliothèque Argon2 maintenue (ex. binding natif) dans l'environnement
  d'exécution Node choisi — à valider en Phase 0 (compatibilité avec la plateforme
  d'hébergement conteneur retenue).
- Paramètres de coût (mémoire/itérations) à recalibrer si la plateforme d'hébergement change
  significativement de profil CPU/mémoire.
