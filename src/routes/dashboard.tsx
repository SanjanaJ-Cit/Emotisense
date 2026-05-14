import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Inbox, ArrowRight, TrendingUp, AlertTriangle, Smile, Activity } from "lucide-react";
import { listAnalyses } from "@/lib/analyze.functions";
import { SiteHeader } from "@/components/site-header";
import { emotionMeta, RiskBadge } from "@/components/emotion-display";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — FlowZint" },
      { name: "description", content: "All client emotion analyses, risk levels and recommended actions in one view." },
    ],
  }),
  component: DashboardPage,
});

type Row = {
  id: string;
  client_name: string;
  primary_emotion: string;
  fusion_confidence: number;
  risk_level: string;
  intent: string | null;
  summary: string | null;
  emotion_scores: Record<string, number>;
  recommendations: Array<{ title: string; action: string; priority: string }>;
  created_at: string;
};

function DashboardPage() {
  const fetchList = useServerFn(listAnalyses);
  const { data, isLoading } = useQuery({
    queryKey: ["analyses"],
    queryFn: () => fetchList(),
    refetchInterval: 10000,
  });

  const rows = ((data?.analyses ?? []) as unknown) as Row[];

  const total = rows.length;
  const highRisk = rows.filter((r) => r.risk_level === "high" || r.risk_level === "critical").length;
  const positive = rows.filter((r) => ["joy", "trust"].includes(r.primary_emotion)).length;
  const avgConf = total
    ? Math.round((rows.reduce((s, r) => s + Number(r.fusion_confidence || 0), 0) / total) * 100)
    : 0;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Client Sentiment Dashboard</h1>
            <p className="text-muted-foreground">Live feed of fused multimodal analyses across all clients.</p>
          </div>
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-semibold glow-primary hover:scale-[1.03] transition-transform"
          >
            New Analysis <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Inbox} label="Total analyses" value={total.toString()} tone="primary" />
          <StatCard icon={Smile} label="Positive states" value={positive.toString()} tone="emerald" />
          <StatCard icon={AlertTriangle} label="High / critical risk" value={highRisk.toString()} tone="rose" />
          <StatCard icon={TrendingUp} label="Avg fusion confidence" value={`${avgConf}%`} tone="amber" />
        </div>

        {isLoading && (
          <div className="glass-card rounded-2xl p-16 text-center">
            <Loader2 className="size-8 mx-auto animate-spin text-primary-glow" />
          </div>
        )}

        {!isLoading && rows.length === 0 && (
          <div className="glass-card rounded-2xl p-16 text-center">
            <div className="size-14 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center mb-4">
              <Activity className="size-6 text-primary-glow" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No analyses yet</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Run your first fusion to populate the dashboard.
            </p>
            <Link to="/analyzer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold">
              Open Analyzer <ArrowRight className="size-4" />
            </Link>
          </div>
        )}

        {rows.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4">
            {rows.map((r) => {
              const meta = emotionMeta(r.primary_emotion);
              const top = Object.entries(r.emotion_scores || {})
                .sort(([, a], [, b]) => Number(b) - Number(a))
                .slice(0, 3);
              return (
                <div key={r.id} className="glass-card rounded-2xl p-5 hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="size-12 shrink-0 rounded-xl flex items-center justify-center text-2xl"
                        style={{ background: `${meta.color.replace(')', ' / 18%)')}`, border: `1px solid ${meta.color.replace(')', ' / 40%)')}` }}
                      >
                        {meta.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{r.client_name}</div>
                        <div className="text-xs text-muted-foreground">
                          <span className="capitalize">{meta.label}</span> · {Math.round(Number(r.fusion_confidence) * 100)}% conf
                        </div>
                      </div>
                    </div>
                    <RiskBadge level={r.risk_level} />
                  </div>

                  {r.summary && (
                    <p className="text-sm text-foreground/80 mb-3 line-clamp-2">{r.summary}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {top.map(([k, v]) => {
                      const m = emotionMeta(k);
                      return (
                        <span
                          key={k}
                          className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border"
                          style={{ borderColor: `${m.color.replace(')', ' / 40%)')}`, color: m.color }}
                        >
                          {m.label} {Math.round(Number(v) * 100)}%
                        </span>
                      );
                    })}
                  </div>

                  {r.intent && (
                    <div className="text-xs text-muted-foreground border-t border-border/60 pt-3">
                      <span className="text-primary-glow font-mono uppercase tracking-wider">Intent: </span>
                      {r.intent}
                    </div>
                  )}

                  <div className="text-[10px] text-muted-foreground/70 mt-2 font-mono">
                    {new Date(r.created_at).toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, tone,
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone: "primary" | "emerald" | "rose" | "amber" }) {
  const tones: Record<string, string> = {
    primary: "from-primary/20 to-primary-glow/10 text-primary-glow",
    emerald: "from-emerald-500/20 to-emerald-300/10 text-emerald-300",
    rose: "from-rose-500/20 to-rose-300/10 text-rose-300",
    amber: "from-amber-500/20 to-amber-300/10 text-amber-300",
  };
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className={`size-10 rounded-xl bg-gradient-to-br ${tones[tone]} flex items-center justify-center mb-3`}>
        <Icon className="size-5" />
      </div>
      <div className="text-3xl font-bold tracking-tight mb-0.5">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
    </div>
  );
}
