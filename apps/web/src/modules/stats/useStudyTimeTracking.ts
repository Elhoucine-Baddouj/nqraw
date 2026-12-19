import { useEffect, useRef } from "react";
import type { Subject } from "@bac/shared";
import { useStudyTimeStore } from "./studyTimeStore";

/**
 * Point de contrôle pendant une session active : si l'onglet se ferme sans déclencher
 * `visibilitychange`/`beforeunload` (plantage, fermeture forcée du processus), au plus
 * CHECKPOINT_MS de temps actif est perdu plutôt que toute la session.
 */
const CHECKPOINT_MS = 30_000;

function isPageActive(): boolean {
  return document.visibilityState === "visible" && document.hasFocus();
}

/** Monté une fois pour toute la session (StudentShell) : compte, à la seconde près, le temps actif passé sur la plateforme. */
export function usePlatformTimeTracker(): void {
  const addPlatformSeconds = useStudyTimeStore((state) => state.addPlatformSeconds);
  const activeSinceRef = useRef<number | null>(null);

  useEffect(() => {
    const commit = () => {
      const since = activeSinceRef.current;
      activeSinceRef.current = null;
      if (since === null) return;
      const elapsedSeconds = (Date.now() - since) / 1000;
      if (elapsedSeconds >= 1) addPlatformSeconds(elapsedSeconds);
    };

    const startIfActive = () => {
      if (isPageActive() && activeSinceRef.current === null) activeSinceRef.current = Date.now();
    };

    const handleChange = () => {
      if (isPageActive()) startIfActive();
      else commit();
    };

    startIfActive();
    document.addEventListener("visibilitychange", handleChange);
    window.addEventListener("focus", handleChange);
    window.addEventListener("blur", handleChange);
    window.addEventListener("beforeunload", commit);

    const checkpoint = window.setInterval(() => {
      if (activeSinceRef.current !== null) {
        commit();
        startIfActive();
      }
    }, CHECKPOINT_MS);

    return () => {
      commit();
      document.removeEventListener("visibilitychange", handleChange);
      window.removeEventListener("focus", handleChange);
      window.removeEventListener("blur", handleChange);
      window.removeEventListener("beforeunload", commit);
      window.clearInterval(checkpoint);
    };
  }, [addPlatformSeconds]);
}

/**
 * Monté tant qu'une matière est à l'écran (grille Program filtrée, ou lecteur PDF) : attribue,
 * à la seconde près, le temps actif à cette matière. Un changement de `subject` ferme d'abord la
 * fenêtre de la matière précédente (son temps lui revient) avant d'ouvrir celle de la nouvelle —
 * aucun temps ne "fuit" d'une matière vers une autre au moment du changement.
 */
export function useSubjectTimeTracker(subject: Subject | null): void {
  const addSubjectSeconds = useStudyTimeStore((state) => state.addSubjectSeconds);
  const activeSinceRef = useRef<number | null>(null);
  const trackedSubjectRef = useRef<Subject | null>(null);

  useEffect(() => {
    const commit = () => {
      const since = activeSinceRef.current;
      const trackedSubject = trackedSubjectRef.current;
      activeSinceRef.current = null;
      if (since === null || !trackedSubject) return;
      const elapsedSeconds = (Date.now() - since) / 1000;
      if (elapsedSeconds >= 1) addSubjectSeconds(trackedSubject, elapsedSeconds);
    };

    const startIfActive = () => {
      if (subject && isPageActive() && activeSinceRef.current === null) {
        trackedSubjectRef.current = subject;
        activeSinceRef.current = Date.now();
      }
    };

    const handleChange = () => {
      if (subject && isPageActive()) startIfActive();
      else commit();
    };

    startIfActive();
    document.addEventListener("visibilitychange", handleChange);
    window.addEventListener("focus", handleChange);
    window.addEventListener("blur", handleChange);
    window.addEventListener("beforeunload", commit);

    const checkpoint = window.setInterval(() => {
      if (activeSinceRef.current !== null) {
        commit();
        startIfActive();
      }
    }, CHECKPOINT_MS);

    return () => {
      commit();
      document.removeEventListener("visibilitychange", handleChange);
      window.removeEventListener("focus", handleChange);
      window.removeEventListener("blur", handleChange);
      window.removeEventListener("beforeunload", commit);
      window.clearInterval(checkpoint);
    };
  }, [subject, addSubjectSeconds]);
}
