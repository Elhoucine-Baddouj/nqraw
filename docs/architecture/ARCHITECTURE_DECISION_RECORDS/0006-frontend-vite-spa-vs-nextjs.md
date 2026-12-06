# ADR-0006 — React + Vite (SPA) plutôt que Next.js

**Statut** : Accepté — 2026-12-06

## Contexte

L'application est entièrement derrière connexion (hors écran de login), avec des composants
fortement côté client (Canvas de dessin, PDF.js avec virtualisation mémoire, stores persistés en
`localStorage`). Le cahier exige par ailleurs une séparation nette entre frontend et API.

## Options considérées

1. Next.js (SSR/ISR).
2. React + Vite, SPA pur.
3. SvelteKit.

## Décision

React 19 + TypeScript + Vite, SPA pur, consommant une API REST séparée.

## Justification

- Aucun besoin de SEO (contenu non public, hors login) — l'avantage principal de Next.js est
  inutilisé ici.
- Les composants les plus sensibles du produit (Canvas, PDF.js, stores locaux) sont
  intrinsèquement côté client ; le SSR complique leur hydratation sans bénéfice.
- Une SPA statique compilée par Vite matérialise directement la séparation frontend/API exigée
  par l'architecture (Phase 3 du mandat), alors que Next.js tend à recoupler ces couches (routes
  API, Server Actions, runtime Node requis).
- SvelteKit : écarté, écosystème de composants accessibles (équivalents Radix) moins mature
  pour la complexité de ce produit (formulaires admin nombreux, drawer/bottom-nav, lecteur PDF).

## Conséquences

- Hébergement du frontend en simple CDN de fichiers statiques (coût et complexité minimaux),
  sans runtime serveur dédié au rendu.
- Toute logique nécessitant un rendu serveur (si un besoin SEO apparaît un jour pour une page
  publique) devrait être traitée par une page statique dédiée hors de la SPA, pas par une
  migration complète vers Next.js.
