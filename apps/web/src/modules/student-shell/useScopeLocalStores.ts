import { useEffect, useRef } from "react";
import { setCurrentStudentId } from "../../lib/studentScopedStorage";
import { usePlannerStore } from "../planner/plannerStore";
import { useScheduleStore } from "../planner/scheduleStore";
import { useNotesStore } from "../notes/notesStore";
import { useCanvasStore } from "../canvas/canvasStore";
import { useFocusStore } from "../focus/focusStore";
import { usePdfProgressStore } from "../program/pdfProgressStore";
import { usePdfAnnotationStore } from "../program/pdfAnnotationStore";
import { useCodeProgramAccessStore } from "../program/codeProgramAccessStore";
import { dedupeAssistantHistory, useAssistantHistoryStore } from "../assistant/assistantHistoryStore";
import { useStudyTimeStore } from "../stats/studyTimeStore";

/**
 * Doit tourner une fois l'élève connu (voir StudentShell) : fixe l'identifiant élève courant
 * pour `studentScopedStorage`, puis (re)hydrate les stores Zustand `persist` qui l'utilisent —
 * ils sont créés avec `skipHydration: true` car l'identifiant n'existe pas encore au chargement
 * du module.
 */
export function useScopeLocalStoresToStudent(studentId: string | undefined): void {
  const lastScopedId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!studentId || lastScopedId.current === studentId) return;
    lastScopedId.current = studentId;
    setCurrentStudentId(studentId);
    void usePlannerStore.persist.rehydrate();
    void useScheduleStore.persist.rehydrate();
    void useNotesStore.persist.rehydrate();
    void useCanvasStore.persist.rehydrate();
    void useFocusStore.persist.rehydrate();
    void usePdfProgressStore.persist.rehydrate();
    void usePdfAnnotationStore.persist.rehydrate();
    void useCodeProgramAccessStore.persist.rehydrate();
    void useAssistantHistoryStore.persist.rehydrate().then(dedupeAssistantHistory);
    void useStudyTimeStore.persist.rehydrate();
  }, [studentId]);
}
