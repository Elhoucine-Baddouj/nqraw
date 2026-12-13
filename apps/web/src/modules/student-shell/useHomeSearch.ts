import { useMemo } from "react";
import { useNavigate } from "react-router";
import { SUBJECTS, SUBJECT_LABELS } from "@bac/shared";
import { usePlannerStore } from "../planner/plannerStore";
import { useNotesStore } from "../notes/notesStore";

export interface SearchResult {
  id: string;
  kind: "subject" | "task" | "block" | "deadline" | "note";
  label: string;
  hint: string;
  onSelect: () => void;
}

const MAX_RESULTS = 8;

/**
 * Recherche unifiée Home — 100% client, sur des données déjà chargées (cahier des charges §4.1
 * et SOFTWARE_ARCHITECTURE.md : pas d'endpoint `/api/search`). Program/News ne sont pas encore
 * construits : seules les matières fixes représentent ce futur volet pour l'instant.
 */
export function useHomeSearch(query: string): SearchResult[] {
  const navigate = useNavigate();
  const { blocks, deadlines, tasks } = usePlannerStore();
  const { currentNote, archive } = useNotesStore();

  return useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    const includes = (value: string) => value.toLowerCase().includes(trimmed);

    const results: SearchResult[] = [];

    for (const subject of SUBJECTS) {
      if (includes(SUBJECT_LABELS[subject])) {
        results.push({
          id: `subject-${subject}`,
          kind: "subject",
          label: SUBJECT_LABELS[subject],
          hint: "Subject",
          onSelect: () => navigate(`/program?subject=${subject}`),
        });
      }
    }

    for (const block of blocks) {
      if (includes(block.title) || includes(block.subject)) {
        results.push({
          id: `block-${block.id}`,
          kind: "block",
          label: block.title,
          hint: "Planning block",
          onSelect: () => navigate("/planner"),
        });
      }
    }

    for (const deadline of deadlines) {
      if (includes(deadline.title)) {
        results.push({
          id: `deadline-${deadline.id}`,
          kind: "deadline",
          label: deadline.title,
          hint: "Deadline",
          onSelect: () => navigate("/planner"),
        });
      }
    }

    for (const task of tasks) {
      if (includes(task.title)) {
        results.push({
          id: `task-${task.id}`,
          kind: "task",
          label: task.title,
          hint: "Task",
          onSelect: () => navigate("/planner"),
        });
      }
    }

    if (currentNote && includes(currentNote)) {
      results.push({
        id: "note-current",
        kind: "note",
        label: currentNote.slice(0, 60),
        hint: "Current note",
        onSelect: () => navigate("/notes"),
      });
    }
    for (const note of archive) {
      if (includes(note.text)) {
        results.push({
          id: `note-${note.id}`,
          kind: "note",
          label: note.text.slice(0, 60),
          hint: "Note",
          onSelect: () => navigate("/notes"),
        });
      }
    }

    return results.slice(0, MAX_RESULTS);
  }, [query, navigate, blocks, deadlines, tasks, currentNote, archive]);
}
