# ADR-0008 — BullMQ/Redis plutôt que traitement synchrone ou file lourde (RabbitMQ/SQS)

**Statut** : Accepté — 2026-12-06

## Contexte

La publication d'un ZIP Program (jusqu'à 200 Mo compressés, 400 Mo décompressés, 800
fichiers) implique une extraction, une validation (anti ZIP-Slip, limites) et de nombreuses
écritures en stockage objet — un traitement potentiellement long et CPU-intensif.

## Options considérées

1. Traitement synchrone dans la requête HTTP d'upload.
2. File d'attente lourde (RabbitMQ, SQS) avec infrastructure dédiée.
3. BullMQ sur Redis.

## Décision

BullMQ sur Redis, worker exécuté comme processus/conteneur séparé de l'API.

## Justification

- Traitement synchrone : écarté — risque de timeout HTTP, blocage de la boucle d'événements
  Node pendant l'extraction/validation d'une grosse archive, violation de l'exigence de fiabilité
  (limites de requête/mémoire/timeout adaptées explicitement demandées par le cahier).
- RabbitMQ/SQS : capables mais ajoutent une brique d'infrastructure et un modèle opérationnel
  supplémentaires pour un volume de tâches asynchrones restreint (essentiellement les
  publications Program et, accessoirement, le traitement d'images d'annonces et la purge
  différée) — complexité non justifiée à ce stade (cohérent avec la règle anti-sur-ingénierie de
  la Phase 2 du mandat).
- BullMQ : standard Node mature, retries configurables, concurrence contrôlée, interface
  d'administration (Bull Board) utile pour le support, s'appuie sur un Redis déjà nécessaire par
  ailleurs si une cache applicative est introduite plus tard.

## Conséquences

- Nécessite un service Redis managé en production (coût d'infrastructure supplémentaire, mais
  minime).
- Le statut de publication Program est consulté par polling côté admin (`GET /admin/program/
  jobs/{jobId}`) plutôt que par push temps réel — suffisant pour la fréquence d'usage attendue
  (publications ponctuelles par un admin, pas un flux continu), sans introduire de WebSocket.
