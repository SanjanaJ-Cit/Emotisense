import { supabaseAdmin } from "@/integrations/supabase/client.server";

const STOP = new Set([
  "the","and","for","that","this","with","you","your","are","was","were","but",
  "not","have","has","had","from","they","them","there","when","what","why","how",
  "into","very","just","like","ive","been","will","would","could","should","about",
]);

export function tokenize(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .slice(0, 80)
    .join(" ");
}

export type RetrievedExample = {
  text_content: string | null;
  image_url: string | null;
  label_emotion: string;
  label_intent: string | null;
  label_recommendation: string | null;
  modality: string;
  score: number;
};

export async function retrieveExamples(
  queryText: string,
  hasImage: boolean,
  k = 6,
): Promise<RetrievedExample[]> {
  const { data, error } = await supabaseAdmin
    .from("dataset_examples")
    .select("text_content,image_url,label_emotion,label_intent,label_recommendation,modality,tokens")
    .limit(500);
  if (error || !data) return [];

  const qTokens = new Set(tokenize(queryText).split(" ").filter(Boolean));
  if (qTokens.size === 0 && !hasImage) return [];

  const scored = data.map((row) => {
    const t = new Set((row.tokens || "").split(" ").filter(Boolean));
    const inter = [...qTokens].filter((x) => t.has(x)).length;
    const union = new Set([...qTokens, ...t]).size || 1;
    let score = inter / union;
    if (hasImage && row.image_url) score += 0.15;
    if (hasImage && row.modality === "image") score += 0.1;
    return { ...row, score };
  });

  return scored
    .filter((r) => r.score > 0.02 || (hasImage && r.image_url))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
