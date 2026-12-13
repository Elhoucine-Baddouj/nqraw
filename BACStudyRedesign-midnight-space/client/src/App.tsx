import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Route, Switch } from "wouter";
import { useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AdminProgram from "./pages/AdminProgram";
import Home from "./pages/Home";
import "./page-transitions.css";

export default function App() {
  const [location] = useLocation();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const pageKey = /^\/admin\/program(?:\/|$)/.test(location) ? "admin-program" : "home";

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pageKey}
            className="app-route-transition"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Switch>
              <Route path="/admin/program" component={AdminProgram} />
              <Route path="/admin/program/:section" component={AdminProgram} />
              <Route component={Home} />
            </Switch>
          </motion.div>
        </AnimatePresence>
        <Toaster position="top-center" richColors />
      </TooltipProvider>
    </ErrorBoundary>
  );
}
