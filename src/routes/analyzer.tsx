import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { Loader2, Send, Image as ImageIcon, Mic, MessageSquare, Sparkles, AlertCircle, X, User } from "lucide-react";
import { runAnalysis } from "@/lib/analyze.functions";
import { SiteHeader } from "@/components/site-header";
import { EmotionBar, RiskBadge, emotionMeta } from "@/components/emotion-display";

export const Route = createFileRoute("/analyzer")({
  head: () => ({
    meta: [
      { title: "Live Analyzer — FlowZint" },
      { name: "description", content: "Submit text, audio transcript and image to detect a client's fused emotion and get instant recommendations." },
    ],
  }),
  component: AnalyzerPage,
});

type Result = {
  primary_emotion: string;
  emotion_scores: Record<string, number>;
  fusion_confidence: number;
  intent: string;
  risk_level: string;
  summary: string;
  modality_breakdown: { text?: string; audio?: string; image?: string };
  recommendations: Array<{ title: string; action: string; priority: string }>;
};

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const [, base64] = dataUrl.split(",");
      resolve({ base64, mime: file.type });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function AnalyzerPage() {
  const analyze = useServerFn(runAnalysis);
  const [clientName, setClientName] = useState("");
  const [text, setText] = useState("");
  const [audio, setAudio] = useState("");
  const [audioFile, setAudioFile] = useState<{ base64: string; mime: string; name: string; preview: string } | null>(null);
  const [image, setImage] = useState<{ base64: string; mime: string; preview: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      setError(null);
      if (!text && !audio && !audioFile && !image) {
        throw new Error("Provide at least one signal: text, audio, transcript or image.");
      }
      const res = await analyze({
        data: {
          clientName: clientName || undefined,
          text: text || undefined,
          audioTranscript: audio || undefined,
          audioBase64: audioFile?.base64,
          audioMimeType: audioFile?.mime,
          imageBase64: image?.base64,
          imageMimeType: image?.mime,
        },
      });
      return { result: res.result as Result, examplesUsed: res.examplesUsed ?? 0 };
    },
    onError: (e: Error) => setError(e.message),
  });

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      setError("Image must be under 5MB.");
      return;
    }
    const { base64, mime } = await fileToBase64(f);
    setImage({ base64, mime, preview: URL.createObjectURL(f) });
  };

  const onAudioFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 15 * 1024 * 1024) {
      setError("Audio must be under 15MB.");
      return;
    }
    const { base64, mime } = await fileToBase64(f);
    setAudioFile({ base64, mime, name: f.name, preview: URL.createObjectURL(f) });
  };

  const result = mutation.data;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Live Client Analyzer</h1>
          <p className="text-muted-foreground">
            Drop in any combination of signals. The fusion model returns emotion,
            intent, risk and the next best action.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Inputs */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <User className="size-3.5" /> Client name
              </label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-4 py-2.5 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <MessageSquare className="size-3.5" /> Text message
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the client's message, email, support ticket or chat..."
                rows={5}
                className="w-full px-4 py-3 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <Mic className="size-3.5" /> Audio transcript
                <span className="text-[10px] opacity-60 font-normal normal-case">(include vocal cues like *sighs*, *raised voice*)</span>
              </label>
              <textarea
                value={audio}
                onChange={(e) => setAudio(e.target.value)}
                placeholder="Transcribed call: 'I've been waiting for hours... *sighs* this is unbelievable.'"
                rows={3}
                className="w-full px-4 py-3 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm resize-none"
              />

              <div className="mt-3">
                {audioFile ? (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40 border border-border/60">
                    <Mic className="size-4 text-primary-glow shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate">{audioFile.name}</div>
                      <audio src={audioFile.preview} controls className="w-full mt-1 h-8" />
                    </div>
                    <button
                      onClick={() => setAudioFile(null)}
                      className="size-7 rounded-full bg-background/80 hover:bg-destructive/80 flex items-center justify-center shrink-0"
                      aria-label="Remove audio"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => audioRef.current?.click()}
                    className="w-full border border-dashed border-border rounded-lg py-3 text-xs text-muted-foreground hover:border-primary hover:text-primary-glow transition-colors"
                  >
                    + Or upload raw audio file (.wav, .mp3, .m4a, .webm)
                  </button>
                )}
                <input
                  ref={audioRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => onAudioFile(e.target.files?.[0])}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <ImageIcon className="size-3.5" /> Client image
              </label>
              {image ? (
                <div className="relative rounded-lg overflow-hidden border border-border">
                  <img src={image.preview} alt="upload" className="w-full max-h-64 object-cover" />
                  <button
                    onClick={() => setImage(null)}
                    className="absolute top-2 right-2 size-8 rounded-full bg-background/80 backdrop-blur flex items-center justify-center hover:bg-destructive/80"
                    aria-label="Remove image"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full border-2 border-dashed border-border rounded-lg py-8 text-sm text-muted-foreground hover:border-primary hover:text-primary-glow transition-colors"
                >
                  Click to upload an image (face, screen, environment)
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">
                <AlertCircle className="size-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-semibold glow-primary disabled:opacity-60 hover:scale-[1.01] transition-transform"
            >
              {mutation.isPending ? (
                <><Loader2 className="size-4 animate-spin" /> Fusing modalities…</>
              ) : (
                <><Send className="size-4" /> Run Fusion Analysis</>
              )}
            </button>
          </div>

          {/* Results */}
          <div className="space-y-6">
            {!result && !mutation.isPending && (
              <div className="glass-card rounded-2xl p-10 text-center">
                <div className="size-16 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center mb-4 animate-float">
                  <Sparkles className="size-7 text-primary-glow" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Awaiting signals</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Add at least one signal on the left and run the fusion to see
                  emotion scores, intent and recommended actions.
                </p>
              </div>
            )}

            {mutation.isPending && (
              <div className="glass-card rounded-2xl p-10 text-center animate-pulse-glow">
                <Loader2 className="size-10 mx-auto animate-spin text-primary-glow mb-4" />
                <p className="font-medium">Encoding modalities and fusing…</p>
              </div>
            )}

            {result && <ResultPanel r={result.result} clientName={clientName} examplesUsed={result.examplesUsed} />}
          </div>
        </div>
      </main>
    </div>
  );
}

