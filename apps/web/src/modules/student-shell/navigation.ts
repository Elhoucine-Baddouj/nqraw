import {
  BookOpen,
  Bot,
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
  label: string;
  icon: LucideIcon;
  primary: boolean;
}

/**
 * Les 9 destinations de l'espace élève (cahier des charges §4), plus l'Assistant IA ajouté
 * hors cahier à la demande explicite du porteur de projet. 5 sont "principales" (header
 * desktop + barre basse mobile) ; les 5 restantes ne sont exposées que par le tiroir
 * (desktop "More" et mobile hamburger) — répartition raisonnable non explicitée au mot près par
 * le cahier, à ajuster si une autre priorisation est préférée.
 */
export const STUDENT_DESTINATIONS: StudentDestination[] = [
  { to: "/home", label: "Home", icon: Home, primary: true },
  { to: "/planner", label: "Planner", icon: Calendar, primary: true },
  { to: "/program", label: "Program", icon: BookOpen, primary: true },
  { to: "/news", label: "News", icon: Newspaper, primary: true },
  { to: "/my-space", label: "My Space", icon: FolderLock, primary: true },
  { to: "/focus", label: "Focus timer", icon: Timer, primary: false },
  { to: "/canvas", label: "Canvas", icon: PenTool, primary: false },
  { to: "/notes", label: "Notes", icon: StickyNote, primary: false },
  { to: "/assistant", label: "AI Assistant", icon: Bot, primary: false },
  { to: "/settings", label: "Settings", icon: Settings, primary: false },
];
