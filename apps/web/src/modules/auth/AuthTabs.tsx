import { Link } from "react-router";

export function AuthTabs({ active }: { active: "login" | "signup" }) {
  return (
    <nav aria-label="Student account" className="flex rounded-xl border border-white/[0.06] bg-black/20 p-1">
      <Link
        to="/login"
        aria-current={active === "login" ? "page" : undefined}
        className={`flex-1 rounded-lg py-2 text-center text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/60 ${
          active === "login" ? "bg-accent-gold text-[#08080d] shadow-sm shadow-black/20" : "text-white/45 hover:bg-white/[0.04] hover:text-white/80"
        }`}
      >
        Sign in
      </Link>
      <Link
        to="/signup"
        aria-current={active === "signup" ? "page" : undefined}
        className={`flex-1 rounded-lg py-2 text-center text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/60 ${
          active === "signup" ? "bg-accent-gold text-[#08080d] shadow-sm shadow-black/20" : "text-white/45 hover:bg-white/[0.04] hover:text-white/80"
        }`}
      >
        Create account
      </Link>
    </nav>
  );
}
