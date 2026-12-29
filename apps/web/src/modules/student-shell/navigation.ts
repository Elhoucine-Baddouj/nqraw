import {
  BookOpen,
  Bot,
  Calculator,
  Calendar,
  FolderLock,
  Home,
  Newspaper,
  PenTool,
  Settings,
  StickyNote,
  Timer,
  type LucideIcon,
} from "lucide-react";

export interface StudentDestination {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  primary: boolean;
}

/**
 * Les 9 destinations de l'espace élève (cahier des charges §4), plus l'Assistant IA ajouté
 * hors cahier à la demande explicite du porteur de projet. 5 sont "principales" (header
 * desktop + barre basse mobile) ; les 5 restantes ne sont exposées que par le tiroir
 * (desktop "More" et mobile hamburger) — répartition raisonnable non explicitée au mot près par
 * le cahier, à ajuster si une autre priorisation est préférée. `labelKey` pointe vers
 * `lib/i18n.ts` (clés `nav.*`) : les composants qui consomment cette liste appellent `t(labelKey)`.
 */
export const STUDENT_DESTINATIONS: StudentDestination[] = [
  { to: "/home", labelKey: "nav.home", icon: Home, primary: true },
  { to: "/planner", labelKey: "nav.planner", icon: Calendar, primary: true },
  { to: "/program", labelKey: "nav.program", icon: BookOpen, primary: true },
  { to: "/news", labelKey: "nav.news", icon: Newspaper, primary: true },
  { to: "/my-space", labelKey: "nav.mySpace", icon: FolderLock, primary: true },
  { to: "/focus", labelKey: "nav.focusTimer", icon: Timer, primary: false },
  { to: "/canvas", labelKey: "nav.canvas", icon: PenTool, primary: false },
  { to: "/notes", labelKey: "nav.notes", icon: StickyNote, primary: false },
  { to: "/calculator", labelKey: "nav.calculator", icon: Calculator, primary: false },
  { to: "/assistant", labelKey: "nav.aiAssistant", icon: Bot, primary: false },
  { to: "/settings", labelKey: "nav.settings", icon: Settings, primary: false },
];
