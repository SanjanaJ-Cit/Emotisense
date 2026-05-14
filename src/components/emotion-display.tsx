import { cn } from "@/lib/utils";

const EMOTION_TOKENS: Record<string, { color: string; label: string; emoji: string }> = {
  joy:      { color: "var(--emotion-joy)",      label: "Joy",      emoji: "😊" },
  trust:    { color: "var(--emotion-trust)",    label: "Trust",    emoji: "🤝" },
  anger:    { color: "var(--emotion-anger)",    label: "Anger",    emoji: "😠" },
  fear:     { color: "var(--emotion-fear)",     label: "Fear",     emoji: "😨" },
  sadness:  { color: "var(--emotion-sadness)",  label: "Sadness",  emoji: "😢" },
  surprise: { color: "var(--emotion-surprise)", label: "Surprise", emoji: "😲" },
  disgust:  { color: "var(--emotion-anger)",    label: "Disgust",  emoji: "🤢" },
  neutral:  { color: "var(--muted-foreground)", label: "Neutral",  emoji: "😐" },
};

export function emotionMeta(key: string) {
  return EMOTION_TOKENS[key] ?? EMOTION_TOKENS.neutral;
}

export function EmotionBar({ label, value }: { label: string; value: number }) {
  const meta = emotionMeta(label);
  const pct = Math.round(value * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-medium">
          <span>{meta.emoji}</span>
          <span className="capitalize">{meta.label}</span>
        </span>
        <span className="font-mono text-muted-foreground">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-secondary/60 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, background: meta.color, boxShadow: `0 0 12px ${meta.color}` }}
        />
      </div>
    </div>
  );
}

export function RiskBadge({ level }: { level: string }) {
  const map: Record<string, string> = {
    low: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    medium: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    high: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    critical: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border uppercase tracking-wider",
      map[level] ?? map.low,
    )}>
      <span className="size-1.5 rounded-full bg-current animate-pulse" />
      {level} risk
    </span>
  );
}
