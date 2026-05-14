import { createFileRoute, Link } from "@tanstack/react-router";
import { Brain, Mic, Image as ImageIcon, MessageSquare, Sparkles, Activity, ArrowRight, Zap } from "lucide-react";
import heroImg from "@/assets/hero-neural.jpg";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FlowZint — Multimodal Sentiment Fusion AI" },
      { name: "description", content: "Detect client emotions across text, voice, and imagery in real time. Predict needs and recommend actions before they ask." },
      { property: "og:title", content: "FlowZint — Multimodal Sentiment Fusion AI" },
      { property: "og:description", content: "Multimodal AI that fuses text, audio and image to read client emotion and recommend the next best action." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 neural-grid opacity-40" aria-hidden />
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: `url(${heroImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
          aria-hidden
        />
        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-32 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-xs font-medium mb-8 animate-float">
            <Sparkles className="size-3.5 text-primary-glow" />
            <span>FlowZint AI Hackathon 2026 · Smart AI Solutions</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Read your client's <span className="text-gradient">emotions</span>
            <br />
            before they act.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            A multimodal sentiment fusion engine that reads text, listens to audio
            cues, and sees facial expressions — then tells your team exactly how to
            respond.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-semibold glow-primary hover:scale-[1.03] transition-transform"
            >
              Launch Analyzer <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl glass-card font-semibold hover:border-primary/60 transition-colors"
            >
              View Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Modality cards */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: MessageSquare, title: "Text", desc: "Parse messages, support tickets and chat for tone, urgency and intent." },
            { icon: Mic, title: "Audio", desc: "Decode vocal stress, hesitation and energy from spoken transcripts." },
            { icon: ImageIcon, title: "Image", desc: "Read facial micro-expressions, posture and environmental signals." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card rounded-2xl p-6 hover:border-primary/50 transition-colors">
              <div className="size-11 rounded-xl bg-primary/15 flex items-center justify-center mb-4">
                <Icon className="size-5 text-primary-glow" />
              </div>
              <h3 className="text-xl font-semibold mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline */}
      <section className="max-w-7xl mx-auto px-6 pb-32">
        <div className="glass-card rounded-3xl p-10 md:p-14 relative overflow-hidden">
          <div className="absolute -top-32 -right-32 size-72 rounded-full bg-primary/20 blur-3xl" aria-hidden />
          <div className="absolute -bottom-32 -left-32 size-72 rounded-full bg-accent/20 blur-3xl" aria-hidden />
          <div className="relative">
            <div className="flex items-center gap-2 text-xs font-mono text-primary-glow mb-3 uppercase tracking-widest">
              <Activity className="size-3.5" /> Fusion Pipeline
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-3">From signals to action — in seconds.</h2>
            <p className="text-muted-foreground max-w-2xl mb-10">
              Each modality is encoded, weighted by confidence and fused into a single
              emotional state. The system then predicts intent and emits prescriptive
              recommendations.
            </p>
            <div className="grid md:grid-cols-4 gap-4">
              {[
                { n: "01", t: "Capture", d: "Text, audio transcript, image" },
                { n: "02", t: "Encode", d: "Per-modality embedding via Gemini" },
                { n: "03", t: "Fuse", d: "Weighted attention + confidence" },
                { n: "04", t: "Act", d: "Intent + ranked recommendations" },
              ].map((s) => (
                <div key={s.n} className="rounded-xl border border-border/60 p-5 bg-background/40">
                  <div className="font-mono text-xs text-primary-glow mb-2">{s.n}</div>
                  <div className="font-semibold mb-1">{s.t}</div>
                  <div className="text-xs text-muted-foreground">{s.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Brain className="size-3.5" />
            <span>FlowZint Multimodal Sentiment Fusion · Hackathon 2026</span>
          </div>
          <div className="flex items-center gap-1.5"><Zap className="size-3.5 text-primary-glow" /> Powered by Lovable AI</div>
        </div>
      </footer>
    </div>
  );
}
