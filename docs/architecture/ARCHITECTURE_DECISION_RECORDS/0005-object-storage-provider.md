# ADR-0005 — Cloudflare R2 plutôt que S3 ou MinIO auto-hébergé

**Statut** : Accepté — 2026-12-06

## Contexte

Le produit stocke des cours (ZIP extraits), des livres PDF, des images d'annonces et des fichiers
My Space privés. Le profil d'usage dominant est la **lecture répétée** (un élève rouvre souvent
les mêmes PDF/cours), avec des pics prévisibles en période d'examens.

## Options considérées

1. AWS S3.
2. Cloudflare R2.
3. MinIO auto-hébergé.

## Décision

Cloudflare R2 en production ; interface `StorageProvider` commutable vers disque local en
développement/CI (exigence fonctionnelle du cahier : repli disque).

## Justification

- MinIO auto-hébergé : écarté — charge opérationnelle (patching, scaling, sauvegardes)
  disproportionnée pour l'équipe cible, sans besoin de résidence de données particulier identifié.
- AWS S3 vs R2 : API compatible S3 dans les deux cas (portabilité du code identique). Le facteur
  déterminant est le **coût de sortie (egress)** : un usage dominé par la lecture répétée de PDF/
  cours par un grand nombre d'élèves rend ce poste de coût significatif avec S3 et nul avec R2.

## Conséquences

- Upload de gros fichiers (ZIP, PDF) via URL présignée ou flux serveur selon le cas
  (TECHNOLOGY_COMPARISON.md §D.2), compatible nativement avec l'API S3 utilisée par R2.
- Dépendance à l'écosystème Cloudflare pour ce composant ; réversibilité conservée grâce à la
  compatibilité API S3 (migration vers S3/MinIO possible sans réécriture du code applicatif si le
  contexte business change).
