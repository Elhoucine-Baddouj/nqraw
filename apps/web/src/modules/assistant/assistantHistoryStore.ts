import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export interface ChatTurn {
  id: string;
  question: string;
  answer: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  turns: ChatTurn[];
  updatedAt: string;
}

/** Évite une liste illimitée dans le stockage local du navigateur. */
const MAX_CONVERSATIONS = 30;

interface AssistantHistoryState {
  conversations: ChatConversation[];
  upsertConversation: (conversation: ChatConversation) => void;
  removeConversation: (id: string) => void;
}

export const useAssistantHistoryStore = create<AssistantHistoryState>()(
  persist(
    (set) => ({
      conversations: [],
      upsertConversation: (conversation) =>
        set((state) => {
          const others = state.conversations.filter((item) => item.id !== conversation.id);
          return { conversations: [conversation, ...others].slice(0, MAX_CONVERSATIONS) };
        }),
      removeConversation: (id) =>
        set((state) => ({ conversations: state.conversations.filter((item) => item.id !== id) })),
    }),
    {
      name: "assistant-history",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearAssistantHistoryLocalData(): void {
  useAssistantHistoryStore.setState({ conversations: [] });
}

/**
 * Nettoie les doublons déjà écrits en local par un bug désormais corrigé (le setState fonctionnel
 * de `setTurns` était ré-invoqué deux fois par le mode strict de React, créant deux conversations
 * pour un seul premier message). Deux conversations partageant l'id d'un même tour viennent du même
 * événement : on garde la première rencontrée (la liste est déjà triée du plus récent au plus ancien).
 */
export function dedupeAssistantHistory(): void {
  const { conversations } = useAssistantHistoryStore.getState();
  const seenTurnIds = new Set<string>();
  const deduped: ChatConversation[] = [];

  for (const conversation of conversations) {
    const isDuplicate = conversation.turns.some((turn) => seenTurnIds.has(turn.id));
    if (isDuplicate) continue;
    for (const turn of conversation.turns) seenTurnIds.add(turn.id);
    deduped.push(conversation);
  }

  if (deduped.length !== conversations.length) {
    useAssistantHistoryStore.setState({ conversations: deduped });
  }
}
