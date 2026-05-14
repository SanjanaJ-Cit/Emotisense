import { Link, useLocation } from "@tanstack/react-router";
import { Brain } from "lucide-react";

export function SiteHeader() {
  const location = useLocation();
  const links = [
    { to: "/", label: "Home" },
    { to: "/analyzer", label: "Analyzer" },
    { to: "/datasets", label: "Datasets" },
    { to: "/dashboard", label: "Dashboard" },
  ];
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 backdrop-blur-xl bg-background/60">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center glow-primary group-hover:scale-110 transition-transform">
            <Brain className="size-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display font-bold text-base">FlowZint</span>
            <span className="text-[10px] text-muted-foreground tracking-widest uppercase">Sentiment Fusion</span>
          </div>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const active = location.pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "bg-primary/15 text-primary-glow"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