function ResultPanel({ r, clientName, examplesUsed }: { r: Result; clientName: string; examplesUsed: number }) {
  const meta = emotionMeta(r.primary_emotion);
  return (
    <>
      <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
        <div
          className="absolute -top-20 -right-20 size-48 rounded-full blur-3xl opacity-50"
          style={{ background: meta.color }}
          aria-hidden
        />
        <div className="relative flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
              {clientName || "Anonymous Client"}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-5xl">{meta.emoji}</span>
              <div>
                <div className="text-3xl font-bold capitalize">{meta.label}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  Confidence {Math.round(r.fusion_confidence * 100)}%
                </div>
              </div>
            </div>
          </div>
          <RiskBadge level={r.risk_level} />
        </div>
        <p className="text-sm text-foreground/90 leading-relaxed">{r.summary}</p>

        {examplesUsed > 0 && (
          <div className="relative mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/15 border border-primary/30 text-[11px] text-primary-glow">
            <Sparkles className="size-3" />
            Grounded on {examplesUsed} dataset example{examplesUsed === 1 ? "" : "s"}
          </div>
        )}

        <div className="mt-5 pt-5 border-t border-border/60">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Detected Intent</div>
          <p className="text-sm font-medium">{r.intent}</p>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Emotion spectrum</h3>
        <div className="space-y-3">
          {Object.entries(r.emotion_scores)
            .sort(([, a], [, b]) => b - a)
            .map(([k, v]) => (
              <EmotionBar key={k} label={k} value={v} />
            ))}
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Recommended actions
        </h3>
        <div className="space-y-3">
          {r.recommendations.map((rec, i) => (
            <div key={i} className="flex gap-3 p-3 rounded-xl bg-secondary/40 border border-border/60">
              <div className="size-8 shrink-0 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-xs font-bold text-primary-foreground">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-semibold text-sm">{rec.title}</span>
                  <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${
                    rec.priority === "high" ? "bg-rose-500/20 text-rose-300"
                    : rec.priority === "medium" ? "bg-amber-500/20 text-amber-300"
                    : "bg-emerald-500/20 text-emerald-300"
                  }`}>{rec.priority}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{rec.action}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Per-modality contribution
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {(["text", "audio", "image"] as const).map((m) => (
            <div key={m} className="rounded-xl border border-border/60 p-3 bg-background/40">
              <div className="text-xs font-mono uppercase text-primary-glow mb-1.5">{m}</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {r.modality_breakdown[m] || "Not provided"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
