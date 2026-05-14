import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { Loader2, Upload, Trash2, Plus, Database, FileText, Image as ImageIcon, X, Sparkles } from "lucide-react";
import { addDatasetExample, bulkAddExamples, listDatasetExamples, deleteDatasetExample } from "@/lib/dataset.functions";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/datasets")({
  head: () => ({
    meta: [
      { title: "Dataset Library — FlowZint" },
      { name: "description", content: "Upload labeled examples (text, audio transcripts, images) to ground every emotion prediction in your team's domain." },
    ],
  }),
  component: DatasetsPage,
});

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const [, base64] = (reader.result as string).split(",");
      resolve({ base64, mime: file.type });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseCSV(raw: string): Array<Record<string, string>> {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { q = !q; continue; }
      if (c === "," && !q) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };
  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = cells[i] ?? ""; });
    return obj;
  });
}

function DatasetsPage() {
  const list = useServerFn(listDatasetExamples);
  const addOne = useServerFn(addDatasetExample);
  const addBulk = useServerFn(bulkAddExamples);
  const del = useServerFn(deleteDatasetExample);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["dataset_examples"],
    queryFn: () => list(),
  });

  const examples = data?.examples ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["dataset_examples"] });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-start justify-between gap-6 flex-wrap">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3">
              <Database className="size-8 text-primary-glow" />
              Dataset Library
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Upload labeled examples and the analyzer retrieves the most similar
              ones at predict-time to ground Gemini in your team's emotion taxonomy
              and recommended actions.
            </p>
          </div>
          <div className="glass-card rounded-xl px-5 py-3 text-center">
            <div className="text-3xl font-bold font-mono text-primary-glow">{examples.length}</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">examples loaded</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          <BulkUploader addBulk={addBulk} onDone={refresh} />
          <SingleUploader addOne={addOne} onDone={refresh} />
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Sparkles className="size-4 text-primary-glow" />
              Loaded examples
            </h2>
            {isLoading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </div>
          {examples.length === 0 && !isLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No examples yet. Upload a CSV/JSON above or add a single labeled example to begin grounding predictions.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {examples.map((ex) => (
                <div key={ex.id} className="rounded-xl border border-border/60 bg-background/40 p-3 group relative">
                  <button
                    onClick={async () => { await del({ data: { id: ex.id } }); refresh(); }}
                    className="absolute top-2 right-2 size-7 rounded-full bg-background/80 opacity-0 group-hover:opacity-100 hover:bg-destructive/80 flex items-center justify-center transition"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-primary/15 text-primary-glow">
                      {ex.modality}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-secondary text-foreground/80">
                      {ex.label_emotion}
                    </span>
                  </div>
                  {ex.image_url && (
                    <img src={ex.image_url} alt="" className="w-full h-24 object-cover rounded-lg mb-2" />
                  )}
                  {ex.text_content && (
                    <p className="text-xs text-foreground/80 line-clamp-3 mb-1.5">{ex.text_content}</p>
                  )}
                  {ex.label_intent && (
                    <p className="text-[11px] text-muted-foreground"><span className="text-primary-glow/80">intent:</span> {ex.label_intent}</p>
                  )}
                  {ex.label_recommendation && (
                    <p className="text-[11px] text-muted-foreground mt-1"><span className="text-primary-glow/80">action:</span> {ex.label_recommendation}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const NONE = "__none__";

function guessColumn(headers: string[], candidates: string[]): string {
  for (const c of candidates) {
    const hit = headers.find((h) => h.toLowerCase() === c);
    if (hit) return hit;
  }
  for (const c of candidates) {
    const hit = headers.find((h) => h.toLowerCase().includes(c));
    if (hit) return hit;
  }
  return "";
}

function BulkUploader({ addBulk, onDone }: { addBulk: (args: { data: { dataset_name?: string; examples: Array<{ text: string; emotion: string; intent?: string; recommendation?: string }> } }) => Promise<{ inserted: number }>; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawRows, setRawRows] = useState<Array<Record<string, string>> | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<{ text: string; emotion: string; intent: string; recommendation: string }>({ text: "", emotion: "", intent: NONE, recommendation: NONE });
  const [error, setError] = useState<string | null>(null);
  const [datasetName, setDatasetName] = useState("");

  const onFile = async (f?: File) => {
    setError(null);
    setRawRows(null);
    setHeaders([]);
    if (!f) return;
    const raw = await f.text();
    try {
      let rows: Array<Record<string, string>> = [];
      if (f.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(raw);
        rows = Array.isArray(parsed) ? parsed.map((r) => {
          const o: Record<string, string> = {};
          for (const [k, v] of Object.entries(r ?? {})) o[k] = v == null ? "" : String(v);
          return o;
        }) : [];
      } else {
        rows = parseCSV(raw);
      }
      if (rows.length === 0) { setError("No rows found in the file."); return; }
      const hdrs = Object.keys(rows[0]);
      setHeaders(hdrs);
      setRawRows(rows);
      setMapping({
        text: guessColumn(hdrs, ["text", "message", "content", "input", "review", "comment", "utterance", "sentence"]) || hdrs[0] || "",
        emotion: guessColumn(hdrs, ["emotion", "label", "sentiment", "class", "category", "target"]) || "",
        intent: guessColumn(hdrs, ["intent", "topic", "reason"]) || NONE,
        recommendation: guessColumn(hdrs, ["recommendation", "action", "response", "reply", "suggestion"]) || NONE,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Parse failed");
    }
  };

  const preview = rawRows && mapping.text && mapping.emotion
    ? rawRows
        .map((r) => ({
          text: String(r[mapping.text] ?? "").trim(),
          emotion: String(r[mapping.emotion] ?? "").trim(),
          intent: mapping.intent && mapping.intent !== NONE ? String(r[mapping.intent] ?? "").trim() || undefined : undefined,
          recommendation: mapping.recommendation && mapping.recommendation !== NONE ? String(r[mapping.recommendation] ?? "").trim() || undefined : undefined,
        }))
        .filter((r) => r.text && r.emotion)
        .slice(0, 500)
    : null;

  const upload = useMutation({
    mutationFn: async () => {
      if (!preview || preview.length === 0) return;
      return addBulk({ data: { dataset_name: datasetName || undefined, examples: preview } });
    },
    onSuccess: () => { setRawRows(null); setHeaders([]); if (fileRef.current) fileRef.current.value = ""; onDone(); },
    onError: (e: Error) => setError(e.message),
  });

  const ColSelect = ({ label, value, onChange, allowNone }: { label: string; value: string; onChange: (v: string) => void; allowNone?: boolean }) => (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}{!allowNone && " *"}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/60 border border-border focus:border-primary focus:outline-none text-xs"
      >
        {allowNone && <option value={NONE}>— none —</option>}
        {!allowNone && !value && <option value="">Select column…</option>}
        {headers.map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
    </label>
  );

  return (
    <div className="glass-card rounded-2xl p-6">
      <h3 className="font-semibold mb-1 flex items-center gap-2"><FileText className="size-4 text-primary-glow" /> Bulk import</h3>
      <p className="text-xs text-muted-foreground mb-4">Upload any CSV or JSON — you'll map your columns to <code className="text-primary-glow">text</code> + <code className="text-primary-glow">emotion</code> after parsing.</p>

      <input
        value={datasetName}
        onChange={(e) => setDatasetName(e.target.value)}
        placeholder="Dataset name (e.g. support-tickets-q1)"
        className="w-full mb-3 px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
      />

      <button
        onClick={() => fileRef.current?.click()}
        className="w-full border-2 border-dashed border-border rounded-lg py-6 text-sm text-muted-foreground hover:border-primary hover:text-primary-glow transition"
      >
        <Upload className="size-5 mx-auto mb-1" />
        Click to choose CSV or JSON
      </button>
      <input ref={fileRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {rawRows && (
        <div className="mt-3 p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-3">
          <div className="text-xs font-mono flex items-center justify-between">
            <span>Found <span className="text-primary-glow font-bold">{rawRows.length}</span> rows · <span className="text-primary-glow">{headers.length}</span> columns</span>
            <button onClick={() => { setRawRows(null); setHeaders([]); }} className="opacity-60 hover:opacity-100"><X className="size-3.5" /></button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <ColSelect label="Text column" value={mapping.text} onChange={(v) => setMapping({ ...mapping, text: v })} />
            <ColSelect label="Emotion / label column" value={mapping.emotion} onChange={(v) => setMapping({ ...mapping, emotion: v })} />
            <ColSelect label="Intent column" value={mapping.intent} onChange={(v) => setMapping({ ...mapping, intent: v })} allowNone />
            <ColSelect label="Recommendation column" value={mapping.recommendation} onChange={(v) => setMapping({ ...mapping, recommendation: v })} allowNone />
          </div>

          {preview && preview.length > 0 ? (
            <>
              <div className="space-y-1 max-h-28 overflow-auto text-[11px] text-muted-foreground">
                {preview.slice(0, 5).map((r, i) => (
                  <div key={i} className="truncate">
                    <span className="text-primary-glow">{r.emotion}</span> — {r.text}
                  </div>
                ))}
                {preview.length > 5 && <div className="opacity-60">…and {preview.length - 5} more</div>}
              </div>
              <button
                onClick={() => upload.mutate()}
                disabled={upload.isPending}
                className="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-primary-foreground text-sm font-semibold disabled:opacity-60"
              >
                {upload.isPending ? <><Loader2 className="size-4 inline animate-spin mr-1" /> Importing…</> : `Import ${preview.length} examples`}
              </button>
            </>
          ) : (
            <p className="text-[11px] text-muted-foreground">Pick a text column and a label column to preview.</p>
          )}
        </div>
      )}

      {error && <p className="text-xs text-destructive mt-2">{error}</p>}
    </div>
  );
}

function SingleUploader({ addOne, onDone }: { addOne: (args: { data: { dataset_name?: string; modality: "text" | "audio" | "image" | "multimodal"; text_content?: string; image_base64?: string; image_mime?: string; label_emotion: string; label_intent?: string; label_recommendation?: string } }) => Promise<unknown>; onDone: () => void }) {
  const [text, setText] = useState("");
  const [emotion, setEmotion] = useState("");
  const [intent, setIntent] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [image, setImage] = useState<{ base64: string; mime: string; preview: string } | null>(null);
  const [datasetName, setDatasetName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const m = useMutation({
    mutationFn: async () => {
      setError(null);
      if (!emotion) throw new Error("Emotion label is required.");
      if (!text && !image) throw new Error("Provide text or an image.");
      const modality = image && text ? "multimodal" : image ? "image" : "text";
      await addOne({
        data: {
          dataset_name: datasetName || undefined,
          modality,
          text_content: text || undefined,
          image_base64: image?.base64,
          image_mime: image?.mime,
          label_emotion: emotion,
          label_intent: intent || undefined,
          label_recommendation: recommendation || undefined,
        },
      });
    },
    onSuccess: () => {
      setText(""); setEmotion(""); setIntent(""); setRecommendation(""); setImage(null);
      if (fileRef.current) fileRef.current.value = "";
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { setError("Image must be under 5MB."); return; }
    const { base64, mime } = await fileToBase64(f);
    setImage({ base64, mime, preview: URL.createObjectURL(f) });
  };

  return (
    <div className="glass-card rounded-2xl p-6">
      <h3 className="font-semibold mb-1 flex items-center gap-2"><Plus className="size-4 text-primary-glow" /> Add a single example</h3>
      <p className="text-xs text-muted-foreground mb-4">Use this for image examples or carefully crafted edge cases.</p>

      <div className="space-y-3">
        <input
          value={datasetName}
          onChange={(e) => setDatasetName(e.target.value)}
          placeholder="Dataset name (optional)"
          className="w-full px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Example text or transcript…"
          rows={3}
          className="w-full px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm resize-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            value={emotion}
            onChange={(e) => setEmotion(e.target.value)}
            placeholder="Emotion (e.g. anger) *"
            className="px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
          />
          <input
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            placeholder="Intent (optional)"
            className="px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
          />
        </div>
        <input
          value={recommendation}
          onChange={(e) => setRecommendation(e.target.value)}
          placeholder="Recommended action (optional)"
          className="w-full px-3 py-2 rounded-lg bg-input/60 border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
        />

        {image ? (
          <div className="relative rounded-lg overflow-hidden border border-border">
            <img src={image.preview} alt="" className="w-full max-h-40 object-cover" />
            <button onClick={() => setImage(null)} className="absolute top-2 right-2 size-7 rounded-full bg-background/80 hover:bg-destructive/80 flex items-center justify-center">
              <X className="size-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full border-2 border-dashed border-border rounded-lg py-4 text-xs text-muted-foreground hover:border-primary hover:text-primary-glow transition flex items-center justify-center gap-2"
          >
            <ImageIcon className="size-4" />
            Optional image example
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

        {error && <p className="text-xs text-destructive">{error}</p>}

        <button
          onClick={() => m.mutate()}
          disabled={m.isPending}
          className="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-primary-foreground text-sm font-semibold disabled:opacity-60"
        >
          {m.isPending ? <><Loader2 className="size-4 inline animate-spin mr-1" /> Saving…</> : "Add example"}
        </button>
      </div>
    </div>
  );
}
